// Vite types an undeclared variable as `any`; declaration merging is its way to name them.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_WORKER_URL?: string;
  readonly VITE_ENABLE_DEVTOOLS?: string;
}
