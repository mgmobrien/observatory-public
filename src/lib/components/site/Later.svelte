<script lang="ts">
	// Holds a part of the page that most visitors never open, such as a chart behind a tab. Its code
	// loads when `wanted` turns true, or a moment before when the page calls `ahead`.
	// The page passes `import('…')` in `load`, and draws the part itself with `let:part`.
	import { onMount, type ComponentType } from 'svelte';

	export let load: () => Promise<{ default: ComponentType }>;
	export let wanted: boolean;
	/** What failed to load, as in "This chart" */
	export let what = 'This part';

	let part: ComponentType | null = null;
	let failed = false;
	let mounted = false;
	onMount(() => (mounted = true));

	export async function ahead() {
		try {
			part ??= (await load()).default;
			failed = false;
		} catch {
			failed = true;
		}
	}
	// Once opened, it stays, so that a reader who comes back finds it as they left it
	let opened = false;
	$: if (mounted && wanted) {
		opened = true;
		ahead();
	}
</script>

{#if part && opened}
	<slot {part} />
{:else if wanted && failed}
	<p class="py-6 text-sm" role="alert">
		{what} didn't load, so please check your connection.
		<button type="button" class="text-link" on:click={ahead}>Try again</button>
	</p>
{:else if wanted}
	<div class="min-h-[28rem]" aria-busy="true"></div>
{/if}
