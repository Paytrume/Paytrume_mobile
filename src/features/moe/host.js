'use strict';
/* Paytrume host adapter (expo-router). Honest reach, from the real source:
   - navigate: only pack handlers that are STATIC routes (start '/', no '<id>'
     placeholder). Dynamic routes (listing/order/provider/booking/post ids)
     are refused here — they need a live registered row, never a guessed id.
   - action/highlight/openNth/scroll/close: only through registry.js entries
     a screen actually registered. Unregistered => plain 'not wired' error.
   - money: showConfirmation ONLY (Phase 2 executor enforces it too). Opening
     the app's own screen is a touch on the confirm panel; a money element's
     onTap is never called by Moe, and there is no voice 'yes'.
   Router and UI callbacks are injected so this is testable without a phone. */
const registry = require('./registry');
class MoeHostError extends Error { constructor(code,msg){ super(msg||code); this.code=code; } }
const isStaticRoute = h => typeof h==='string' && h.startsWith('/') && !h.includes('<');
function createHost({ router, onShowConfirmation, onHelp, audit } = {}) {
  const need = (fn, what) => { if (typeof fn!=='function')
    throw new MoeHostError('NOT_WIRED', what+' is not wired up on this screen yet. You can use touch.'); return fn; };
  return {
    async navigate(r){ if (!isStaticRoute(r.handler))
        throw new MoeHostError('NOT_WIRED','That needs something on screen first. Open it by touch, then ask Moe.');
      router.push(r.handler); },
    async highlight(r){ const e = registry.getElement(r.element);
      await need(e && e.highlight, 'Highlighting '+(r.label||'that'))(r); },
    async action(r){ const e = registry.getElement(r.element);
      await need(e && e.onTap, (r.label||'That'))(r); },
    async showConfirmation(r){ need(onShowConfirmation,'The confirm screen')(r); },
    async back(){ if (router.canGoBack && !router.canGoBack())
        throw new MoeHostError('NOT_WIRED','There is nothing to go back to.'); router.back(); },
    async scroll(r){ await need(registry.getScreen().scroll,'Scrolling')(r.direction); },
    async close(){ await need(registry.getScreen().close,'Closing this')(); },
    async openNth(r){ const row = registry.getRows()[r.index-1];
      if (!row) throw new MoeHostError('NOT_WIRED','I cannot see number '+r.index+' on this screen.');
      await need(row.onTap,'Opening that item')(); },
    async highlightNth(r){ const row = registry.getRows()[r.index-1];
      if (!row) throw new MoeHostError('NOT_WIRED','I cannot see number '+r.index+' on this screen.');
      await need(row.highlight,'Highlighting that item')(); },
    async help(r){ if (onHelp) onHelp(r); },
    audit: audit || (async () => {}),
  };
}
/* Touch on the money confirm panel ('Open in app'): navigate to the app's own
   static screen if the pack has one (/payout, /tap-to-pay), else just
   highlight the real button if registered. Never taps a money handler. */
async function openMoneyInApp({ router }, r){
  if (isStaticRoute(r.handler)) { router.push(r.handler); return 'navigated'; }
  const e = registry.getElement(r.element);
  if (e && typeof e.highlight==='function') { await e.highlight(r); return 'highlighted'; }
  throw new MoeHostError('NOT_WIRED','Open that screen by touch first — Moe will not guess which order or booking you mean.');
}
module.exports = { createHost, openMoneyInApp, isStaticRoute, MoeHostError };
