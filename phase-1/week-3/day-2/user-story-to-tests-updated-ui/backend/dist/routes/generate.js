"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRouter = void 0;
const express_1 = __importDefault(require("express"));
const schemas_1 = require("../schemas");
const prompt_1 = require("../prompt");
const categories_1 = require("../categories");
const llmRouter_1 = require("../llm/llmRouter");
exports.generateRouter = express_1.default.Router();
exports.generateRouter.post('/', async (req, res) => {
    const validationResult = schemas_1.GenerateRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
        res.status(400).json({ error: validationResult.error.issues.map(i => i.message).join(', ') });
        return;
    }
    const request = validationResult.data;
    const userPrompt = (0, prompt_1.buildPrompt)(request);
    try {
        const result = await (0, llmRouter_1.generateWithFallback)(prompt_1.SYSTEM_PROMPT, userPrompt, {
            provider: request.provider,
            model: request.model,
            autoSwitch: request.autoSwitch
        });
        const allowed = request.categories?.length ? request.categories : categories_1.ALL_CATEGORIES;
        const normalized = result.response.cases.map(c => ({ ...c, category: (0, prompt_1.normalizeCategory)(c.category, allowed) }));
        const cases = request.testCaseCount ? normalized.slice(0, request.testCaseCount) : normalized;
        res.json({
            ...result.response,
            cases,
            requestedCount: request.testCaseCount,
            requestedCategories: allowed,
            model: result.model,
            provider: result.provider,
            providerName: result.providerName,
            attempts: result.attempts
        });
    }
    catch (err) {
        if (err instanceof llmRouter_1.AllProvidersFailedError) {
            console.error('LLM error:', err.message);
            res.status(err.attempts.length === 0 ? 503 : 502).json({ error: err.message, attempts: err.attempts });
            return;
        }
        console.error('Error in generate route:', err);
        res.status(500).json({ error: 'Internal server error' });
    }
});
//# sourceMappingURL=generate.js.map