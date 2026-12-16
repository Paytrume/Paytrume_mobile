'use strict';
/* Moe tap-only audio controller (staged 2026-12-15, NOT phone-proven).
   Pure logic with injected native pieces so plain-Node tests use fakes;
   useMoeAudio.ts supplies the real expo-audio / expo-file-system / AppState.
   Rules baked in: recording starts only when recordClip() is called from a
   mic tap (no wake word, no background start), hard 15s cap, a Stop tap
   finishes the clip, Cancel or the app leaving the foreground discards it,
   and the temporary clip/reply file is deleted after read/playback — no
   retention on the phone. The clip goes only to Paytrume's own backend. */
class MoeAudioError extends Error { constructor(code,msg){ super(msg||code); this.code=code; } }

function createMoeAudio({ recorder, requestPermissions, setAudioMode, createPlayer,
    files, onAppState, now = Date.now, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  let active = null;   // { finish(outcome) } while recording
  let player = null; let replyUri = null;

  const cleanupReply = async () => {
    try { if (player && player.pause) player.pause(); } catch {}
    try { if (player && player.release) player.release(); } catch {}
    player = null;
    if (replyUri) { const u = replyUri; replyUri = null; await files.delete(u).catch(() => {}); }
  };

  return {
    async requestMicPermission() {
      const s = await requestPermissions();
      return !!(s && s.granted);
    },
    /** Resolves {audioBase64, seconds}; rejects CANCELLED on cancel/background. */
    async recordClip({ maxSeconds = 15 } = {}) {
      if (active) throw new MoeAudioError('BUSY', 'Moe is already listening.');
      const cap = Math.min(Math.max(Number(maxSeconds) || 15, 1), 15);
      await cleanupReply();
      await setAudioMode({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      const started = now();
      let timer = null; let sub = null;
      const outcome = await new Promise((resolve) => {
        active = { finish: resolve };
        timer = setTimer(() => resolve('timeout'), cap * 1000);
        if (onAppState) sub = onAppState((st) => { if (st !== 'active') resolve('background'); });
      });
      active = null; clearTimer(timer); if (sub && sub.remove) sub.remove();
      let uri = null;
      try { await recorder.stop(); uri = recorder.uri; } catch {}
      await setAudioMode({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
      if (outcome === 'cancel' || outcome === 'background') {
        if (uri) await files.delete(uri).catch(() => {});
        throw new MoeAudioError('CANCELLED', 'Listening stopped. Nothing was sent.');
      }
      if (!uri) throw new MoeAudioError('NO_AUDIO', 'Moe could not record that. You can use touch.');
      try {
        const audioBase64 = await files.readBase64(uri);
        const seconds = Math.min(cap, Math.max(0.1, (now() - started) / 1000));
        return { audioBase64, seconds: Math.round(seconds * 10) / 10 };
      } finally { await files.delete(uri).catch(() => {}); }
    },
    stopRecording() { if (active) active.finish('stop'); },
    async cancelRecording() { if (active) active.finish('cancel'); },
    async playAudio(audioBase64) {
      await cleanupReply();
      replyUri = await files.writeReplyBase64(audioBase64);
      player = createPlayer({ uri: replyUri });
      if (player.addListener) player.addListener('playbackStatusUpdate',
        (s) => { if (s && s.didJustFinish) cleanupReply(); });
      player.play();
    },
    async stopAudio() { if (active) active.finish('cancel'); await cleanupReply(); },
    _recording: () => !!active,
  };
}
module.exports = { createMoeAudio, MoeAudioError };
