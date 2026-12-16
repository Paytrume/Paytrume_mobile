'use strict';
/* Framework-free Moe screen state machine, shared by MOWA web and Paytrume RN.
   It never executes an action itself: the host passes the Phase 2 parse result
   to the Phase 2 executor, whose hard money gate remains the authority. */
const initial = (app='mowa') => ({ app, state: app==='reshi' ? 'disabled' : 'idle',
  transcript:'', reply:'', candidates:[], money:null, error:null, confidence:null });

function reduce(s, ev) {
  if (s.state === 'disabled') return s;                       // Réshi stays off
  switch (ev.type) {
    case 'OPEN': return { ...initial(s.app), state: ev.consentSeen ? 'idle' : 'consent' };
    case 'CONSENT_DONE': return { ...s, state:'idle' };
    case 'MIC_TAP': return s.state==='idle'||s.state==='error'
      ? { ...s, state:'listening', transcript:'', reply:'', error:null, candidates:[], money:null } : s;
    case 'TRANSCRIPT': return { ...s, transcript:String(ev.text||''), confidence:ev.confidence ?? null };
    case 'STOP_LISTENING': return s.state==='listening' ? { ...s, state:'thinking' } : s;
    case 'CANCEL': return { ...initial(s.app), state:'idle' }; // stops mic/TTS in host; queues nothing
    case 'RESULT': {
      const r = ev.result || {};
      if (r.reason === 'ambiguous') return { ...s, state:'ambiguous', candidates:r.candidates||[], reply:r.spokenReply||'' };
      if (r.money && r.action === 'show_confirmation')
        return { ...s, state:'money_confirm', money:{ element:r.element, label:r.label }, reply:r.spokenReply||'' };
      if (!r.ok) return { ...s, state:'error', error:r.reason||'no_match', reply:r.spokenReply||'I did not understand that.' };
      return { ...s, state:'speaking', reply:r.spokenReply||'' };
    }
    case 'CHOOSE_CANDIDATE': return s.state==='ambiguous' && s.candidates.includes(ev.id)
      ? { ...s, state:'thinking', candidates:[], chosen:ev.id } : s;
    case 'SPEECH_DONE': return s.state==='speaking' ? { ...s, state:'idle' } : s;
    case 'ERROR': return { ...s, state:'error', error:ev.code||'error',
      reply: ev.message || 'Moe needs a connection. You can keep using touch.' };
    case 'PERMISSION_DENIED': return { ...s, state:'error', error:'mic_permission_denied',
      reply:'The microphone is off for this app. You can turn it on in phone Settings, or keep using touch.' };
    default: return s;
  }
}
/* Money screen has NO voice confirm: only these touch controls, and the actual
   payment/withdrawal/release happens in the app's own screen + security check. */
const MONEY_SCREEN = Object.freeze({ voiceConfirm:false, controls:['Open in app','Cancel'],
  note:'Moe will not move money. Check the amount in the app and tap there, with the normal security check.' });
module.exports = { initial, reduce, MONEY_SCREEN };
