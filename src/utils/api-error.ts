import { isAxiosError } from 'axios';

/**
 * Every error the app shows must carry its human-readable reason
 * (Anthony, 2026-12-25): the server's own message when it sends one,
 * otherwise a plain-language reason — never a raw status code and
 * never axios's "Request failed with status code …" text.
 *
 * Two layers use this module:
 * - The shared axios instance (services/api.ts) rewrites every failed
 *   request's error.message through getApiErrorMessage, so the many
 *   existing `error instanceof Error ? error.message : …` surfaces all
 *   show the reason with no per-screen change.
 * - Screens/hooks that build their own message call getApiErrorMessage
 *   directly with a plain-language fallback for their action.
 */

const NETWORK_MESSAGE = 'Unable to connect to the server. Please check your internet connection and try again.';
const TIMEOUT_MESSAGE = 'The request took too long. Please check your connection and try again.';
export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

/** Plain-language reason per status, used only when the server sent no message of its own. */
const statusFallback = (status?: number): string => {
  switch (status) {
    case 400:
      return 'The server could not complete that request. Please check what you entered and try again.';
    case 401:
      return 'Your session has expired. Please sign in again.';
    case 403:
      return 'You are not allowed to do that yet.';
    case 404:
      return 'That could not be found. It may have been removed.';
    case 409:
      return 'That conflicts with something already on your account. Please review it and try again.';
    case 422:
      return 'Some of the details entered were not accepted. Please check them and try again.';
    case 429:
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return status !== undefined && status >= 500 ? 'The server is having trouble right now. Please try again shortly.' : GENERIC_ERROR_MESSAGE;
  }
};

/** The server's own reason from a response body, in the shapes this backend (and Cloudinary) use. */
const serverMessage = (data: unknown): string => {
  if (!data || typeof data !== 'object') return '';
  const body = data as { message?: unknown; error?: unknown };
  if (typeof body.message === 'string' && body.message.trim()) return body.message.trim();
  if (typeof body.error === 'string' && body.error.trim()) return body.error.trim();
  if (body.error && typeof body.error === 'object') {
    const nested = (body.error as { message?: unknown }).message;
    if (typeof nested === 'string' && nested.trim()) return nested.trim();
  }
  return '';
};

export const getApiErrorMessage = (error: unknown, fallback: string = GENERIC_ERROR_MESSAGE): string => {
  if (isAxiosError(error)) {
    const fromServer = serverMessage(error.response?.data);
    if (fromServer) return fromServer;
    if (!error.response) {
      return error.code === 'ECONNABORTED' ? TIMEOUT_MESSAGE : NETWORK_MESSAGE;
    }
    return statusFallback(error.response.status);
  }
  if (error instanceof Error) {
    // A raw axios-style string must never reach the user, even if it
    // was wrapped in a plain Error somewhere along the way.
    if (/request failed with status code/i.test(error.message) || error.message === 'Network Error') return fallback;
    return error.message || fallback;
  }
  return fallback;
};

/**
 * Rewrites an axios error's message in place with its human-readable
 * reason. Only the message string changes — `response`, `status` and
 * `code` stay intact, so existing checks (the MFA challenge on login,
 * the 401 session wipe, timeout detection) keep working exactly as
 * before, while every surface that displays error.message now shows
 * the reason.
 */
export const humanizeApiError = (error: unknown): void => {
  if (isAxiosError(error)) {
    error.message = getApiErrorMessage(error);
  }
};
