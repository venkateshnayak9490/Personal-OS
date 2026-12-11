/** True inside the Personal OS desktop app (Tauri), which injects this global into its pages. */
export const isDesktopApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
