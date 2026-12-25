<script lang="ts">
	// Every listed plugin as a dot in a night sky. It is drawn on a canvas, since 12,000 elements
	// would make the page slow. See src/lib/downloads/sky.ts for what the page holds, and
	// sky-arrange.ts for the ways to arrange the dots.
	import ChevronLeft from 'lucide-svelte/icons/chevron-left';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import Minus from 'lucide-svelte/icons/minus';
	import Plus from 'lucide-svelte/icons/plus';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import { mode } from 'mode-watcher';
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
		arrivalLevels,
		around,
		between,
		clusters as clusterUp,
		daysIn,
		FULL,
		isFull,
		joinYears,
		levelIn,
		nameView,
		readDays,
		readView,
		slid,
		valueSpans,
		viewOfCluster,
		zoomed,
		type Arrangement,
		type Cluster,
		type Span,
		type View
	} from '$lib/downloads/sky-arrange';
	import { PAGE_DATA_PATH } from '$lib/page-data';
	import { askedOf, pickFrom, type ShareChoice } from '$lib/share';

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

	/** Light dots on the night sky, and dark ones on the sky of the light mode */
	const COLORS = {
		dark: { old: '199, 210, 254', young: '52, 211, 153', glow: 0.55 },
		light: { old: '67, 56, 202', young: '4, 120, 87', glow: 0.28 }
	};
	$: colors = COLORS[$mode ?? 'dark'];
	/** Dots below this radius are drawn as squares while they move */
	const SMALL = 1.3;
	/** How far from a dot, in pixels, it still answers */
	const REACH = 28;
	const LETTER = 7;
	const MOVE_MS = 900;
	/** How long it takes to get to another view of the same arrangement */
	const FLY_MS = 700;
	/** How much closer the plus button goes */
	const CLOSER = 2.5;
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

	/** The part of the arrangement that was asked for */
	let view: View = FULL;
	/** What is on the screen, which can still be on its way there. `roof` is where the picture begins. */
	interface Camera extends View {
		roof: number;
	}
	let seen: Camera = { ...FULL, roof: 0 };
	/** A cluster, or what stands between two places from left to right */
	interface Part {
		x0: number;
		x1: number;
		/** "535 plugins arrived in 2023" without the number */
		what: string;
		label: string;
		cluster?: Cluster;
	}
	/** The part that is shown, among the ones beside it, unless someone moved or zoomed freely */
	let spot: { parts: Part[]; at: number } | null = null;
	$: part = spot?.parts[spot.at];
	$: closer = !isFull(view);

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
	/** Set while every dot goes its own way, to another arrangement, and not just the view */
	let gliding = false;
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
	$: opening = laid === 'arrival' && !closer;
	$: ceiling = phone
		? laid === 'category' && !closer
			? 14
			: 24
		: opening
			? 34
			: // Fixed, because the dots glide to their places before the new words are measured
				(width < 1000 ? 158 : 112) + (laid === 'category' ? 10 : 18);

	const toX = (x: number, view: View) =>
		padding + ((x - view.x0) / (view.x1 - view.x0)) * (width - 2 * padding);
	const toY = (y: number, { y0, y1, roof }: Camera) =>
		roof + (1 - (y - y0) / (y1 - y0)) * (height - roof - 14);
	/** The same, named with everything it depends on, so that the page follows each of them */
	const lineAt = (y: number, seen: Camera, _height: number) => toY(y, seen);
	const fromX = (x: number) => (x - padding) / (width - 2 * padding);
	const fromY = (y: number) => 1 - (y - seen.roof) / (height - seen.roof - 14);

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

	function target(camera: Camera): Dots {
		const wide = camera.x1 - camera.x0;
		const to: Dots = {
			x: new Float32Array(count),
			y: new Float32Array(count),
			size: new Float32Array(count),
			light: new Float32Array(count)
		};
		// Dots grow a little in a closer view, where they have more room
		const larger = Math.min(2.4, (1 / Math.max(wide, 0.001)) ** 0.3);
		const small = (width < 640 ? 0.5 : 0.7) * larger;
		const crowded = laid === 'category' ? Math.min(1, 0.75 + 0.5 * (1 - wide)) : 1;
		const large = (width < 640 ? 3 : 4.6) * Math.min(1.6, larger) * crowded;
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
			to.x[at] = toX(placeX[at], camera);
			to.y[at] = toY(placeY[at], camera);
			// In a closer view, plugins above the picture would shine through the words there
			if (closer && !phone && to.y[at] < camera.roof - 14) to.light[at] = 0;
		}
		return to;
	}

	const glows = new Map<string, HTMLCanvasElement>();
	/** A soft light, drawn once for each color and then copied */
	function glowOf(color: string, strength: number) {
		const known = glows.get(color);
		if (known) return known;
		const glow = document.createElement('canvas');
		glow.width = glow.height = 64;
		const context = glow.getContext('2d')!;
		const light = context.createRadialGradient(32, 32, 0, 32, 32, 32);
		light.addColorStop(0, `rgba(${color}, ${strength})`);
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
		const packed = new Uint32Array(pixels.data.buffer);
		packed.fill(0);
		const [old, young] = [colors.old, colors.young].map((color) => {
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
				for (let place = row * wide + left; place < row * wide + left + side; place++) packed[place] = color;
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
		const { old, young, glow } = colors;
		for (let at = 0; at < count; at++) {
			if (moving && size[at] < SMALL) continue;
			const color = at < reviewed ? old : young;
			context.fillStyle = `rgb(${color})`;
			const [left, down, radius] = [x[at], y[at], size[at]];
			if (light[at] < 0.01 || left < -40 || left > width + 40 || down < -40 || down > height + 40) continue;
			if (light[at] > 0.86 && heights[at] > 0.72) {
				const reach = radius * 5;
				context.globalAlpha = 1;
				context.drawImage(glowOf(color, glow), left - reach, down - reach, 2 * reach, 2 * reach);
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
		if (phone && laid === 'category' && !closer) return chosen;
		const limit = phone ? 8 : 26;
		const labels = namedClusters(clusters, { ...view, roof: ceiling }, part, width).map(({ place }) => place);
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
	function labelOf(cluster: Cluster, camera: Camera) {
		const half = phone ? 36 : (cluster.name.length * 7) / 2;
		const x = Math.min(width - half - 2, Math.max(half + 2, toX(cluster.x, camera)));
		const y = toY(cluster.y + cluster.ry, camera) - (phone ? 0 : 6);
		return { x, y, left: x - half, right: x + half };
	}
	/** Whether a chosen category has any plugins in this cluster */
	const isUsed = ({ id }: Cluster) =>
		!isShown || !!more?.category.some((of, at) => isShown[at] && more!.categories[of].id === id);
	/** The clusters that get a name: all of them, or in a closer view the neighbors */
	function namedClusters(
		clusters: Cluster[],
		camera: Camera,
		part: Part | undefined,
		width: number
	) {
		return clusters
			.filter((cluster) => cluster.id !== part?.cluster?.id && isUsed(cluster))
			.map((cluster) => ({ cluster, place: labelOf(cluster, camera) }))
			.filter(({ cluster, place }) => {
				const middle = toX(cluster.x, camera);
				return middle > 30 && middle < width - 30 && place.y > camera.roof - 30 && place.y < height - 10;
			});
	}
	$: clusterNames = namedClusters(clusters, seen, part, width);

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

	const calmly = (share: number) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);
	/** Starts at full speed, as when something is let go */
	const slowing = (share: number) => 1 - (1 - share) ** 3;

	/** Moves the picture as a whole, together with the labels below it */
	function fly(to: Dots, camera: Camera, ms: number, eased: (share: number) => number) {
		moving = true;
		const from = seen;
		const landing = names;
		const start = performance.now();
		const advance = (time: number) => {
			const share = Math.min(1, Math.max(0, (time - start) / ms));
			if (share === 1) {
				moving = false;
				seen = camera;
				dots = to;
				// Again, because the names can have loaded on the way
				settle(to);
				draw(to);
				keepFocus();
				return;
			}
			const done = eased(share);
			seen = { ...between(from, camera, done), roof: from.roof + (camera.roof - from.roof) * done };
			const now = target(seen);
			dots = now;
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

	/**
	 * Shows the arrangement and view as they are now: at once, with the picture moving there, or
	 * with every dot gliding to its place
	 */
	function show(how: 'at once' | 'moving' | 'gliding', ms = FLY_MS, eased = calmly) {
		if (!width || !canvas) return;
		cancelAnimationFrame(frame);
		// Another plugin can come to stand under a pointer that rests, in the place of the one being read
		tip.set(null);
		index = null;
		const camera = { ...view, roof: ceiling };
		const to = target(camera);
		const from = dots;
		settle(to);
		if (how === 'at once' || !from || matchMedia('(prefers-reduced-motion: reduce)').matches) {
			moving = gliding = false;
			seen = camera;
			dots = to;
			draw(to);
			return;
		}
		if (how === 'moving' && !gliding) {
			return fly(to, camera, ms, eased);
		}
		gliding = true;
		seen = camera;
		moving = true;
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
				const eased = calmly(share);
				now.x[at] = origin.x[at] + (to.x[at] - origin.x[at]) * eased;
				now.y[at] = origin.y[at] + (to.y[at] - origin.y[at]) * eased;
				now.size[at] = origin.size[at] + (to.size[at] - origin.size[at]) * eased;
				now.light[at] = origin.light[at] + (to.light[at] - origin.light[at]) * eased;
			}
			if (passed >= MOVE_MS + SPREAD_MS) {
				moving = gliding = false;
				dots = to;
				// Again, because the names can have loaded on the way
				settle(to);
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
		if (moving || box || slide || pinch) return null;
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
			// The one being read stays until another one is clearly closer
			const distance = Math.hypot(dots.x[at] - x, dots.y[at] - y) - dots.size[at] - (at === active ? 4 : 0);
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
			// The dots are too close together for a finger, so there the whole box opens the page
			...(byKey || matchMedia('(hover: hover)').matches
				? { hint: 'Click to open' }
				: { hint: 'Tap here to open its page', href: `/plugins/${details.ids[at]}` })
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

	/** A double click between the dots goes closer to that place, as on a map */
	function dive(event: MouseEvent) {
		const { x, y } = placeOf(event);
		if (index === null && !gliding) zoomIn(fromX(x), fromY(y));
	}

	/** Shows the chosen arrangement and measure, once their data is here */
	async function change(wanted: Arrangement, by: 'total' | 'week') {
		tip.set(null);
		index = null;
		if (by === 'week' || wanted !== 'arrival' || askedPart) await Promise.all([load(), loadMore()]);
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
			spot = null;
			view = FULL;
			seen = { ...seen, ...FULL };
		}
		// The title above the picture changes first, because the dots make room for it
		await afterUpdate();
		layOut();
		if (askedPart) {
			// The parts follow from the places that were just worked out
			await afterUpdate();
			findPart(askedPart);
			askedPart = undefined;
			await afterUpdate();
			return show('at once');
		}
		refit();
		show('gliding');
	}

	/** The part that a link to this chart named, until it is shown */
	let askedPart: string | undefined;
	/** Shows that part, as if someone had gone there */
	function findPart(asked: string) {
		if (laid === 'category') {
			const parts = clusterParts();
			const at = parts.findIndex(({ cluster }) => cluster!.id === asked);
			if (at >= 0) [spot, view] = [{ parts, at }, viewOf(parts[at])];
			return;
		}
		const days = laid === 'arrival' && details && readDays(asked, details.arrived);
		const wanted = days ? { ...days, y0: 0, y1: 1 } : laid === 'arrival' ? null : readView(asked);
		if (!wanted) return;
		const sets = laid === 'arrival' ? levels : [FULL, wanted].map((view) => withPlugins(valueSpans(laid as 'stars', more!, view), taken));
		const near = laid === 'arrival' ? 1e-6 : 0.003;
		for (const set of sets) {
			const parts = set.filter(({ plain }) => !plain);
			const at = parts.findIndex(({ x0, x1 }) => Math.abs(x0 - wanted.x0) < near && Math.abs(x1 - wanted.x1) < near);
			if (at < 0) continue;
			const found = viewOf(parts[at]);
			if (Math.abs(found.y0 - wanted.y0) > 0.03 || Math.abs(found.y1 - wanted.y1) > 0.03) continue;
			[spot, view] = [{ parts, at }, found];
			return;
		}
		view = wanted;
	}

	/** Clusters stand elsewhere in a picture of another shape, so a link names the one in the middle */
	const nearest = ({ x0, x1, y0, y1 }: View) =>
		[...clusters.filter(isUsed)].sort(
			(a, b) =>
				Math.hypot(a.x - (x0 + x1) / 2, a.y - (y0 + y1) / 2) - Math.hypot(b.x - (x0 + x1) / 2, b.y - (y0 + y1) / 2)
		)[0]?.id;
	/** What a link to this chart carries */
	let choice: ShareChoice = {};
	$: choice = {
		view: laid === 'arrival' ? undefined : laid,
		measure: measure === 'total' ? undefined : measure,
		at: !closer
			? undefined
			: laid === 'category'
				? (part?.cluster?.id ?? nearest(view))
				: laid === 'arrival'
					? details
						? daysIn(view, details.arrived)
						: undefined
					: nameView(view)
	};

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

	/** Shows another view, of one of these parts or of none */
	async function goTo(next: View, of: typeof spot = null, ms = FLY_MS, eased = calmly) {
		const before = view;
		view = isFull(next) ? FULL : next;
		spot = view === FULL ? null : of;
		if ((['x0', 'x1', 'y0', 'y1'] as const).every((side) => before[side] === view[side])) return;
		load();
		if (document.activeElement !== document.body) focused = document.activeElement;
		await afterUpdate();
		// The room for the title changes with the first step closer, and that is never at once
		if (ms || seen.roof !== ceiling) show('moving', ms || 250, ms ? eased : slowing);
		else show('at once');
		if (!moving) keepFocus();
	}
	let focused: Element | null = null;
	/** The label or button that was pressed can be gone once the picture stands still */
	async function keepFocus() {
		await afterUpdate();
		if (focused && !focused.isConnected && document.activeElement === document.body) heading.focus({ preventScroll: true });
		focused = null;
	}

	/** The view of a part, worked out again whenever the plugins are laid out in another way */
	function viewOf({ x0, x1, cluster }: Part): View {
		const now = cluster && clusters.find(({ id }) => id === cluster.id);
		// The years, months and days share one scale of downloads, so that sliding only goes sideways
		if (laid === 'arrival') return { x0, x1, y0: 0, y1: 1 };
		return now ? viewOfCluster(now) : fitted(x0, x1);
	}
	/** Keeps showing the same part after the downloads or the size of the picture have changed */
	function refit() {
		if (part) view = viewOf(part);
		// A view of moving clusters would now hold others
		else if (laid === 'category') view = FULL;
	}

	function openPart(parts: Part[], at: number) {
		goTo(viewOf(parts[at]), { parts, at });
	}
	function openSpan(span: Span) {
		if (dragged) return;
		// Years are opened as they are labeled, with those that had no room for a label of their own
		const parts = (spans.some(({ year }) => year) ? labels : spans).filter(({ plain }) => !plain);
		openPart(parts, parts.findIndex(({ x0 }) => x0 === span.x0));
	}
	function openCluster(id: string) {
		const parts = clusterParts();
		openPart(parts, parts.findIndex(({ cluster }) => cluster!.id === id));
	}
	const clusterParts = () =>
		clusters
			.filter(isUsed)
			.sort((a, b) => a.name.localeCompare(b.name))
			.map((cluster): Part => ({
				x0: 0,
				x1: 1,
				what: `have ${cluster.name} as their main category`,
				label: cluster.name,
				cluster
			}));

	// The buttons stay in reach of the keyboard at the end of their way, where `disabled` would drop the focus
	$: atStart = !spot?.parts[spot.at - 1] && view.x0 <= 1e-6;
	$: atEnd = !spot?.parts[spot.at + 1] && view.x1 >= 1 - 1e-6;
	$: closest = view.x1 - view.x0 <= least * 1.01;

	/** To the part beside this one, or most of a picture further */
	function sideways(by: 1 | -1) {
		if (spot?.parts[spot.at + by]) openPart(spot.parts, spot.at + by);
		else goTo(slid(view, by * 0.75 * (view.x1 - view.x0), 0));
	}
	/** One plugin is the least that the order of arrival can show, so this is a little more than the step between two */
	$: least = laid === 'arrival' ? 1.01 / Math.max(1, count - 1) : 0.004;
	const kept = (next: View) => (laid === 'arrival' ? { ...next, y0: 0, y1: 1 } : next);
	const zoomIn = (x = 0.5, y = 0.5) => goTo(kept(zoomed(view, 1 / CLOSER, x, y, least)), null, 450);
	/** From a day to its month, then to its year, and otherwise by the same factor as zooming in */
	function zoomOut() {
		if (part?.cluster) return goTo(FULL);
		const wider = laid === 'arrival' ? around(levels, view) : null;
		if (wider) return openPart(wider.parts, wider.at);
		// Nothing but the whole picture is above a year
		if (part && laid === 'arrival') return goTo(FULL);
		const next = kept(zoomed(view, CLOSER, 0.5, 0.5));
		goTo(next.x1 - next.x0 > 0.8 ? FULL : next, null, 450);
	}

	// A closer view follows the pointer. A mouse can also draw a box around the part to look at: in
	// the whole picture, where there is nowhere to move, and with the Shift key.
	let box: { fromX: number; fromY: number; x: number; y: number } | null = null;
	let slide: { from: View; path: Array<{ x: number; y: number; time: number }> } | null = null;
	let pressed: { x: number; y: number; touch: boolean } | null = null;
	let dragged = false;
	const placeOf = (event: { clientX: number; clientY: number }) => {
		const box = sky.getBoundingClientRect();
		return { x: event.clientX - box.left, y: event.clientY - box.top };
	};
	function press(event: PointerEvent) {
		dragged = false;
		const touch = event.pointerType === 'touch';
		if (event.button !== 0 || !event.isPrimary || gliding || (touch && !closer)) return;
		pressed = { ...placeOf(event), touch };
	}
	function pull(event: PointerEvent) {
		if (!pressed || !event.isPrimary) return;
		const { x, y } = placeOf(event);
		if (!box && !slide) {
			const [across, along] = [Math.abs(x - pressed.x), Math.abs(y - pressed.y)];
			if (Math.hypot(across, along) < 6) return;
			// A finger that goes up or down scrolls the page
			if (pressed.touch && across <= along) return;
			if (index !== null) read(null, false);
			// From where the picture is now, because it can still be on its way
			if (closer && !event.shiftKey) slide = { from: { ...view, ...(moving ? kept(seen) : {}) }, path: [] };
		}
		if (slide) {
			slide.path = [...slide.path.filter(({ time }) => event.timeStamp - time < 80), { x, y, time: event.timeStamp }];
			goTo(moved(slide.from, x - pressed.x, pressed.touch ? 0 : y - pressed.y), null, 0);
			return;
		}
		const within = (value: number, end: number) => Math.min(end, Math.max(0, value));
		box = { fromX: pressed.x, fromY: pressed.y, x: within(x, width), y: within(y, height) };
		// Only the sideways part counts in the order of arrival
		if (laid === 'arrival') box = { ...box, fromY: 0, y: height };
	}
	/** A view after the picture was pulled by so many pixels */
	const moved = (from: View, right: number, down: number) =>
		slid(
			from,
			(-right / (width - 2 * padding)) * (from.x1 - from.x0),
			laid === 'arrival' ? 0 : (down / (height - seen.roof - 14)) * (from.y1 - from.y0)
		);
	function release(event: PointerEvent) {
		if (!event.isPrimary) return;
		const [drawn, slidden, touch] = [box, slide, pressed?.touch];
		pressed = box = slide = null;
		if (!drawn && !slidden) return;
		// The click that follows must not open a plugin
		dragged = true;
		setTimeout(() => (dragged = false));
		if (slidden) {
			// It slides on for a moment, as far as it was fast
			const [first, last] = [slidden.path[0], slidden.path[slidden.path.length - 1]];
			const time = last.time - first.time;
			if (time < 10 || event.timeStamp - last.time > 60) return;
			const on = 220 / time;
			goTo(moved(view, (last.x - first.x) * on, touch ? 0 : (last.y - first.y) * on), null, 600, slowing);
			return;
		}
		const { fromX: startX, fromY: startY, x, y } = drawn!;
		const [left, right] = [Math.min(startX, x), Math.max(startX, x)];
		const [high, low] = [Math.min(startY, y), Math.max(startY, y)];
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
		goTo(kept(next));
	}
	function cancel() {
		pressed = box = slide = null;
	}

	/** Two fingers on a trackpad: apart to zoom, and sideways to move along */
	function wheel(event: WheelEvent) {
		if (gliding) {
			if (event.ctrlKey) event.preventDefault();
			return;
		}
		const { x, y } = placeOf(event);
		if (event.ctrlKey) {
			event.preventDefault();
			goTo(kept(zoomed(view, Math.exp(event.deltaY * 0.01), fromX(x), fromY(y), least)), null, 0);
		} else if (closer && Math.abs(event.deltaX) > Math.abs(event.deltaY)) {
			event.preventDefault();
			goTo(moved(view, -event.deltaX, 0), null, 0);
		}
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
		cancel();
		if (gliding) return;
		const now = fingers(event);
		if (pinch) {
			const next = zoomed(view, pinch.apart / now.apart, fromX(pinch.x), fromY(pinch.y), least);
			goTo(kept(moved(next, now.x - pinch.x, now.y - pinch.y)), null, 0);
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

	/** The places of the plugins that are listed, from left to right */
	$: taken = placeX.filter((x, at) => !Number.isNaN(x) && (!isShown || isShown[at])).sort();
	/** Without the parts that hold no plugin, as can happen when only one category is listed */
	const withPlugins = (spans: Span[], taken: Float32Array) =>
		spans.filter(({ x0, x1 }) => {
			let [low, high] = [0, taken.length];
			while (low < high) {
				const middle = (low + high) >> 1;
				if (taken[middle] < x0) low = middle + 1;
				else high = middle;
			}
			return taken[low] < x1;
		});
	$: levels =
		laid === 'arrival'
			? arrivalLevels({
					count,
					reviewed,
					reviewDate: AUTOMATIC_REVIEW_DATE,
					years,
					arrived: details?.arrived ?? null
				}).map((spans) => withPlugins(spans, taken))
			: [];
	$: spans =
		laid === 'arrival'
			? levelIn(levels, seen, width / 46)
			: laid === 'category' || !more
				? []
				: withPlugins(valueSpans(laid, more, seen), taken);

	/**
	 * Leaves out labels that would run into another one or out of the picture. The largest parts are
	 * placed first, so that the same ones stay while the picture slides.
	 */
	const widthOf = (label: string) => label.length * 6.6 + 8;
	function placeSpans(spans: Span[], view: View, width: number, _padding: number) {
		const chosen: Array<Span & { left: number; right: number }> = [];
		let inView = spans.filter(({ x0, x1 }) => x1 > view.x0 + 1e-6 && x0 < view.x1 - 1e-6);
		if (inView.some(({ year }) => year))
			inView = joinYears(inView, (x) => Math.max(padding, toX(x, view)), widthOf);
		const size = view.x1 - view.x0;
		// The one that began before the picture does stands at its edge, until the next one pushes it out
		const weight = ({ x, x0, x1, green }: Span) => (green ? 2 : x < view.x0 - 0.01 * size ? -1 : x1 - x0);
		for (const span of inView.sort((a, b) => weight(b) - weight(a) || a.x - b.x)) {
			const left = Math.max(padding, toX(span.x, view));
			const label = [span.label, span.short].find((label) => {
				const right = left + widthOf(label ?? '');
				return label && right <= width && !chosen.some((other) => left < other.right + 2 && right + 2 > other.left);
			});
			if (!label) continue;
			// Nothing happens on a click on the part that is already shown
			const whole = Math.abs(span.x0 - view.x0) + Math.abs(span.x1 - view.x1) < 0.02 * size;
			chosen.push({ ...span, label, left, right: left + widthOf(label), plain: span.plain || whole });
		}
		return chosen.sort((a, b) => a.left - b.left);
	}
	$: labels = placeSpans(spans, seen, width, padding);

	/** Lines of downloads: each a hundred times the one below, or ten times in a closer view */
	$: lines = [1, 10, 100, 1000, 10_000, 100_000, 1_000_000, 10_000_000].filter((line) => {
		const at = skyHeight(line, top, floor);
		const every = seen.y1 - seen.y0 > 0.7 ? [100, 10_000, 1_000_000].includes(line) : line > floor;
		return every && line < top && at > seen.y0 && at < seen.y1;
	});

	/** The days between which the plugins in a freely chosen part arrived */
	function stretch(view: View, arrived: string[] | undefined): Part | undefined {
		if (!arrived) return;
		let first = Math.max(0, Math.ceil(view.x0 * (count - 1)));
		let last = Math.min(count - 1, Math.floor(view.x1 * (count - 1)));
		while (isShown && first < last && !isShown[first]) first++;
		while (isShown && last > first && !isShown[last]) last--;
		if (first > last) return;
		const [from, to] = [arrived[first], arrived[last]];
		return {
			x0: view.x0,
			x1: view.x1,
			label: '',
			what:
				from === to
					? `arrived on ${longDate(from)}`
					: `arrived from ${from.slice(0, 4) === to.slice(0, 4) ? formatDate(from, { month: 'long', day: 'numeric' }) : longDate(from)} to ${longDate(to)}`
		};
	}
	$: here = part ?? (laid === 'arrival' && closer ? stretch(view, details?.arrived) : undefined);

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
	$: look = lookAt(order, details, here, placeX, heights);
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
		: closer
			? howMany(look.count, here?.what ?? 'in this part of the sky')
			: finding(laid, order, details, floor === 1);
	$: starred = more ? more.stars.filter((value) => value !== null).length : 0;

	const ARRANGEMENTS = ['arrival', 'category', 'updated', 'stars', 'versions'] as const;
	onMount(() => {
		const asked = category ? null : askedOf('sky');
		arrangement = pickFrom(ARRANGEMENTS, asked?.view) ?? arrangement;
		measure = pickFrom(['total', 'week'], asked?.measure) ?? measure;
		askedPart = asked?.at;
		started = true;
	});
	$: if (started) change(arrangement, measure);
	/** Another size of the window, where nothing should glide */
	function resize(_width: number, _height: number) {
		// Without a size there is nothing to lay out, and the clusters would never find room
		if (!started || width <= 2 * padding || !height) return;
		layOut();
		refit();
		show('at once');
	}
	$: resize(width, height);
	function repaint(_colors: typeof colors) {
		if (dots && !moving) draw(dots);
	}
	$: repaint(colors);
	onDestroy(() => {
		if (!started) return;
		cancelAnimationFrame(frame);
		tip.set(null);
	});
</script>

<svelte:window on:pointerup={release} on:pointercancel={cancel} on:pointermove={pull} />

<section aria-labelledby="sky-title" class="mb-8 mt-4 text-foreground">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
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
	<div class="overflow-hidden">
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
						aria-live={slide || pinch ? 'off' : 'polite'}
						class="text-balance outline-none font-semibold tracking-tight {opening
							? 'text-2xl leading-[1.08] sm:text-3xl lg:text-4xl xl:text-[2.75rem]'
							: 'flex-1 basis-60 text-xl leading-tight sm:text-2xl'}"
					>
						{title}
					</h2>
				</div>
				<p class="mt-2 text-sm text-muted-foreground">
					{#if closer}
						{#if look.best.length}
							Most downloaded here{floor === 1 ? ' this week' : ''}:
							{#each look.best as { id, name }, i (id)}{i ? (i === look.best.length - 1 ? ' and ' : ', ') : ''}<a
									class="pointer-events-auto text-link"
									href="/plugins/{id}">{name}</a
								>{/each}.
						{/if}
						{#if part?.cluster}
							<a class="pointer-events-auto text-link" href="/categories/{part.cluster.id}"
								>Open the category</a
							>
						{/if}
					{:else if laid === 'arrival'}
						Each dot is a plugin, in the order they arrived, {category
							? `with those in ${category} stronger and more downloaded ones higher`
							: 'with more downloaded ones higher and larger'}.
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
					{#if reviewed < count && (laid !== 'arrival' || view.x1 * (count - 1) >= reviewed)}
						<span class={opening ? 'mt-1 block' : 'whitespace-nowrap'}>
							<span
								class="mr-1 inline-block h-2.5 w-2.5 translate-y-px rounded-full bg-emerald-700 dark:bg-emerald-400"
								aria-hidden="true"
							></span>
							{opening
								? 'Arrived since Obsidian began reviewing plugins automatically.'
								: `Arrived since ${formatDate(AUTOMATIC_REVIEW_DATE, { month: 'long', year: 'numeric' })}.`}
						</span>
					{/if}
				</p>
			</div>
			<div class="relative h-[26rem] sm:h-[29rem]" bind:clientWidth={width} bind:clientHeight={height}>
				<canvas bind:this={canvas} class="absolute inset-0 h-full w-full" aria-hidden="true"></canvas>
				{#if height && laid !== 'category'}
					{#each lines as line (line)}
						<span
							class="halo pointer-events-none absolute right-2 -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground"
							style="top:{lineAt(skyHeight(line, top, floor), seen, height)}px"
							aria-hidden="true">{formatCompact(line)}</span
						>
					{/each}
				{/if}
				{#each names as { at, name, left, y } (at)}
					<span
						class="sky-name halo pointer-events-none absolute left-0 top-0 whitespace-nowrap text-xs text-foreground/90"
						style="transform:translate({left}px,{y}px) translateY(-50%)"
						aria-hidden="true">{name}</span
					>
				{/each}
				{#if box}
					<span
						class="pointer-events-none absolute rounded-sm border border-emerald-700 dark:border-emerald-300"
						style="left:{Math.min(box.fromX, box.x)}px;top:{Math.min(box.fromY, box.y)}px;width:{Math.abs(
							box.x - box.fromX
						)}px;height:{Math.abs(box.y - box.fromY)}px"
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
									stroke="currentColor"
									stroke-opacity="0.6"
									stroke-width="1"
								/>
							{/key}
							{#each relatives as at (at)}
								<circle cx={dots.x[at]} cy={dots.y[at]} r={dots.size[at] + 3} fill="none" stroke="currentColor" stroke-opacity="0.75" />
							{/each}
						</svg>
					{/if}
					<span
						bind:this={marker}
						class="pointer-events-none absolute h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground"
						style="left:{dots.x[active]}px;top:{dots.y[active]}px"
					></span>
				{/if}
				<a
					bind:this={sky}
					href={details && active !== null ? `/plugins/${details.ids[active]}` : '/plugins'}
					class="absolute inset-0 touch-pan-y select-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 {slide
						? 'cursor-grabbing'
						: active !== null
							? ''
							: closer
								? 'cursor-grab'
								: 'cursor-crosshair'}"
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
					on:dblclick={dive}
				></a>
				{#if laid === 'category' && !moving}
					{#each clusterNames as { cluster, place: { x, y } } (cluster.id)}
						<button
							type="button"
							class="sky-name halo absolute -translate-x-1/2 -translate-y-1/2 rounded px-1 py-0.5 max-w-[4.75rem] text-center text-[10px] font-medium leading-[1.05] text-foreground underline decoration-dotted underline-offset-2 hover:bg-foreground/10 hover:decoration-solid sm:max-w-none sm:whitespace-nowrap sm:text-xs"
							style="left:{x}px;top:{y}px"
							on:click={() => openCluster(cluster.id)}>{cluster.name}</button
						>
					{/each}
				{/if}
			</div>
		</div>
		<!-- The picture can be pulled by its labels too. The buttons below do the same for everyone else. -->
		<!-- svelte-ignore a11y-no-static-element-interactions -->
		<div
			class="relative h-9 touch-pan-y select-none overflow-hidden text-xs text-muted-foreground {slide
				? 'cursor-grabbing'
				: closer
					? 'cursor-grab'
					: ''}"
			use:gestures
			on:pointerdown={press}
		>
			{#if laid !== 'category'}
				<span class="absolute inset-x-[10px] top-0 border-t border-foreground/25 sm:inset-x-5" aria-hidden="true"></span>
			{/if}
			{#each labels as span (span.label + span.x0)}
				<svelte:element
					this={span.plain ? 'span' : 'button'}
					type={span.plain ? undefined : 'button'}
					role={span.plain ? undefined : 'button'}
					class="sky-name absolute left-0 top-0 h-9 whitespace-nowrap border-l pl-1.5 pr-1 {span.green
						? 'border-emerald-700 text-emerald-700 dark:border-emerald-400 dark:text-emerald-300'
						: 'border-foreground/30'} {span.plain ? 'pt-2.5' : 'underline decoration-dotted underline-offset-4 hover:bg-foreground/10 hover:text-foreground hover:decoration-solid'}"
					style="transform:translateX({span.left}px)"
					aria-label={span.plain ? undefined : `Zoom in on ${span.label}`}
					on:click={() => span.plain || openSpan(span)}>{span.label}</svelte:element
				>
			{/each}
		</div>
		<div class="flex items-center justify-end gap-1.5 px-2.5 pt-1 text-sm sm:px-5">
			{#if closer}
				<button type="button" class="mr-auto h-9 px-1 text-link" on:click={() => goTo(FULL)}
					>Show all</button
				>
				{@const before = spot?.parts[spot.at - 1]}
				{@const after = spot?.parts[spot.at + 1]}
				<button
					type="button"
					class="sky-button"
					aria-disabled={atStart}
					aria-label={before ? `Go to ${before.label}` : 'Move to the left'}
					on:click={() => atStart || sideways(-1)}><ChevronLeft class="h-4 w-4" aria-hidden="true" /></button
				>
				<button
					type="button"
					class="sky-button mr-3"
					aria-disabled={atEnd}
					aria-label={after ? `Go to ${after.label}` : 'Move to the right'}
					on:click={() => atEnd || sideways(1)}><ChevronRight class="h-4 w-4" aria-hidden="true" /></button
				>
			{/if}
			<button type="button" class="sky-button" aria-disabled={!closer} aria-label="Zoom out" on:click={() => closer && zoomOut()}
				><Minus class="h-4 w-4" aria-hidden="true" /></button
			>
			<button
				type="button"
				class="sky-button"
				aria-disabled={closest}
				aria-label="Zoom in"
				on:click={() => closest || zoomIn()}><Plus class="h-4 w-4" aria-hidden="true" /></button
			>
		</div>
	</div>
	<div class="mt-3 flex flex-wrap items-start justify-between gap-x-10 gap-y-3">
		<p class="max-w-3xl flex-[1_1_20rem] text-sm text-muted-foreground">
			{laid === 'category'
				? 'Click a category to zoom in'
				: laid === 'arrival'
					? 'Click a date to zoom in, down to a single day'
					: 'Click a label below the picture to zoom in'}, or pinch with two fingers. Once you are closer, drag
			to move<span class="hidden sm:inline">, or hold Shift to draw a box around a part</span>. When you point at a plugin, a line leads to the others by its maker. Downloads include
			updates{laid === 'stars' || laid === 'versions'
				? ', and a plugin that moved to another place on GitHub starts from zero there'
				: ''}{#if names.some(({ at }) => at === picture.alwaysNamed)}, and Relay has its name here because
				<a class="text-link" href="/how-we-make-this">we make it</a>{/if}. You can also
			<a class="text-link font-medium" href="/leaders">compare the most downloaded plugins over time</a>.
		</p>
		{#if !category}<ShareButton chart="sky" {choice} />{/if}
	</div>
	{#if failed}
		<p role="alert" class="mt-2 text-sm text-destructive">
			Part of this chart didn't load, so please reload the page.
		</p>
	{/if}
</section>

<style>
	/* Keeps words readable where they stand on dots */
	.halo {
		text-shadow:
			0 0 4px hsl(var(--background)),
			0 0 4px hsl(var(--background)),
			0 0 4px hsl(var(--background));
	}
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
	.sky-button {
		@apply flex h-9 w-9 items-center justify-center rounded-md text-foreground hover:bg-foreground/10;
	}
	.sky-button[aria-disabled='true'] {
		@apply cursor-default opacity-40 hover:bg-transparent;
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
