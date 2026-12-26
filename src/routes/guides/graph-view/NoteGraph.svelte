<script lang="ts">
	import type { Graph } from './graphs';

	export let graph: Graph;
	/** Says what it shows, for people who can't see it */
	export let label: string;
	/** Colors the notes by their folder and names the topics */
	export let colored = false;
	/** Names every note, for a graph with few of them */
	export let named = false;

	const topics = ['Garden', 'Cooking', 'Lisbon', 'Books'];
	const color = (folder: string) => (colored && topics.includes(folder) ? folder.toLowerCase() : 'plain');

	$: count = graph.notes.map((_, i) => graph.links.filter((link) => link.includes(i)).length);
	$: radius = count.map((links) => (named ? 11 : 13 + 3.4 * Math.sqrt(links)));
	$: xs = graph.notes.map(([, , x]) => x);
	$: ys = graph.notes.map(([, , , y]) => y);
	$: left = (Math.min(...xs) + Math.max(...xs)) / 2;
	$: top = (Math.min(...ys) + Math.max(...ys)) / 2;
	$: size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + (named ? 130 : 110);
	/** One pixel of the drawing at its usual width, so that letters are as large in every graph */
	$: unit = size / 330;

	let near: number | null = null;
	let svg: SVGSVGElement;

	function point(event: PointerEvent) {
		const box = svg.getBoundingClientRect();
		const x = left - size / 2 + ((event.clientX - box.left) / box.width) * size;
		const y = top - size / 2 + ((event.clientY - box.top) / box.height) * size;
		const away = graph.notes.map(([, , noteX, noteY]) => Math.hypot(noteX - x, noteY - y));
		const closest = away.indexOf(Math.min(...away));
		near = away[closest] < 26 * unit ? closest : null;
	}
	$: beside = near === null ? null : new Set([near, ...graph.links.filter((link) => link.includes(near ?? -1)).flat()]);
</script>

<svg
	bind:this={svg}
	viewBox="{left - size / 2} {top - size / 2} {size} {size}"
	role="img"
	aria-label={label}
	on:pointermove={point}
	on:pointerdown={point}
	on:pointerleave={() => (near = null)}
>
	{#each graph.links as [from, to]}
		<line
			x1={graph.notes[from][2]}
			y1={graph.notes[from][3]}
			x2={graph.notes[to][2]}
			y2={graph.notes[to][3]}
			stroke-width={unit}
			class:lit={near === from || near === to}
			class:faint={near !== null && near !== from && near !== to}
		/>
	{/each}
	{#each graph.notes as [name, folder, x, y], i}
		<circle cx={x} cy={y} r={radius[i]} class={color(folder)} class:faint={beside && !beside.has(i)} />
		{#if (named && near === null) || (colored && name === folder && near === null)}
			<text {x} y={y + radius[i] + 14 * unit} font-size={(colored ? 14 : 12) * unit} stroke-width={3 * unit} class:topic={colored}>{name}</text>
		{/if}
	{/each}
	{#if near !== null}
		{@const [name, , x, y] = graph.notes[near]}
		<text
			x={Math.max(left - size / 2 + name.length * 3.6 * unit, Math.min(left + size / 2 - name.length * 3.6 * unit, x))}
			y={y > top + size / 2 - 40 * unit ? y - radius[near] - 6 * unit : y + radius[near] + 15 * unit}
			font-size={14 * unit}
			stroke-width={4 * unit}
			class="topic">{name}</text
		>
	{/if}
</svg>

<style lang="postcss">
	svg {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		touch-action: pan-y;
	}
	line {
		stroke: hsl(var(--muted-foreground) / 0.4);
	}
	line.lit {
		stroke: hsl(var(--foreground));
	}
	line.faint {
		opacity: 0.25;
	}
	circle {
		transition: opacity 120ms;
	}
	circle.faint {
		opacity: 0.2;
	}
	.plain {
		fill: hsl(var(--muted-foreground));
	}
	.garden {
		fill: #059669;
	}
	.cooking {
		fill: #d97706;
	}
	.lisbon {
		fill: #0284c7;
	}
	.books {
		fill: #a855f7;
	}
	text {
		fill: hsl(var(--foreground));
		stroke: hsl(var(--background));
		paint-order: stroke;
		text-anchor: middle;
		pointer-events: none;
	}
	.topic {
		font-weight: 600;
	}
	@media (prefers-reduced-motion: reduce) {
		circle {
			transition: none;
		}
	}
</style>
