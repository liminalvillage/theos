declare global {
  namespace App {}
  /** The site's address without a closing slash, or "" when the build was not told it (vite.config.ts). */
  const __SITE_URL__: string;
}

export {};
