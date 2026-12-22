"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.jiraRouter = void 0;
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
const jiraClient_1 = require("../jira/jiraClient");
exports.jiraRouter = express_1.default.Router();
const CredentialsSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email('A valid email is required'),
    baseUrl: zod_1.z.string().trim().min(1, 'Jira URL is required')
});
const StoriesSchema = CredentialsSchema.extend({
    projectKey: zod_1.z.string().trim().min(1, 'Project key is required')
});
exports.jiraRouter.use((_req, res, next) => {
    if (!(0, jiraClient_1.isJiraEnabled)()) {
        res.status(404).json({ error: 'Jira integration is not configured (JIRA_API_KEY missing in .env)' });
        return;
    }
    next();
});
function handleError(res, err) {
    if (err instanceof jiraClient_1.JiraError) {
        res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({ error: err.message });
        return;
    }
    console.error('Jira route error:', err);
    res.status(500).json({ error: 'Unexpected error talking to Jira' });
}
function parse(schema, body, res) {
    const result = schema.safeParse(body);
    if (!result.success) {
        res.status(400).json({ error: result.error.issues.map(i => i.message).join(', ') });
        return undefined;
    }
    return result.data;
}
exports.jiraRouter.post('/connect', async (req, res) => {
    const creds = parse(CredentialsSchema, req.body, res);
    if (!creds)
        return;
    try {
        const client = new jiraClient_1.JiraClient(creds);
        const me = await client.myself();
        res.json({ connected: true, baseUrl: client.url, user: { displayName: me.displayName, email: me.emailAddress } });
    }
    catch (err) {
        handleError(res, err);
    }
});
exports.jiraRouter.post('/projects', async (req, res) => {
    const creds = parse(CredentialsSchema, req.body, res);
    if (!creds)
        return;
    try {
        const projects = await new jiraClient_1.JiraClient(creds).listProjects();
        res.json({ projects });
    }
    catch (err) {
        handleError(res, err);
    }
});
exports.jiraRouter.post('/stories', async (req, res) => {
    const body = parse(StoriesSchema, req.body, res);
    if (!body)
        return;
    try {
        const stories = await new jiraClient_1.JiraClient(body).listStories(body.projectKey);
        res.json({ stories });
    }
    catch (err) {
        handleError(res, err);
    }
});
//# sourceMappingURL=jira.js.map