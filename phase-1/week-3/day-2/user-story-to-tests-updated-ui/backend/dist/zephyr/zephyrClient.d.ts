export interface ZephyrTestCaseInput {
    projectKey: string;
    name: string;
    objective: string;
}
export interface ZephyrInlineStep {
    description: string;
    testData: string;
    expectedResult: string;
}
interface ZephyrTestCaseResponse {
    key: string;
}
export declare class ZephyrError extends Error {
    status: number;
    constructor(message: string, status: number);
}
export declare function isZephyrEnabled(): boolean;
export declare class ZephyrClient {
    private readonly configuredBaseUrl;
    private baseUrl;
    private readonly token;
    constructor();
    private send;
    locateProject(projectKey: string): Promise<void>;
    private request;
    createTestCase(input: ZephyrTestCaseInput): Promise<ZephyrTestCaseResponse>;
    createTestSteps(testCaseKey: string, steps: ZephyrInlineStep[]): Promise<void>;
}
export {};
//# sourceMappingURL=zephyrClient.d.ts.map