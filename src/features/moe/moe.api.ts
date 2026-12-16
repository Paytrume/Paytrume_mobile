// Moe backend calls — Paytrume's own authenticated API only (the axios
// instance carries the signed-in user's Authorization header). No provider
// key, voice id or provider URL ever ships in the app. Raw audio goes up as
// one short clip and is not retained by the server; replies come back as
// base64 audio. Everything fails closed when the backend flag/env is off.
import { api } from '../../services/api';

export interface MoeTranscript { text: string; confidence: number | null; audioRetained: false }

export async function moeTranscribe(audioBase64: string, seconds: number): Promise<MoeTranscript> {
  const r = await api.post('/moe/transcribe', { audioBase64, seconds });
  return r.data.data;
}
export async function moeSpeak(text: string): Promise<{ audioBase64: string }> {
  const r = await api.post('/moe/speak', { text });
  return r.data.data;
}
/** Redacted audit: action metadata only. Transcript is never sent in the test build. */
export async function moeAudit(entry: { intent: string; action: string }): Promise<void> {
  await api.post('/moe/audit', { intent: entry.intent, action: entry.action });
}
export async function moeDeleteMyData(): Promise<void> { await api.delete('/moe/my-data'); }

/** Own multi-capabilities from the authenticated backend (buyer always;
 *  seller only an approved own store; provider only a verified own profile).
 *  The app must never derive or widen these locally. */
export async function moeCapabilities(): Promise<{ accountVerified: boolean; storeStatus: string;
    providerVerification: string; providerIsLive: boolean; capabilities: string[] }> {
  const r = await api.get('/moe/capabilities');
  return r.data.data;
}
