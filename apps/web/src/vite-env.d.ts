/// <reference types="vite/client" />
interface ImportMetaEnv {
    readonly VITE_RUNNER_ORIGIN?: string;
    readonly VITE_APP_ORIGIN?: string;
    readonly VITE_ANALYTICS_SRC?: string;
    readonly VITE_ANALYTICS_ID?: string;
}
interface ImportMeta {
    readonly env: ImportMetaEnv;
}
