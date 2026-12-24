<script lang="ts">
	// Every listed plugin as a dot in a night sky. It is drawn on a canvas, since 12,000 elements
	// would make the page slow. See src/lib/downloads/sky.ts for what the page holds.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onDestroy, onMount, tick as afterUpdate } from 'svelte';
	import { AUTOMATIC_REVIEW_DATE } from '$lib/departed-plugins';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { formatCompact, formatCount, longDate, shortDate } from '$lib/downloads/axis';
	import { placeTip, points, pointing, speak, tip } from '$lib/downloads/pointing';
	import {
		SKY_FLOOR,
		skyHeight,
		unpackHeights,
		unpackMembers,
		type SkyData,
		type SkyPlugins,
		type SkyStar
	} from '$lib/downloads/sky';
	import { PAGE_DATA_PATH } from '$lib/page-data';

	export let picture: SkyData & {
		/** Plugins that belong to what is being listed, and how many of them are green */
		shown: number;
		shownReviewed: number;
		/** Which ones those are, or null for all */
		members: string | null;
		/** The most downloaded ones of each color */
		stars: SkyStar[];
	};
	/** Set when only one category is listed */
	export let category: string | undefined = undefined;

	const OLD = '199, 210, 254';
	const NEW = '52, 211, 153';
	/** How far from a dot, in pixels, it still answers */
	const REACH = 28;
	const LINES = [100, 10_000, 1_000_000];
	const LETTER = 7;
	const MOVE_MS = 500;

	const { count, reviewed, years } = picture;
	const totals = unpackHeights(picture.heights);
	const isShown = picture.members ? unpackMembers(picture.members, count) : null;
	const shown = Array.from({ length: count }, (_, at) => at).filter((at) => !isShown || isShown[at]);

	let measure: 'total' | 'week' = 'total';
	let heights = totals;
	let top = picture.top;
	let floor = SKY_FLOOR;
	let details: SkyPlugins | null = null;
	let failed = false;
	let loading: Promise<void> | undefined;

	let sky: HTMLElement;
	let canvas: HTMLCanvasElement;
	let marker: HTMLElement | undefined;
	let width = 0;
	let height = 0;
	let titleHeight = 0;
	let frame = 0;
	/** Where the pointer was while the names were still loading */
	let waiting: { x: number; y: number } | null = null;

	/** Position in `order` of the plugin being read */
	let index: number | null = null;
	// From the least to the most downloaded, so that the keyboard starts with the most downloaded
	$: order = [...shown].sort((a, b) => heights[a] - heights[b]);
	$: rankOf = new Map(order.map((at, rank) => [at, rank]));
	$: active = index === null ? null : order[index];

	$: padding = width < 640 ? 10 : 20;
	$: ceiling = width < 640 ? 24 : 34;
	const left = (at: number, width: number, padding: number) =>
		padding + (at / Math.max(1, count - 1)) * (width - 2 * padding);
	const down = (share: number, height: number, ceiling: number) =>
		ceiling + (1 - share) * (height - ceiling - 14);
	const radius = (share: number, width: number) =>
		(width < 640 ? 0.5 : 0.7) + (width < 640 ? 3 : 4.6) * share ** 4;

	$: names = nameStars(width, height, heights, measure, details, titleHeight);
	$: draw(width, height, heights);

	/** Names the most downloaded plugins of both colors where no other name is in the way */
	function nameStars(
		width: number,
		height: number,
		heights: number[],
		measure: string,
		details: SkyPlugins | null,
		titleHeight: number
	) {
		if (!width) return [];
		const stars =
			measure === 'week' && details
				? [...shown]
						.sort((a, b) => heights[b] - heights[a])
						.slice(0, 60)
						.map((at) => ({ at, name: details.names[at] }))
				: picture.stars;
		const ranked = [...stars].sort((a, b) => heights[b.at] - heights[a.at]);
		const [first, second] = [
			ranked.filter(({ at }) => at < reviewed),
			ranked.filter(({ at }) => at >= reviewed)
		];
		const chosen: Array<SkyStar & { x: number; y: number; right: number }> = [];
		const limit = width < 640 ? 8 : 26;
		for (const star of ranked.flatMap((_, i) => [...first.slice(i, i + 1), ...second.slice(i, i + 1)])) {
			if (chosen.length === limit) break;
			const x = left(star.at, width, padding) + radius(heights[star.at], width) + 5;
			const y = down(heights[star.at], height, ceiling);
			const right = x + star.name.length * LETTER;
			if (right > width - 4) continue;
			// From this width on, the title stands in the picture's upper right corner
			if (width >= 600 && right > width * 0.54 - 24 && y < titleHeight + 36) continue;
			if (chosen.some((other) => Math.abs(other.y - y) < 17 && x < other.right + 14 && right > other.x - 14))
				continue;
			chosen.push({ ...star, x, y, right });
		}
		return chosen;
	}

	/** Leaves out years that would run into another label */
	function labelYears(width: number) {
		const chosen: typeof years = [];
		const x = (at: number) => (at / count) * width;
		for (const year of years) {
			const last = chosen[chosen.length - 1];
			if (last && x(year.at) - x(last.at) < 38) continue;
			// The label at the first green plugin is about 130 pixels wide
			if (reviewed < count && x(year.at) > x(reviewed) - 38 && x(year.at) < x(reviewed) + 140) continue;
			chosen.push(year);
		}
		return chosen;
	}

	const glows = new Map<string, HTMLCanvasElement>();
	/** A soft light, drawn once for each color and then copied */
	function glowOf(color: string) {
		const known = glows.get(color);
		if (known) return known;
		const glow = document.createElement('canvas');
		glow.width = glow.height = 64;
		const context = glow.getContext('2d')!;
		const light = context.createRadialGradient(32, 32, 0, 32, 32, 32);
		light.addColorStop(0, `rgba(${color}, 0.55)`);
		light.addColorStop(1, `rgba(${color}, 0)`);
		context.fillStyle = light;
		context.fillRect(0, 0, 64, 64);
		glows.set(color, glow);
		return glow;
	}

	function draw(width: number, height: number, heights: number[]) {
		const context = canvas?.getContext('2d');
		if (!context || !width) return;
		const scale = Math.min(2, window.devicePixelRatio || 1);
		if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
			canvas.width = Math.round(width * scale);
			canvas.height = Math.round(height * scale);
		}
		context.setTransform(scale, 0, 0, scale, 0, 0);
		context.clearRect(0, 0, width, height);
		for (let at = 0; at < count; at++) {
			const share = heights[at];
			// Unknown downloads, or none
			if (share < 0) continue;
			const color = at < reviewed ? OLD : NEW;
			const lit = !isShown || isShown[at];
			const x = left(at, width, padding);
			const y = down(share, height, ceiling);
			const size = radius(share, width);
			if (lit && share > 0.72) {
				const reach = size * 5;
				context.drawImage(glowOf(color), x - reach, y - reach, 2 * reach, 2 * reach);
			}
			context.fillStyle = `rgba(${color}, ${lit ? (0.5 + 0.5 * share).toFixed(2) : 0.13})`;
			context.beginPath();
			context.arc(x, y, isShown && lit ? size + 0.6 : size, 0, 2 * Math.PI);
			context.fill();
		}
	}

	function load() {
		loading ??= fetch(`${PAGE_DATA_PATH}/sky-plugins.json?${picture.dataDate}`)
			.then((response) => {
				if (!response.ok) throw new Error(`${response.status}`);
				return response.json();
			})
			.then((plugins: SkyPlugins) => {
				// A page from before the nightly update can't use a file from after it
				if (plugins.dataDate !== picture.dataDate || plugins.ids.length !== count)
					throw new Error('The site was updated');
				details = plugins;
				failed = false;
				if (waiting) read(find(waiting.x, waiting.y), false);
			})
			.catch(() => {
				// Not tried again, because every move of the pointer would ask for the file
				failed = true;
			});
		return loading;
	}

	/** The nearest plugin, where a name also counts as its plugin */
	function find(x: number, y: number): number | null {
		if (!details) {
			waiting = { x, y };
			load();
			return null;
		}
		const named = names.find(
			(star) => x >= star.x - 4 && x <= star.right && Math.abs(star.y - y) < 9
		);
		if (named) return rankOf.get(named.at) ?? null;
		let best: number | null = null;
		let closest = REACH;
		for (const at of shown) {
			if (heights[at] < 0) continue;
			const distance =
				Math.hypot(left(at, width, padding) - x, down(heights[at], height, ceiling) - y) -
				radius(heights[at], width);
			if (distance < closest) {
				closest = distance;
				best = at;
			}
		}
		// A finger rarely hits the same dot twice, so a tap beside the one shown means that one
		if (active !== null && matchMedia('(hover: none)').matches) {
			const again = Math.hypot(
				left(active, width, padding) - x,
				down(heights[active], height, ceiling) - y
			);
			if (again < REACH) best = active;
		}
		return best === null ? null : rankOf.get(best)!;
	}

	async function read(next: number | null, byKey: boolean) {
		if (next === null) {
			index = null;
			tip.set(null);
			return;
		}
		if (!details) await load();
		if (!details) return;
		index = next;
		const at = order[next];
		const week = details.weeks[at];
		const text = {
			value: details.names[at],
			note: `${formatCount(details.totals[at])} downloads in total, ${
				week === null ? 'with no count' : formatCount(week)
			} this week. Arrived ${shortDate(details.arrived[at])}.`,
			hint: 'Open its page'
		};
		await afterUpdate();
		if (index !== next || !marker) return;
		placeTip(marker, 0.5, text);
		if (byKey) speak(text);
	}

	/** A finger leaves at once, but still waits for an answer */
	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') waiting = null;
	}

	/** The picture is one link, which leads nowhere between the dots */
	function follow(event: MouseEvent) {
		if (index === null) event.preventDefault();
	}

	async function change(wanted: 'total' | 'week') {
		tip.set(null);
		index = null;
		let to = totals;
		let highest = picture.top;
		if (wanted === 'week') {
			await load();
			// Someone can switch back while the file loads
			if (measure !== wanted) return;
			if (!details) {
				measure = 'total';
				return;
			}
			const { weeks } = details;
			highest = Math.max(10, ...weeks.map((week) => week ?? 0));
			to = weeks.map((week) => (week === null ? -1 : skyHeight(week, highest, 1)));
		}
		top = highest;
		floor = wanted === 'week' ? 1 : SKY_FLOOR;
		move(to);
	}

	function move(to: number[]) {
		cancelAnimationFrame(frame);
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
			heights = to;
			return;
		}
		const from = heights;
		const start = performance.now();
		const step = (now: number) => {
			const share = Math.min(1, (now - start) / MOVE_MS);
			const eased = 1 - (1 - share) ** 3;
			if (share === 1) heights = to;
			else {
				draw(
					width,
					height,
					to.map((end, at) => (end < 0 || from[at] < 0 ? end : from[at] + (end - from[at]) * eased))
				);
				frame = requestAnimationFrame(step);
			}
		};
		frame = requestAnimationFrame(step);
	}

	let started = false;
	onMount(() => {
		started = true;
		draw(width, height, heights);
	});
	$: if (started) change(measure);
	onDestroy(() => {
		if (!started) return;
		cancelAnimationFrame(frame);
		tip.set(null);
	});
</script>

<section aria-labelledby="sky-title" class="mb-8 mt-4 text-zinc-50">
	<div class="overflow-hidden rounded-xl bg-zinc-950 ring-1 ring-border">
		<div class="relative">
			<div
				bind:clientHeight={titleHeight}
				class="px-4 pt-5 sm:pointer-events-none sm:absolute sm:right-6 sm:top-6 sm:z-10 sm:w-[44%] sm:p-0"
			>
				<h2
					id="sky-title"
					class="text-balance text-2xl font-semibold leading-[1.08] tracking-tight sm:text-3xl lg:text-4xl xl:text-[2.75rem]"
				>
					{Math.round((picture.shownReviewed / picture.shown) * 100)}% of the {category
						? `${category} plugins`
						: 'plugins'} in Obsidian's list arrived since May 2026
				</h2>
				<p class="mt-2 text-sm text-zinc-300">
					Each dot is a plugin, in the order they arrived. {category
						? `The bright ones are in ${category}, and higher`
						: 'Higher and brighter'} means more downloads.
					{#if reviewed < count}
						<span class="mt-1 block">
							<span
								class="mr-1 inline-block h-2.5 w-2.5 translate-y-px rounded-full bg-emerald-400"
								aria-hidden="true"
							></span>
							Arrived since Obsidian began reviewing plugins automatically.
						</span>
					{/if}
				</p>
			</div>
			<div class="relative h-[22rem] sm:h-[30rem]" bind:clientWidth={width} bind:clientHeight={height}>
				<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
				{#if height}
					{#each LINES.filter((line) => line < top) as line (line)}
						<span
							class="pointer-events-none absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-zinc-300"
							style="top:{down(skyHeight(line, top, floor), height, ceiling)}px;text-shadow:0 0 4px #09090b,0 0 4px #09090b,0 0 4px #09090b"
							aria-hidden="true">{formatCompact(line)}</span
						>
					{/each}
				{/if}
				{#each names as { at, name, x, y } (at)}
					<span
						class="pointer-events-none absolute -translate-y-1/2 whitespace-nowrap text-xs text-zinc-200"
						style="left:{x}px;top:{y}px;text-shadow:0 0 4px #09090b,0 0 4px #09090b"
						aria-hidden="true">{name}</span
					>
				{/each}
				{#if active !== null}
					<span
						bind:this={marker}
						class="pointer-events-none absolute h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
						style="left:{left(active, width, padding)}px;top:{down(heights[active], height, ceiling)}px"
					></span>
				{/if}
				<a
					bind:this={sky}
					href={details && active !== null ? `/plugins/${details.ids[active]}` : '/plugins'}
					class="absolute inset-0 touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 {active ===
					null
						? 'cursor-default'
						: ''}"
					aria-label="Every plugin by order of arrival and downloads. Use the arrow keys to go from the most downloaded to the next, and Enter to open one."
					draggable="false"
					data-testid="sky"
					use:pointing={{
						at: points(order.length),
						find,
						index,
						read,
						choose: () => tip.set(null)
					}}
					on:pointerleave={leave}
					on:click={follow}
				></a>
			</div>
		</div>
		<div class="relative mx-[10px] h-7 border-t border-zinc-700 text-xs text-zinc-400 sm:mx-5" aria-hidden="true">
			{#each labelYears(width) as { year, at } (year)}
				<span class="absolute top-1.5" style="left:{(at / count) * 100}%">{year}</span>
			{/each}
			{#if reviewed < count}
				<span
					class="absolute top-1.5 whitespace-nowrap border-l border-emerald-400 pl-1.5 text-emerald-300"
					style="left:{(reviewed / count) * 100}%">Since {longDate(AUTOMATIC_REVIEW_DATE)}</span
				>
			{/if}
		</div>
	</div>
	<div class="mt-3 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 text-foreground">
		<p class="max-w-3xl flex-[1_1_20rem] text-sm text-muted-foreground">
			Each label on the right is a hundred times the one below. Obsidian began reviewing plugins
			automatically on {longDate(AUTOMATIC_REVIEW_DATE)}. Downloads include updates.
			<a class="text-link font-medium" href="/leaders">Compare the most downloaded plugins over time</a>
		</p>
		<SegmentedControl
			label="Height"
			options={[
				{ value: 'total', label: 'Downloads in total' },
				{ value: 'week', label: 'This week' }
			]}
			bind:value={measure}
		/>
	</div>
	{#if failed}
		<p role="alert" class="mt-2 text-sm text-destructive">
			The names didn't load. Reload the page to try again.
		</p>
	{/if}
	{#if !category}<div class="mt-2 flex justify-end"><ShareButton chart="sky" /></div>{/if}
</section>
