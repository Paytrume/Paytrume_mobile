'use strict';
/* Moe (Paytrume) — staged test build, OFF by default.
   Expo only exposes EXPO_PUBLIC_* to the app bundle, so the mobile form of
   VOICE_ASSISTANT_ENABLED is EXPO_PUBLIC_VOICE_ASSISTANT_ENABLED and it must
   be the exact string 'true' (test build only). The backend uses the plain
   VOICE_ASSISTANT_ENABLED name. No provider key or voice id is ever here:
   speech is server-side only. Voice: Chima - Nigerian Documentary Narrator
   (Anthony, 2026-12-15; ID verified, server env only, never in the app); mic-button only, no wake
   word; learning OFF by default; raw audio never retained. */
const MOE_ENABLED = typeof process !== 'undefined' && !!process.env &&
  process.env.EXPO_PUBLIC_VOICE_ASSISTANT_ENABLED === 'true';
const MOE = Object.freeze({ assistantName:'Moe', voice:'Chima - Nigerian Documentary Narrator', trigger:'mic-button',
  wakeWord:false, learning:false, learningConsent:false, recordAudio:false,
  enabled:MOE_ENABLED, confidenceFloor:0.6, maxUtteranceSeconds:15,
  speechRoute:'google-stt-v2+elevenlabs-flash-v2-5 (server-side)' });
module.exports = { MOE, MOE_ENABLED };
