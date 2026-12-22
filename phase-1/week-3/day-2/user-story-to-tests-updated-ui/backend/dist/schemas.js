"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateResponseSchema = exports.TestCaseSchema = exports.GenerateRequestSchema = void 0;
const zod_1 = require("zod");
const categories_1 = require("./categories");
exports.GenerateRequestSchema = zod_1.z.object({
    storyTitle: zod_1.z.string().min(1, 'Story title is required'),
    acceptanceCriteria: zod_1.z.string().min(1, 'Acceptance criteria is required'),
    description: zod_1.z.string().optional(),
    additionalInfo: zod_1.z.string().optional(),
    provider: zod_1.z.string().optional(),
    model: zod_1.z.string().optional(),
    autoSwitch: zod_1.z.boolean().optional(),
    testCaseCount: zod_1.z.number().int().min(1, 'At least 1 test case').max(50, 'At most 50 test cases').optional(),
    categories: zod_1.z
        .array(zod_1.z.enum(categories_1.ALL_CATEGORIES, {
        errorMap: () => ({ message: `Categories must be from: ${categories_1.ALL_CATEGORIES.join(', ')}` })
    }))
        .min(1, 'Select at least one test category')
        .optional()
});
exports.TestCaseSchema = zod_1.z
    .object({
    id: zod_1.z.string(),
    title: zod_1.z.string(),
    summary: zod_1.z.string().optional(),
    steps: zod_1.z.array(zod_1.z.string()),
    testData: zod_1.z.string().optional(),
    expectedResult: zod_1.z.string(),
    category: zod_1.z.string()
})
    .transform(testCase => {
    const generatedSummary = [testCase.title.trim(), testCase.expectedResult.trim()].filter(Boolean).join(': ');
    return {
        ...testCase,
        summary: testCase.summary?.trim() || generatedSummary || `Test case ${testCase.id}`
    };
});
exports.GenerateResponseSchema = zod_1.z.object({
    summary: zod_1.z.string().optional(),
    cases: zod_1.z.array(exports.TestCaseSchema),
    model: zod_1.z.string().optional(),
    promptTokens: zod_1.z.number(),
    completionTokens: zod_1.z.number()
});
//# sourceMappingURL=schemas.js.map