import adapter from "@sveltejs/adapter-node";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { Features } from "lightningcss";

// 013 decision 21: the kit3 fixture on adapter-node, so a route renders per
// request on a production install. 022bi: the install guide's Lightning CSS
// line (029 decision 8), as kit3 and kit2 hold it. 022bp: lightningcss is
// declared at the guide's version, and a unit test holds these lines to it.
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
