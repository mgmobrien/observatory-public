<script lang="ts">
	// The theme in each of its modes, side by side
	import { MODES, unpack, type Theme } from '$lib/themes';
	import ThemeWindow from './ThemeWindow.svelte';

	export let theme: Theme;

	$: looks = MODES.flatMap((mode) => (theme[mode] ? [unpack(theme[mode] ?? '')] : []));
</script>

<div class="flex h-full divide-x divide-border">
	{#each looks as look}
		<div class="min-w-0 flex-1"><ThemeWindow {look} name={theme.name} /></div>
	{:else}
		<div class="flex flex-1 items-center justify-center bg-muted px-4 text-center text-sm text-muted-foreground">
			Colors not read yet
		</div>
	{/each}
</div>
