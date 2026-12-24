/**
 * The sky behind every page: a few faint stars and a trace of northern lights in dark mode, and
 * the light of the visitor's own hour with some thin cloud in light mode. It is decoration, so it
 * must never be noticed for its own sake, cost a visitor anything, or pass for data. See "The sky
 * behind the pages" in docs/style-guide.md.
 *
 * It moves too slowly to see. That also makes it cheap: one small drawing a second.
 */

import { daylight, placeOf } from './daylight';

/** Milliseconds between drawings. Nothing moves a visible distance in that time. */
const PAUSE = 1000;
/** The glow is soft, so half the pixels are enough */
const GLOW_SCALE = 0.5;
/** Square pixels of screen for each star, on a visit with the fewest */
const ROOM_PER_STAR = 6500;
/** Every visit gets another amount of stars, up to this many times the fewest. */
const MOST_STARS = 3;
/** How far the sky slides, as a share of its height, however long the page is */
const MAX_SLIDE = 0.08;
/** Every visit gets another amount of cloud, from none to this. */
const MOST_CLOUD = 0.72;

const VERTEX = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

// Colors are written as shares of 1, and the last step adds a fixed grain of less than one
// color step, without which such dark gradients show as stripes.
const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, light, thin, day;
uniform vec4 band;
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
	vec2 at = gl_FragCoord.xy / size.y;
	float up = at.y;
	vec3 color;
	if (light > .5) {
		color = mix(low, top, smoothstep(0., 1., up));
		vec2 off = vec2(gl_FragCoord.x / size.x - sun.x, (up - sun.y) * .8);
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
		// The Milky Way: a wide band, a little uneven
		float across = dot(at - band.xy, band.zw) / .26;
		color += exp(-across * across) * (.5 + cloud(seed + at * 2.6 + time * .1)) * vec3(.011, .012, .020);
		// Northern lights: a slow curtain in the upper part
		float fold = noise(seed + vec2(at.x * .8 + time * .35, time * .5));
		float curtain = up - .55 - .35 * fold;
		float lights = exp(-curtain * curtain * 22.) * smoothstep(.3, .8, noise(seed.yx + vec2(at.x * 1.3 - time * .3, time * .4)));
		vec3 tint = mix(vec3(.004, .034, .027), vec3(.019, .013, .036), noise(seed + vec2(at.x * .6, time * .3 + 40.)));
		color += lights * tint;
	}
	gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;

interface Star {
	x: number;
	y: number;
	radius: number;
	brightness: number;
	/** Seconds from one dim moment to the next */
	period: number;
	phase: number;
	tint: string;
}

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
	const names = ['size', 'time', 'light', 'thin', 'day', 'band', 'seed', 'sun', 'top', 'low', 'warm'] as const;
	const places = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)]));
	return { gl, ...(places as Record<(typeof names)[number], WebGLUniformLocation | null>) };
}

/**
 * Draws the sky into `root`, which holds two canvases. Every visit starts from another sky.
 * `clock` gives milliseconds, `now` the visitor's date and time, and `thin` the amount of cloud, so that
 * a preview can change them.
 */
export function startBackdrop(
	root: HTMLElement,
	{ clock = () => performance.now(), now = () => new Date(), thin = undefined as (() => number) | undefined } = {}
): Backdrop {
	const [glowCanvas, starCanvas] = root.querySelectorAll('canvas');
	const page = document.documentElement;
	const still = matchMedia('(prefers-reduced-motion: reduce)');
	const { random, sin, cos, PI, min, max, exp } = Math;

	const place = placeOf(Intl.DateTimeFormat().resolvedOptions().timeZone);
	const glow = startGlow(glowCanvas);
	const starlight = starCanvas.getContext('2d');
	const seed = [random() * 90, random() * 90];
	const start = random() * 1000;
	const cloudiness = random() * MOST_CLOUD;
	const crowd = 1 + random() * (MOST_STARS - 1);
	const lean = (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.5);
	const stars: Star[] = [];
	let width = 0;
	let height = 0;
	let scrolled = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	let frame = 0;

	function addStar() {
		// Many faint ones and few brighter ones, as in a real sky
		const size = random() ** 5;
		stars.push({
			x: random(),
			y: random(),
			radius: 0.45 + 0.5 * size,
			brightness: 0.16 + 0.34 * size,
			period: 60 + random() * 120,
			phase: random() * 2 * PI,
			tint: random() < 0.2 ? '255, 236, 214' : '214, 226, 255'
		});
	}

	function measure() {
		if (root.clientWidth === width && root.clientHeight === height) return;
		width = root.clientWidth;
		height = root.clientHeight;
		const scale = min(2, devicePixelRatio || 1);
		glowCanvas.width = Math.ceil(width * GLOW_SCALE);
		glowCanvas.height = Math.ceil(height * GLOW_SCALE);
		starCanvas.width = Math.round(width * scale);
		starCanvas.height = Math.round(height * scale);
		starlight?.setTransform(scale, 0, 0, scale, 0, 0);
		const count = Math.round(((width * height) / ROOM_PER_STAR) * crowd);
		while (stars.length < count) addStar();
		stars.length = count;
	}

	function draw() {
		measure();
		if (!width || !height) return;
		const seconds = still.matches ? 0 : clock() / 1000;
		// Scrolling moves the sky on as well, a little at a time so that nothing jumps
		if (!still.matches) scrolled += (min(scrollY / 6000, 2) - scrolled) * 0.04;
		const time = start + seconds / 240 + scrolled * 0.5;

		const light = !page.classList.contains('dark');
		const angle = lean + 0.15 * sin(time * 0.4);
		const middle = [0.5 * (width / height) + 0.2 * sin(time * 0.3), 0.55 + 0.12 * cos(time * 0.23)];
		const across = [-sin(angle), cos(angle)];

		if (glow && !glow.gl.isContextLost()) {
			const { gl } = glow;
			gl.viewport(0, 0, glowCanvas.width, glowCanvas.height);
			gl.uniform2f(glow.size, glowCanvas.width, glowCanvas.height);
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
			gl.uniform4f(glow.band, middle[0], middle[1], across[0], across[1]);
			gl.uniform2f(glow.seed, seed[0], seed[1]);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}

		if (!starlight) return;
		starlight.clearRect(0, 0, width, height);
		if (light) return;
		for (const star of stars) {
			// A pixel in about ten seconds
			const x = (((star.x * width - seconds * 0.1) % width) + width) % width;
			const y = star.y * height;
			const away = (((x / height - middle[0]) * across[0] + (1 - star.y - middle[1]) * across[1]) / 0.3) ** 2;
			const breath = 0.8 + 0.2 * sin(star.phase + (seconds * 2 * PI) / star.period);
			const edge = min(1, x / 20, (width - x) / 20);
			const alpha = star.brightness * breath * max(0, edge) * (0.6 + 0.4 * exp(-away));
			starlight.fillStyle = `rgba(${star.tint}, ${alpha.toFixed(3)})`;
			starlight.beginPath();
			starlight.arc(x, y, star.radius, 0, 2 * PI);
			starlight.fill();
		}
	}

	function run() {
		clearTimeout(timer);
		if (document.hidden) return;
		draw();
		if (!still.matches) timer = setTimeout(run, PAUSE);
	}

	/** Slides the finished picture, which the browser does without drawing it again */
	function slide() {
		frame = 0;
		const share = still.matches ? 0 : MAX_SLIDE * (1 - exp(-scrollY / 5000));
		root.style.transform = `translate3d(0, ${(-share * height).toFixed(1)}px, 0)`;
	}
	const scroll = () => (frame ||= requestAnimationFrame(slide));

	const theme = new MutationObserver(run);
	theme.observe(page, { attributes: true, attributeFilter: ['class'] });
	const resize = new ResizeObserver(run);
	resize.observe(root);
	addEventListener('scroll', scroll, { passive: true });
	document.addEventListener('visibilitychange', run);
	still.addEventListener('change', run);
	run();
	slide();
	root.dataset.ready = '';

	return {
		draw,
		stop() {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
			theme.disconnect();
			resize.disconnect();
			removeEventListener('scroll', scroll);
			document.removeEventListener('visibilitychange', run);
			still.removeEventListener('change', run);
		}
	};
}
