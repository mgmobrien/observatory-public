<script lang="ts">
	// Tiles sized by a number, each a link. The places are worked out when the site is
	// built, so the chart is there before any script runs.
	import type { TilePlace, Tiled } from '$lib/page-data';
	import { tipFor } from './pointing';

	export let label: string;
	interface Tile extends Tiled {
		id: string;
		name: string;
		/** The short number on the tile */
		note: string;
		/** What the tile says when someone points at it, after the name */
		detail: string;
		/** What a click does */
		hint: string;
		/** Classes for the tile's colors */
		tone: string;
		href: string;
	}

	export let tiles: Tile[];

	/** The shape that the tiles were laid out for, in src/lib/server/treemap.ts */
	export let shape: 'tall' | 'flat' | 'full' = 'tall';
	/** Set when the links stay on this page */
	export let noscroll = false;

	const place = (prefix: string, [x, y, w, h, font]: TilePlace) =>
		`--${prefix}x:${x};--${prefix}y:${y};--${prefix}w:${w};--${prefix}h:${h};--${prefix}f:${Math.abs(font)}`;
</script>

<div class="chart {shape}">
	<ul aria-label={label}>
		{#each tiles as { id, name, note, detail, hint, tone, href, wide, narrow } (id)}
			<li
				class:only-wide={!narrow}
				class:cut-wide={wide[4] < 0}
				class:cut-narrow={narrow && narrow[4] < 0}
				class:empty-wide={!wide[4]}
				class:tall-wide={wide[3] > wide[2]}
				class:tall-narrow={narrow && narrow[3] > narrow[2]}
				class:empty-narrow={narrow && !narrow[4]}
				style="{place('w', wide)};{narrow ? place('n', narrow) : ''}"
			>
				<a
					{href}
					aria-label="{name}, {detail}"
					class={tone}
					data-sveltekit-noscroll={noscroll || undefined}
					use:tipFor={{ value: name, note: detail, hint, tap: true }}
				>
					<span class="name">{name}</span>
					<span class="tabular-nums opacity-90">{note}</span>
				</a>
			</li>
		{/each}
	</ul>
</div>

<style>
	/* All sizes are shares of the chart's width, so nothing moves while the page loads */
	.chart {
		container-type: inline-size;
	}
	.tall {
		--wide-height: 68;
		--wide-font: 1.6;
		--narrow-height: 120;
	}
	.flat {
		--wide-height: 26;
		--wide-font: 1;
		--narrow-height: 95;
	}
	.full {
		--wide-height: 40;
		--wide-font: 0.8;
		--narrow-height: 140;
	}
	ul {
		position: relative;
		height: calc(var(--narrow-height) * 1cqw);
		overflow: hidden;
		border-radius: 0.75rem;
	}
	li {
		--x: var(--nx);
		--y: var(--ny);
		--w: var(--nw);
		--h: var(--nh);
		--f: var(--nf);
		position: absolute;
		left: calc(var(--x) * 1cqw);
		top: calc(var(--y) * 1cqw);
		width: calc(var(--w) * 1cqw);
		height: calc(var(--h) * 1cqw);
		padding: 1px;
	}
	.only-wide {
		display: none;
	}
	a {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		overflow: hidden;
		border-radius: 3px;
		padding: 0.6cqw 0.8cqw;
		font-size: calc(var(--f) * 1cqw);
		line-height: 1.2;
		font-weight: 600;
		transition: filter 0.15s;
	}
	a:hover {
		filter: brightness(1.15);
	}
	a:focus-visible {
		outline: 3px solid currentColor;
		outline-offset: -4px;
	}
	/* Only the number, along the longer side */
	.empty-narrow .name {
		display: none;
	}
	.empty-narrow a {
		align-items: center;
		justify-content: center;
		padding: 0;
		font-size: 3.2cqw;
	}
	.empty-narrow.tall-narrow a {
		writing-mode: vertical-rl;
	}
	.cut-narrow .name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	@container (min-width: 480px) {
		ul {
			height: calc(var(--wide-height) * 1cqw);
		}
		li {
			--x: var(--wx);
			--y: var(--wy);
			--w: var(--ww);
			--h: var(--wh);
			--f: var(--wf);
		}
		.only-wide {
			display: block;
		}
		.empty-narrow a {
			align-items: stretch;
			justify-content: flex-start;
			padding: 0.6cqw 0.8cqw;
			font-size: calc(var(--f) * 1cqw);
		}
		.empty-narrow.tall-narrow a {
			writing-mode: horizontal-tb;
		}
		.empty-narrow .name {
			display: inline;
		}
		.empty-wide .name {
			display: none;
		}
		.empty-wide a {
			align-items: center;
			justify-content: center;
			padding: 0;
			font-size: calc(var(--wide-font) * 1cqw);
		}
		.empty-wide.tall-wide.tall-wide a {
			writing-mode: vertical-rl;
		}
		.cut-narrow .name {
			white-space: normal;
		}
		.cut-wide .name {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}
	}
</style>
