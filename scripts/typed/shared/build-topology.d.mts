export declare const SITE_ROOT_FILES: readonly string[];
export declare const SITE_ROOT_DIRS: readonly string[];
export declare const SITE_ENTRIES: readonly string[];
export declare const BUILD_EXCLUDED_BASENAMES: readonly string[];
export declare const BUILD_EXCLUDED_PREFIXES: readonly string[];
export declare const VITE_IGNORED_PREFIXES: readonly string[];
export declare const VALIDATION_IGNORED_SEGMENTS: readonly string[];
export declare const VALIDATION_IGNORED_PREFIXES: readonly string[];
export declare const IMAGE_EXTENSIONS: readonly string[];

export declare function toPosixPath(value: string): string;
export declare function isErrnoCode(error: unknown, code: string): boolean;
export declare function firstPathSegment(repoPath: string): string;
export declare function hasRepoPathPrefix(repoPath: string, prefix: string): boolean;
export declare function isServedPath(repoPath: string, outputRelativePath?: string): boolean;
export declare function shouldExcludeBuildPath(repoPath: string, outputRelativePath?: string): boolean;
export declare function shouldIgnoreViteEntry(relativePath: string): boolean;
export declare function shouldIgnoreValidationPath(relativePath: string): boolean;
