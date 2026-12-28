import { execSync } from 'node:child_process';
import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// Vercel's skew protection would set a __vdpl cookie on every page load.
// Observatory sets no cookies, so keep the adapter from adding it.
delete process.env.VERCEL_SKEW_PROTECTION_ENABLED;

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: [vitePreprocess()],

	kit: {
		adapter: adapter(),
		// The same page is also served under the addresses of its charts, which are deeper
		paths: { relative: false },
		// Styles travel inside the page, so it can be drawn as soon as it arrives
		inlineStyleThreshold: 100_000,
		// Served at /_app/version.json, so a release can tell when it is live.
		version: {
			name: process.env.VERCEL_GIT_COMMIT_SHA || execSync('git rev-parse HEAD').toString().trim()
		}
	}
};

export default config;
