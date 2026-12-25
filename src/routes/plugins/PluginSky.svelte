<script lang="ts">
	// Every listed plugin as a dot in a night sky. It is drawn on a canvas, since 12,000 elements
	// would make the page slow. See src/lib/downloads/sky.ts for what the page holds, and
	// sky-arrange.ts for the ways to arrange the dots.
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { onDestroy, onMount, tick as afterUpdate } from 'svelte';
	import { AUTOMATIC_REVIEW_DATE } from '$lib/departed-plugins';
	import SegmentedControl from '$lib/downloads/SegmentedControl.svelte';
	import { formatCompact, formatCount, formatDate, longDate, shortDate } from '$lib/downloads/axis';
	import { placeTip, points, pointing, speak, tip } from '$lib/downloads/pointing';
	import {
		SKY_FLOOR,
		skyHeight,
		unpackHeights,
		unpackMembers,
		type SkyData,
		type SkyMore,
		type SkyPlugins,
		type SkyStar
	} from '$lib/downloads/sky';
	import {
		across,
		arrivalSpans,
		clusters as clusterUp,
		FULL,
		isFull,
		joinYears,
		valueSpans,
		zoomed,
		type Arrangement,
		type Cluster,
		type Span,
		type View
	} from '$lib/downloads/sky-arrange';
	import { PAGE_DATA_PATH } from '$lib/page-data';

	export let picture: SkyData & {
		/** Plugins that belong to what is being listed, and how many of them are green */
		shown: number;
		shownReviewed: number;
		/** Which ones those are, or null for all */
		members: string | null;
		/** The most downloaded ones of each color */
		stars: SkyStar[];
		/** The plugin that gets its name in every view where plugins are named */
		alwaysNamed: number | null;
	};
	/** Set when only one category is listed */
	export let category: string | undefined = undefined;

	const OLD = '199, 210, 254';
	const NEW = '52, 211, 153';
	const OLD_FILL = `rgb(${OLD})`;
	const NEW_FILL = `rgb(${NEW})`;
	/** Dots below this radius are drawn as squares while they move */
	const SMALL = 1.3;
	/** How far from a dot, in pixels, it still answers */
	const REACH = 28;
	const LETTER = 7;
	const MOVE_MS = 900;
	/** The last dot leaves this much later than the first */
	const SPREAD_MS = 350;

	const { count, reviewed, years } = picture;
	const totals = unpackHeights(picture.heights);
	const isShown = picture.members ? unpackMembers(picture.members, count) : null;

	let measure: 'total' | 'week' = 'total';
	let arrangement: Arrangement = 'arrival';
	/** What the picture shows now, which waits for the data of what was chosen */
	let laid: Arrangement = 'arrival';
	let heights = totals;
	let top = picture.top;
	let floor = SKY_FLOOR;
	let details: SkyPlugins | null = null;
	let more: SkyMore | null = null;
	let failed = false;
	let loading: Promise<void> | undefined;
	let loadingMore: Promise<void> | undefined;

	let view: View = FULL;
	/** The views to go back to, and what each one was a part of */
	interface Step {
		view: View;
		/** The chosen part and its neighbors, unless someone zoomed freely */
		parts: Part[] | null;
		at: number;
	}
	/** A cluster, or what stands between two places from left to right */
	interface Part {
		x0: number;
		x1: number;
		/** "535 plugins arrived in 2023" without the number */
		what: string;
		label: string;
		cluster?: Cluster;
	}
	let steps: Step[] = [];
	$: step = steps[steps.length - 1] as Step | undefined;
	$: part = step?.parts?.[step.at];

	let sky: HTMLElement;
	let heading: HTMLElement;
	let canvas: HTMLCanvasElement;
	let marker: HTMLElement | undefined;
	let width = 0;
	let height = 0;
	let titleHeight = 0;
	let frame = 0;
	let started = false;
	let moving = false;
	/** Where the pointer was while the names were still loading */
	let waiting: { x: number; y: number } | null = null;

	/** The places from 0 to 1 in this arrangement */
	let placeX = across('arrival', count, null);
	let placeY = Float32Array.from(totals);
	let clusters: Cluster[] = [];
	/** What is on the screen now, in pixels. `light` is 0 for a plugin that isn't shown. */
	interface Dots {
		x: Float32Array;
		y: Float32Array;
		size: Float32Array;
		light: Float32Array;
	}
	let dots: Dots | null = null;

	/** Position in `order` of the plugin being read */
	let index: number | null = null;
	/** The plugins in view, from the least to the most downloaded, so that the keyboard starts with those */
	let order: number[] = [];
	let rankOf = new Map<number, number>();
	$: active = index === null ? null : (order[index] ?? null);

	interface Name extends SkyStar {
		x: number;
		y: number;
		left: number;
		right: number;
		/** From the dot to the start of its name */
		offset: number;
	}
	let names: Name[] = [];

	$: phone = width < 600;
	$: padding = width < 640 ? 10 : 20;
	/** The large title stands in the empty corner of the first picture, and a small one above the others */
	$: opening = laid === 'arrival' && !step;
	$: ceiling = phone
		? laid === 'category' && !step
			? 14
			: 24
		: opening
			? 34
			: // Fixed, because the dots glide to their places before the new words are measured
				(width < 1000 ? 158 : 112) + (laid === 'category' ? 10 : 18);

	const toX = (x: number, view: View) =>
		padding + ((x - view.x0) / (view.x1 - view.x0)) * (width - 2 * padding);
	const toY = (y: number, view: View) =>
		ceiling + (1 - (y - view.y0) / (view.y1 - view.y0)) * (height - ceiling - 14);
	/** The same, named with everything it depends on, so that the page follows each of them */
	const lineAt = (y: number, view: View, _height: number, _ceiling: number) => toY(y, view);
	const fromX = (x: number) => (x - padding) / (width - 2 * padding);
	const fromY = (y: number) => 1 - (y - ceiling) / (height - ceiling - 14);

	/** Lays out every plugin for an arrangement, without moving anything yet */
	function layOut() {
		if (laid === 'category' && more) {
			const room = Math.max(1, width - 2 * padding) / Math.max(1, height - ceiling - 14);
			({ x: placeX, y: placeY, clusters } = clusterUp(more, heights, room));
		} else {
			placeX = across(laid, count, more);
			placeY = Float32Array.from(heights);
			clusters = [];
		}
	}

	function target(): Dots {
		const to: Dots = {
			x: new Float32Array(count),
			y: new Float32Array(count),
			size: new Float32Array(count),
			light: new Float32Array(count)
		};
		// Dots grow a little in a closer view, where they have more room
		const closer = Math.min(2.4, (1 / Math.max(view.x1 - view.x0, 0.001)) ** 0.3);
		const small = (width < 640 ? 0.5 : 0.7) * closer;
		const crowded = laid === 'category' && !step ? 0.75 : 1;
		const large = (width < 640 ? 3 : 4.6) * Math.min(1.6, closer) * crowded;
		for (let at = 0; at < count; at++) {
			const share = heights[at];
			const lit = !isShown || isShown[at];
			to.size[at] = small + large * Math.max(0, share) ** 4 + (isShown && lit ? 0.6 : 0);
			// Unknown downloads, or an unknown place
			if (share < 0 || Number.isNaN(placeX[at])) {
				to.x[at] = dots?.x[at] ?? 0;
				to.y[at] = dots?.y[at] ?? 0;
				continue;
			}
			to.light[at] = lit ? 0.5 + 0.5 * share : 0.13;
			to.x[at] = toX(placeX[at], view);
			to.y[at] = toY(placeY[at], view);
			// In a closer view, plugins above the picture would shine through the words there
			if (step && !phone && to.y[at] < ceiling - 14) to.light[at] = 0;
		}
		return to;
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

	let pixels: ImageData | null = null;
	/**
	 * Most dots cover a few pixels. While they move, those are set one by one, because drawing
	 * 12,000 circles sixty times a second is too much for a phone.
	 */
	function drawSmall(
		context: CanvasRenderingContext2D,
		scale: number,
		x: Float32Array,
		y: Float32Array,
		size: Float32Array,
		light: Float32Array
	) {
		const [wide, tall] = [canvas.width, canvas.height];
		if (pixels?.width !== wide || pixels.height !== tall) pixels = context.createImageData(wide, tall);
		// Red is in the lowest byte, as on every device that runs a browser today
		const colors = new Uint32Array(pixels.data.buffer);
		colors.fill(0);
		const [old, young] = [OLD, NEW].map((color) => {
			const [red, green, blue] = color.split(',').map(Number);
			return (blue << 16) | (green << 8) | red;
		});
		for (let at = 0; at < count; at++) {
			if (size[at] >= SMALL || light[at] < 0.01) continue;
			// A square of the same area as the circle
			const side = Math.max(1, Math.round(size[at] * 1.77 * scale));
			const left = Math.round(x[at] * scale - side / 2);
			const down = Math.round(y[at] * scale - side / 2);
			if (left < 0 || down < 0 || left + side > wide || down + side > tall) continue;
			const color = (Math.round(Math.min(1, light[at]) * 255) << 24) | (at < reviewed ? old : young);
			for (let row = down; row < down + side; row++) {
				for (let place = row * wide + left; place < row * wide + left + side; place++) colors[place] = color;
			}
		}
		context.putImageData(pixels, 0, 0);
	}

	function draw({ x, y, size, light }: Dots) {
		const context = canvas?.getContext('2d');
		if (!context || !width) return;
		const scale = Math.min(2, window.devicePixelRatio || 1);
		if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
			canvas.width = Math.round(width * scale);
			canvas.height = Math.round(height * scale);
		}
		context.setTransform(scale, 0, 0, scale, 0, 0);
		if (moving) drawSmall(context, scale, x, y, size, light);
		else context.clearRect(0, 0, width, height);
		for (let at = 0; at < count; at++) {
			if (moving && size[at] < SMALL) continue;
			context.fillStyle = at < reviewed ? OLD_FILL : NEW_FILL;
			const [left, down, radius] = [x[at], y[at], size[at]];
			if (light[at] < 0.01 || left < -40 || left > width + 40 || down < -40 || down > height + 40) continue;
			if (light[at] > 0.86 && heights[at] > 0.72) {
				const reach = radius * 5;
				context.globalAlpha = 1;
				context.drawImage(glowOf(at < reviewed ? OLD : NEW), left - reach, down - reach, 2 * reach, 2 * reach);
			}
			context.globalAlpha = light[at];
			context.beginPath();
			context.arc(left, down, radius, 0, 2 * Math.PI);
			context.fill();
		}
		context.globalAlpha = 1;
	}

	/** Which plugins get their name, best first. Each arrangement has its own interesting corners. */
	function candidates(to: Dots): SkyStar[] {
		const inView = (at: number) =>
			to.light[at] > 0.4 &&
			to.x[at] >= padding - 1 &&
			to.x[at] <= width - padding + 1 &&
			to.y[at] >= 0 &&
			to.y[at] <= height;
		const known = details
			? order.filter(inView).map((at) => ({ at, name: details!.names[at] }))
			: picture.stars.filter(({ at }) => inView(at));
		const best = (score: (at: number) => number) =>
			[...known].sort((a, b) => score(b.at) - score(a.at)).slice(0, 60);
		const popular = (at: number) => heights[at];
		const lists =
			laid === 'updated'
				? // Popular ones, and among those the ones that have been quiet for long
					[best(popular), best((at) => heights[at] - 0.5 * placeX[at])]
				: laid === 'stars' || laid === 'versions'
					? // The largest both ways, and the ones furthest from what most plugins do
						[best(popular), best((at) => placeX[at]), best((at) => placeX[at] - heights[at]), best((at) => heights[at] - placeX[at] - (placeX[at] < 0.2 ? 1 : 0))]
					: laid === 'arrival'
						? [best((at) => heights[at] - (at < reviewed ? 0 : 9)), best((at) => heights[at] - (at < reviewed ? 9 : 0))]
						: [best(popular)];
		const seen = new Set<number>();
		const first = known.filter(({ at }) => at === picture.alwaysNamed);
		const others = Array.from({ length: 60 }, (_, i) => lists.flatMap((list) => list[i] ?? []))
			.flat();
		return [...first, ...others].filter(({ at }) => !seen.has(at) && seen.add(at));
	}

	/** Names plugins where no other name is in the way */
	function nameStars(to: Dots): Name[] {
		const chosen: Name[] = [];
		// On a phone, the names of the categories leave no room for any plugin's
		if (phone && laid === 'category' && !step) return chosen;
		const limit = phone ? 8 : 26;
		const labels = namedClusters(clusters, view, part, width, ceiling).map(({ place }) => place);
		for (const star of candidates(to)) {
			// The one that is always named takes no other plugin's turn
			const always = star.at === picture.alwaysNamed;
			if (!always && chosen.filter(({ at }) => at !== picture.alwaysNamed).length >= limit) break;
			const [x, y, size] = [to.x[star.at], to.y[star.at], to.size[star.at]];
			const long = star.name.length * LETTER;
			// On the left of the dot where the right has no room
			const offset = x + size + 5 + long > width - 34 ? -size - 5 - long : size + 5;
			const [left, right] = [x + offset, x + offset + long];
			if (left < 4 || right > width - 4 || (!phone && !opening && y < ceiling - 12)) continue;
			// From this width on, the title stands in the first picture's upper right corner
			if (!phone && opening && right > width * 0.54 - 24 && y < titleHeight + 36) continue;
			const taken = (other: { left: number; right: number; y: number }, high: number) =>
				Math.abs(other.y - y) < high && left < other.right + 14 && right > other.left - 14;
			if (chosen.some((other) => taken(other, 17)) || labels.some((label) => taken(label, always ? 16 : 20))) continue;
			chosen.push({ ...star, x, y, left, right, offset });
		}
		return chosen;
	}

	/** The name of a category stands above its cluster, on several lines on a phone */
	function labelOf(cluster: Cluster, view: View) {
		const half = phone ? 36 : (cluster.name.length * 7) / 2;
		const x = Math.min(width - half - 2, Math.max(half + 2, toX(cluster.x, view)));
		const y = toY(cluster.y + cluster.ry, view) - (phone ? 0 : 6);
		return { x, y, left: x - half, right: x + half };
	}
	/** Whether a chosen category has any plugins in this cluster */
	const isUsed = ({ id }: Cluster) =>
		!isShown || !!more?.category.some((of, at) => isShown[at] && more!.categories[of].id === id);
	/** The clusters that get a name: all of them, or in a closer view the neighbors */
	function namedClusters(
		clusters: Cluster[],
		view: View,
		part: Part | undefined,
		width: number,
		ceiling: number
	) {
		return clusters
			.filter((cluster) => cluster.id !== part?.cluster?.id && isUsed(cluster))
			.map((cluster) => ({ cluster, place: labelOf(cluster, view) }))
			.filter(({ cluster, place }) => {
				const middle = toX(cluster.x, view);
				return middle > 30 && middle < width - 30 && place.y > ceiling - 30 && place.y < height - 10;
			});
	}
	$: clusterNames = namedClusters(clusters, view, part, width, ceiling);

	/** What the pointer and the arrow keys can reach */
	function settle(to: Dots) {
		order = Array.from({ length: count }, (_, at) => at)
			.filter(
				(at) =>
					(!isShown || isShown[at]) &&
					(to.light[at] > 0 || (heights[at] < 0 && isFull(view))) &&
					to.x[at] > -2 &&
					to.x[at] < width + 2 &&
					to.y[at] > -2 &&
					to.y[at] < height + 2
			)
			.sort((a, b) => heights[a] - heights[b]);
		rankOf = new Map(order.map((at, rank) => [at, rank]));
		names = nameStars(to);
	}

	/** Shows the arrangement and view as they are now, at once or with every dot gliding to its place */
	function show(glide: boolean) {
		if (!width || !canvas) return;
		cancelAnimationFrame(frame);
		const to = target();
		const from = dots;
		settle(to);
		if (!glide || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			moving = false;
			dots = to;
			draw(to);
			return;
		}
		moving = true;
		tip.set(null);
		index = null;
		const now: Dots = {
			x: new Float32Array(from.x),
			y: new Float32Array(from.y),
			size: new Float32Array(from.size),
			light: new Float32Array(from.light)
		};
		// A plugin that was hidden appears where it belongs
		for (let at = 0; at < count; at++) {
			if (from.light[at] > 0 || !to.light[at]) continue;
			now.x[at] = to.x[at];
			now.y[at] = to.y[at];
		}
		const origin: Dots = {
			x: new Float32Array(now.x),
			y: new Float32Array(now.y),
			size: now.size.slice(),
			light: now.light.slice()
		};
		dots = now;
		const landing = names;
		const start = performance.now();
		const advance = (time: number) => {
			const passed = time - start;
			for (let at = 0; at < count; at++) {
				// They leave one after the other, in the order they arrived
				const share = Math.min(1, Math.max(0, (passed - (at / count) * SPREAD_MS) / MOVE_MS));
				const eased = share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2;
				now.x[at] = origin.x[at] + (to.x[at] - origin.x[at]) * eased;
				now.y[at] = origin.y[at] + (to.y[at] - origin.y[at]) * eased;
				now.size[at] = origin.size[at] + (to.size[at] - origin.size[at]) * eased;
				now.light[at] = origin.light[at] + (to.light[at] - origin.light[at]) * eased;
			}
			if (passed >= MOVE_MS + SPREAD_MS) {
				moving = false;
				dots = to;
				names = landing;
				draw(to);
				return;
			}
			draw(now);
			names = landing.map((name) => ({
				...name,
				x: now.x[name.at],
				y: now.y[name.at],
				left: now.x[name.at] + name.offset
			}));
			frame = requestAnimationFrame(advance);
		};
		advance(start);
	}

	function getFile<T extends { dataDate: string }>(name: string, length: (file: T) => number) {
		return fetch(`${PAGE_DATA_PATH}/${name}.json?${picture.dataDate}`)
			.then((response) => {
				if (!response.ok) throw new Error(`${response.status}`);
				return response.json();
			})
			.then((file: T) => {
				// A page from before the nightly update can't use a file from after it
				if (file.dataDate !== picture.dataDate || length(file) !== count)
					throw new Error('The site was updated');
				return file;
			});
	}

	// Neither is tried again, because every move of the pointer would ask for the file
	function load() {
		loadMore();
		loading ??= getFile<SkyPlugins>('sky-plugins', ({ ids }) => ids.length)
			.then((plugins) => {
				details = plugins;
				if (dots && !moving) settle(dots);
				if (waiting) read(find(waiting.x, waiting.y), false);
			})
			.catch(() => {
				failed = true;
			});
		return loading;
	}
	function loadMore() {
		loadingMore ??= getFile<SkyMore>('sky-more', ({ category }) => category.length)
			.then((file) => {
				more = file;
			})
			// Pointing works without it
			.catch(() => {});
		return loadingMore;
	}

	/** The nearest plugin, where a name also counts as its plugin */
	function find(x: number, y: number): number | null {
		if (moving || drag || pinch) return null;
		if (!details) {
			waiting = { x, y };
			load();
			return null;
		}
		if (!dots) return null;
		const named = names.find((name) => x >= name.left - 4 && x <= name.right && Math.abs(name.y - y) < 9);
		if (named) return rankOf.get(named.at) ?? null;
		let best: number | null = null;
		let closest = REACH;
		for (const at of order) {
			if (!dots.light[at]) continue;
			const distance = Math.hypot(dots.x[at] - x, dots.y[at] - y) - dots.size[at];
			if (distance < closest) {
				closest = distance;
				best = at;
			}
		}
		// A finger rarely hits the same dot twice, so a tap beside the one shown means that one
		if (active !== null && matchMedia('(hover: none)').matches) {
			if (Math.hypot(dots.x[active] - x, dots.y[active] - y) < REACH) best = active;
		}
		return best === null ? null : rankOf.get(best)!;
	}

	/** The other plugins in view of whoever made this one */
	function sameMaker(at: number | null, order: number[]) {
		const maker = at === null ? 0 : more?.maker[at];
		return maker ? order.filter((other) => other !== at && more!.maker[other] === maker && dots?.light[other]) : [];
	}
	$: relatives = sameMaker(active, order);
	/** Joins them like a constellation, always on to the closest one that is left */
	function constellation(from: number, others: number[]) {
		const left = new Set(others);
		let at = from;
		let path = `M${dots!.x[at].toFixed(1)} ${dots!.y[at].toFixed(1)}`;
		while (left.size) {
			let next = -1;
			let closest = Infinity;
			for (const other of left) {
				const distance = Math.hypot(dots!.x[other] - dots!.x[at], dots!.y[other] - dots!.y[at]);
				if (distance < closest) [next, closest] = [other, distance];
			}
			left.delete(next);
			at = next;
			path += `L${dots!.x[at].toFixed(1)} ${dots!.y[at].toFixed(1)}`;
		}
		return path;
	}

	/** The number that this arrangement goes by */
	function extra(at: number): string {
		if (!more) return '';
		if (laid === 'category') return `, in ${more.categories[more.category[at]].name}`;
		if (laid === 'updated') {
			const end = Date.parse(picture.dataDate) + 86_400_000;
			return `, with the latest version on ${shortDate(new Date(end - more.updated[at] * 3_600_000).toISOString())}`;
		}
		if (laid === 'arrival') return '';
		const value = laid === 'stars' ? more.stars[at] : more.versions[at];
		const unit = laid === 'stars' ? 'star' : 'version';
		return value === null ? '' : `, with ${formatCount(value)} ${unit}${value === 1 ? '' : 's'} on GitHub`;
	}

	async function read(next: number | null, byKey: boolean) {
		if (next === null) {
			index = null;
			tip.set(null);
			return;
		}
		if (!details) await load();
		if (!details || moving) return;
		index = next;
		const at = order[next];
		const week = details.weeks[at];
		await afterUpdate();
		if (index !== next || !marker) return;
		const others = relatives.length;
		const text = {
			value: details.names[at],
			note: `${formatCount(details.totals[at])} downloads in total, ${
				week === null ? 'with no count' : formatCount(week)
			} this week, on the list since ${shortDate(details.arrived[at])}${extra(at)}.${
				others ? ` The line leads to ${others === 1 ? 'another plugin' : `${others} more`} by the same maker.` : ''
			}`,
			hint: 'Open its page'
		};
		placeTip(marker, 0.5, text);
		if (byKey) speak(text);
	}

	/** A finger leaves at once, but still waits for an answer */
	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') waiting = null;
	}

	/** The picture is one link, which leads nowhere between the dots */
	function follow(event: MouseEvent) {
		if (index === null || dragged) event.preventDefault();
		dragged = false;
	}

	/** Shows the chosen arrangement and measure, once their data is here */
	async function change(wanted: Arrangement, by: 'total' | 'week') {
		tip.set(null);
		index = null;
		if (by === 'week' || wanted !== 'arrival') await Promise.all([load(), loadMore()]);
		// Someone can choose again while a file loads
		if (measure !== by || arrangement !== wanted) return;
		if (by === 'week' && !details) {
			measure = 'total';
			return;
		}
		if (wanted !== 'arrival' && !more) {
			failed = true;
			arrangement = laid;
			return;
		}
		if (by === 'week') {
			const { weeks } = details!;
			top = Math.max(10, ...weeks.map((week) => week ?? 0));
			floor = 1;
			heights = weeks.map((week) => (week === null ? -1 : skyHeight(week, top, 1)));
		} else {
			[top, floor, heights] = [picture.top, SKY_FLOOR, totals];
		}
		if (laid !== wanted) {
			laid = wanted;
			steps = [];
			view = FULL;
		}
		// The title above the picture changes first, because the dots make room for it
		await afterUpdate();
		layOut();
		refit();
		show(true);
	}

	/** From the lowest to the highest plugin between two places, with some room around them */
	function fitted(x0: number, x1: number): View {
		let [low, high] = [1, 0];
		for (let at = 0; at < count; at++) {
			if (placeX[at] < x0 || placeX[at] >= x1 || heights[at] < 0 || (isShown && !isShown[at])) continue;
			low = Math.min(low, placeY[at]);
			high = Math.max(high, placeY[at]);
		}
		if (low > high) return { x0, x1, y0: 0, y1: 1 };
		const room = Math.max(0.06 * (high - low), (0.2 - high + low) / 2);
		return { x0, x1, y0: Math.max(0, low - room), y1: Math.min(1.02, high + room) };
	}

	async function goTo(next: Step[], glide = true) {
		const before = view;
		steps = next;
		view = next[next.length - 1]?.view ?? FULL;
		if (before === view) return;
		load();
		const focused = document.activeElement;
		await afterUpdate();
		show(glide);
		await afterUpdate();
		// The label or button that was pressed can be gone now
		if (focused && focused !== document.body && !focused.isConnected) heading.focus({ preventScroll: true });
	}

	/** The view of a part, worked out again whenever the plugins are laid out in another way */
	function viewOf({ x0, x1, cluster }: Part): View {
		const now = cluster && clusters.find(({ id }) => id === cluster.id);
		if (!now) return fitted(x0, x1);
		// The same share of the width and the height keeps it round
		const half = Math.max(now.r, now.ry) * 1.06;
		return { x0: now.x - half, x1: now.x + half, y0: now.y - half, y1: now.y + half };
	}
	/** Keeps showing the same part after the downloads or the size of the picture have changed */
	function refit() {
		const free = steps.findIndex(({ parts }) => !parts);
		// A box drawn around moving clusters would now hold others
		if (laid === 'category' && free >= 0) steps = steps.slice(0, free);
		steps = steps.map((step) => (step.parts ? { ...step, view: viewOf(step.parts[step.at]) } : step));
		view = steps[steps.length - 1]?.view ?? FULL;
	}

	function openSpan(span: Span) {
		// Years are opened as they are labeled, with those that had no room for a label of their own
		const parts = (laid === 'arrival' && labels.some(({ year }) => year) ? labels : spans).filter(
			({ plain }) => !plain
		);
		const at = parts.findIndex(({ x0 }) => x0 === span.x0);
		goTo([...steps, { view: viewOf(parts[at]), parts, at }]);
	}
	function openCluster(id: string) {
		const parts = clusters
			.filter(isUsed)
			.sort((a, b) => a.name.localeCompare(b.name))
			.map((cluster): Part => ({
				x0: 0,
				x1: 1,
				what: `have ${cluster.name} as their main category`,
				label: cluster.name,
				cluster
			}));
		const at = parts.findIndex(({ cluster }) => cluster!.id === id);
		goTo([{ view: viewOf(parts[at]), parts, at }]);
	}
	function sideways(by: number) {
		if (!step?.parts) return;
		const at = step.at + by;
		goTo([...steps.slice(0, -1), { ...step, view: viewOf(step.parts[at]), at }]);
	}
	/** Zooming by hand changes one step, so that one click leads back from it */
	function zoomFreely(next: View) {
		if (isFull(next)) return goTo([], false);
		const free: Step = { view: next, parts: null, at: 0 };
		goTo(step && !step.parts ? [...steps.slice(0, -1), free] : [...steps, free], false);
	}

	// A mouse can draw a box around the part to look at
	let drag: { fromX: number; fromY: number; x: number; y: number } | null = null;
	let pressed: { x: number; y: number } | null = null;
	let dragged = false;
	const placeOf = (event: { clientX: number; clientY: number }) => {
		const box = sky.getBoundingClientRect();
		return { x: event.clientX - box.left, y: event.clientY - box.top };
	};
	function press(event: PointerEvent) {
		dragged = false;
		if (event.pointerType === 'mouse' && event.button === 0 && !moving) pressed = placeOf(event);
	}
	function pull(event: PointerEvent) {
		if (!pressed) return;
		const { x, y } = placeOf(event);
		if (!drag && Math.hypot(x - pressed.x, y - pressed.y) < 8) return;
		if (index !== null) read(null, false);
		const within = (value: number, end: number) => Math.min(end, Math.max(0, value));
		drag = { fromX: pressed.x, fromY: pressed.y, x: within(x, width), y: within(y, height) };
	}
	function release() {
		const box = drag;
		pressed = drag = null;
		if (!box) return;
		// The click that follows must not open a plugin
		dragged = true;
		setTimeout(() => (dragged = false));
		const [left, right] = [Math.min(box.fromX, box.x), Math.max(box.fromX, box.x)];
		const [high, low] = [Math.min(box.fromY, box.y), Math.max(box.fromY, box.y)];
		if (right - left < 12) return;
		const at = (share: number, from: number, to: number) => from + share * (to - from);
		let next: View = {
			x0: at(fromX(left), view.x0, view.x1),
			x1: at(fromX(right), view.x0, view.x1),
			y0: at(fromY(low), view.y0, view.y1),
			y1: at(fromY(high), view.y0, view.y1)
		};
		if (laid === 'category') {
			const half = Math.max(next.x1 - next.x0, next.y1 - next.y0) / 2;
			const [x, y] = [(next.x0 + next.x1) / 2, (next.y0 + next.y1) / 2];
			next = { x0: x - half, x1: x + half, y0: y - half, y1: y + half };
		} else if (low - high < 24) next = fitted(next.x0, next.x1);
		goTo([...steps, { view: next, parts: null, at: 0 }]);
	}

	/** Two fingers on a trackpad: apart to zoom, and sideways to move along */
	function wheel(event: WheelEvent) {
		if (moving) {
			if (event.ctrlKey) event.preventDefault();
			return;
		}
		const { x, y } = placeOf(event);
		if (event.ctrlKey) {
			event.preventDefault();
			zoomFreely(zoomed(view, Math.exp(event.deltaY * 0.01), fromX(x), fromY(y)));
		} else if (step && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
			event.preventDefault();
			moveBy((event.deltaX / width) * (view.x1 - view.x0), 0);
		}
	}
	function moveBy(right: number, up: number) {
		const x = Math.min(Math.max(right, Math.min(0, -view.x0)), Math.max(0, 1 - view.x1));
		const y = Math.min(Math.max(up, Math.min(0, -view.y0)), Math.max(0, 1 - view.y1));
		if (x || y) zoomFreely({ x0: view.x0 + x, x1: view.x1 + x, y0: view.y0 + y, y1: view.y1 + y });
	}

	/** Two fingers on a phone */
	let pinch: { apart: number; x: number; y: number } | null = null;
	function fingers({ touches }: TouchEvent) {
		const [a, b] = [placeOf(touches[0]), placeOf(touches[1])];
		return { apart: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
	}
	function touch(event: TouchEvent) {
		if (event.touches.length !== 2) {
			if (pinch && !event.touches.length) setTimeout(() => (pinch = null), 50);
			return;
		}
		event.preventDefault();
		if (moving) return;
		const now = fingers(event);
		if (pinch) {
			const next = zoomed(view, pinch.apart / now.apart, fromX(pinch.x), fromY(pinch.y));
			const right = ((pinch.x - now.x) / (width - 2 * padding)) * (next.x1 - next.x0);
			const up = ((now.y - pinch.y) / (height - ceiling - 14)) * (next.y1 - next.y0);
			const x = Math.min(1 - next.x1, Math.max(-next.x0, right));
			const y = Math.min(1 - next.y1, Math.max(-next.y0, up));
			zoomFreely({ x0: next.x0 + x, x1: next.x1 + x, y0: next.y0 + y, y1: next.y1 + y });
		} else if (index !== null) read(null, false);
		pinch = now;
	}
	/** Listeners that stop the page from zooming can't be passive, which Svelte's are */
	function gestures(node: HTMLElement) {
		const options = { passive: false };
		node.addEventListener('wheel', wheel, options);
		for (const name of ['touchstart', 'touchmove', 'touchend', 'touchcancel'] as const)
			node.addEventListener(name, touch, options);
	}

	$: allSpans =
		laid === 'arrival'
			? arrivalSpans(
					{ count, reviewed, reviewDate: AUTOMATIC_REVIEW_DATE, years, arrived: details?.arrived ?? null },
					view
				)
			: laid === 'category' || !more
				? []
				: valueSpans(laid, more, view);

	/** Without the ones that hold no plugin, as can happen when only one category is listed */
	const withPlugins = (spans: Span[], placeX: Float32Array) =>
		spans.filter(({ x0, x1 }) => placeX.some((x, at) => x >= x0 && x < x1 && (!isShown || isShown[at])));
	$: spans = withPlugins(allSpans, placeX);

	/** Leaves out labels that would run into another one or out of the picture */
	const widthOf = (label: string) => label.length * 6.6 + 8;
	function placeSpans(spans: Span[], view: View, width: number, _padding: number) {
		const chosen: Array<Span & { left: number; right: number }> = [];
		if (spans.some(({ year }) => year)) {
			const inView = spans.filter(({ x0, x1 }) => x1 > view.x0 + 1e-6 && x0 < view.x1 - 1e-6);
			spans = joinYears(inView, (x) => Math.max(padding, toX(x, view)), widthOf);
		}
		// The green label is the most important one, so it is placed first
		for (const span of [...spans].sort((a, b) => Number(b.green ?? 0) - Number(a.green ?? 0))) {
			if (span.x1 <= view.x0 || span.x0 >= view.x1) continue;
			const left = Math.max(padding, toX(span.x, view));
			const right = left + widthOf(span.label);
			if (right > width || chosen.some((other) => left < other.right + 2 && right + 2 > other.left)) continue;
			chosen.push({ ...span, left, right });
		}
		return chosen.sort((a, b) => a.left - b.left);
	}
	$: labels = placeSpans(spans, view, width, padding);

	/** Lines of downloads: each a hundred times the one below, or ten times in a closer view */
	$: lines = [1, 10, 100, 1000, 10_000, 100_000, 1_000_000, 10_000_000].filter((line) => {
		const at = skyHeight(line, top, floor);
		const every = view.y1 - view.y0 > 0.7 ? [100, 10_000, 1_000_000].includes(line) : line > floor;
		return every && line < top && at > view.y0 && at < view.y1;
	});

	/** How many plugins are in the part that is shown, and which of them are downloaded most */
	function lookAt(
		order: number[],
		details: SkyPlugins | null,
		part: Part | undefined,
		placeX: Float32Array,
		heights: number[]
	) {
		// Not by their light, because dots that are still gliding here can start out dark
		let inside = order.filter((at) => heights[at] >= 0);
		if (part) {
			const group = part.cluster ? more!.categories.findIndex(({ id }) => id === part.cluster!.id) : -1;
			// Also those whose downloads are unknown, which can't be drawn
			inside = heights
				.map((_, at) => at)
				.filter(
					(at) =>
						(!isShown || isShown[at]) &&
						(part.cluster ? more!.category[at] === group : placeX[at] >= part.x0 && placeX[at] < part.x1)
				)
				.sort((a, b) => heights[a] - heights[b]);
		}
		const best = details ? inside.slice(-3).reverse() : [];
		return { count: inside.length, best: best.map((at) => ({ id: details!.ids[at], name: details!.names[at] })) };
	}
	$: look = lookAt(order, details, part, placeX, heights);
	/** "1 plugin has" and "2 plugins have" */
	const howMany = (count: number, what: string) =>
		`${formatCount(count)} ${count === 1 ? ofThese.slice(0, -1) : ofThese} ${count === 1 ? what.replace(/^have /, 'has ') : what}`;

	const ofThese = category ? `${category} plugins` : 'plugins';
	/** The finding above each arrangement, worked out from the numbers of the plugins it shows */
	function finding(laid: Arrangement, order: number[], details: SkyPlugins | null, weekly: boolean): string {
		if (!more || !order.length) return '';
		const nameOf = (at: number) => details?.names[at] ?? picture.stars.find((star) => star.at === at)?.name;
		const ranked = [...order].reverse();
		if (laid === 'category') {
			const counts = more.categories.map(({ name }, i) => ({
				name,
				size: order.filter((at) => more!.category[at] === i).length
			}));
			const [first] = counts.sort((a, b) => b.size - a.size);
			return `${first.name} is the largest cluster, with ${formatCount(first.size)} of the ${formatCount(order.length)} ${ofThese}`;
		}
		if (laid === 'updated') {
			const first = ranked.slice(0, 100);
			const quiet = first.filter((at) => more!.updated[at] > 365 * 24).length;
			return `${quiet} of the ${first.length} ${weekly ? `${ofThese} downloaded most this week` : `most downloaded ${ofThese}`} had no new version in the past year`;
		}
		const values = laid === 'stars' ? more.stars : more.versions;
		const known = order.filter((at) => values[at] !== null);
		if (!known.length) return '';
		const most = known.reduce((best, at) => (values[at]! > values[best]! ? at : best));
		if (laid === 'stars') {
			const same = nameOf(most) === nameOf(ranked[0]);
			const named = nameOf(most) ?? 'One plugin';
			return same
				? `${named} has both the most stars on GitHub and the most downloads${weekly ? ' this week' : ''}`
				: `${named} has the most stars on GitHub, but ${nameOf(ranked[0])} has the most downloads${weekly ? ' this week' : ''}`;
		}
		const middle = known.map((at) => values[at]!).sort((a, b) => a - b)[Math.floor(known.length / 2)];
		return `Half of the ${ofThese} have had ${middle} versions or fewer, while ${nameOf(most) ?? 'one'} has had ${formatCount(values[most]!)}`;
	}
	$: title = opening
		? `${Math.round((picture.shownReviewed / picture.shown) * 100)}% of the ${
				category ? `${category} plugins` : 'plugins'
			} in Obsidian's list arrived since May 2026`
		: step
			? howMany(look.count, part?.what ?? 'in this part of the sky')
			: finding(laid, order, details, floor === 1);
	$: starred = more ? more.stars.filter((value) => value !== null).length : 0;

	onMount(() => {
		started = true;
	});
	$: if (started) change(arrangement, measure);
	/** Another size of the window, where nothing should glide */
	function resize(_width: number, _height: number) {
		// Without a size there is nothing to lay out, and the clusters would never find room
		if (!started || width <= 2 * padding || !height) return;
		layOut();
		refit();
		show(false);
	}
	$: resize(width, height);
	onDestroy(() => {
		if (!started) return;
		cancelAnimationFrame(frame);
		tip.set(null);
	});
</script>

<svelte:window on:pointerup={release} on:pointercancel={() => (pressed = drag = null)} on:pointermove={pull} />

<section aria-labelledby="sky-title" class="mb-8 mt-4 text-zinc-50">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-foreground">
		<SegmentedControl
			label="Arrange the plugins by"
			options={[
				{ value: 'arrival', label: 'Arrival' },
				{ value: 'category', label: 'Category' },
				{ value: 'updated', label: 'Latest version', short: 'Updated' },
				{ value: 'stars', label: 'GitHub stars', short: 'Stars' },
				{ value: 'versions', label: 'Number of versions', short: 'Versions' }
			]}
			bind:value={arrangement}
		/>
		<SegmentedControl
			label="Height"
			options={[
				{ value: 'total', label: 'Downloads in total' },
				{ value: 'week', label: 'This week' }
			]}
			bind:value={measure}
		/>
	</div>
	<div class="overflow-hidden rounded-xl bg-zinc-950 dark:bg-transparent">
		<div class="relative">
			<div
				bind:clientHeight={titleHeight}
				class="px-4 pt-5 sm:pointer-events-none sm:absolute sm:z-10 sm:p-0 {opening
					? 'sm:right-6 sm:top-6 sm:w-[44%]'
					: 'min-h-[8.5rem] sm:left-5 sm:right-5 sm:top-4 sm:min-h-0'}"
			>
				<div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
					<h2
						bind:this={heading}
						id="sky-title"
						tabindex="-1"
						aria-live="polite"
						class="text-balance outline-none font-semibold tracking-tight {opening
							? 'text-2xl leading-[1.08] sm:text-3xl lg:text-4xl xl:text-[2.75rem]'
							: 'flex-1 basis-60 text-xl leading-tight sm:text-2xl'}"
					>
						{title}
					</h2>
					{#if step}
						<div class="pointer-events-auto flex gap-1.5 text-sm">
							{#if step.parts}
								{@const { parts, at } = step}
								<button
									type="button"
									class="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 hover:bg-zinc-800 disabled:opacity-40"
									disabled={at === 0}
									aria-label={at ? `Go to ${parts[at - 1].label}` : 'Nothing before this'}
									on:click={() => sideways(-1)}>←</button
								>
								<button
									type="button"
									class="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 hover:bg-zinc-800 disabled:opacity-40"
									disabled={at === parts.length - 1}
									aria-label={at < parts.length - 1 ? `Go to ${parts[at + 1].label}` : 'Nothing after this'}
									on:click={() => sideways(1)}>→</button
								>
							{/if}
							<button
								type="button"
								class="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 hover:bg-zinc-800"
								on:click={() => goTo(steps.slice(0, -1))}>Zoom out</button
							>
						</div>
					{/if}
				</div>
				<p class="mt-2 text-sm text-zinc-300">
					{#if step}
						{#if look.best.length}
							Most downloaded here{floor === 1 ? ' this week' : ''}:
							{#each look.best as { id, name }, i (id)}{i ? (i === look.best.length - 1 ? ' and ' : ', ') : ''}<a
									class="pointer-events-auto text-emerald-300 hover:underline"
									href="/plugins/{id}">{name}</a
								>{/each}.
						{/if}
						{#if part?.cluster}
							<a class="pointer-events-auto text-emerald-300 hover:underline" href="/categories/{part.cluster.id}"
								>Open the category</a
							>
						{/if}
					{:else if laid === 'arrival'}
						Each dot is a plugin, in the order they arrived, {category
							? `with those in ${category} bright and more downloaded ones higher`
							: 'with more downloaded ones higher and brighter'}.
					{:else if laid === 'category'}
						Each plugin is in the cluster of its main category, with the most downloaded in the middle.
						Click a category to look closer.
					{:else if laid === 'updated'}
						Further right means a more recent version, and higher means more downloads. The popular plugins
						on the left have been quiet for the longest time.
					{:else if laid === 'stars'}
						Further right means more stars, and higher means more downloads. The ones above the crowd are
						downloaded a lot for the stars they have.
						{#if starred < count}We know the stars of {formatCount(starred)} plugins so far.{/if}
					{:else}
						Further right means more versions released on GitHub, and higher means more downloads. The
						ones at the lower right have had many versions and few downloads.
					{/if}
					{#if reviewed < count}
						<span class={opening ? 'mt-1 block' : 'whitespace-nowrap'}>
							<span
								class="mr-1 inline-block h-2.5 w-2.5 translate-y-px rounded-full bg-emerald-400"
								aria-hidden="true"
							></span>
							{opening
								? 'Arrived since Obsidian began reviewing plugins automatically.'
								: `Arrived since ${formatDate(AUTOMATIC_REVIEW_DATE, { month: 'long', year: 'numeric' })}.`}
						</span>
					{/if}
				</p>
			</div>
			<div class="relative h-[26rem] sm:h-[31rem]" bind:clientWidth={width} bind:clientHeight={height}>
				<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
				{#if height && laid !== 'category'}
					{#each lines as line (line)}
						<span
							class="pointer-events-none absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-zinc-300"
							style="top:{lineAt(skyHeight(line, top, floor), view, height, ceiling)}px;text-shadow:0 0 4px #09090b,0 0 4px #09090b,0 0 4px #09090b"
							aria-hidden="true">{formatCompact(line)}</span
						>
					{/each}
				{/if}
				{#each names as { at, name, left, y } (at)}
					<span
						class="sky-name pointer-events-none absolute left-0 top-0 whitespace-nowrap text-xs text-zinc-200"
						style="transform:translate({left}px,{y}px) translateY(-50%);text-shadow:0 0 4px #09090b,0 0 4px #09090b"
						aria-hidden="true">{name}</span
					>
				{/each}
				{#if drag}
					<span
						class="pointer-events-none absolute rounded-sm border border-emerald-300"
						style="left:{Math.min(drag.fromX, drag.x)}px;top:{Math.min(drag.fromY, drag.y)}px;width:{Math.abs(
							drag.x - drag.fromX
						)}px;height:{Math.abs(drag.y - drag.fromY)}px"
					></span>
				{/if}
				{#if active !== null && dots}
					{#if relatives.length}
						<svg class="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" data-testid="constellation">
							{#key active}
								<path
									class="constellation"
									d={constellation(active, relatives)}
									pathLength="1"
									fill="none"
									stroke="white"
									stroke-opacity="0.6"
									stroke-width="1"
								/>
							{/key}
							{#each relatives as at (at)}
								<circle cx={dots.x[at]} cy={dots.y[at]} r={dots.size[at] + 3} fill="none" stroke="white" stroke-opacity="0.75" />
							{/each}
						</svg>
					{/if}
					<span
						bind:this={marker}
						class="pointer-events-none absolute h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
						style="left:{dots.x[active]}px;top:{dots.y[active]}px"
					></span>
				{/if}
				<a
					bind:this={sky}
					href={details && active !== null ? `/plugins/${details.ids[active]}` : '/plugins'}
					class="absolute inset-0 touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 {active ===
					null
						? 'cursor-crosshair'
						: ''}"
					aria-label="Every plugin as a dot. Use the arrow keys to go from the most downloaded in view to the next, and Enter to open one."
					draggable="false"
					data-testid="sky"
					use:gestures
					use:pointing={{
						at: points(order.length),
						find,
						index,
						read,
						choose: () => tip.set(null)
					}}
					on:pointerdown={press}
					on:pointerleave={leave}
					on:click={follow}
				></a>
				{#if laid === 'category' && !moving}
					{#each clusterNames as { cluster, place: { x, y } } (cluster.id)}
						<button
							type="button"
							class="sky-name absolute -translate-x-1/2 -translate-y-1/2 rounded px-1 py-0.5 max-w-[4.75rem] text-center text-[10px] font-medium leading-[1.05] text-white underline decoration-dotted underline-offset-2 hover:bg-zinc-800 hover:decoration-solid sm:max-w-none sm:whitespace-nowrap sm:text-xs"
							style="left:{x}px;top:{y}px;text-shadow:0 0 4px #09090b,0 0 4px #09090b,0 0 4px #09090b"
							on:click={() => openCluster(cluster.id)}>{cluster.name}</button
						>
					{/each}
				{/if}
			</div>
		</div>
		<div class="relative h-9 text-xs text-zinc-300">
			<span class="absolute inset-x-[10px] top-0 border-t border-zinc-700 sm:inset-x-5" aria-hidden="true"></span>
			{#each labels as span (span.label + span.x0)}
				<svelte:element
					this={span.plain ? 'span' : 'button'}
					type={span.plain ? undefined : 'button'}
					role={span.plain ? undefined : 'button'}
					class="absolute top-0 h-9 whitespace-nowrap border-l pl-1.5 pr-1 {span.green
						? 'border-emerald-400 text-emerald-300'
						: 'border-zinc-600'} {span.plain ? 'pt-2.5' : 'underline decoration-dotted underline-offset-4 hover:bg-zinc-800 hover:text-white hover:decoration-solid'}"
					style="left:{span.left}px"
					aria-label={span.plain ? undefined : `Zoom in on ${span.label}`}
					on:click={() => span.plain || openSpan(span)}>{span.label}</svelte:element
				>
			{/each}
		</div>
	</div>
	<div class="mt-3 flex flex-wrap items-start justify-between gap-x-10 gap-y-3 text-foreground">
		<p class="max-w-3xl flex-[1_1_20rem] text-sm text-muted-foreground">
			{laid === 'category'
				? 'Click a category to zoom in'
				: laid === 'arrival'
					? 'Click a year to zoom in'
					: 'Click a label below the picture to zoom in'}<span class="hidden sm:inline">, draw a box with the mouse</span>,
			or pinch with two fingers. When you point at a plugin, a line leads to the others by its maker. Downloads include
			updates{laid === 'stars' || laid === 'versions'
				? ', and a plugin that moved to another place on GitHub starts from zero there'
				: ''}{#if names.some(({ at }) => at === picture.alwaysNamed)}, and Relay has its name here because
				<a class="text-link" href="/how-we-make-this">we make it</a>{/if}. You can also
			<a class="text-link font-medium" href="/leaders">compare the most downloaded plugins over time</a>.
		</p>
		{#if !category}<ShareButton chart="sky" />{/if}
	</div>
	{#if failed}
		<p role="alert" class="mt-2 text-sm text-destructive">
			Part of this chart didn't load, so please reload the page.
		</p>
	{/if}
</section>

<style>
	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	@keyframes join {
		from {
			stroke-dashoffset: 1;
		}
		to {
			stroke-dashoffset: 0;
		}
	}
	.sky-name {
		animation: appear 0.4s ease-out;
	}
	.constellation {
		stroke-dasharray: 1;
		animation: join 0.6s ease-out;
	}
	@media (prefers-reduced-motion: reduce) {
		.sky-name,
		.constellation {
			animation: none;
		}
	}
</style>
