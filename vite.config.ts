import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// On Vercel these addresses lead to the keeper (vercel.json). Here, `npm run dev:keeper` answers them.
// The site itself takes /api/searches/notes.
const proxy = Object.fromEntries(
	['answers', 'pages', 'requests', 'searches(?!/notes)', 'release-counts'].map((name) => [
		`^/api/${name}`,
		process.env.KEEPER_URL || 'http://localhost:5181'
	])
);

export default defineConfig(({ command }) => ({
	plugins: [sveltekit()],
	server: { proxy },
	preview: { proxy },
	// Packages are built into the server's own files. Loading them one small file at a time
	// made the first visit after a quiet spell wait. resvg is a compiled program, so it can't be.
	build: { rollupOptions: { external: [/\.wasm$/] } },
	ssr:
		command === 'build'
			? {
					noExternal: true,
					external: ['@resvg/resvg-wasm/index_bg.wasm']
				}
			: {}
}));
