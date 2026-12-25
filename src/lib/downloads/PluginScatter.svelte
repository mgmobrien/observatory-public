<script lang="ts">
	// Plugins as dots by their downloads or stars, on a scale where each step multiplies. `x` is a share
	// of the width, and whoever uses the chart says below it what `x` means.
	import { formatCompact, formatCount } from './axis';
	import ChartKey, { type KeyItem } from './ChartKey.svelte';
	import { tipFor } from './pointing';

	interface Dot {
		id: string;
		name: string;
		/** At least 1. Its height on the chart. */
		value: number;
		/** 0 to 100 */
		x: number;
		/** What follows the number, such as "downloads this week" */
		note: string;
		/** Drawn in orange. `colors` says what that means. */
		highlight: boolean;
		/** Where it leads when the plugin has no page here, such as to GitHub */
		href?: string;
	}

	export let label: string;
	/** What the orange dots have in common, and the blue ones */
	export let colors: { orange: string; blue: string };
	/** Highest first. The names of the first ones show when there is room. */
	export let dots: Dot[];
	/** Pixels of the drawing on a computer, and how many names it can hold */
	export let wide = { width: 660, height: 420, letter: 7.2, count: 14 };
	/** Set when every plugin is also listed below, so that the keyboard stops at named dots only */
	export let listed = false;
	/** The plugin that the page is about, in green, larger and always named */
	export let self: string | undefined = undefined;
	/** Leaves out names that would lie on another dot. Always so on a page about one plugin. */
	export let clear = false;

	const LINES = [1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000];
	const NARROW = { width: 310, height: 380, letter: 7.2, count: 7 };

	/** The groups that the reader switched off in the key */
	export let hidden = new Set<string>();
	const groupOf = ({ id, highlight }: Dot) => (id === self ? 'self' : highlight ? 'orange' : 'blue');
	$: own = dots.find(({ id }) => id === self);
	$: key = [
		own && { id: 'self', label: own.name, shape: 'dot', tone: 'bg-emerald-600' },
		{ id: 'orange', label: colors.orange, shape: 'dot', tone: 'bg-orange-500/85' },
		{ id: 'blue', label: colors.blue, shape: 'dot', tone: 'bg-blue-600/60 dark:bg-blue-400/60' }
	].filter(Boolean) as KeyItem[];
	$: drawn = dots.filter((dot) => !hidden.has(groupOf(dot)));

	$: low = Math.log10(Math.max(1, (drawn[drawn.length - 1]?.value ?? 1) * 0.85));
	$: high = Math.log10((drawn[0]?.value ?? 100) * 1.25);
	$: height = (value: number) => ((Math.log10(value) - low) / (high - low)) * 100;
	$: lines = LINES.filter((line) => height(line) > 0 && height(line) < 100);

	$: placed = drawn.map((dot) => ({ ...dot, y: 100 - height(dot.value) }));
	// Both colors get names, taking turns from the highest
	$: naming = takeTurns(
		placed.filter(({ highlight }) => !highlight),
		placed.filter(({ highlight }) => highlight)
	);
	$: ownDot = placed.filter(({ id }) => id === self);
	$: wideNames = chooseNames([...ownDot, ...naming], wide);
	$: narrowNames = chooseNames([...ownDot, ...naming], NARROW);

	const takeTurns = <T,>(first: T[], second: T[]): T[] =>
		Array.from({ length: Math.max(first.length, second.length) }, (_, i) => [
			...first.slice(i, i + 1),
			...second.slice(i, i + 1)
		]).flat();

	/** Names the highest plugins whose names don't cover another one */
	function chooseNames(
		dots: Array<Dot & { y: number }>,
		size: typeof NARROW
	): Set<string> {
		const boxes: Array<{ left: number; right: number; y: number }> = [];
		const chosen = new Set<string>();
		for (const { id, name, x, y } of dots) {
			if (chosen.size === size.count) break;
			if (chosen.has(id)) continue;
			const length = Math.min(name.length * size.letter, 150) + 12;
			const at = (x / 100) * size.width;
			const [left, right] = x > 60 ? [at - length, at + 8] : [at - 8, at + length];
			const top = (y / 100) * size.height;
			const free = boxes.every(
				(box) => Math.abs(box.y - top) > 17 || box.left > right || box.right < left
			);
			// A page about one plugin has few dots, so names can stay off them
			const covers = (dot: { id: string; x: number; y: number }) => {
				const across = (dot.x / 100) * size.width;
				return (
					dot.id !== id &&
					Math.abs((dot.y / 100) * size.height - top) < 11 &&
					across > left - 4 &&
					across < right + 4
				);
			};
			if ((self || clear) && id !== self && placed.some(covers)) continue;
			if (left < -8 || right > size.width + 8 || !free) continue;
			boxes.push({ left, right, y: top });
			chosen.add(id);
		}
		return chosen;
	}
</script>

<div class="scatter flex h-full min-h-[24rem] flex-col">
	<ChartKey class="mb-2" items={key} bind:hidden />
	<div class="relative ml-9 flex-1 border-b border-foreground/40">
		{#each lines as line (line)}
			<div
				class="absolute inset-x-0 border-t text-xs text-muted-foreground"
				style="bottom:{height(line)}%"
				aria-hidden="true"
			>
				<span class="absolute -left-2 -translate-x-full -translate-y-1/2 tabular-nums"
					>{formatCompact(line)}</span
				>
			</div>
		{/each}
		<ul aria-label={label}>
			{#each placed as { id, name, note, value, x, y, highlight, href } (id)}
				<li
					class="absolute"
					class:named={wideNames.has(id) || narrowNames.has(id)}
					style="left:{x}%;top:{y}%"
				>
					<a
						href={href ?? `/plugins/${id}`}
						rel={href && 'nofollow'}
						data-mark
						aria-label="{name}, {formatCount(value)} {note}"
						use:tipFor={{
							value: name,
							note: `${formatCount(value)} ${note}`,
							hint: id === self ? undefined : href ? 'Open it on GitHub' : 'Open its page',
							tap: true
						}}
						tabindex={listed && !wideNames.has(id) && !narrowNames.has(id) ? -1 : undefined}
						class:highlight
						class:self={id === self}
						aria-current={id === self ? 'page' : undefined}
						class:wide-name={wideNames.has(id)}
						class:narrow-name={narrowNames.has(id)}
						class:to-left={x > 60}
						class="block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-1 ring-ground"
					>
						<span
							class="label pointer-events-none absolute top-1/2 max-w-[150px] -translate-y-1/2 truncate whitespace-nowrap text-xs font-semibold"
							>{name}</span
						>
					</a>
				</li>
			{/each}
		</ul>
	</div>
	<div class="ml-9 pt-1.5 text-xs text-muted-foreground" aria-hidden="true">
		<slot name="axis" />
	</div>
</div>

<style>
	.scatter {
		container-type: inline-size;
	}
	a {
		background: var(--dot);
	}
	.highlight {
		background: rgb(249 115 22 / 0.85);
	}
	.self {
		width: 1.25rem;
		height: 1.25rem;
		background: rgb(5 150 105);
	}
	.scatter {
		--dot: rgb(37 99 235 / 0.6);
	}
	:global(.dark) .scatter {
		--dot: rgb(96 165 250 / 0.6);
	}
	.named {
		z-index: 1;
	}
	/* A larger target than the dot itself */
	a::before {
		content: '';
		position: absolute;
		inset: -5px;
	}
	.label {
		display: none;
		text-shadow:
			0 0 3px hsl(var(--card)),
			0 0 3px hsl(var(--card)),
			0 0 3px hsl(var(--card));
		left: calc(100% + 4px);
	}
	.to-left .label {
		left: auto;
		right: calc(100% + 4px);
	}
	.narrow-name .label {
		display: block;
	}
	@container (min-width: 480px) {
		.label,
		.narrow-name .label {
			display: none;
		}
		.wide-name .label {
			display: block;
		}
	}
	a:hover,
	a:focus-visible {
		z-index: 1;
		outline: 2px solid currentColor;
		outline-offset: 1px;
	}
	li:hover,
	li:focus-within {
		z-index: 2;
	}
</style>
