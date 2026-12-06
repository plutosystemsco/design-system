import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { Features } from "lightningcss";

export default defineConfig({
  css: {
    // Keep light-dark() as written, so
    // data-scheme works in production.
    lightningcss: {
      exclude: Features.LightDark,
    },
  },
  plugins: [tailwindcss(), sveltekit({ adapter: adapter() })],
});
