// Asks Google's Gemini API a question and gets a JSON object back. ai-notes.mjs uses it to write the
// release description. The key comes from GEMINI_API_KEY (a repository secret) and is sent in a header,
// never in the URL, so it cannot end up in a log. Node's built-in fetch is all it needs.
//
// The API is sometimes overloaded for a minute or two (503, 429). A release with many changes makes
// several requests, so one busy moment must not lose the whole description: a busy answer is retried
// with growing waits (and the API's own Retry-After), and when a model stays busy the next model in
// the list is asked instead.

export const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_MODEL = "gemini-3.1-flash-lite";
/** Asked, in this order, when the model before it stays busy or does not exist. GEMINI_FALLBACK_MODELS replaces them. */
export const DEFAULT_FALLBACK_MODELS = ["gemini-2.5-flash"];
/** Requests to one model before the next model is tried. */
export const DEFAULT_ATTEMPTS = 6;
const FIRST_WAIT_MS = 4_000;
const MAX_WAIT_MS = 60_000;
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const REQUEST_TIMEOUT_MS = 120_000;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** The model to ask: GEMINI_MODEL if it is set (and not empty), else the default. */
export function geminiModel(env = process.env) {
  return env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

/**
 * The models to ask, in order: the main one, then the fallbacks. GEMINI_FALLBACK_MODELS is a
 * comma-separated list; empty or unset means the default list, and "none" means no fallback.
 */
export function geminiModels(env = process.env) {
  const setting = env.GEMINI_FALLBACK_MODELS?.trim();
  const fallbacks = !setting ? DEFAULT_FALLBACK_MODELS : setting.toLowerCase() === "none" ? [] : setting.split(",").map((name) => name.trim()).filter(Boolean);
  const main = geminiModel(env);
  return [main, ...fallbacks.filter((name) => name !== main)];
}

/** How long to wait before request number `attempt + 1`: the API's Retry-After if it sent one, else 4s, 8s, 16s... up to a minute. */
export function retryDelay(attempt, retryAfter) {
  const seconds = Number(retryAfter);
  if (retryAfter && Number.isFinite(seconds) && seconds >= 0) return Math.min(MAX_WAIT_MS, Math.round(seconds * 1000));
  return Math.min(MAX_WAIT_MS, FIRST_WAIT_MS * 2 ** (attempt - 1));
}

/** The JSON object inside Gemini's answer. */
export function parseAnswer(result) {
  const candidate = result?.candidates?.[0];
  if (!candidate) throw new Error(`Gemini returned no answer (${JSON.stringify(result?.promptFeedback ?? {})}).`);
  const text = (candidate.content?.parts ?? []).map((part) => part.text ?? "").join("").trim();
  if (!text) throw new Error(`Gemini returned an empty answer (finish reason: ${candidate.finishReason ?? "unknown"}).`);
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Gemini did not return valid JSON: ${text.slice(0, 200)}`);
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Gemini's answer must be a JSON object.");
  return data;
}

/**
 * Sends the prompt and returns the JSON object Gemini answers with. A busy API (429, 5xx), a timeout
 * or a dropped connection is tried again after a growing wait, up to `attempts` times per model; a
 * model that stays busy (or is not found) hands over to the next one (geminiModels). A rejected key
 * or request is not tried again.
 */
export async function geminiJson(prompt, { env = process.env, fetchImpl = fetch, wait = sleep, attempts = DEFAULT_ATTEMPTS } = {}) {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set.");
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 8192 },
  });

  let lastError;
  for (const [position, model] of geminiModels(env).entries()) {
    const url = `${GEMINI_API}/models/${encodeURIComponent(model)}:generateContent`;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      let retryAfter;
      try {
        const response = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": key },
          body,
          signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        if (!response.ok) {
          const detail = (await response.text()).replaceAll(key, "***").slice(0, 300);
          retryAfter = response.headers?.get?.("retry-after");
          throw Object.assign(new Error(`Gemini answered ${response.status}: ${detail}`), { retry: RETRY_STATUSES.has(response.status), status: response.status });
        }
        return parseAnswer(await response.json());
      } catch (error) {
        // A fallback that does not exist must not hide why the main model failed.
        if (!(position > 0 && error.status === 404)) lastError = error;
        if (error.retry === false) {
          if (error.status === 404) break;
          throw error;
        }
        if (attempt < attempts) await wait(retryDelay(attempt, retryAfter));
      }
    }
  }
  throw lastError;
}
