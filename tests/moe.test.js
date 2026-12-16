'use strict';
/* Synthetic Moe mobile tests: plain Node, no phone, mic, network, provider,
   audio or money. Run from the mobile repo root: node tests/moe.test.js
   The router and every screen handler are fakes recording what Moe tried. */
const assert = require('node:assert');
const core = require('../src/features/moe/core');
const pack = require('../src/features/moe/pack.json');
const consent = require('../src/features/moe/consent');
const sm = require('../src/features/moe/state-machine');
const registry = require('../src/features/moe/registry');
const { createHost, openMoneyInApp, isStaticRoute } = require('../src/features/moe/host');
const { MOE, MOE_ENABLED } = require('../src/features/moe/config');
const audio = require('../src/features/moe/audio');

const BUYER = ['buyer'];
const VERIFIED = ['buyer', 'verified'];
const SELLER = ['buyer', 'verified', 'store_owner', 'seller'];
const PROVIDER = ['buyer', 'verified', 'provider_profile', 'provider'];
const ALL = ['buyer', 'verified', 'store_owner', 'seller', 'provider_profile', 'provider'];
let passed = 0;
const check = (name, fn) => Promise.resolve()
  .then(fn).then(() => { passed++; console.log('ok -', name); });
const fakeRouter = () => {
  const calls = [];
  return { calls, push: (r) => calls.push(['push', r]),
    back: () => calls.push(['back']), canGoBack: () => true };
};
const rejects = async (p, code) => {
  try { await p; } catch (e) { assert.strictEqual(e.code, code); return e; }
  throw new Error('expected rejection ' + code);
};

(async () => {
  await check('flag off by default; Moe named, Chima voice named (no ID in app), mic only', () => {
    assert.strictEqual(MOE_ENABLED, false);
    assert.strictEqual(MOE.enabled, false);
    assert.strictEqual(MOE.assistantName, 'Moe');
    assert.strictEqual(MOE.voice, 'Chima - Nigerian Documentary Narrator');
    assert.strictEqual('voiceId' in MOE, false);
    assert.strictEqual(MOE.trigger, 'mic-button');
    assert.strictEqual(MOE.wakeWord, false);
    assert.strictEqual(MOE.learning, false);
    assert.strictEqual(MOE.recordAudio, false);
  });

  await check('curated pack validates: 95 elements, 12 money', () => {
    const v = core.validateRegistry(pack);
    assert.deepStrictEqual(v.errors, []);
    assert.strictEqual(v.count, 95);
    assert.strictEqual(pack.elements.filter((e) => e.money).length, 12);
  });

  await check('static expo-router navigation uses real pack routes', async () => {
    registry._clear();
    const router = fakeRouter();
    const host = createHost({ router });
    for (const [say, route] of [['tap Shop', '/(tabs)/marketplace'],
      ['open Services', '/(tabs)/services'], ['Cart', '/marketplace-cart']]) {
      const r = core.parse(pack, BUYER, say, MOE);
      assert.strictEqual(r.action, 'navigate', say);
      assert.strictEqual((await core.execute(r, host, MOE)).executed, true);
      assert.deepStrictEqual(router.calls[router.calls.length - 1], ['push', route]);
    }
    await core.execute(core.parse(pack, BUYER, 'go back', MOE), host, MOE);
    assert.deepStrictEqual(router.calls[router.calls.length - 1], ['back']);
  });

  await check('dynamic id routes are refused, never guessed', async () => {
    const router = fakeRouter();
    const host = createHost({ router });
    const r = core.parse(pack, BUYER, 'Item details', MOE);
    assert.strictEqual(r.handler, '/marketplace-listing?id=<listing_id>');
    assert.strictEqual(isStaticRoute(r.handler), false);
    await rejects(core.execute(r, host, MOE), 'NOT_WIRED');
    assert.deepStrictEqual(router.calls, []);
  });

  await check('unregistered action/highlight/rows/scroll fail plainly', async () => {
    registry._clear();
    const host = createHost({ router: fakeRouter() });
    await rejects(core.execute(core.parse(pack, BUYER, 'show me Shop', MOE), host, MOE), 'NOT_WIRED');
    await rejects(core.execute(core.parse(pack, BUYER, 'open the third one', MOE), host, MOE), 'NOT_WIRED');
    await rejects(core.execute(core.parse(pack, BUYER, 'scroll down', MOE), host, MOE), 'NOT_WIRED');
    await rejects(host.action({ element: 'add-to-cart', label: 'Add to cart' }), 'NOT_WIRED');
    await rejects(host.close(), 'NOT_WIRED');
  });

  await check('registered refs drive highlight, action, rows and scroll', async () => {
    registry._clear();
    const seen = [];
    registry.registerMoeElement('tab-shop', { highlight: async () => seen.push('highlight-shop') });
    registry.registerMoeElement('add-to-cart', { onTap: async () => seen.push('tap-add') });
    registry.registerMoeRows([1, 2, 3].map((n) => (
      { id: 'row' + n, onTap: async () => seen.push('row' + n) })));
    registry.registerMoeScreen({ scroll: async (d) => seen.push('scroll-' + d),
      close: async () => seen.push('close') });
    const host = createHost({ router: fakeRouter() });
    await core.execute(core.parse(pack, BUYER, 'show me Shop', MOE), host, MOE);
    await host.action({ element: 'add-to-cart', label: 'Add to cart' });
    await core.execute(core.parse(pack, BUYER, 'open the third one', MOE), host, MOE);
    await core.execute(core.parse(pack, BUYER, 'scroll down', MOE), host, MOE);
    await core.execute(core.parse(pack, BUYER, 'close this', MOE), host, MOE);
    assert.deepStrictEqual(seen, ['highlight-shop', 'tap-add', 'row3', 'scroll-down', 'close']);
  });

  await check('money is confirm-only; voice yes does nothing', async () => {
    registry._clear();
    let tapped = 0; let confirmed = null;
    registry.registerMoeElement('request-withdrawal',
      { onTap: async () => { tapped++; }, highlight: async () => {} });
    const router = fakeRouter();
    const host = createHost({ router, onShowConfirmation: (r) => { confirmed = r; } });
    const r = core.parse(pack, SELLER, 'Request withdrawal', MOE);
    assert.strictEqual(r.money, true);
    assert.strictEqual(r.action, 'show_confirmation');
    assert.strictEqual(r.requiresTapConfirm, true);
    await core.execute(r, host, MOE);
    assert.strictEqual(confirmed.element, 'request-withdrawal');
    assert.strictEqual(tapped, 0);
    assert.deepStrictEqual(router.calls, []); // nothing opens until a touch
    assert.strictEqual(core.parse(pack, SELLER, 'yes', MOE).ok, false);
    assert.strictEqual(sm.MONEY_SCREEN.voiceConfirm, false);
    // Touch on "Open in app" only navigates to the app's own payout screen.
    assert.strictEqual(await openMoneyInApp({ router }, r), 'navigated');
    assert.deepStrictEqual(router.calls, [['push', '/payout']]);
    assert.strictEqual(tapped, 0);
  });

  await check('forged money execution is refused by the core gate', async () => {
    let tapped = 0;
    const forged = { ok: true, app: 'paytrume', capabilities: SELLER, intent: 'confirm-withdrawal',
      element: 'confirm-withdrawal', money: true, action: 'execute_action', transcript: 'x' };
    const out = await core.execute(forged,
      { action: async () => { tapped++; }, audit: async () => {} }, MOE);
    assert.deepStrictEqual([out.executed, out.reason, tapped], [false, 'money_gate', 0]);
  });

  await check('every pack money element parses confirm/highlight only', () => {
    for (const e of pack.elements.filter((x) => x.money)) {
      {
        const r = core.parse(pack, ALL, e.label, MOE);
        if (r.ok && r.element === e.id) assert.strictEqual(r.action, 'show_confirmation', e.id);
        else assert.ok(!r.ok || r.money, `${e.id} must not become a plain action`);
      }
    }
  });

  await check('capability gate and ambiguity ask instead of guessing', () => {
    assert.strictEqual(core.parse(pack, BUYER, 'Request withdrawal', MOE).reason, 'capability_gated');
    const a = core.parse(pack, BUYER, 'Pay into escrow', MOE);
    assert.strictEqual(a.reason, 'ambiguous');
    assert.deepStrictEqual(a.candidates.sort(), ['booking-pay-escrow', 'order-pay-escrow']);
  });

  await check('multi-capability: one person buys, sells and provides', () => {
    assert.strictEqual(core.parse(pack, ALL, 'Cart', MOE).element, 'cart');
    assert.strictEqual(core.parse(pack, ALL, 'List a Product', MOE).element, 'list-a-product');
    assert.strictEqual(core.parse(pack, ALL, 'Start work', MOE).element, 'start-work');
    assert.strictEqual(core.parse(pack, PROVIDER, 'Request withdrawal', MOE).action, 'show_confirmation');
    assert.strictEqual(core.parse(pack, VERIFIED, 'Sell on Paytrume', MOE).element, 'sell-on-paytrume');
    assert.strictEqual(core.parse(pack, VERIFIED, 'Work on Paytrume', MOE).element, 'work-on-paytrume');
  });

  await check('buyer/pending/unknown get no seller, provider or payout', () => {
    const pending = ['buyer', 'verified', 'store_owner', 'provider_profile'];
    for (const caps of [BUYER, VERIFIED, pending])
      for (const say of ['List a Product', 'Start work', 'Request withdrawal', 'Collect in person'])
        assert.strictEqual(core.parse(pack, caps, say, MOE).reason, 'capability_gated', say);
    assert.strictEqual(core.parse(pack, pending, 'Sell on Paytrume', MOE).ok, true); // own screen view only
    for (const bad of [null, undefined, [], 'buyer', ['seller'], ['buyer', 'admin'],
      ['buyer', 'buyer'], ['buyer', 'seller'], ['buyer', 'provider']])
      assert.strictEqual(core.parse(pack, bad, 'tap Shop', MOE).reason, 'capabilities_unknown');
  });

  await check('all 95 retagged, no exclusive roles left', () => {
    assert.ok(pack.elements.every((e) => !('roles' in e) && e.capabilities.length));
    const n = (c) => pack.elements.filter((e) => e.capabilities.includes(c)).length;
    assert.deepStrictEqual([n('buyer'), n('seller'), n('provider')], [63, 22, 12]);
    for (const e of pack.elements.filter((x) => x.money))
      assert.ok(!e.capabilities.includes('verified'), e.id);
  });

  await check('audit carries no transcript while learning is off', async () => {
    let entry = null;
    const host = createHost({ router: fakeRouter(), audit: async (a) => { entry = a; } });
    await core.execute(core.parse(pack, BUYER, 'tap Shop', MOE), host, MOE);
    assert.strictEqual(entry.intent, 'tab-shop');
    assert.ok(!('transcript' in entry));
  });

  await check('consent: learning off, opt-in explicit, revoke and delete', () => {
    assert.deepStrictEqual({ ...consent.DEFAULTS }, { consentSeen: false, learning: false,
      learningConsent: false, recordAudio: false, audioRetention: false });
    const plain = consent.applyChoice(null, 'use_without_learning');
    assert.strictEqual(consent.mayStoreTranscript(plain), false);
    const on = consent.applyChoice(plain, 'turn_on_learning');
    assert.strictEqual(consent.mayStoreTranscript(on), true);
    assert.strictEqual(consent.applyChoice(on, 'revoke').learning, false);
    assert.strictEqual(consent.applyChoice(on, 'delete').learningConsent, false);
  });

  await check('state machine: consent, money confirm, cancel, Réshi disabled', () => {
    let s = sm.reduce(sm.initial('paytrume'), { type: 'OPEN', consentSeen: false });
    assert.strictEqual(s.state, 'consent');
    s = sm.reduce(s, { type: 'CONSENT_DONE' });
    s = sm.reduce(s, { type: 'MIC_TAP' });
    assert.strictEqual(s.state, 'listening');
    s = sm.reduce(s, { type: 'RESULT',
      result: core.parse(pack, SELLER, 'Collect in person', MOE) });
    assert.strictEqual(s.state, 'money_confirm');
    assert.strictEqual(sm.reduce(s, { type: 'CANCEL' }).state, 'idle');
    const off = sm.initial('reshi');
    assert.strictEqual(sm.reduce(off, { type: 'MIC_TAP' }).state, 'disabled');
  });

  const fakeAudio = () => {
    const seen = []; let appFn = null; let timerFn = null; let t = 1000;
    const recorder = { uri: 'file:///tmp/clip.m4a',
      prepareToRecordAsync: async () => seen.push('prepare'),
      record: () => seen.push('record'), stop: async () => seen.push('stop') };
    const a = audio.createMoeAudio({ recorder,
      requestPermissions: async () => ({ granted: true }),
      setAudioMode: async (m) => seen.push('mode:' + m.allowsRecording),
      createPlayer: ({ uri }) => ({ uri, play: () => seen.push('play'),
        pause: () => {}, release: () => seen.push('release'),
        addListener: (n, fn) => { a._finish = fn; } }),
      files: { readBase64: async (u) => { seen.push('read:' + u); return 'AA=='; },
        writeReplyBase64: async () => 'file:///tmp/moe-reply.mp3',
        delete: async (u) => seen.push('delete:' + u) },
      onAppState: (fn) => { appFn = fn; return { remove: () => {} }; },
      now: () => t, setTimer: (fn, ms) => { timerFn = fn; seen.push('timer:' + ms); return 1; },
      clearTimer: () => {} });
    return { a, seen, bg: () => appFn('background'), fireTimer: () => timerFn(),
      advance: (ms) => { t += ms; } };
  };

  await check('audio: tap clip, Stop finishes, file deleted, no retention', async () => {
    const f = fakeAudio();
    assert.strictEqual(await f.a.requestMicPermission(), true);
    const p = f.a.recordClip({ maxSeconds: 15 });
    await new Promise((r) => setImmediate(r));
    f.advance(3200); f.a.stopRecording();
    assert.deepStrictEqual(await p, { audioBase64: 'AA==', seconds: 3.2 });
    assert.ok(f.seen.includes('timer:15000') && f.seen.includes('delete:file:///tmp/clip.m4a'));
    assert.ok(f.seen.indexOf('record') < f.seen.indexOf('stop'));
  });

  await check('audio: 15s hard cap even if caller asks longer', async () => {
    const f = fakeAudio();
    const p = f.a.recordClip({ maxSeconds: 60 });
    await new Promise((r) => setImmediate(r));
    assert.ok(f.seen.includes('timer:15000'));
    f.advance(15000); f.fireTimer();
    assert.strictEqual((await p).seconds, 15);
  });

  await check('audio: cancel and background discard, nothing sent', async () => {
    for (const act of [(f) => f.a.cancelRecording(), (f) => f.bg()]) {
      const f = fakeAudio();
      const p = f.a.recordClip({});
      await new Promise((r) => setImmediate(r));
      act(f);
      await rejects(p, 'CANCELLED');
      assert.ok(f.seen.includes('delete:file:///tmp/clip.m4a'));
      assert.ok(!f.seen.some((x) => x.startsWith('read:')));
    }
  });

  await check('audio: reply plays then file is deleted on finish/stop', async () => {
    const f = fakeAudio();
    await f.a.playAudio('AA==');
    assert.ok(f.seen.includes('play'));
    await f.a.stopAudio();
    assert.ok(f.seen.includes('delete:file:///tmp/moe-reply.mp3'));
  });

  console.log(`\n${passed}/${passed} Moe mobile synthetic tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
