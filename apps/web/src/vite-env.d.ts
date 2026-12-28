/// <reference types="vite/client" />
interface ImportMetaEnv {
    readonly VITE_RUNNER_ORIGIN?: string;
    readonly VITE_APP_ORIGIN?: string;
    readonly VITE_ANALYTICS_SRC?: string;
    readonly VITE_ANALYTICS_ID?: string;
    readonly VITE_E2E?: string;
    readonly VITE_VISIT_COUNTER?: string;
}
interface ImportMeta {
    readonly env: ImportMetaEnv;
}
