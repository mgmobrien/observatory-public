<script lang="ts">
	// Plugins on two scales from 1 to 10. See src/lib/two-by-two.ts.
	import type { NamedPlugin, Scale, TwoByTwoChart } from '$lib/two-by-two';
	import ChartKey from './ChartKey.svelte';
	import { LINE_COLORS } from './colors';
	import { placeNames, type Placed, type Size } from './place-names';
	import { tipFor } from './pointing';

	export let chart: TwoByTwoChart<NamedPlugin>;
	export let label: string;
	/** The plugin that the page is about, which is drawn larger and always named */
	export let self: string | undefined = undefined;

	const WIDE: Size = {
		width: 1000,
		height: 600,
		letter: 7,
		step: 19,
		described: true
	};
	const NARROW: Size = {
		width: 330,
		height: 500,
		letter: 6.6,
		step: 15,
		described: false
	};
	// Three colors that stay apart in any pair for color-blind readers. A fourth group is a ring.
	const TONES = [
		LINE_COLORS[0].fill,
		LINE_COLORS[2].fill,
		LINE_COLORS[1].fill,
		'bg-[radial-gradient(circle,hsl(var(--card))_30%,#8a8a94_36%)]'
	];

	const HERE: Placed = { dx: 0, dy: 0, name: null };

	let hidden = new Set<string>();

	$: ({ key, groups, x, y, corners } = chart);
	$: shown = chart.plugins
		.filter(({ id, group }) => id === self || !hidden.has(String(group)))
		.sort((a, b) => Number(b.id === self) - Number(a.id === self));
	$: wide = placeNames(shown, corners, WIDE);
	$: narrow = placeNames(shown, corners, NARROW);
	$: items = groups.map((label, i) => ({
		id: String(i),
		label,
		shape: 'dot' as const,
		tone: TONES[i]
	}));

	const says = ({ short, rungs }: Scale, score: number) => {
		const rung = rungs[score - 1];
		// A scale that counts features already gives the number
		return /^\d/.test(rung) ? `${short} ${rung}` : `${short} ${score} of 10: ${rung}`;
	};
	/** Where a dot and its name stand on a wide (w) and a narrow (n) chart, for the styles below */
	const position = (size: 'w' | 'n', { dx, dy, name }: Placed) =>
		`--${size}x:${dx}px;--${size}y:${dy}px;` +
		(name
			? `--${size}name:translate(calc(${-100 * name.shift}% + ${name.x}px), calc(-50% + ${name.y}px));`
			: '');
</script>

<div class="pane chart-pane" style:--glow="#3b82f6">
<div class="two-by-two">
	{#if key}
		<p class="text-sm font-medium">{key}</p>
		<ChartKey {items} bind:hidden class="mb-3" />
	{/if}
	<p class="mb-1 text-center text-sm font-semibold"><span aria-hidden="true">↑</span> {y.high}</p>
	<div class="plot relative rounded-lg border">
		{#each corners as [name, text], i (i)}
			<div
				class="corner absolute text-xs text-muted-foreground {i % 2 ? 'right-2.5 text-right' : 'left-2.5'}"
				style="--w:{(wide.corners[i] / WIDE.height) * 100}%;--n:{(narrow.corners[i] /
					NARROW.height) *
					100}%"
			>
				<span class="block font-semibold">{name}</span>
				<span class="about">{text}</span>
			</div>
		{/each}
		<ul aria-label={label}>
			{#each shown as { id, name, x: across, y: up, group } (id)}
				<li
					class="absolute"
					class:own={id === self}
					style="left:{across * 10 - 5}%;top:{105 - up * 10}%;{position('w', wide.placed.get(id) ?? HERE)}{position('n', narrow.placed.get(id) ?? HERE)}"
				>
					<a
						href="/plugins/{id}"
						aria-label="{name}. {says(x, across)}. {says(y, up)}."
						aria-current={id === self ? 'page' : undefined}
						use:tipFor={{
							value: name,
							note: `${says(x, across)}. ${says(y, up)}.`,
							hint: id === self ? undefined : 'Open its page',
							tap: true
						}}
						class="relative block rounded-full ring-2 ring-card {TONES[group]}"
					>
						<span
							class="name pointer-events-none absolute whitespace-nowrap text-xs font-semibold text-foreground"
							class:on-wide={wide.placed.get(id)?.name}
							class:on-narrow={narrow.placed.get(id)?.name}>{name}</span
						>
					</a>
				</li>
			{/each}
		</ul>
	</div>
	<div class="ends mt-1.5 text-sm font-semibold">
		<span class="text-left"><span aria-hidden="true">←</span> {x.low}</span>
		<span class="bottom text-center"><span aria-hidden="true">↓</span> {y.low}</span>
		<span class="text-right">{x.high} <span aria-hidden="true">→</span></span>
	</div>
</div>
</div>

<style>
	.two-by-two {
		container-type: inline-size;
	}
	.plot {
		height: 500px;
		background:
			linear-gradient(hsl(var(--border)), hsl(var(--border))) 50% 0 / 2px 100% no-repeat,
			linear-gradient(hsl(var(--border)), hsl(var(--border))) 0 50% / 100% 2px no-repeat;
	}
	.ends {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.25rem 1rem;
	}
	.bottom {
		grid-row: 1;
		grid-column: 1 / -1;
	}
	.corner {
		top: var(--n);
		max-width: 44%;
		line-height: 1.4;
	}
	.about {
		display: none;
	}
	li {
		transform: translate(calc(-50% + var(--nx)), calc(-50% + var(--ny)));
	}
	a {
		width: 12px;
		height: 12px;
	}
	.own {
		z-index: 1;
	}
	.own a {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	.own .name {
		padding: 0 5px;
	}
	/* A larger target than the dot itself */
	a::before {
		content: '';
		position: absolute;
		inset: -5px;
	}
	.name {
		display: none;
		left: 50%;
		top: 50%;
		line-height: 16px;
		text-shadow:
			0 0 3px hsl(var(--card)),
			0 0 3px hsl(var(--card)),
			0 0 3px hsl(var(--card));
	}
	.on-narrow {
		display: block;
		transform: var(--nname);
	}
	@container (min-width: 640px) {
		.plot {
			height: 600px;
		}
		.ends {
			grid-template-columns: 1fr 1fr 1fr;
		}
		.bottom {
			grid-area: auto;
		}
		.corner {
			top: var(--w);
		}
		.about {
			display: block;
		}
		li {
			transform: translate(calc(-50% + var(--wx)), calc(-50% + var(--wy)));
		}
		a {
			width: 14px;
			height: 14px;
		}
		.name {
			display: none;
		}
		.on-wide {
			display: block;
			transform: var(--wname);
		}
	}
	a:hover,
	a:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	li:hover,
	li:focus-within {
		z-index: 2;
	}
</style>
