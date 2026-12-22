"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JiraClient = exports.JiraError = void 0;
exports.getJiraToken = getJiraToken;
exports.isJiraEnabled = isJiraEnabled;
exports.normalizeBaseUrl = normalizeBaseUrl;
exports.toPlainText = toPlainText;
exports.splitAcceptanceCriteria = splitAcceptanceCriteria;
class JiraError extends Error {
    status;
    constructor(message, status) {
        super(message);
        this.status = status;
    }
}
exports.JiraError = JiraError;
function getJiraToken() {
    const token = process.env.JIRA_API_KEY || process.env.JIRA_API_TOKEN || process.env.jira_API_KEY;
    return token && token.trim() ? token.trim() : undefined;
}
function isJiraEnabled() {
    return !!getJiraToken();
}
function normalizeBaseUrl(input) {
    let raw = input.trim();
    if (!/^https?:\/\//i.test(raw))
        raw = `https://${raw}`;
    let url;
    try {
        url = new URL(raw);
    }
    catch {
        throw new JiraError('Invalid Jira URL', 400);
    }
    if (url.hostname.endsWith('.atlassian.net'))
        return url.origin;
    const path = url.pathname.replace(/\/(browse|projects|secure|jira\/software|rest)\b.*$/i, '').replace(/\/+$/, '');
    return `${url.origin}${path}`;
}
class JiraClient {
    baseUrl;
    authHeader;
    constructor(creds) {
        const token = getJiraToken();
        if (!token)
            throw new JiraError('JIRA_API_KEY is not configured on the server', 503);
        if (!creds.email?.trim())
            throw new JiraError('Email is required', 400);
        this.baseUrl = normalizeBaseUrl(creds.baseUrl);
        this.authHeader = 'Basic ' + Buffer.from(`${creds.email.trim()}:${token}`).toString('base64');
    }
    get url() {
        return this.baseUrl;
    }
    async request(path, init = {}) {
        let res;
        try {
            res = await fetch(`${this.baseUrl}${path}`, {
                ...init,
                headers: {
                    Authorization: this.authHeader,
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    ...(init.headers || {})
                },
                signal: AbortSignal.timeout(20_000)
            });
        }
        catch (err) {
            throw new JiraError(`Could not reach Jira at ${this.baseUrl}: ${err.message}`, 502);
        }
        if (!res.ok) {
            const text = await res.text().catch(() => '');
            let detail = '';
            try {
                const j = JSON.parse(text);
                detail = [...(j.errorMessages || []), ...Object.values(j.errors || {})].join('; ');
            }
            catch {
                detail = text.slice(0, 200);
            }
            if (res.status === 401)
                throw new JiraError('Jira rejected the credentials. Check the email and JIRA_API_KEY.', 401);
            if (res.status === 403)
                throw new JiraError('Your Jira account does not have permission for this action.', 403);
            if (res.status === 404)
                throw new JiraError(detail || `Not found on ${this.baseUrl}. Check the Jira URL.`, 404);
            throw new JiraError(detail || `Jira error ${res.status}`, res.status);
        }
        return res.json();
    }
    async myself() {
        try {
            return await this.request('/rest/api/3/myself');
        }
        catch (err) {
            if (err instanceof JiraError && err.status === 404)
                return this.request('/rest/api/2/myself');
            throw err;
        }
    }
    async listProjects() {
        const projects = [];
        let startAt = 0;
        try {
            for (let page = 0; page < 20; page++) {
                const data = await this.request(`/rest/api/3/project/search?startAt=${startAt}&maxResults=50&orderBy=name`);
                for (const p of data.values || [])
                    projects.push({ id: p.id, key: p.key, name: p.name });
                if (data.isLast || !data.values?.length)
                    break;
                startAt += data.values.length;
            }
            return projects;
        }
        catch (err) {
            if (!(err instanceof JiraError) || err.status !== 404)
                throw err;
            const list = await this.request('/rest/api/2/project');
            return list
                .map(p => ({ id: p.id, key: p.key, name: p.name }))
                .sort((a, b) => a.name.localeCompare(b.name));
        }
    }
    static acFieldCache = new Map();
    async acceptanceCriteriaFields() {
        const fromEnv = process.env.JIRA_ACCEPTANCE_CRITERIA_FIELD;
        if (fromEnv)
            return fromEnv.split(',').map(s => s.trim()).filter(Boolean);
        const cached = JiraClient.acFieldCache.get(this.baseUrl);
        if (cached)
            return cached;
        let ids = [];
        try {
            const fields = await this.request('/rest/api/3/field');
            ids = fields.filter(f => /acceptance\s*criteria/i.test(f.name)).map(f => f.id);
        }
        catch (err) {
            console.warn('Could not look up Jira fields:', err.message);
        }
        JiraClient.acFieldCache.set(this.baseUrl, ids);
        return ids;
    }
    async listStories(projectKey) {
        if (!/^[A-Za-z0-9_]+$/.test(projectKey))
            throw new JiraError('Invalid project key', 400);
        const acFields = await this.acceptanceCriteriaFields();
        const fields = ['summary', 'description', 'status', 'issuetype', 'priority', 'labels', ...acFields];
        const types = (process.env.JIRA_ISSUE_TYPES || 'Story')
            .split(',').map(t => `"${t.trim().replace(/"/g, '')}"`).filter(t => t !== '""').join(', ');
        const typedJql = `project = "${projectKey}" AND issuetype in (${types}) ORDER BY updated DESC`;
        const anyJql = `project = "${projectKey}" AND issuetype not in subTaskIssueTypes() AND issuetype != Epic ORDER BY updated DESC`;
        let issues;
        try {
            issues = await this.search(typedJql, fields);
        }
        catch (err) {
            if (err instanceof JiraError && err.status === 400) {
                issues = await this.search(anyJql, fields);
            }
            else {
                throw err;
            }
        }
        return issues.map(issue => this.toStory(issue, acFields));
    }
    async search(jql, fields) {
        const max = Number(process.env.JIRA_MAX_STORIES) || 300;
        const issues = [];
        try {
            let nextPageToken;
            do {
                const data = await this.request('/rest/api/3/search/jql', {
                    method: 'POST',
                    body: JSON.stringify({ jql, fields, maxResults: 100, ...(nextPageToken ? { nextPageToken } : {}) })
                });
                issues.push(...(data.issues || []));
                nextPageToken = data.nextPageToken;
            } while (nextPageToken && issues.length < max);
            return issues.slice(0, max);
        }
        catch (err) {
            if (!(err instanceof JiraError) || (err.status !== 404 && err.status !== 405))
                throw err;
        }
        let startAt = 0;
        while (issues.length < max) {
            const data = await this.request('/rest/api/2/search', {
                method: 'POST',
                body: JSON.stringify({ jql, fields, startAt, maxResults: 100 })
            });
            issues.push(...(data.issues || []));
            if (!data.issues?.length || issues.length >= data.total)
                break;
            startAt += data.issues.length;
        }
        return issues.slice(0, max);
    }
    toStory(issue, acFields) {
        const f = issue.fields || {};
        let description = toPlainText(f.description);
        let acceptanceCriteria = acFields.map(id => toPlainText(f[id])).filter(Boolean).join('\n').trim();
        if (!acceptanceCriteria) {
            const split = splitAcceptanceCriteria(description);
            description = split.description;
            acceptanceCriteria = split.acceptanceCriteria;
        }
        return {
            key: issue.key,
            summary: f.summary || '',
            status: f.status?.name,
            issueType: f.issuetype?.name,
            priority: f.priority?.name,
            labels: f.labels || [],
            description,
            acceptanceCriteria,
            url: `${this.baseUrl}/browse/${issue.key}`
        };
    }
}
exports.JiraClient = JiraClient;
function toPlainText(value) {
    if (value == null)
        return '';
    if (typeof value === 'string')
        return cleanWikiMarkup(value).trim();
    if (typeof value === 'object')
        return adfToText(value).replace(/\n{3,}/g, '\n\n').trim();
    return String(value);
}
function adfToText(node, ctx = { listDepth: 0 }) {
    if (!node)
        return '';
    const children = (c = ctx) => (node.content || []).map(child => adfToText(child, c)).join('');
    switch (node.type) {
        case 'doc':
            return children();
        case 'text':
            return node.text || '';
        case 'hardBreak':
            return '\n';
        case 'paragraph':
            return children() + '\n';
        case 'heading':
            return '\n' + children() + '\n';
        case 'bulletList':
        case 'orderedList': {
            const ordered = node.type === 'orderedList';
            return (node.content || [])
                .map((item, i) => adfToText(item, { listDepth: ctx.listDepth + 1, ordered, index: i + 1 }))
                .join('') + (ctx.listDepth === 0 ? '\n' : '');
        }
        case 'listItem': {
            const indent = '  '.repeat(Math.max(0, ctx.listDepth - 1));
            const marker = ctx.ordered ? `${ctx.index}. ` : '- ';
            const inner = (node.content || [])
                .map(child => adfToText(child, { listDepth: ctx.listDepth }))
                .join('')
                .replace(/\n+$/, '');
            return `${indent}${marker}${inner}\n`;
        }
        case 'codeBlock':
            return children() + '\n';
        case 'table':
            return (node.content || []).map(row => adfToText(row, ctx)).join('') + '\n';
        case 'tableRow':
            return (node.content || []).map(cell => adfToText(cell, ctx).replace(/\n+/g, ' ').trim()).join(' | ') + '\n';
        case 'mention':
            return node.attrs?.text || '';
        case 'emoji':
            return node.attrs?.text || node.attrs?.shortName || '';
        case 'inlineCard':
        case 'blockCard':
            return node.attrs?.url || '';
        case 'rule':
            return '\n';
        default:
            return children();
    }
}
function cleanWikiMarkup(s) {
    return s
        .replace(/\r\n/g, '\n')
        .replace(/^h[1-6]\.\s*/gm, '')
        .replace(/^\s*\*\s+/gm, '- ')
        .replace(/^\s*#\s+/gm, '1. ')
        .replace(/\{(code|noformat)[^}]*\}/g, '');
}
function splitAcceptanceCriteria(text) {
    const match = text.match(/^\s*(?:#+\s*|\*+\s*)?acceptance\s+criteria\s*:?\s*\**\s*$/im)
        || text.match(/acceptance\s+criteria\s*:/i);
    if (!match || match.index === undefined)
        return { description: text, acceptanceCriteria: '' };
    return {
        description: text.slice(0, match.index).trim(),
        acceptanceCriteria: text.slice(match.index + match[0].length).trim()
    };
}
//# sourceMappingURL=jiraClient.js.map