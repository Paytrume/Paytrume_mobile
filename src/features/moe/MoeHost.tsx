// Moe host component (Paytrume) — approved staging, OFF by default.
// Renders NOTHING unless EXPO_PUBLIC_VOICE_ASSISTANT_ENABLED is exactly
// 'true' AND the authenticated backend returns a valid capability set
// (multi-capability: buyer always, seller only an approved own store,
// provider only a verified own profile). Unknown/missing/401/network =
// hidden fail-closed; capabilities are re-read on mount, never derived in
// the app. Audio is staged but not installed or phone-proven.
import React, { useEffect, useReducer, useRef, useState } from 'react';
import { View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { MoePanel } from './MoeScreens';
import { moeTranscribe, moeSpeak, moeAudit, moeDeleteMyData, moeCapabilities } from './moe.api';
import { useMoeAudio } from './useMoeAudio';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MOE } = require('./config');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const core = require('./core');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const consentLib = require('./consent');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const sm = require('./state-machine');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createHost, openMoneyInApp } = require('./host');
const pack = require('./pack.json');

const CONSENT_KEY = 'paytrume.moe_consent';

export function MoeHost() {
  // Fail closed BEFORE any network or native audio hook runs.
  if (!MOE.enabled) return null;
  return <MoeCapabilityGate />;
}

function MoeCapabilityGate() {
  const [capabilities, setCapabilities] = useState<string[] | null>(null);
  useEffect(() => { let live = true;
    moeCapabilities()
      .then((d) => { if (live) setCapabilities(core.normalizeCapabilities(d?.capabilities)); })
      .catch(() => { if (live) setCapabilities(null); });
    return () => { live = false; }; }, []);
  if (!capabilities) return null; // unknown/missing = hidden, touch unchanged
  return <MoeHostInner capabilities={capabilities} />;
}

function MoeHostInner({ capabilities }: { capabilities: string[] }) {
  const audio = useMoeAudio();
  const router = useRouter();
  const [s, dispatch] = useReducer(sm.reduce, undefined, () => sm.initial('paytrume'));
  const [consent, setConsent] = useState<any>(consentLib.DEFAULTS);
  const [open, setOpen] = useState(false);
  const moneyResult = useRef<any>(null);

  useEffect(() => { AsyncStorage.getItem(CONSENT_KEY)
    .then((v) => { if (v) setConsent({ ...consentLib.DEFAULTS, ...JSON.parse(v) }); })
    .catch(() => {}); }, []);


  const saveConsent = async (choice: string) => {
    if (choice === 'delete') await moeDeleteMyData().catch(() => {});
    const next = consentLib.applyChoice(consent, choice);
    setConsent(next);
    await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(next)).catch(() => {});
    dispatch({ type: choice === 'not_now' ? 'CANCEL' : 'CONSENT_DONE' });
    if (choice === 'not_now') setOpen(false);
  };

  const fail = (e: any) => dispatch({ type: 'ERROR', code: e?.code || 'error',
    message: e?.response?.data?.message || e?.message || 'Moe needs a connection. You can keep using touch.' });

  const onMic = async () => {
    if (!open) { setOpen(true); dispatch({ type: 'OPEN', consentSeen: consent.consentSeen }); if (!consent.consentSeen) return; }
    dispatch({ type: 'MIC_TAP' });
    try {
      const perm = await audio.requestMicPermission();
      if (!perm) { dispatch({ type: 'PERMISSION_DENIED' }); return; }
      const clip = await audio.recordClip({ maxSeconds: MOE.maxUtteranceSeconds });
      dispatch({ type: 'STOP_LISTENING' });
      const t = await moeTranscribe(clip.audioBase64, clip.seconds);
      dispatch({ type: 'TRANSCRIPT', text: t.text, confidence: t.confidence });
      if (t.confidence !== null && t.confidence < MOE.confidenceFloor) {
        dispatch({ type: 'ERROR', code: 'low_confidence', message: 'I did not hear that clearly. Please say it again, or use touch.' }); return;
      }
      const cfg = { ...MOE, learning: consent.learning, learningConsent: consent.learningConsent };
      const result = core.parse(pack, capabilities, t.text, cfg);
      const host = createHost({ router,
        onShowConfirmation: (r: any) => { moneyResult.current = r; },
        audit: (a: any) => moeAudit(a).catch(() => {}) });
      dispatch({ type: 'RESULT', result });
      if (result.ok) await core.execute(result, host, cfg); // hard money gate lives in core
      if (result.spokenReply) { const sp = await moeSpeak(result.spokenReply).catch(() => null);
        if (sp) await audio.playAudio(sp.audioBase64).catch(() => {}); }
      dispatch({ type: 'SPEECH_DONE' });
    } catch (e: any) { if (e?.code === 'CANCELLED') { dispatch({ type: 'CANCEL' }); setOpen(false); } else fail(e); }
  };

  return (
    <View style={{ position: 'absolute', right: 16, bottom: 96, maxWidth: 340 }}>
      <MoePanel state={open ? s.state : 'idle'} transcript={s.transcript} reply={s.reply}
        moneyLabel={s.money?.label} consentCopy={consentLib.COPY} learning={consent.learning}
        candidates={(s.candidates || []).map((id: string) => pack.elements.find((e: any) => e.id === id)).filter(Boolean)}
        onMic={onMic} onStop={() => audio.stopRecording()} onConsent={saveConsent}
        onChoose={() => dispatch({ type: 'ERROR', code: 'not_wired', message: 'Please say the full button name.' })}
        onOpenMoneyInApp={async () => { try { await openMoneyInApp({ router }, moneyResult.current); setOpen(false); } catch (e) { fail(e); } }}
        onDeleteData={() => saveConsent('delete')}
        onCancel={async () => { await audio.stopAudio(); dispatch({ type: 'CANCEL' }); setOpen(false); }} />
    </View>
  );
}
