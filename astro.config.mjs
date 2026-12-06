import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  site: "https://rubenvalderrama.com",
  trailingSlash: "ignore",
  build: { format: "directory" },
  integrations: [
    sitemap({
      filter: (page) => !page.includes("/blog/placeholder"),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
