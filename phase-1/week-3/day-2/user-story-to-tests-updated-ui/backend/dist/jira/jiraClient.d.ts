export interface JiraCredentials {
    email: string;
    baseUrl: string;
}
export interface JiraProject {
    id: string;
    key: string;
    name: string;
}
export interface JiraStory {
    key: string;
    summary: string;
    status?: string;
    issueType?: string;
    priority?: string;
    labels: string[];
    description: string;
    acceptanceCriteria: string;
    url: string;
}
export declare class JiraError extends Error {
    status: number;
    constructor(message: string, status: number);
}
export declare function getJiraToken(): string | undefined;
export declare function isJiraEnabled(): boolean;
export declare function normalizeBaseUrl(input: string): string;
export declare class JiraClient {
    private baseUrl;
    private authHeader;
    constructor(creds: JiraCredentials);
    get url(): string;
    private request;
    myself(): Promise<{
        displayName: string;
        emailAddress?: string;
        accountId?: string;
    }>;
    listProjects(): Promise<JiraProject[]>;
    private static acFieldCache;
    private acceptanceCriteriaFields;
    listStories(projectKey: string): Promise<JiraStory[]>;
    private search;
    private toStory;
}
export declare function toPlainText(value: unknown): string;
export declare function splitAcceptanceCriteria(text: string): {
    description: string;
    acceptanceCriteria: string;
};
//# sourceMappingURL=jiraClient.d.ts.map