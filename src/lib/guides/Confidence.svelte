<script lang="ts">
	const levels = ['Leaning this way', 'Fairly confident', 'Confident'] as const;
	export let level: (typeof levels)[number];
</script>

<p class="mb-1 mt-4 flex items-center gap-2.5 text-[15px] font-semibold">
	<span class="flex gap-1" aria-hidden="true">
		{#each levels as _, i}
			<span
				class="h-2 w-5 rounded-sm {i <= levels.indexOf(level)
					? 'bg-emerald-700 dark:bg-emerald-400'
					: 'bg-zinc-300 dark:bg-zinc-700'}"
			/>
		{/each}
	</span>
	{level}
</p>
