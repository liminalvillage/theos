import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [sveltekit()],
  // The site's own address, for the links that must be whole (the canonical one and
  // the picture in link previews). Netlify sets URL; without either, they are left out.
  define: { __SITE_URL__: JSON.stringify((process.env.SITE_URL || process.env.URL || "").replace(/\/$/, "")) },
  test: { include: ["src/**/*.test.ts"] },
});
