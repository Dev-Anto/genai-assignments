export const TRANSLATION_ENDPOINT = "https://api.mymemory.translated.net/get";
export const MAX_TRANSLATION_BYTES = 500;

export const TRANSLATION_LANGUAGES = [
  { code: "ar", name: "Arabic" },
  { code: "bn", name: "Bengali" },
  { code: "bg", name: "Bulgarian" },
  { code: "zh-CN", name: "Chinese (Simplified)" },
  { code: "zh-TW", name: "Chinese (Traditional)" },
  { code: "hr", name: "Croatian" },
  { code: "cs", name: "Czech" },
  { code: "da", name: "Danish" },
  { code: "nl", name: "Dutch" },
  { code: "en", name: "English" },
  { code: "fi", name: "Finnish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "el", name: "Greek" },
  { code: "he", name: "Hebrew" },
  { code: "hi", name: "Hindi" },
  { code: "hu", name: "Hungarian" },
  { code: "id", name: "Indonesian" },
  { code: "it", name: "Italian" },
  { code: "ja", name: "Japanese" },
  { code: "ko", name: "Korean" },
  { code: "ms", name: "Malay" },
  { code: "no", name: "Norwegian" },
  { code: "fa", name: "Persian" },
  { code: "pl", name: "Polish" },
  { code: "pt", name: "Portuguese" },
  { code: "ro", name: "Romanian" },
  { code: "ru", name: "Russian" },
  { code: "sr", name: "Serbian" },
  { code: "sk", name: "Slovak" },
  { code: "es", name: "Spanish" },
  { code: "sv", name: "Swedish" },
  { code: "th", name: "Thai" },
  { code: "tr", name: "Turkish" },
  { code: "uk", name: "Ukrainian" },
  { code: "ur", name: "Urdu" },
  { code: "vi", name: "Vietnamese" }
];

const LANGUAGE_CODES = new Set(TRANSLATION_LANGUAGES.map((language) => language.code));

export async function loadTranslationLanguages({ signal } = {}) {
  if (signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
  return TRANSLATION_LANGUAGES;
}

function providerError(status) {
  if (status === 401 || status === 403) {
    return `MyMemory denied this request (HTTP ${status}). Try again later.`;
  }
  if (status === 429) {
    return "MyMemory rate limit reached. Wait before trying again.";
  }
  return `MyMemory returned HTTP ${status}. Try again later.`;
}

async function readJsonResponse(response) {
  if (!response.ok) {
    throw new Error(providerError(response.status));
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("MyMemory returned an unreadable response.");
  }
  const responseStatus = Number(payload?.responseStatus);
  if (responseStatus !== 200 || payload?.quotaFinished === true) {
    if (payload?.quotaFinished === true) {
      throw new Error("MyMemory's free daily translation quota has been reached. Try again tomorrow.");
    }
    if (responseStatus === 429) {
      throw new Error("MyMemory rate limit reached. Wait before trying again.");
    }
    const detail = typeof payload?.responseDetails === "string" && payload.responseDetails.trim()
      ? payload.responseDetails.trim()
      : `MyMemory reported an error (status ${responseStatus || "unknown"}).`;
    throw new Error(detail);
  }
  return payload;
}

export async function translateText(text, sourceLanguage, targetLanguage, {
  signal,
  fetchImpl = fetch
} = {}) {
  const query = text.trim();
  if (!query) {
    throw new Error("Enter text to translate.");
  }
  if (/[\r\n]/.test(query)) {
    throw new Error("Translate one paragraph at a time.");
  }
  if (new TextEncoder().encode(query).length > MAX_TRANSLATION_BYTES) {
    throw new Error(`Text exceeds MyMemory's ${MAX_TRANSLATION_BYTES}-byte per-request limit.`);
  }
  if ((sourceLanguage !== "auto" && !LANGUAGE_CODES.has(sourceLanguage))
    || !LANGUAGE_CODES.has(targetLanguage)) {
    throw new Error("Choose a supported source and target language.");
  }
  if (sourceLanguage === targetLanguage) {
    return { translatedText: query, detectedLanguage: sourceLanguage };
  }

  const url = new URL(TRANSLATION_ENDPOINT);
  url.searchParams.set("q", query);
  url.searchParams.set(
    "langpair",
    `${sourceLanguage === "auto" ? "autodetect" : sourceLanguage}|${targetLanguage}`
  );
  const response = await fetchImpl(url.toString(), {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal
  });
  const payload = await readJsonResponse(response);
  const translatedText = payload?.responseData?.translatedText;
  if (typeof translatedText !== "string" || !translatedText.trim()) {
    throw new Error("MyMemory did not return a translation.");
  }

  return {
    translatedText,
    detectedLanguage: typeof payload.responseData.detectedLanguage === "string"
      ? payload.responseData.detectedLanguage
      : sourceLanguage
  };
}
