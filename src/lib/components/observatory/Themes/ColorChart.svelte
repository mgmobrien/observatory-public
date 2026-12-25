<script lang="ts">
	// The most downloaded themes along the color circle, each a dot in its own main color
	import { formatCount } from '$lib/downloads/axis';
	import { placeTip, pointing, speak, tip } from '$lib/downloads/pointing';
	import { families, modesText, placeDots, type Dot, type Family, type Theme } from '$lib/themes';

	export let themes: Theme[];
	export let family: Family | undefined = undefined;
	export let picked: Theme;

	/** How far from a dot, in pixels, it still answers */
	const REACH = 14;
	/** Dots stand in the order of their colors, so that the arrow keys walk along the chart */
	const arrange = (length: number, largest: number, smallest: number, gray: number) => {
		const { dots, reach } = placeDots(themes, { length, largest, smallest, gray });
		return {
			length,
			gray,
			height: Math.ceil(reach * 2 + 8),
			dots: dots.sort((a, b) => a.along - b.along)
		};
	};
	// Drawn twice, because a phone needs larger dots for its width. CSS shows one of them.
	$: layouts = [
		{ ...arrange(820, 50, 4, 170), shown: 'hidden sm:block' },
		{ ...arrange(340, 25, 3, 84), shown: 'sm:hidden' }
	];
	$: strip = families.map(({ from, sample, id }, i) => ({
		id,
		sample,
		share: (families[i + 1]?.from ?? 360 + families[0].from) - from
	}));

	let index: number | null = null;
	/** After a click, so that the pointer can travel to the buttons without picking other dots */
	let held = false;

	const middle = (layout: { height: number }) => layout.height / 2;

	function finder(layout: (typeof layouts)[number], node: () => HTMLElement) {
		return (x: number, y: number) => {
			const scale = layout.length / node().getBoundingClientRect().width;
			let best: number | null = null;
			let closest = REACH * scale;
			layout.dots.forEach((dot, i) => {
				const distance =
					Math.hypot(dot.along - x * scale, middle(layout) + dot.across - y * scale) - dot.radius;
				if (distance < closest) [best, closest] = [i, distance];
			});
			return best;
		};
	}

	function describe({ theme }: Dot) {
		return {
			value: theme.name,
			note: `${theme.downloads === null ? 'No count' : `${formatCount(theme.downloads)} downloads`} · ${modesText(theme.modes)}`
		};
	}

	function read(layout: (typeof layouts)[number], node: HTMLElement, next: number | null, byKey: boolean) {
		index = next;
		if (next === null) return tip.set(null);
		const dot = layout.dots[next];
		if (!held || byKey) picked = dot.theme;
		const text = describe(dot);
		const scale = node.getBoundingClientRect().width / layout.length;
		placeTip(node, dot.along / layout.length, text);
		// Beside the dot, because the chart is tall
		tip.update((shown) =>
			shown && { ...shown, top: shown.top + (middle(layout) + dot.across - dot.radius) * scale - 4 }
		);
		if (byKey) speak(text);
	}

	function choose(layout: (typeof layouts)[number], next: number) {
		held = !(held && layout.dots[next].theme === picked);
		picked = layout.dots[next].theme;
	}

	let nodes: HTMLElement[] = [];
</script>

{#each layouts as layout, i}
	<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
	<div
		class="cursor-pointer touch-manipulation rounded-md {layout.shown}"
		role="img"
		tabindex="0"
		aria-label="{themes.length} themes by color, larger when downloaded more. Use the arrow keys to read them one by one."
		bind:this={nodes[i]}
		use:pointing={{
			at: layout.dots.map(({ along }) => along / layout.length),
			find: finder(layout, () => nodes[i]),
			index,
			read: (next, byKey) => read(layout, nodes[i], next, byKey),
			choose: (next) => choose(layout, next)
		}}
	>
		<svg viewBox="0 0 {layout.length} {layout.height}" class="block w-full" aria-hidden="true">
			{#each layout.dots as { theme, along, across, radius } (theme.repo + theme.name)}
				<circle
					cx={along.toFixed(1)}
					cy={(middle(layout) + across).toFixed(1)}
					r={radius.toFixed(1)}
					class="{theme.color ? '' : 'fill-muted-foreground/40'} {theme === picked
						? 'stroke-foreground'
						: 'stroke-foreground/20'}"
					fill={theme.color}
					stroke-width={theme === picked ? 2.5 : 0.6}
					opacity={family && theme.family !== family.id && theme !== picked ? 0.13 : 1}
				/>
			{/each}
		</svg>
		<div class="mt-2 flex text-xs text-muted-foreground" aria-hidden="true">
			<div class="flex h-1.5 self-start overflow-hidden rounded-full" style="width:{(1 - (layout.gray * 1.2) / layout.length) * 100}%">
				{#each strip as { id, sample, share } (id)}
					<span style="flex:{share};background:{sample};opacity:{family && id !== family.id ? 0.25 : 1}"></span>
				{/each}
			</div>
			<span class="ml-auto text-center leading-3" style="width:{(layout.gray / layout.length) * 100}%">mostly gray</span>
		</div>
	</div>
{/each}
