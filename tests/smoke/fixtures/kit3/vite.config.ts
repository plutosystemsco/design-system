import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { Features } from "lightningcss";

export default defineConfig({
  // Keep light-dark() as written, so data-scheme works in production.
  css: { lightningcss: { exclude: Features.LightDark } },
  plugins: [tailwindcss(), sveltekit({ adapter: adapter() })],
});
