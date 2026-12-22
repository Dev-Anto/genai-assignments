"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getEnabledProviders = getEnabledProviders;
exports.listModels = listModels;
const PROVIDER_DEFS = [
    {
        id: 'groq',
        name: 'Groq',
        envPrefix: 'GROQ',
        defaultBaseUrl: 'https://api.groq.com/openai/v1',
        supportsJsonMode: true,
        excludeModelPatterns: [/whisper/i, /tts/i, /guard/i, /orpheus/i, /playai/i, /distil/i, /embed/i]
    },
    {
        id: 'inception',
        name: 'Inception Labs',
        envPrefix: 'INCEPTION',
        defaultBaseUrl: 'https://api.inceptionlabs.ai/v1',
        supportsJsonMode: false,
        excludeModelPatterns: [/embed/i]
    }
];
function readEnv(prefix, suffix) {
    const candidates = [`${prefix}_${suffix}`, `${prefix.toLowerCase()}_${suffix}`];
    for (const name of candidates) {
        const value = process.env[name];
        if (value && value.trim())
            return value.trim();
    }
    return undefined;
}
function getEnabledProviders() {
    const order = (process.env.LLM_PROVIDER_ORDER || '')
        .split(',')
        .map(s => s.trim().toLowerCase())
        .filter(Boolean);
    const enabled = PROVIDER_DEFS.flatMap(def => {
        const apiKey = readEnv(def.envPrefix, 'API_KEY');
        if (!apiKey)
            return [];
        return [{
                ...def,
                apiKey,
                baseUrl: (readEnv(def.envPrefix, 'API_BASE') || def.defaultBaseUrl).replace(/\/+$/, ''),
                preferredModel: readEnv(def.envPrefix, 'MODEL')
            }];
    });
    if (order.length === 0)
        return enabled;
    const rank = (p) => {
        const i = order.indexOf(p.id);
        return i === -1 ? Number.MAX_SAFE_INTEGER : i;
    };
    return [...enabled].sort((a, b) => rank(a) - rank(b));
}
const SUCCESS_TTL_MS = 10 * 60 * 1000;
const FAILURE_TTL_MS = 30 * 1000;
const modelCache = new Map();
async function listModels(provider) {
    const cacheKey = `${provider.id}|${provider.baseUrl}|${provider.apiKey.slice(-6)}`;
    const cached = modelCache.get(cacheKey);
    if (cached && cached.expires > Date.now())
        return cached.listing;
    let models = [];
    let error;
    try {
        const res = await fetch(`${provider.baseUrl}/models`, {
            headers: { Authorization: `Bearer ${provider.apiKey}` },
            signal: AbortSignal.timeout(10_000)
        });
        if (res.ok) {
            const data = await res.json();
            models = (data.data || [])
                .filter(m => m && typeof m.id === 'string' && m.active !== false)
                .map(m => m.id)
                .filter(id => !(provider.excludeModelPatterns || []).some(rx => rx.test(id)))
                .sort((a, b) => a.localeCompare(b));
            if (models.length === 0)
                error = 'provider returned no chat models';
        }
        else {
            error = res.status === 401 || res.status === 403
                ? `API key rejected (${res.status})`
                : `could not list models (HTTP ${res.status})`;
        }
    }
    catch (err) {
        error = `could not reach provider: ${err.message}`;
    }
    if (error)
        console.warn(`[${provider.name}] ${error}`);
    const preferred = provider.preferredModel;
    let defaultModel = '';
    if (preferred && models.includes(preferred)) {
        defaultModel = preferred;
    }
    else if (models.length > 0) {
        if (preferred)
            console.warn(`[${provider.name}] model "${preferred}" from .env is not available; using "${models[0]}"`);
        defaultModel = models[0];
    }
    const listing = {
        models: defaultModel ? [defaultModel, ...models.filter(m => m !== defaultModel)] : models,
        defaultModel,
        ...(error ? { error } : {})
    };
    modelCache.set(cacheKey, { listing, expires: Date.now() + (error ? FAILURE_TTL_MS : SUCCESS_TTL_MS) });
    return listing;
}
//# sourceMappingURL=providers.js.map