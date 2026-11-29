// Asks Google's Gemini API a question and gets a JSON object back. ai-notes.mjs uses it to write the
// release description. The key comes from GEMINI_API_KEY (a repository secret) and is sent in a header,
// never in the URL, so it cannot end up in a log. Node's built-in fetch is all it needs.

export const GEMINI_API = "https://generativelanguage.googleapis.com/v1beta";
export const DEFAULT_MODEL = "gemini-3.1-flash-lite";
const RETRY_STATUSES = new Set([429, 500, 502, 503, 504]);
const REQUEST_TIMEOUT_MS = 120_000;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** The model to ask: GEMINI_MODEL if it is set (and not empty), else the default. */
export function geminiModel(env = process.env) {
  return env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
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
 * or a dropped connection is tried again after a short wait; a rejected key or request is not.
 */
export async function geminiJson(prompt, { env = process.env, fetchImpl = fetch, wait = sleep, attempts = 3 } = {}) {
  const key = env.GEMINI_API_KEY?.trim();
  if (!key) throw new Error("GEMINI_API_KEY is not set.");
  const url = `${GEMINI_API}/models/${encodeURIComponent(geminiModel(env))}:generateContent`;
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 8192 },
  });

  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (!response.ok) {
        const detail = (await response.text()).replaceAll(key, "***").slice(0, 300);
        throw Object.assign(new Error(`Gemini answered ${response.status}: ${detail}`), { retry: RETRY_STATUSES.has(response.status) });
      }
      return parseAnswer(await response.json());
    } catch (error) {
      lastError = error;
      if (error.retry === false || attempt === attempts) break;
      await wait(attempt * 3000);
    }
  }
  throw lastError;
}
