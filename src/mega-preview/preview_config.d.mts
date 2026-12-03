// Types for preview_config.mjs. withMegaPreview returns the config it was given
// (or a copy with preview overrides), so the caller's type, usually NextConfig,
// must survive it: an untyped wrapper widens a typed config and breaks a site's
// own type-checked code that reads it (e.g. tests mapping redirects()).
export declare const MEGA_PREVIEW_CSP: string;
export declare const MEGA_PREVIEW_HEADERS: readonly Readonly<{ key: string; value: string }>[];
export declare function withMegaPreview<T>(config: T, env?: Record<string, string | undefined>): T;
