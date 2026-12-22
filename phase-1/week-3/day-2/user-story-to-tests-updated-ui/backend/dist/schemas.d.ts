import { z } from 'zod';
export declare const GenerateRequestSchema: z.ZodObject<{
    storyTitle: z.ZodString;
    acceptanceCriteria: z.ZodString;
    description: z.ZodOptional<z.ZodString>;
    additionalInfo: z.ZodOptional<z.ZodString>;
    provider: z.ZodOptional<z.ZodString>;
    model: z.ZodOptional<z.ZodString>;
    autoSwitch: z.ZodOptional<z.ZodBoolean>;
    testCaseCount: z.ZodOptional<z.ZodNumber>;
    categories: z.ZodOptional<z.ZodArray<z.ZodEnum<["Functional" | "Negative" | "Boundary" | "Edge Case" | "UI" | "Accessibility" | "Security" | "Usability", ...("Functional" | "Negative" | "Boundary" | "Edge Case" | "UI" | "Accessibility" | "Security" | "Usability")[]]>, "many">>;
}, "strip", z.ZodTypeAny, {
    storyTitle: string;
    acceptanceCriteria: string;
    description?: string | undefined;
    additionalInfo?: string | undefined;
    provider?: string | undefined;
    model?: string | undefined;
    autoSwitch?: boolean | undefined;
    testCaseCount?: number | undefined;
    categories?: ("Functional" | "Negative" | "Boundary" | "Edge Case" | "UI" | "Accessibility" | "Security" | "Usability")[] | undefined;
}, {
    storyTitle: string;
    acceptanceCriteria: string;
    description?: string | undefined;
    additionalInfo?: string | undefined;
    provider?: string | undefined;
    model?: string | undefined;
    autoSwitch?: boolean | undefined;
    testCaseCount?: number | undefined;
    categories?: ("Functional" | "Negative" | "Boundary" | "Edge Case" | "UI" | "Accessibility" | "Security" | "Usability")[] | undefined;
}>;
export declare const TestCaseSchema: z.ZodEffects<z.ZodObject<{
    id: z.ZodString;
    title: z.ZodString;
    summary: z.ZodOptional<z.ZodString>;
    steps: z.ZodArray<z.ZodString, "many">;
    testData: z.ZodOptional<z.ZodString>;
    expectedResult: z.ZodString;
    category: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
    title: string;
    steps: string[];
    expectedResult: string;
    category: string;
    summary?: string | undefined;
    testData?: string | undefined;
}, {
    id: string;
    title: string;
    steps: string[];
    expectedResult: string;
    category: string;
    summary?: string | undefined;
    testData?: string | undefined;
}>, {
    summary: string;
    id: string;
    title: string;
    steps: string[];
    expectedResult: string;
    category: string;
    testData?: string | undefined;
}, {
    id: string;
    title: string;
    steps: string[];
    expectedResult: string;
    category: string;
    summary?: string | undefined;
    testData?: string | undefined;
}>;
export declare const GenerateResponseSchema: z.ZodObject<{
    summary: z.ZodOptional<z.ZodString>;
    cases: z.ZodArray<z.ZodEffects<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        summary: z.ZodOptional<z.ZodString>;
        steps: z.ZodArray<z.ZodString, "many">;
        testData: z.ZodOptional<z.ZodString>;
        expectedResult: z.ZodString;
        category: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        summary?: string | undefined;
        testData?: string | undefined;
    }, {
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        summary?: string | undefined;
        testData?: string | undefined;
    }>, {
        summary: string;
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        testData?: string | undefined;
    }, {
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        summary?: string | undefined;
        testData?: string | undefined;
    }>, "many">;
    model: z.ZodOptional<z.ZodString>;
    promptTokens: z.ZodNumber;
    completionTokens: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    cases: {
        summary: string;
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        testData?: string | undefined;
    }[];
    promptTokens: number;
    completionTokens: number;
    model?: string | undefined;
    summary?: string | undefined;
}, {
    cases: {
        id: string;
        title: string;
        steps: string[];
        expectedResult: string;
        category: string;
        summary?: string | undefined;
        testData?: string | undefined;
    }[];
    promptTokens: number;
    completionTokens: number;
    model?: string | undefined;
    summary?: string | undefined;
}>;
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>;
export type TestCase = z.infer<typeof TestCaseSchema>;
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>;
//# sourceMappingURL=schemas.d.ts.map