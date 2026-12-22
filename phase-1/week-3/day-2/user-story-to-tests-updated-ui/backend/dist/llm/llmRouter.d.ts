import { GenerateResponse } from '../schemas';
export interface AttemptLog {
    provider: string;
    providerName: string;
    model: string;
    ok: boolean;
    reason?: string;
}
export interface RoutedResult {
    response: GenerateResponse;
    provider: string;
    providerName: string;
    model: string;
    attempts: AttemptLog[];
}
export declare class LLMCallError extends Error {
    kind: 'auth' | 'exhausted' | 'other';
    retryAfterMs?: number | undefined;
    constructor(message: string, kind: 'auth' | 'exhausted' | 'other', retryAfterMs?: number | undefined);
}
export declare class AllProvidersFailedError extends Error {
    attempts: AttemptLog[];
    constructor(attempts: AttemptLog[], noProviders?: boolean);
}
export declare function generateWithFallback(systemPrompt: string, userPrompt: string, opts?: {
    provider?: string;
    model?: string;
    autoSwitch?: boolean;
}): Promise<RoutedResult>;
//# sourceMappingURL=llmRouter.d.ts.map