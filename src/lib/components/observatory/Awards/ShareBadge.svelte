<script lang="ts">
	// The award as its badge. People who come from a README see only the award. Its maker opens the
	// choices under it, and the badge above them is the preview.
	import Check from 'lucide-svelte/icons/check';
	import Share2 from 'lucide-svelte/icons/share-2';
	import { onMount } from 'svelte';
	import { awardPath, winnerTitle, type Award } from '$lib/awards';
	import { badgePath, type BadgeLook, type BadgeTheme } from '$lib/badges/badge';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { SITE } from '$lib/share';

	export let month: string;
	export let award: Pick<Award, 'id' | 'job' | 'places'>;

	let open = false;
	let look: BadgeLook = 'laurel';
	let colors: BadgeTheme | 'both' | 'own' = 'both';
	/** The color they picked, as the browser gives it: # and six digits */
	let own = '#7c3aed';

	/** Both, for a badge that follows the page it stands on */
	let shown: BadgeTheme[];
	$: shown = colors === 'both' ? ['light', 'dark'] : [colors === 'dark' ? 'dark' : 'light'];
	$: picture = (theme: BadgeTheme) =>
		badgePath(award.places[0].id, month, award.id, {
			look,
			theme,
			color: colors === 'own' ? own.slice(1) : undefined
		});
	$: alt = winnerTitle(award, month);
	$: page = `${SITE}${awardPath(month, award.id)}`;
	$: image = `<img alt="${alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" src="${SITE}${picture(colors === 'dark' ? 'dark' : 'light')}">`;
	$: link =
		colors === 'both'
			? `<a href="${page}"><picture><source media="(prefers-color-scheme: dark)" srcset="${SITE}${picture('dark')}">${image}</picture></a>`
			: `<a href="${page}">${image}</a>`;
	// The small badge goes in a row with others, so it brings no paragraph of its own
	$: code = look === 'slim' ? link : `<p align="center">${link}</p>`;
	/** Whether one color for every page is too dark, or too light, for one of our two themes */
	$: dark = colors === 'light' || (colors === 'own' && lightness(own) < 0.1);
	$: light = colors === 'dark' || (colors === 'own' && lightness(own) > 0.6);

	function lightness(color: string) {
		const [r, g, b] = [1, 3, 5].map((at) => (parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2);
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	}

	// Links to this part of the page were handed out when the badge had its own section
	onMount(() => {
		if (location.hash === '#badge') open = true;
	});

	let waiting: ReturnType<typeof setTimeout>;
	/** Dragging through the colors would otherwise ask for a new picture at every step */
	function pick(color: string) {
		clearTimeout(waiting);
		waiting = setTimeout(() => {
			own = color;
			colors = 'own';
		}, 120);
	}

	let copied: 'code' | 'link' | null = null;
	let problem: 'copy' | 'picture' | null = null;
	$: if (code) copied = problem = null;

	async function copy(what: 'code' | 'link') {
		problem = null;
		try {
			await navigator.clipboard.writeText(what === 'code' ? code : page);
			copied = what;
		} catch {
			copied = null;
			problem = 'copy';
		}
	}

	/** Drawn here, large enough for print, so that the site needs no second address for each badge */
	const LARGER = 4;
	async function save() {
		problem = null;
		const seen = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
		const theme = colors === 'light' || colors === 'dark' ? colors : seen;
		const name = colors === 'own' ? own.slice(1) : theme === 'light' ? 'black' : 'white';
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
			link.download = `${award.places[0].id}-${month}-${award.id}-${look}-${name}.png`;
			link.click();
		} catch {
			problem = 'picture';
		}
	}
</script>

<div id="badge" class="scroll-mt-24">
	<!-- As high for both styles, so that the choices stay under the pointer -->
	<div
		class="mx-auto flex aspect-[281/241] w-full max-w-[26rem] items-center justify-center"
		data-testid="badge"
	>
		<div
			class="rounded-xl {look === 'laurel' ? 'w-full' : 'max-w-full p-3'} {dark
				? 'dark:bg-white'
				: light
					? 'bg-[#0d1117] dark:bg-transparent'
					: ''}"
		>
		{#each shown as theme (theme)}
			<img
				class="{look === 'laurel' ? 'w-full' : 'max-w-full'} {colors !== 'both'
					? ''
					: theme === 'light'
						? 'dark:hidden'
						: 'hidden dark:block'}"
				src={picture(theme)}
				{alt}
			/>
		{/each}
		</div>
	</div>
	<button
		type="button"
		class="link-button mt-2 text-sm"
		aria-expanded={open}
		aria-controls="badge-choices"
		on:click={() => (open = !open)}><Share2 class="h-4 w-4" aria-hidden="true" />Share badge</button
	>
	<div id="badge-choices" hidden={!open}>
		<div class="mt-2 flex flex-wrap items-center justify-center gap-x-10 gap-y-2">
			<SegmentedControl
				label="Style"
				options={[
					{ value: 'laurel', label: 'Laurel' },
					{ value: 'slim', label: 'Small' }
				]}
				bind:value={look}
			/>
			<div class="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5">
				<SegmentedControl
					label="Color"
					options={[
						{ value: 'both', label: 'Automatic' },
						{ value: 'light', label: 'Black' },
						{ value: 'dark', label: 'White' }
					]}
					bind:value={colors}
				/>
				<label
					class="inline-flex cursor-pointer items-center gap-1.5 border-b-2 py-1 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring {colors ===
					'own'
						? 'border-emerald-600 font-medium dark:border-emerald-500'
						: 'border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground'}"
				>
					<input
						type="color"
						class="h-6 w-6 cursor-pointer border-0 bg-transparent p-0"
						value={own}
						on:click={() => (colors = 'own')}
						on:input={(event) => pick(event.currentTarget.value)}
					/>Any color
				</label>
			</div>
		</div>
		<p class="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
			<button type="button" class="link-button link-button-main" on:click={() => copy('code')}
				>{#if copied === 'code'}<Check class="h-4 w-4" aria-hidden="true" />Copied{:else}Copy code{/if}</button
			>
			<button type="button" class="link-button" on:click={save}>Save picture</button>
			<button type="button" class="link-button" on:click={() => copy('link')}
				>{copied === 'link' ? 'Copied' : 'Copy link'}</button
			>
		</p>
		<p class="mt-3 text-pretty text-sm text-muted-foreground">
			The code puts this badge in a README or on a website, with a link to this page and a transparent
			background{#if colors === 'both'}, black on light pages and white on dark ones{/if}.
		</p>
		<p class="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</p>
		{#if problem === 'copy'}
			<p class="mt-3 text-sm" role="alert">Your browser didn’t allow copying, so select the code and copy it:</p>
			<pre class="mt-1 whitespace-pre-wrap text-left text-xs [overflow-wrap:anywhere]">{code}</pre>
		{:else if problem}
			<p class="mt-3 text-sm" role="alert">The picture couldn’t be made, so please try again.</p>
		{/if}
	</div>
</div>
