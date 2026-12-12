import adapter from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
preprocess: vitePreprocess(),
kit: {
adapter: adapter({ runtime: 'nodejs22.x' }),
// CSRF is enforced in src/hooks.server.ts, which also works without ORIGIN being configured.
csrf: { trustedOrigins: ['*'] }
}
};

export default config;
