<script lang="ts">
	// The badge as it will look, and the text that puts it in a README
	import { awardPath, winnerTitle, type Award } from '$lib/awards';
	import { badgePath, type BadgeLook, type BadgeTheme } from '$lib/badges/badge';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import { SITE } from '$lib/share';

	export let month: string;
	export let award: Pick<Award, 'id' | 'job' | 'places'>;

	let look: BadgeLook = 'laurel';
	let colors: BadgeTheme | 'both' = 'both';

	$: picture = (theme: BadgeTheme) => badgePath(award.places[0].id, month, award.id, { look, theme });
	$: alt = winnerTitle(award, month);
	$: page = `${SITE}${awardPath(month, award.id)}`;
	$: image = `<img alt="${alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" src="${SITE}${picture(colors === 'dark' ? 'dark' : 'light')}">`;
	$: link =
		colors === 'both'
			? `<a href="${page}"><picture><source media="(prefers-color-scheme: dark)" srcset="${SITE}${picture('dark')}">${image}</picture></a>`
			: `<a href="${page}">${image}</a>`;
	// The small badge goes in a row with others, so it brings no paragraph of its own
	$: code = look === 'slim' ? link : `<p align="center">${link}</p>`;

	let failed = false;
	/** Drawn here, large enough for print, so that the site needs no second address for each badge */
	const LARGER = 4;
	async function download(theme: BadgeTheme) {
		failed = false;
		try {
			const drawing = new Image();
			drawing.src = picture(theme);
			await drawing.decode();
			const canvas = document.createElement('canvas');
			canvas.width = drawing.naturalWidth * LARGER;
			canvas.height = drawing.naturalHeight * LARGER;
			canvas.getContext('2d')!.drawImage(drawing, 0, 0, canvas.width, canvas.height);
			const link = document.createElement('a');
			link.href = canvas.toDataURL('image/png');
			link.download = `${award.places[0].id}-${month}-${award.id}-${look}-${theme === 'light' ? 'black' : 'white'}.png`;
			link.click();
		} catch {
			failed = true;
		}
	}
</script>

<div class="flex flex-wrap gap-x-10 gap-y-2">
	<SegmentedControl
		label="Style"
		options={[
			{ value: 'laurel', label: 'Laurel' },
			{ value: 'slim', label: 'Small' }
		]}
		bind:value={look}
	/>
	<SegmentedControl
		label="Color"
		options={[
			{ value: 'both', label: 'Automatic' },
			{ value: 'light', label: 'Black' },
			{ value: 'dark', label: 'White' }
		]}
		bind:value={colors}
	/>
</div>
<p class="mt-2 text-sm text-muted-foreground">
	The background is transparent. Automatic is black on light pages and white on dark ones.
</p>
<!-- A white badge needs a dark ground to be seen here, and a black one a light ground -->
<div
	class="my-5 flex items-center justify-center rounded-xl p-2 {look === 'slim' ? 'min-h-[80px]' : 'min-h-[257px]'} {colors === 'dark'
		? 'bg-[#0d1117]'
		: colors === 'light'
			? 'bg-white'
			: ''}"
	data-testid="badge"
>
	{#if colors === 'both'}
		<img class="dark:hidden" src={picture('light')} {alt} />
		<img class="hidden dark:block" src={picture('dark')} alt="" />
	{:else}
		<img src={picture(colors)} {alt} />
	{/if}
</div>
<div class="code"><CopyBlock text={code} name="the badge for your README" wrap /></div>
<p class="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
	<span>For other places, a transparent PNG:</span>
	<button class="link-button" type="button" on:click={() => download('light')}>Black PNG</button>
	<button class="link-button" type="button" on:click={() => download('dark')}>White PNG</button>
</p>
{#if failed}<p class="mt-2" role="alert">The picture couldn’t be made, so please try again.</p>{/if}

<style lang="postcss">
	.code :global(pre) {
		padding: 56px 16px 16px;
		border: 1px solid hsl(var(--border));
		border-radius: 12px;
		background: hsl(var(--card));
		font-size: 13px;
		overflow-wrap: anywhere;
	}
</style>
