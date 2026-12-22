export interface ProviderDef {
    id: string;
    name: string;
    envPrefix: string;
    defaultBaseUrl: string;
    supportsJsonMode: boolean;
    excludeModelPatterns?: RegExp[];
}
export interface ProviderConfig extends ProviderDef {
    apiKey: string;
    baseUrl: string;
    preferredModel?: string;
}
export declare function getEnabledProviders(): ProviderConfig[];
export interface ModelListing {
    models: string[];
    defaultModel: string;
    error?: string;
}
export declare function listModels(provider: ProviderConfig): Promise<ModelListing>;
//# sourceMappingURL=providers.d.ts.map