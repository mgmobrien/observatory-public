<script lang="ts">
	// The theme in Obsidian itself, in each of its modes. We took the pictures with a made-up note.
	// A phone shows the part with the note, large enough to read, and the link opens the whole picture.
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { longDate } from '$lib/downloads/axis';
	import { PICTURE, picturePath, type Mode, type PhotographedTheme, type Theme } from '$lib/themes';

	export let theme: Theme;
	export let photographed: Pick<PhotographedTheme, 'taken' | 'app' | 'pictures'>;

	const LABELS = { dark: 'Dark', light: 'Light' };
	let mode: Mode = photographed.pictures[0];
	$: options = photographed.pictures.map((value) => ({ value, label: LABELS[value] }));
</script>

<figure class="mt-7">
	{#if options.length > 1}
		<div class="mb-3"><SegmentedControl label="Dark or light" {options} bind:value={mode} /></div>
	{/if}
	{#each photographed.pictures as shown, i (shown)}
		<a href={picturePath(theme.id, shown)} class={shown === mode ? 'block' : 'hidden'} data-sveltekit-reload>
			<img
				class="aspect-[4/5] w-full rounded-xl border object-cover object-[54%_0] shadow-lg sm:aspect-auto sm:h-auto"
				src={picturePath(theme.id, shown)}
				width={PICTURE.width}
				height={PICTURE.height}
				alt="A note about a garden in Obsidian with the {theme.name} theme, in {shown} mode"
				loading={i ? 'lazy' : 'eager'}
				fetchpriority={i ? 'auto' : 'high'}
			/>
		</a>
	{/each}
	<figcaption class="mt-3 max-w-3xl text-sm text-muted-foreground">
		We took {options.length > 1 ? 'these pictures' : 'this picture'} in Obsidian {photographed.app} on Linux on {longDate(photographed.taken)},
		with the theme's settings unchanged. Fonts can differ on your computer.
	</figcaption>
</figure>
