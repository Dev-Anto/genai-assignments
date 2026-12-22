"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.zephyrRouter = void 0;
const express_1 = __importDefault(require("express"));
const zod_1 = require("zod");
const zephyrClient_1 = require("../zephyr/zephyrClient");
exports.zephyrRouter = express_1.default.Router();
const TestCaseSchema = zod_1.z.object({
    id: zod_1.z.string().min(1),
    title: zod_1.z.string().trim().min(1).max(255),
    summary: zod_1.z.string().trim().min(1),
    steps: zod_1.z.array(zod_1.z.string()).max(100),
    testData: zod_1.z.string().optional(),
    expectedResult: zod_1.z.string()
});
const CreateTestCasesSchema = zod_1.z.object({
    projectKey: zod_1.z.string().trim().regex(/^[A-Za-z][A-Za-z0-9_]+$/).transform(value => value.toUpperCase()),
    cases: zod_1.z.array(TestCaseSchema).min(1)
});
function parseBody(body, res) {
    const result = CreateTestCasesSchema.safeParse(body);
    if (!result.success) {
        res.status(400).json({ error: result.error.issues.map(issue => issue.message).join(', ') });
        return undefined;
    }
    return result.data;
}
function errorMessage(err) {
    return err instanceof Error ? err.message : 'Unexpected error creating test case in Zephyr';
}
exports.zephyrRouter.post('/testcases', async (req, res) => {
    const body = parseBody(req.body, res);
    if (!body)
        return;
    if (!(0, zephyrClient_1.isZephyrEnabled)()) {
        res.status(503).json({ error: 'ZEPHYR_API_KEY is not configured on the server' });
        return;
    }
    const client = new zephyrClient_1.ZephyrClient();
    try {
        await client.locateProject(body.projectKey);
    }
    catch (err) {
        const status = err instanceof zephyrClient_1.ZephyrError && err.status >= 400 && err.status < 600 ? err.status : 502;
        res.status(status).json({ error: errorMessage(err) });
        return;
    }
    const results = [];
    for (const testCase of body.cases) {
        let zephyrKey;
        try {
            const created = await client.createTestCase({
                projectKey: body.projectKey,
                name: testCase.title,
                objective: testCase.summary
            });
            zephyrKey = created.key;
        }
        catch (err) {
            results.push({
                testCaseId: testCase.id,
                title: testCase.title,
                status: 'failed',
                error: errorMessage(err)
            });
            continue;
        }
        try {
            if (testCase.steps.length > 0) {
                await client.createTestSteps(zephyrKey, testCase.steps.map((description, index) => ({
                    description,
                    testData: testCase.testData || '',
                    expectedResult: index === testCase.steps.length - 1
                        ? testCase.expectedResult
                        : 'Step completed successfully'
                })));
            }
            results.push({
                testCaseId: testCase.id,
                title: testCase.title,
                status: 'created',
                zephyrKey
            });
        }
        catch (err) {
            results.push({
                testCaseId: testCase.id,
                title: testCase.title,
                status: 'created-with-step-error',
                zephyrKey,
                error: errorMessage(err)
            });
        }
    }
    res.json({
        results,
        successfulCount: results.filter(result => result.status === 'created').length,
        failedCount: results.filter(result => result.status !== 'created').length
    });
});
exports.zephyrRouter.use((err, _req, res, _next) => {
    if (err instanceof zephyrClient_1.ZephyrError) {
        res.status(err.status >= 400 && err.status < 600 ? err.status : 502).json({ error: err.message });
        return;
    }
    console.error('Zephyr route error:', err);
    res.status(500).json({ error: 'Unexpected error creating test cases in Zephyr' });
});
//# sourceMappingURL=zephyr.js.map