import { requestTimeout } from './generationBudget';

/**
 * Resilient JSON POST helper that guards against transient HTML responses
 * (e.g. proxy 502/504 pages or dev-server reload fallbacks returning "<!doctype html>")
 * by retrying automatically once and surfacing clean human-readable errors.
 */
export async function postJsonWithRetry<T>(
  url: string,
  payload: unknown,
  maxAttempts = 2,
  signal?: AbortSignal
): Promise<T> {
  let lastErrorMessage = 'Request failed. Please try again.';

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(requestTimeout(url))]) : AbortSignal.timeout(requestTimeout(url)),
      });

      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const trimmed = rawText.trim();
      const looksLikeHtml =
        trimmed.startsWith('<!doctype') ||
        trimmed.startsWith('<!DOCTYPE') ||
        trimmed.startsWith('<html') ||
        trimmed.startsWith('<HTML') ||
        trimmed.startsWith('<');

      let parsed: any = null;
      if (trimmed && !looksLikeHtml) {
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          parsed = null;
        }
      }

      const isTransientStatus = res.status === 502 || res.status === 503 || res.status === 504;
      const isUnexpectedHtml = looksLikeHtml || (!contentType.includes('application/json') && parsed === null);

      if (res.ok && parsed !== null) {
        return parsed as T;
      }

      if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
        lastErrorMessage = parsed.error.trim();
      } else if (isUnexpectedHtml || isTransientStatus) {
        lastErrorMessage =
          'The server was momentarily busy or reloading. Please try again in a second.';
      } else {
        lastErrorMessage = `Request failed (HTTP ${res.status}). Please try again.`;
      }

      const shouldRetry =
        attempt < maxAttempts && (isUnexpectedHtml || isTransientStatus) &&
        !['MISSING_API_KEY', 'PROVIDER_CONFIG', 'PROVIDER_AUTH', 'PROVIDER_BILLING', 'PROVIDER_QUOTA', 'MODEL_UNAVAILABLE', 'INVALID_GENERATION', 'PROVIDER_REQUEST', 'PROVIDER_TIMEOUT'].includes(parsed?.code);
      if (shouldRetry) {
        await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
        continue;
      }

      throw new Error(lastErrorMessage);
    } catch (err: any) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') throw new Error('This request took too long. Your previous work is safe. Please try again.');
      const isNetworkError =
        err instanceof TypeError ||
        String(err?.message || '').toLowerCase().includes('failed to fetch') ||
        String(err?.message || '').toLowerCase().includes('network');

      if (isNetworkError && attempt < maxAttempts) {
        lastErrorMessage = 'Connection interrupted while generating. Please try again.';
        await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
        continue;
      }

      const msg = String(err?.message || lastErrorMessage);
      if (msg.includes('Unexpected token') && msg.includes('<')) {
        throw new Error(
          'The server was momentarily reloading while processing your request. Please try again.'
        );
      }
      throw err instanceof Error ? err : new Error(lastErrorMessage);
    }
  }

  throw new Error(lastErrorMessage);
}
