'use strict';
/* Moe consent. Learning OFF by default; using the mic is NOT learning consent. */
const DEFAULTS = Object.freeze({ consentSeen:false, learning:false, learningConsent:false,
  recordAudio:false, audioRetention:false });
const COPY = Object.freeze({
  title: 'Meet Moe',
  intro: 'Moe can help you move around this app by voice. Tap the microphone, say a screen or button name, and Moe will open it or show you where it is. Moe never moves money by voice.',
  collected: ['Your words are turned into text so Moe can understand the command.',
    'A short record that a voice command happened (app, screen action, time), without your words, for safety and fixing faults.'],
  notCollected: ['No voice recordings are kept by default.',
    'No card or bank numbers, PINs, passwords, pickup codes or ID documents.',
    'Nothing from your other apps, and nothing about other people.'],
  learning: 'Learning is off. If you turn it on, Moe may remember things like places you use often and words that worked, in this app only, to make suggestions. You can turn it off and delete it at any time in Settings.',
  buttons: { useWithoutLearning:'Use Moe without learning', turnOnLearning:'Turn on learning',
    notNow:'Not now', revoke:'Turn off learning', deleteData:'Delete my Moe data' },
});
function applyChoice(current, choice) {
  const c = { ...DEFAULTS, ...(current||{}) };
  if (choice === 'use_without_learning') return { ...c, consentSeen:true, learning:false, learningConsent:false };
  if (choice === 'turn_on_learning') return { ...c, consentSeen:true, learning:true, learningConsent:true };
  if (choice === 'revoke') return { ...c, learning:false, learningConsent:false };
  if (choice === 'delete') return { ...DEFAULTS, consentSeen:true }; // host must also delete server rows
  if (choice === 'not_now') return c;
  return c;
}
/* Transcript may be stored only when BOTH flags are true (mirrors Phase 2 audit). */
const mayStoreTranscript = c => !!(c && c.learning === true && c.learningConsent === true);
module.exports = { DEFAULTS, COPY, applyChoice, mayStoreTranscript };
