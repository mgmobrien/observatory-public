import { expect, test, type Page } from '@playwright/test';
import { placeOf, sunAt } from '../src/lib/sky/daylight';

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
	const lit = async () => (await pixels(page))[1].some((value) => value > 0);
	await page.emulateMedia({ colorScheme: 'light' });
	await page.goto('/privacy');
	await ready(page);
	expect(await lit()).toBe(false);
	await page.evaluate(() => document.documentElement.classList.add('dark'));
	await expect.poll(lit).toBe(true);
});

test('A visit gets up to three times as many stars, and keeps them from page to page', async ({ browser }) => {
	const amount = async (chance: number) => {
		const page = await browser.newPage({ colorScheme: 'dark', reducedMotion: 'reduce' });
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
			CanvasRenderingContext2D.prototype.clearRect = function (...args) {
				arcs = 0;
				return clear.apply(this, args);
			};
		}, chance);
		await page.goto('/privacy');
		await ready(page);
		const stars = () => page.evaluate(() => (window as any).arcs as number);
		const first = await stars();
		await page.getByRole('link', { name: 'Guides', exact: true }).first().click();
		await expect(page).toHaveURL(/\/guides$/);
		expect(await stars()).toBe(first);
		await page.close();
		return first;
	};
	const [fewest, most] = [await amount(0), await amount(0.9999)];
	expect(most / fewest).toBeCloseTo(3, 1);
});

test('With reduced motion the sky stands still, also while scrolling', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
	await page.goto('/privacy');
	await ready(page);
	const before = (await pixels(page))[1];
	await page.mouse.wheel(0, 800);
	await page.waitForTimeout(2500);
	expect((await pixels(page))[1]).toEqual(before);
	expect(await page.getByTestId('backdrop').evaluate((node) => node.style.transform)).toMatch(
		/^translate3d\(0(px)?, (-?0)(\.0)?px, 0(px)?\)$/
	);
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
		const green = getComputedStyle(document.querySelector('.text-link')!).color;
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
	expect(await lowestContrast(page)).toBeGreaterThan(4.5);
});

for (const [timezoneId, day] of [
	['America/Los_Angeles', '2026-12-24'],
	['Europe/Berlin', '2026-06-21'],
	['Australia/Sydney', '2026-12-24']
]) {
	test(`Small text stays readable on the sky at every hour, in ${timezoneId}`, async ({ browser }) => {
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
