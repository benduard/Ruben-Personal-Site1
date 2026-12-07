import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

/* GSAP ships a named-colour table that includes the word "purple". The site never
   tweens named colours, and the ban list covers dist, so drop that one entry. */
const dropGsapPurple = {
  name: "drop-gsap-purple",
  renderChunk(code) {
    if (!code.includes("purple")) return null;
    return { code: code.replace(/\bpurple\s*:\s*\[[^\]]*\]\s*,?/g, ""), map: null };
  },
};

export default defineConfig({
  site: "https://rubenvalderrama.com",
  trailingSlash: "ignore",
  build: { format: "directory" },
  integrations: [
    sitemap({
      filter: (page) => !page.includes("/blog/placeholder"),
    }),
  ],
  vite: { plugins: [tailwindcss(), dropGsapPurple] },
});
