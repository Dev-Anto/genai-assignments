"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.configRouter = void 0;
const express_1 = __importDefault(require("express"));
const providers_1 = require("../llm/providers");
const jiraClient_1 = require("../jira/jiraClient");
exports.configRouter = express_1.default.Router();
exports.configRouter.get('/', async (_req, res) => {
    const providers = await Promise.all((0, providers_1.getEnabledProviders)().map(async (p) => {
        const listing = await (0, providers_1.listModels)(p);
        return {
            id: p.id,
            name: p.name,
            defaultModel: listing.defaultModel,
            models: listing.models,
            ...(listing.error ? { error: listing.error } : {})
        };
    }));
    res.json({
        providers,
        autoSwitchDefault: (process.env.LLM_AUTO_SWITCH || 'true').toLowerCase() !== 'false',
        jira: {
            enabled: (0, jiraClient_1.isJiraEnabled)()
        }
    });
});
//# sourceMappingURL=config.js.map