// Real Expo wiring for audio.js — staged, NOT phone-proven.
// Paytrume is Expo ~56.0.9 (expo-modules-core 56.0.15). expo-audio
// 56.0.11 and expo-file-system 56.0.7 are pinned EXACTLY to the versions
// bundled with expo 56.0.9: the newer expo-file-system 56.0.11 prebuilt
// iOS framework references ExpoModulesCore symbols core 56.0.15 does not
// have, which killed builds 16/17 at launch (DYLD symbol missing). Only
// unpin in a coordinated Expo SDK patch upgrade that moves core too.
// expo-audio is hook-first:
// useAudioRecorder(RecordingPresets
// .HIGH_QUALITY) = .m4a AAC, which Google STT V2 autoDecodingConfig lists
// as M4A_AAC (docs checked 2026-12-15; still unproven with a real clip).
// Legacy file-system entry is used because SDK 56's new File API has no
// simple base64 read/write in the local types. Calls were type-checked
// against the installed SDK 56 types in staging; native behaviour and
// mic format remain unproven until a phone build.
import { useMemo } from 'react';
import { AppState } from 'react-native';
import { AudioModule, RecordingPresets, createAudioPlayer, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createMoeAudio } = require('./audio');

export function useMoeAudio() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  return useMemo(() => createMoeAudio({
    recorder,
    requestPermissions: () => AudioModule.requestRecordingPermissionsAsync(),
    setAudioMode: setAudioModeAsync,
    createPlayer: createAudioPlayer,
    files: {
      readBase64: (uri: string) => FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 }),
      writeReplyBase64: async (b64: string) => {
        const uri = (FileSystem.cacheDirectory || '') + 'moe-reply.mp3';
        await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
        return uri;
      },
      delete: (uri: string) => FileSystem.deleteAsync(uri, { idempotent: true }),
    },
    onAppState: (fn: (s: string) => void) => AppState.addEventListener('change', fn),
  }), [recorder]);
}
