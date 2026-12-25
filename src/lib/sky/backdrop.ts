/**
 * The sky behind every page: a few faint stars and a trace of northern lights in dark mode, and
 * the light of the visitor's own hour with some thin cloud in light mode. The stars, the moon and
 * the space station are the real ones above the visitor (see heavens.ts). It is decoration, so it
 * must never be noticed for its own sake, cost a visitor anything, or pass for data. See "The sky
 * behind the pages" in docs/style-guide.md.
 *
 * It belongs to the page and scrolls with it, from high up at the top of the page down to the hills
 * at the footer. The browser does the scrolling itself. A picture as high as a long page would take far
 * too much memory, so the sky is a piece of a few screens, which is moved along and drawn anew.
 * It lags a little behind the page, until the hills come up. From there on it moves with them, so that
 * no star slides behind them.
 *
 * Besides that it moves too slowly to see. That also makes it cheap: one small drawing a second.
 */

import { daylight, placeOf } from './daylight';
import type { MoonSpot } from './moon';
import { along, dot, facing, MILKY_WAY_CENTER, MILKY_WAY_POLE, moonAt, overhead, readStars, satelliteAt, type Moon, type Path, type Stars, type Vector } from './heavens';

/** Milliseconds between drawings. Nothing moves a visible distance in that time. */
const PAUSE = 1000;
/** The glow is soft, so half the pixels are enough */
const GLOW_SCALE = 0.5;
/** Milliseconds between drawings of the stars, whose light changes even more slowly */
const STAR_PAUSE = 4000;
/** A screen shows about 70 degrees of the sky from bottom to top, in radians */
const VIEW = 1.22;
/** The top of the page looks at the sky up to this high above the horizon, in radians */
const HIGH = 1.4;
/** The moon is small, and only stands in a margin beside the page with room for it, so never on a phone */
const MOON_RADIUS = 26;
const PAGE_WIDTH = 1208;
const MOON_MARGIN = 96;
/** Milliseconds in which the moon turns once around after a click */
const TURN = 1700;
/** Square pixels of screen for each star, on a visit with the fewest */
const ROOM_PER_STAR = 6500;
/**
 * Every visit gets another amount of stars, counted in times the fewest. Three in four get between 10
 * and 40 times as many, two in 100 less than 5 times, and one in 100 the most.
 */
const USUAL_STARS = 20;
const MOST_STARS = 100;
const SPREAD = 0.35;
/** The files with real stars, brightest first, and how many each holds. A visit fetches the smallest that is enough. */
export const STAR_FILES = [
	['stars-1.bin', 12000],
	['stars-2.bin', 25000],
	['stars-3.bin', 50000],
	['stars-4.bin', Infinity]
] as const;
/** The drawn piece moves in steps of half a screen. Three steps cover the screen, and one more waits on each side. */
const STEPS = 5;
/** How much slower than the page the sky moves, as a share, because it is so far away */
const PARALLAX = 0.12;
/** The hills stand this many pixels above the footer */
const HILLS = 100;
/** The most pixels the stars may take, about 64 MB. Only screens larger than a laptop's reach it, and get slightly softer stars. */
const MOST_PIXELS = 16e6;
/** Every visit gets another amount of cloud, from none to this. */
const MOST_CLOUD = 0.72;

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

// Colors are written as shares of 1, and the last step adds a fixed grain of less than one
// color step, without which such dark gradients show as stripes.
const FRAGMENT = `
precision highp float;
// Pixels in the height of a screen, and in the width and height of the drawn piece
uniform float unit;
uniform vec2 size;
// Screens from the top of the sky to the top of the drawn piece, and to the horizon
uniform float above, horizon;
uniform float time, light, thin, day;
// The middle of the sky from left to right, how deep the horizon lies, and radians in a screen
uniform vec3 view;
// Toward the pole and the center of the Milky Way: to the right, ahead and up
uniform vec3 pole, center;
uniform vec2 seed, sun;
uniform vec3 top, low;
uniform vec4 warm;

float hash(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * .1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * (3. - 2. * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
		mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float cloud(vec2 p) {
	return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 19.) * .17;
}

void main() {
	float down = above + (size.y - gl_FragCoord.y) / unit;
	// Measured in screens, and 1 at the top of the page
	vec2 at = vec2(gl_FragCoord.x / unit, 1. - down);
	float up = at.y;
	// From 0 at the horizon to 1 at the top of the page
	float high = clamp(1. - down / horizon, 0., 1.);
	vec3 color;
	if (light > .5) {
		color = mix(low, top, smoothstep(0., 1., high));
		vec2 off = vec2(gl_FragCoord.x / size.x - sun.x, (high - sun.y) * .5);
		color = mix(color, warm.rgb, warm.a * exp(-dot(off, off) * 5.));
		// Thin high cloud: long wisps, combed by the wind. The sky between them turns a little
		// bluer as well, because white on a nearly white sky cannot be seen.
		vec2 p = vec2(at.x * .8 + up * .5 + time * .12, up * 2.6 - at.x * .55) + seed;
		p += .55 * vec2(noise(p * 1.1 + 31.), noise(p * 1.1 + 57.));
		float body = smoothstep(.36, .72, noise(p) * .6 + noise(p * 2.2 + 7.) * .4);
		float combed = noise(p * vec2(1.6, 9.) + 19.) * .6 + noise(p * vec2(3.5, 24.) + 43.) * .4;
		float wisps = body * smoothstep(.15, .75, combed);
		color -= (1. - wisps) * thin * day * vec3(.034, .012, 0.);
		color = mix(color, mix(vec3(1.), warm.rgb, .9 * (1. - day)), wisps * thin);
	} else {
		color = vec3(.031, .033, .043);
		// The Milky Way, where it really lies: brightest along its middle and toward its center
		vec2 angle = vec2(at.x - view.x, view.y - down) * view.z;
		vec3 toward = vec3(exp(angle.x) - exp(-angle.x), 2. * cos(angle.y), 2. * sin(angle.y)) / (exp(angle.x) + exp(-angle.x));
		float across = dot(toward, pole) / .24;
		color += exp(-across * across) * (.75 + .35 * dot(toward, center)) * (.5 + cloud(seed + at * 2.6 + time * .1)) * vec3(.011, .012, .020);
		// Northern lights: a slow curtain in the upper part of the first screen, and more further down
		float fold = noise(seed + vec2(at.x * .8 + time * .35, time * .5));
		float curtain = mod(up - .55 - .35 * fold + 1.1, 2.2) - 1.1;
		float lights = exp(-curtain * curtain * 22.) * smoothstep(.3, .8, noise(seed.yx + vec2(at.x * 1.3 - time * .3, time * .4 + floor((up + .55) / 2.2) * 7.)));
		vec3 tint = mix(vec3(.004, .034, .027), vec3(.019, .013, .036), noise(seed + vec2(at.x * .6, time * .3 + 40.)));
		color += lights * tint;
	}
	gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

interface Backdrop {
	/** Draws the sky as it is now */
	draw(): void;
	stop(): void;
}

function startGlow(canvas: HTMLCanvasElement) {
	const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
	if (!gl) return null;
	const program = gl.createProgram()!;
	for (const [type, source] of [
		[gl.VERTEX_SHADER, VERTEX],
		[gl.FRAGMENT_SHADER, FRAGMENT]
	] as const) {
		const shader = gl.createShader(type)!;
		gl.shaderSource(shader, source);
		gl.compileShader(shader);
		gl.attachShader(program, shader);
	}
	gl.linkProgram(program);
	if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
	gl.useProgram(program);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.bindAttribLocation(program, 0, 'p');
	gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
	const names = ['unit', 'size', 'above', 'horizon', 'time', 'light', 'thin', 'day', 'view', 'pole', 'center', 'seed', 'sun', 'top', 'low', 'warm'] as const;
	const places = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
	return { gl, ...(places as Record<(typeof names)[number], WebGLUniformLocation | null>) };
}

/**
 * Draws the sky into `root`, which is as high as the page and holds two canvases. Every visit starts from another sky.
 * `clock` gives milliseconds, `now` the visitor's date and time, `thin` the amount of cloud, and `read` a file
 * of static/sky, so that a preview can change them. `placeMoon` and `lagged` hear where the moon stands and how far the
 * sky lags behind the page, for the button on the moon.
 */
export function startBackdrop(
	root: HTMLElement,
	{
		clock = () => performance.now(),
		now = () => new Date(),
		thin = undefined as (() => number) | undefined,
		read = (file: string) => fetch(`/sky/${file}`),
		placeMoon = (_spot: MoonSpot | null) => {},
		lagged = (_pixels: number) => {}
	} = {}
): Backdrop {
	const [glowCanvas, starCanvas] = root.querySelectorAll('canvas');
	const page = document.documentElement;
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const { random, sin, tanh, sqrt, log, abs, PI, min, max, exp, floor, ceil, round } = Math;

	const place = placeOf(Intl.DateTimeFormat().resolvedOptions().timeZone);
	const glow = startGlow(glowCanvas);
	const starlight = starCanvas.getContext('2d');
	const seed = [random() * 90, random() * 90];
	const start = random() * 1000;
	const cloudiness = random() * MOST_CLOUD;
	const chance = random();
	const crowd = max(1, min(MOST_STARS, USUAL_STARS * (chance / (1 - chance)) ** SPREAD));
	/** With reduced motion the real sky stands still as well */
	const opened = now();
	const moment = () => (still.matches ? opened : now());
	const moonlight = document.createElement('canvas').getContext('2d');
	/** The moon's face, evenly lit. Fetched once, when the moon first has room and is up. */
	let face: ImageBitmap | null = null;
	let faceAsked = false;
	/** The minute of the last picture of the moon */
	let moonDrawn = 0;
	/** All of the moon, for when it turns */
	let map: Promise<ImageData | null> | undefined;
	let surface: ImageData | null = null;
	/** How far the moon has turned, in radians, while someone's click turns it */
	let turned = 0;
	let turning = 0;
	/** Pixels of the star canvas in one of the page */
	let scale = 1;
	const station = root.appendChild(document.createElement('span'));
	/** Fetched once, when the sky is first dark */
	let stars: Stars | null = null;
	let paths: Path[] = [];
	let asked = false;
	/** The direction above the hills, clockwise from north in degrees, chosen once for each visit */
	let toward = random() * 360;
	let chosen = false;
	/** Pixels from the top of the sky to the horizon, and in one radian of it */
	let deep = 0;
	let radian = 1;
	let starsDrawn = 0;
	let width = 0;
	/** Half the height of a screen */
	let step = 0;
	/** How many steps the drawn piece lies below the top of the sky */
	let first = 0;
	/** The page has scrolled this far when the hills come up */
	let hillsUp = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let frame = 0;

	async function fetchSky() {
		asked = true;
		const [starFile, stationFile] = await Promise.allSettled([read(STAR_FILES.find(([, holds]) => holds >= starsShown())![0]), read('station.json')]);
		// Without either file, the sky only has less in it
		try {
			if (stationFile.status === 'fulfilled' && stationFile.value.ok) paths = await stationFile.value.json();
			if (starFile.status === 'fulfilled' && starFile.value.ok) stars = readStars(await starFile.value.arrayBuffer());
		} catch {
			return;
		}
		starsDrawn = 0;
		draw();
	}

	async function fetchFace() {
		faceAsked = true;
		try {
			const file = await read('moon.webp');
			if (file.ok) face = await createImageBitmap(await file.blob());
		} catch {
			// Then the sky has no moon
		}
		starsDrawn = 0;
		// With reduced motion no other drawing would follow
		draw();
	}

	const fetchMap = () =>
		(map ??= (async () => {
			try {
				const file = await read('moon-map.webp');
				if (!file.ok) return null;
				const picture = await createImageBitmap(await file.blob());
				const flat = new OffscreenCanvas(picture.width, picture.height).getContext('2d')!;
				flat.drawImage(picture, 0, 0);
				return (surface = flat.getImageData(0, 0, picture.width, picture.height));
			} catch {
				return null;
			}
		})());

	/** Its light and shadow stay where they are, and only the ground turns, as on the real moon */
	async function turnMoon() {
		if (still.matches || turning || !starlight || !(await fetchMap())) return;
		const begun = performance.now();
		await new Promise<void>((halfway) => {
			const go = () => {
				const share = min(1, (performance.now() - begun) / TURN);
				turned = 2 * PI * share * share * (3 - 2 * share);
				if (share >= 0.5) halfway();
				if (share === 1 || !page.classList.contains('dark')) return end();
				drawMoon(starlight);
				turning = requestAnimationFrame(go);
			};
			const end = () => {
				turned = turning = moonDrawn = starsDrawn = 0;
				halfway();
				draw();
			};
			turning = requestAnimationFrame(go);
		});
	}

	/**
	 * Lays the sky out from the horizon at the hills, overhead and on around. A long page goes around
	 * more than once. Its scale gives way a little, so that the top of the page always looks at a
	 * part of the sky that is above the horizon, where the space station can pass.
	 */
	function layOut() {
		const wide = (deep / (2 * step)) * VIEW;
		let best = HIGH;
		for (let turn = 0; turn < wide + 2 * PI; turn += 2 * PI) {
			for (const end of [turn + HIGH, turn + PI - 0.17]) if (abs(log(end / wide)) < abs(log(best / wide))) best = end;
		}
		radian = deep / best;
	}

	/** Pixels from the left and from the top of the sky, on the first way around */
	const onSky = ([right, up]: [number, number]) => [width / 2 + right * radian, deep - up * radian];

	/** Any direction, except when the space station is about to pass: then the one that shows most of it */
	function choose() {
		const pass: Vector[] = [];
		for (let seconds = 0; seconds <= 900; seconds += 20) {
			const seen = satelliteAt(paths, new Date(+now() + seconds * 1000), place);
			if (seen && seen.height > 12) pass.push(seen.at);
		}
		let most = 0;
		for (let azimuth = 0; pass.length && azimuth < 360; azimuth += 10) {
			const sides = facing(azimuth);
			const shown = pass.filter((at) => {
				const [x, y] = onSky(along(sides, at));
				const from = y - floor(y / (2 * PI * radian)) * 2 * PI * radian;
				return x > 0 && x < width && from > 0 && from < 1.8 * step;
			}).length;
			if (shown > most) [most, toward] = [shown, azimuth];
		}
	}

	/** How many of the brightest stars of the whole sky this visit shows */
	function starsShown() {
		const share = (((2 * step) / radian) * tanh(width / 2 / radian)) / (2 * PI);
		return round((((width * 2 * step) / ROOM_PER_STAR) * crowd) / share);
	}

	/** The directions to the right, ahead and up, turned to where they point among the stars at this moment */
	function sidesAmongStars() {
		const frame = overhead(moment(), place);
		return facing(toward).map(
			(side): Vector => [0, 1, 2].map((i) => side[0] * frame[0][i] + side[1] * frame[1][i] + side[2] * frame[2][i]) as Vector
		);
	}

	function drawStars(light: CanvasRenderingContext2D, seconds: number, sides: Vector[]) {
		if (!stars) return;
		const { among, warm } = stars;
		const count = min(warm.length, starsShown());
		const around = 2 * PI * radian;
		const [top, bottom] = [first * step, min((first + STEPS) * step, deep)];
		const star: Vector = [0, 0, 0];
		for (let i = 0; i < count; i++) {
			star[0] = among[i * 3];
			star[1] = among[i * 3 + 1];
			star[2] = among[i * 3 + 2];
			const [x, y] = onSky(along(sides, star));
			if (x < -2 || x > width + 2) continue;
			// Many faint ones and few brighter ones, whatever their number
			const size = (1 - i / count) ** 5;
			const radius = 0.45 + 0.5 * size;
			const breath = 0.8 + 0.2 * sin(i + (seconds * 2 * PI) / (60 + (i % 120)));
			// A little brighter in the Milky Way
			const nearby = 0.6 + 0.4 * exp(-((dot(star, MILKY_WAY_POLE) / 0.3) ** 2));
			const alpha = (0.16 + 0.34 * size) * breath * nearby;
			light.fillStyle = `rgba(${warm[i] ? '255, 236, 214' : '214, 226, 255'}, ${alpha.toFixed(3)})`;
			// The same star comes again on every way around
			for (let down = y + ceil((top - y) / around) * around; down < bottom; down += around) {
				if (size < 0.01) {
					// Too small to have a shape, and much quicker to draw
					light.fillRect(x - radius * 0.89, down - top - radius * 0.89, radius * 1.78, radius * 1.78);
					continue;
				}
				light.beginPath();
				light.arc(x, down - top, radius, 0, 2 * PI);
				light.fill();
			}
		}
	}

	/** The station moves fast enough to need a step between drawings, which the browser fills in */
	function drawStation(isDark: boolean) {
		const seen = isDark && !still.matches && stars ? satelliteAt(paths, now(), place) : null;
		if (seen && seen.height > 5) {
			const [x, y] = onSky(along(facing(toward), seen.at));
			// Of all the ways around, the one nearest to the middle of the screen
			const around = 2 * PI * radian;
			const down = y + round((scrollY - lag() + step - y) / around) * around;
			station.style.transform = `translate(${x.toFixed(1)}px, ${down.toFixed(1)}px)`;
			station.style.opacity = `${0.8 * min(1, (seen.height - 5) / 8)}`;
		} else station.style.opacity = '0';
	}

	/** Beside the page, on the first screen */
	function drawMoon(light: CanvasRenderingContext2D): MoonSpot | null {
		const margin = (width - PAGE_WIDTH) / 2;
		if (margin < MOON_MARGIN || !moonlight) return null;
		const moon = moonAt(moment(), place);
		const risen = min(1, moon.height / 4);
		if (risen <= 0) return null;
		if (!faceAsked) fetchFace();
		if (!face) return null;
		const minute = floor(+moment() / 60000);
		if (minute !== moonDrawn || turned) paintMoon(moonlight, face, moon, round(2 * MOON_RADIUS * scale), surface, turned);
		moonDrawn = minute;
		// It rises on the left and sets on the right for someone who faces south to see it, and the
		// other way round south of the equator. Its height on the screen follows its real height.
		const onLeft = moon.east > 0 === place.latitude >= 0;
		const x = onLeft ? margin * 0.45 : width - margin * 0.45;
		const y = 2 * step * (0.88 - (0.7 * moon.height) / 90) - first * step;
		// On whole pixels, so that it stays sharp
		const [left, top] = [x, y].map((middle) => round((middle - MOON_RADIUS) * scale) / scale);
		const size = moonlight.canvas.width / scale;
		// No star shines through its dark side
		light.globalCompositeOperation = 'destination-out';
		light.fillStyle = '#000';
		light.beginPath();
		light.arc(left + size / 2, top + size / 2, size / 2, 0, 2 * PI);
		light.fill();
		light.globalCompositeOperation = 'source-over';
		light.globalAlpha = risen * 0.9;
		light.drawImage(moonlight.canvas, left, top, size, size);
		light.globalAlpha = 1;
		return { left, top: top + first * step, size, prepare: fetchMap, turn: turnMoon };
	}

	function measure() {
		// The height of a screen, which on a phone stays the same when the address bar hides
		const screen = parseFloat(getComputedStyle(root).minHeight) || innerHeight;
		const half = 2 * ceil(screen / 4);
		if (root.clientWidth === width && half === step) return;
		width = root.clientWidth;
		step = half;
		starsDrawn = moonDrawn = 0;
		const height = STEPS * step;
		scale = min(2, devicePixelRatio || 1, sqrt(MOST_PIXELS / (width * height)));
		glowCanvas.width = ceil(width * GLOW_SCALE);
		glowCanvas.height = height * GLOW_SCALE;
		starCanvas.width = round(width * scale);
		starCanvas.height = round(height * scale);
		starlight?.setTransform(scale, 0, 0, scale, 0, 0);
		glowCanvas.style.height = starCanvas.style.height = `${height}px`;
	}

	/** How far the sky has fallen behind when this much is left until the hills come up, counted from there */
	const lagLeft = (left: number) => {
		// The last half screen brings it to the speed of the page
		const slowing = left < step ? max(0, left) ** 2 / (2 * step) : left - step / 2;
		return still.matches ? 0 : PARALLAX * slowing;
	};
	const lag = () => lagLeft(hillsUp) - lagLeft(hillsUp - max(0, scrollY));

	/** Where the drawn piece has to begin to cover the screen */
	const wanted = () => max(0, floor((scrollY - lag()) / step) - 1);

	function move() {
		glowCanvas.style.transform = starCanvas.style.transform = `translate3d(0, ${lag().toFixed(1)}px, 0)`;
		// Apart from its own movement, which takes a second
		station.style.translate = `0 ${lag().toFixed(1)}px`;
		lagged(lag());
	}

	function draw() {
		measure();
		if (!width || !step) return;
		const screen = 2 * step;
		const ground = root.parentElement?.querySelector<HTMLElement>('[data-ground]')?.offsetHeight ?? 0;
		hillsUp = max(0, root.clientHeight - ground - HILLS - screen);
		const before = [first, deep].join();
		first = wanted();
		deep = max(step, root.clientHeight - ground - HILLS / 2 - lagLeft(hillsUp));
		layOut();
		glowCanvas.style.top = starCanvas.style.top = `${first * step}px`;
		move();

		const seconds = still.matches ? 0 : clock() / 1000;
		const time = start + seconds / 240;
		const light = !page.classList.contains('dark');
		if (!light && !asked) fetchSky();
		// First, because everything below faces the direction that this chooses
		if (paths.length && !chosen) {
			chosen = true;
			choose();
		}
		const sides = sidesAmongStars();

		if (glow && !glow.gl.isContextLost()) {
			const { gl } = glow;
			gl.viewport(0, 0, glowCanvas.width, glowCanvas.height);
			gl.uniform1f(glow.unit, screen * GLOW_SCALE);
			gl.uniform2f(glow.size, glowCanvas.width, glowCanvas.height);
			gl.uniform1f(glow.above, first / 2);
			gl.uniform1f(glow.horizon, max(0.5, (root.clientHeight - ground - lagLeft(hillsUp)) / screen));
			gl.uniform1f(glow.time, time);
			gl.uniform1f(glow.light, light ? 1 : 0);
			if (light) {
				const sky = daylight(now(), place);
				gl.uniform3fv(glow.top, sky.top);
				gl.uniform3fv(glow.low, sky.low);
				gl.uniform4f(glow.warm, ...sky.glow, sky.strength);
				gl.uniform2f(glow.sun, sky.sun[0], sky.sun[1]);
				gl.uniform1f(glow.day, sky.day);
				gl.uniform1f(glow.thin, thin?.() ?? cloudiness);
			}
			gl.uniform3f(glow.view, width / 2 / screen, deep / screen, screen / radian);
			gl.uniform3fv(glow.pole, sides.map((side) => dot(side, MILKY_WAY_POLE)));
			gl.uniform3fv(glow.center, sides.map((side) => dot(side, MILKY_WAY_CENTER)));
			gl.uniform2f(glow.seed, seed[0], seed[1]);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}

		drawStation(!light);
		if (!starlight) return;
		if (!light && starsDrawn && clock() - starsDrawn < STAR_PAUSE && before === [first, deep].join()) return;
		starsDrawn = light || !stars ? 0 : clock();
		starlight.clearRect(0, 0, width, STEPS * step);
		if (light) return placeMoon(null);
		drawStars(starlight, seconds, sides);
		// Only at night: on the pale daytime sky a white moon can hardly be made out
		placeMoon(drawMoon(starlight));
	}

	function run() {
		clearTimeout(timer);
		if (document.hidden) return;
		draw();
		if (!still.matches) timer = setTimeout(run, PAUSE);
	}

	const scroll = () => {
		frame ||= requestAnimationFrame(() => {
			frame = 0;
			if (!step) return;
			if (wanted() !== first) draw();
			else move();
		});
	};

	const theme = new MutationObserver(run);
	theme.observe(page, { attributes: true, attributeFilter: ['class'] });
	const resize = new ResizeObserver(run);
	resize.observe(root);
	addEventListener('scroll', scroll, { passive: true });
	document.addEventListener('visibilitychange', run);
	still.addEventListener('change', run);
	run();
	root.dataset.ready = '';

	return {
		draw,
		stop() {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
			cancelAnimationFrame(turning);
			placeMoon(null);
			station.remove();
			theme.disconnect();
			resize.disconnect();
			removeEventListener('scroll', scroll);
			document.removeEventListener('visibilitychange', run);
			still.removeEventListener('change', run);
		}
	};
}

/**
 * Draws the moon `size` pixels wide: its real face, turned and lit by the sun as it is now. When it has
 * `turned` around its axis, by radians, its ground comes from the `surface`, a map of all of it.
 */
function paintMoon(
	light: CanvasRenderingContext2D,
	face: ImageBitmap,
	{ lit, tilt, north }: Moon,
	size: number,
	surface: ImageData | null,
	turned: number
) {
	const { sin, cos, sqrt, min, max, hypot, asin, atan2, PI, floor } = Math;
	light.canvas.width = light.canvas.height = size;
	light.translate(size / 2, size / 2);
	light.rotate(north);
	light.imageSmoothingQuality = 'high';
	light.drawImage(face, -size / 2, -size / 2, size, size);
	const picture = light.getImageData(0, 0, size, size);
	// Where the sun is, seen from the moon: to our right, up, and toward us
	const toward = 2 * lit - 1;
	const aside = sqrt(1 - toward * toward);
	for (let i = 0; i < size * size; i++) {
		const right = ((i % size) + 0.5) / (size / 2) - 1;
		const up = 1 - (floor(i / size) + 0.5) / (size / 2);
		const out = hypot(right, up);
		const near = sqrt(max(0, 1 - out * out));
		const high = aside * (right * sin(tilt) + up * cos(tilt)) + toward * near;
		if (surface && turned) {
			const { data, width, height } = surface;
			// The place on the map, between its pixels
			const eastward = atan2(right * cos(north) - up * sin(north), near) - turned;
			const northward = asin(max(-1, min(1, right * sin(north) + up * cos(north))));
			const x = (eastward / (2 * PI) + 2.5) * width - 0.5;
			const y = min(height - 1.001, max(0, (0.5 - northward / PI) * height - 0.5));
			const [column, row] = [floor(x), floor(y)];
			for (let color = 0; color < 3; color++) {
				const at = (across: number, down: number) => data[((row + down) * width + ((column + across) % width)) * 4 + color];
				const upper = at(0, 0) + (at(1, 0) - at(0, 0)) * (x - column);
				const lower = at(0, 1) + (at(1, 1) - at(0, 1)) * (x - column);
				picture.data[i * 4 + color] = upper + (lower - upper) * (y - row);
			}
		}
		// It looks flat and evenly bright up to its edge, and dark only close to the shadow
		const rise = min(1, max(0, (high + 0.02) / 0.18));
		const day = rise * rise * (3 - 2 * rise);
		const edge = min(1, max(0, ((1 - out) * size) / 2));
		// The night side only just shows
		picture.data[i * 4 + 3] = 255 * edge * (0.015 + 0.985 * day);
	}
	light.putImageData(picture, 0, 0);
}
