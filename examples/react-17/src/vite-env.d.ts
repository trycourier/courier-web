/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USER_ID?: string;
  readonly VITE_JWT?: string;
  readonly VITE_COURIER_REGION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
