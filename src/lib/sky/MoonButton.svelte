<script lang="ts" context="module">
	import type { LittleKnown } from '$lib/little-known';

	/** What is left of the list, in another order on every visit, so that nothing comes twice */
	let left: LittleKnown[] = [];
	let list: Promise<LittleKnown[]> | undefined;

	const fetchList = (): Promise<LittleKnown[]> =>
		(list ??= fetch('/observatory/page-data/little-known.json')
			.then((answer): Promise<LittleKnown[]> => (answer.ok ? answer.json() : Promise.reject(answer.status)))
			.catch(() => {
				list = undefined;
				return [];
			}));

	async function next(here: string): Promise<LittleKnown | undefined> {
		if (!left.length) {
			left = (await fetchList())
				.map((plugin) => ({ plugin, at: Math.random() }))
				.sort((a, b) => a.at - b.at)
				.map(({ plugin }) => plugin);
		}
		const plugin = left.pop();
		return plugin && here === `/plugins/${plugin.id}` && left.length ? left.pop() : plugin;
	}
</script>

<script lang="ts">
	// A click on the moon opens a good plugin that few people have found. Nothing on the page says
	// so: the pointer and a faint light are the only hint. See "The sky behind the pages" in
	// docs/style-guide.md.
	import { goto, preloadData } from '$app/navigation';
	import { moonSpot, skyLag } from './moon';

	let busy = false;

	const prepare = () => {
		fetchList();
		$moonSpot?.prepare();
	};

	async function open() {
		if (busy || !$moonSpot) return;
		busy = true;
		try {
			const turned = $moonSpot.turn();
			const plugin = await next(location.pathname);
			if (!plugin) return;
			const address = `/plugins/${plugin.id}`;
			preloadData(address).catch(() => {});
			await turned;
			await goto(address, { state: { found: { stars: plugin.stars, usual: plugin.usual } } });
		} finally {
			busy = false;
		}
	}
</script>

{#if $moonSpot}
	<button
		type="button"
		aria-label="Open a good plugin that few people have found"
		data-testid="moon"
		style="left: {$moonSpot.left}px; top: {$moonSpot.top}px; width: {$moonSpot.size}px; height: {$moonSpot.size}px; transform: translateY({$skyLag}px)"
		on:pointerenter={prepare}
		on:focus={prepare}
		on:click={open}
	></button>
{/if}

<style>
	button {
		position: absolute;
		z-index: 1;
		border-radius: 50%;
	}
	button::before {
		content: '';
		position: absolute;
		inset: -60%;
		border-radius: 50%;
		background: radial-gradient(closest-side, rgb(255 250 238 / 0.1), transparent);
		opacity: 0;
		transition: opacity 0.8s;
		pointer-events: none;
	}
	button:hover::before,
	button:focus-visible::before {
		opacity: 1;
	}
	@media print, (forced-colors: active), (prefers-contrast: more) {
		button {
			display: none;
		}
	}
</style>
