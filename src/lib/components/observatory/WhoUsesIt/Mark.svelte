<script lang="ts">
	import type { Lane } from '$lib/who-uses-it';

	export let lane: Lane;

	// The shapes differ as well as the colors, for people who can't tell the colors apart
	const looks: Record<Lane, string> = {
		use: 'rounded-full bg-emerald-600 dark:bg-emerald-400',
		left: 'rounded-full border-[3px] border-orange-600 dark:border-orange-400',
		problem: 'rotate-45 scale-75 bg-zinc-500 dark:bg-zinc-400'
	};
</script>

<span class="inline-block h-3 w-3 shrink-0 {looks[lane]}" aria-hidden="true" />
