"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ZephyrClient = exports.ZephyrError = void 0;
exports.isZephyrEnabled = isZephyrEnabled;
const REGIONAL_BASE_URLS = [
    'https://api.zephyrscale.smartbear.com/v2',
    'https://eu.api.zephyrscale.smartbear.com/v2',
    'https://au.api.zephyrscale.smartbear.com/v2',
    'https://de.api.zephyrscale.smartbear.com/v2'
];
class ZephyrError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}
exports.ZephyrError = ZephyrError;
function isZephyrEnabled() {
    return !!process.env.ZEPHYR_API_KEY?.trim();
}
function getErrorMessage(body, fallback) {
    if (typeof body === 'string' && body)
        return body.slice(0, 300);
    if (typeof body !== 'object' || body === null)
        return fallback;
    const record = body;
    const messages = Array.isArray(record.errorMessages)
        ? record.errorMessages.map(String)
        : [];
    const errors = typeof record.errors === 'object' && record.errors !== null
        ? Object.values(record.errors).map(String)
        : [];
    const detail = [...messages, ...errors].join('; ');
    return detail || (typeof record.message === 'string' ? record.message : fallback);
}
class ZephyrClient {
    configuredBaseUrl;
    baseUrl;
    token;
    constructor() {
        const token = process.env.ZEPHYR_API_KEY?.trim();
        if (!token)
            throw new ZephyrError('ZEPHYR_API_KEY is not configured on the server', 503);
        this.token = token;
        const configuredBaseUrl = process.env.ZEPHYR_API_BASE_URL?.replace(/\/+$/, '');
        if (configuredBaseUrl && !REGIONAL_BASE_URLS.includes(configuredBaseUrl)) {
            throw new ZephyrError('ZEPHYR_API_BASE_URL must be a supported Zephyr Cloud regional URL', 500);
        }
        this.configuredBaseUrl = configuredBaseUrl;
        this.baseUrl = configuredBaseUrl;
    }
    async send(url, body) {
        let response;
        try {
            response = await fetch(url, {
                method: body === undefined ? 'GET' : 'POST',
                headers: {
                    Authorization: `Bearer ${this.token}`,
                    Accept: 'application/json',
                    'Content-Type': 'application/json'
                },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
                signal: AbortSignal.timeout(20_000)
            });
        }
        catch (err) {
            throw new ZephyrError(`Could not reach Zephyr: ${err.message}`, 502);
        }
        const text = await response.text();
        let data;
        if (text) {
            try {
                data = JSON.parse(text);
            }
            catch {
                data = text;
            }
        }
        return { response, data };
    }
    async locateProject(projectKey) {
        const candidates = this.configuredBaseUrl ? [this.configuredBaseUrl] : REGIONAL_BASE_URLS;
        let sawUnauthorized = false;
        let sawNotFound = false;
        for (const baseUrl of candidates) {
            const { response, data } = await this.send(`${baseUrl}/testcases?projectKey=${encodeURIComponent(projectKey)}&maxResults=1`);
            if (response.ok) {
                this.baseUrl = baseUrl;
                return;
            }
            if (this.configuredBaseUrl) {
                throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status);
            }
            if (response.status === 401) {
                sawUnauthorized = true;
                continue;
            }
            if (response.status === 404) {
                sawNotFound = true;
                continue;
            }
            throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status);
        }
        if (sawUnauthorized) {
            throw new ZephyrError('Zephyr rejected ZEPHYR_API_KEY in all supported regions. Confirm that the key is active and the Jira project is accessible.', 401);
        }
        if (sawNotFound) {
            throw new ZephyrError(`Jira project ${projectKey} was not found or is inaccessible in Zephyr`, 404);
        }
        throw new ZephyrError('Could not locate the Jira project in Zephyr', 502);
    }
    async request(path, body) {
        if (!this.baseUrl)
            throw new ZephyrError('Locate the Zephyr project before making API requests', 500);
        const { response, data } = await this.send(`${this.baseUrl}${path}`, body);
        if (!response.ok) {
            throw new ZephyrError(getErrorMessage(data, `Zephyr API error ${response.status}`), response.status);
        }
        return data;
    }
    async createTestCase(input) {
        const response = await this.request('/testcases', input);
        if (typeof response !== 'object' || response === null || !('key' in response) || typeof response.key !== 'string') {
            throw new ZephyrError('Zephyr did not return a test case key after creation', 502);
        }
        return { key: response.key };
    }
    async createTestSteps(testCaseKey, steps) {
        await this.request(`/testcases/${encodeURIComponent(testCaseKey)}/teststeps`, {
            mode: 'OVERWRITE',
            items: steps.map(inline => ({ inline }))
        });
    }
}
exports.ZephyrClient = ZephyrClient;
//# sourceMappingURL=zephyrClient.js.map