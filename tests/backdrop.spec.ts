import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'fs';
import { placeOf, sunAt } from '../src/lib/sky/daylight';
import { satelliteAt } from '../src/lib/sky/heavens';

/** Every pixel of the finished sky: the glow, then the stars */
const pixels = (page: Page) =>
	page.getByTestId('backdrop').evaluate((root) =>
		[...root.querySelectorAll('canvas')].map((canvas) => {
			const copy = document.createElement('canvas');
			copy.width = 300;
			copy.height = 200;
			const context = copy.getContext('2d')!;
			context.drawImage(canvas, 0, 0, 300, 200, 0, 0, 300, 200);
			return [...context.getImageData(0, 0, 300, 200).data];
		})
	);

const ready = (page: Page) => expect(page.getByTestId('backdrop')).toHaveAttribute('data-ready', '');

/** Whether any star is drawn. Their file comes after the rest of the sky. */
const lit = async (page: Page) => (await pixels(page))[1].some((value) => value > 0);
// Without a graphics card each look at the sky takes seconds, and one of them can be just too early
const starry = (page: Page) => expect.poll(() => lit(page), { timeout: 15_000 }).toBe(true);

test('The sky waits for the page and stays out of the way', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark' });
	await page.goto('/privacy');
	const sky = page.getByTestId('backdrop');
	await expect(sky).toHaveAttribute('aria-hidden', 'true');
	await ready(page);
	expect(await sky.evaluate((node) => getComputedStyle(node).pointerEvents)).toBe('none');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('Stars show in dark mode only', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/privacy');
	await ready(page);
	expect(await lit(page)).toBe(false);
	await page.evaluate(() => document.documentElement.classList.add('dark'));
	await starry(page);
});

test('A visit gets up to 100 times as many stars, keeps that from page to page, and fetches no more than it needs', async ({ browser }) => {
	const amount = async (chance: number) => {
		const page = await browser.newPage({ colorScheme: 'dark', reducedMotion: 'reduce', timezoneId: 'UTC' });
		// How many are above the hills depends on the hour and the place
		await page.clock.setFixedTime(new Date('2026-12-25T06:00:00Z'));
		await page.addInitScript((chance) => {
			// The sky looks up its canvases, and right after that it decides what kind of visit this is
			const { querySelectorAll } = Element.prototype;
			const { random } = Math;
			let calls = 0;
			Element.prototype.querySelectorAll = function (this: Element, selector: string) {
				if (this.matches('.sky')) Math.random = () => (calls++ < 7 ? chance : random());
				return querySelectorAll.call(this, selector);
			} as typeof querySelectorAll;
			let arcs = 0;
			const arc = CanvasRenderingContext2D.prototype.arc;
			CanvasRenderingContext2D.prototype.arc = function (...args) {
				(window as any).arcs = ++arcs;
				return arc.apply(this, args);
			};
			const clear = CanvasRenderingContext2D.prototype.clearRect;
			// The many faint ones are too small to have a shape
			CanvasRenderingContext2D.prototype.fillRect = function () {
				(window as any).arcs = ++arcs;
			};
			CanvasRenderingContext2D.prototype.clearRect = function (...args) {
				arcs = 0;
				return clear.apply(this, args);
			};
		}, chance);
		const files: string[] = [];
		page.on('request', (request) => files.push(...(request.url().match(/[\w-]+\.bin$/) ?? [])));
		await page.goto('/privacy');
		await ready(page);
		const stars = () => page.evaluate(() => ((window as any).arcs as number) ?? 0);
		await expect.poll(stars).toBeGreaterThan(0);
		const first = await stars();
		await page.getByRole('link', { name: 'Guides', exact: true }).first().click();
		await expect(page).toHaveURL(/\/guides$/);
		await ready(page);
		// Another page is as high as another part of the sky, so only the amount stays
		expect(Math.abs(Math.log2((await stars()) / first))).toBeLessThan(1);
		await page.close();
		return { first, files };
	};
	const [fewest, most] = [await amount(0), await amount(0.9999)];
	expect(most.first / fewest.first).toBeGreaterThan(50);
	expect([fewest.files, most.files]).toEqual([['stars-1.bin'], ['stars-4.bin']]);
});

test('With reduced motion the sky stands still', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.goto('/privacy');
	await ready(page);
	await starry(page);
	const before = await pixels(page);
	await page.waitForTimeout(2500);
	expect(await pixels(page)).toEqual(before);
});

test('The sky scrolls with the page, covers all of it and is the same again on the way back', async ({ page }) => {
	// While the space station passes, the sky turns to where most of it shows. It has to do that at once.
	const paths = JSON.parse(readFileSync('static/sky/station.json', 'utf8'));
	const place = placeOf(await page.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone));
	const days = Date.parse(paths[0].day);
	const pass = Array.from({ length: paths.length * 1440 }, (_, minute) => new Date(days + minute * 60_000)).find(
		(time) => (satelliteAt(paths, time, place)?.height ?? 0) > 30
	);
	expect(pass).toBeTruthy();
	await page.clock.setFixedTime(pass!);
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.goto('/plugins/dataview');
	await ready(page);
	await starry(page);
	const top = await pixels(page);
	for (const share of [0.1, 0.25, 0.5, 0.9, 1, 0.4]) {
		await scrollTo(page, share);
		const found = await page.getByTestId('backdrop').evaluate((root) => {
			const end = Math.min(innerHeight, root.getBoundingClientRect().bottom);
			return {
				position: getComputedStyle(root).position,
				covered: [...root.querySelectorAll('canvas')].every((canvas) => {
					const { top, bottom } = canvas.getBoundingClientRect();
					return top <= 0 && bottom >= end;
				})
			};
		});
		expect(found, `${share * 100}% down the page`).toEqual({ position: 'absolute', covered: true });
	}
	await scrollTo(page, 0);
	expect(await pixels(page)).toEqual(top);
});

test('The sky lags a little behind the page, but never slides behind the hills', async ({ page }) => {
	await page.goto('/plugins/dataview');
	await ready(page);
	/** How far the sky and the footer move on the screen when the page scrolls between two places */
	const moved = (from: number, to: number) =>
		page.evaluate(
			async ([from, to]) => {
				const canvas = document.querySelector('.sky canvas') as HTMLElement;
				const footer = document.querySelector('[data-ground]')!;
				const hills = footer.getBoundingClientRect().top + scrollY - 100 - innerHeight;
				const places = [];
				for (const past of [from, to]) {
					window.scrollTo({ top: past < 0 ? hills + past : past, behavior: 'instant' });
					await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
					// The same star is always as far from the top of the sky
					const sky = canvas.getBoundingClientRect().top - parseFloat(canvas.style.top);
					places.push([sky, footer.getBoundingClientRect().top]);
				}
				return (places[1][0] - places[0][0]) / (places[1][1] - places[0][1]);
			},
			[from, to]
		);
	expect(await moved(200, 1200)).toBeCloseTo(0.88, 2);
	// From where the hills come up to the end of the page
	expect(await moved(-1, 1e6)).toBeCloseTo(1, 2);
});

/** The lowest contrast of small gray text and of green links anywhere on the visible sky */
async function lowestContrast(page: Page) {
	const picture = (await page.screenshot()).toString('base64');
	return page.evaluate(async (picture) => {
		const image = new Image();
		image.src = `data:image/png;base64,${picture}`;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.width;
		canvas.height = image.height;
		const context = canvas.getContext('2d', { willReadFrequently: true })!;
		const luminance = (data: Uint8ClampedArray, at: number) =>
			[0.2126, 0.7152, 0.0722].reduce((sum, share, i) => {
				const value = data[at + i] / 255;
				return sum + share * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
			}, 0);
		const gray = `hsl(${getComputedStyle(document.documentElement).getPropertyValue('--muted-foreground')})`;
		const link = document.body.appendChild(document.createElement('a'));
		link.className = 'text-link';
		const green = getComputedStyle(link).color;
		link.remove();
		const texts = [gray, green].map((color) => {
			context.fillStyle = color;
			context.fillRect(0, 0, 1, 1);
			return luminance(context.getImageData(0, 0, 1, 1).data, 0);
		});
		context.drawImage(image, 0, 0);
		const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
		let darkest = 1;
		let lightest = 0;
		for (let at = 0; at < data.length; at += 4) {
			const sky = luminance(data, at);
			darkest = Math.min(darkest, sky);
			lightest = Math.max(lightest, sky);
		}
		const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
		return Math.min(...texts.flatMap((text) => [contrast(text, darkest), contrast(text, lightest)]));
	}, picture);
}

/** High in the sky, and low above the horizon */
const PLACES = [
	['top', 0],
	['end', 1]
] as const;

/** Scrolls to a share of the page and waits until the sky is drawn there */
const scrollTo = (page: Page, share: number) =>
	page.evaluate(async (share) => {
		window.scrollTo({ top: share * document.documentElement.scrollHeight, behavior: 'instant' });
		// The browser reports a scroll up to a frame later, and the sky is drawn in the frame after that
		for (let frames = 0; frames < 4; frames++) await new Promise((done) => requestAnimationFrame(done));
	}, share);

/** Leaves only the glow, without stars, text or fading in */
const onlyGlow = (page: Page) =>
	page.addStyleTag({
		content:
			'body * { visibility: hidden !important } .sky, .sky canvas:first-child { visibility: visible !important; opacity: 1 !important; transition: none !important }'
	});

test('Small text stays readable on every part of the night sky', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.goto('/privacy');
	await ready(page);
	await onlyGlow(page);
	for (const [place, share] of PLACES) {
		await scrollTo(page, share);
		expect(await lowestContrast(page), `at the ${place} of the page`).toBeGreaterThan(4.5);
	}
});

for (const [timezoneId, day] of [
	['America/Los_Angeles', '2026-12-24'],
	['Europe/Berlin', '2026-06-21'],
	['Australia/Sydney', '2026-12-24']
]) {
	// A test each, because a day of screenshots takes a while on GitHub's machines
	for (const [place, share] of PLACES) {
		test(`Small text stays readable on the sky at every hour, in ${timezoneId} at the ${place} of the page`, async ({ browser }) => {
			const context = await browser.newContext({ timezoneId, colorScheme: 'light', reducedMotion: 'reduce' });
			const page = await context.newPage();
			// The most cloud a visit can get, because the sky between the wisps is the deepest then
			await page.addInitScript(() => {
				let calls = 0;
				Math.random = () => (calls++ % 2 ? 0.999 : 0.9999);
			});
			await page.goto('/privacy');
			await ready(page);
			await onlyGlow(page);
			await scrollTo(page, share);
			const seen = new Set<string>();
			for (let hour = 0; hour < 24; hour++) {
				await page.clock.setFixedTime(`${day}T${String(hour).padStart(2, '0')}:00:00Z`);
				// Any change of the theme class draws the sky again
				await page.evaluate(() => {
					document.documentElement.classList.toggle('sky-test');
					return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
				});
				expect(await lowestContrast(page), `at ${hour}:00 UTC`).toBeGreaterThan(4.5);
				seen.add((await page.screenshot({ clip: { x: 0, y: 300, width: 40, height: 40 } })).toString('base64'));
			}
			expect(seen.size, 'the light changes through the day').toBeGreaterThan(12);
			await context.close();
		});
	}
}

test('The sun rises and sets when it does in the main city of the time zone', () => {
	for (const [zone, rise, set] of [
		['America/Los_Angeles', '2026-12-24T14:55Z', '2026-12-25T00:48Z'],
		['Europe/Berlin', '2026-12-24T07:15Z', '2026-12-24T14:57Z'],
		['Australia/Sydney', '2026-12-23T18:43Z', '2026-12-24T09:06Z'],
		// An older name of Asia/Kolkata, which Chrome still gives
		['Asia/Calcutta', '2026-03-20T00:14Z', '2026-03-20T12:20Z']
	]) {
		const place = placeOf(zone);
		for (const [time, side] of [
			[rise, -1],
			[set, 1]
		] as const) {
			const { height, angle } = sunAt(new Date(time), place);
			expect(Math.abs(height + 0.83), `${zone} at ${time}`).toBeLessThan(2);
			expect(Math.sign(angle), `${zone} at ${time}`).toBe(side);
		}
	}
});

for (const colorScheme of ['light', 'dark'] as const) {
	test(`The footer stands on plain ground that small text is easy to read on, in ${colorScheme} mode`, async ({
		page
	}) => {
		await page.emulateMedia({ colorScheme });
		await page.goto('/privacy');
		const [ground, text] = await page.locator('footer').evaluate((footer) => {
			// How light a color is, as the contrast rules for the web count it
			const light = (color: string) => {
				const [r, g, b] = color.match(/[\d.]+/g)!.map((part) => {
					const share = +part / 255;
					return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
				});
				return 0.2126 * r + 0.7152 * g + 0.0722 * b;
			};
			return [getComputedStyle(footer).backgroundColor, getComputedStyle(footer.querySelector('li a')!).color].map(light);
		});
		expect((Math.max(ground, text) + 0.05) / (Math.min(ground, text) + 0.05)).toBeGreaterThan(4.5);
	});
}
