import { expect, test } from '@playwright/test';
import { choppyPlaces, choppyRuns } from '../scripts/gate/check-sentences.mjs';
import { chartsOn } from '../src/lib/share';

// Very short sentences in a row, such as "59 downloads. All downloads so far." See docs/style-guide.md.

test('No text in the code has very short sentences in a row', () => {
	expect(choppyPlaces()).toEqual([]);
});

test('The check finds the forms it is for, and leaves ordinary text alone', () => {
	for (const text of [
		'59 downloads. All downloads so far. Each stretch of the line is one version',
		'Sized by downloads this week. Green grew and orange fell',
		'Fast. Free. Open.',
		'The result? More downloads.'
	])
		expect(choppyRuns(text), text).not.toEqual([]);
	for (const text of [
		'59 downloads so far, colored by version',
		'Copilot leads with 2,732,443 downloads in the last 3 months',
		'The numbers come from the stats that Obsidian publishes on GitHub. Observatory collects them once a day.'
	])
		expect(choppyRuns(text), text).toEqual([]);
});

/** A page for every kind of page with charts */
const CHART_PAGES = [
	'/',
	'/this-week',
	'/leaders',
	'/plugins',
	'/categories',
	'/makers',
	'/new',
	'/updates',
	'/departed',
	'/themes',
	'/boom',
	'/guides/falling-downloads',
	'/plugins/dataview',
	'/plugins/tag-wrangler',
	'/makers/zsviczian',
	'/categories/ai-assistance',
	'/categories/ai-assistance/ai-chat'
];

for (const page of CHART_PAGES) {
	test(`Charts of ${page} have one sentence under their title`, async ({ request }) => {
		for (const chart of chartsOn(page)) {
			for (const look of ['', '?look=focus']) {
				const address = `/embed${page === '/' ? '' : page}/chart/${chart}${look}`;
				const response = await request.get(address);
				expect(response.status(), address).toBe(200);
				// Lines in the same letters belong to one text, such as a subtitle on two lines
				const texts = new Map<string, string>();
				for (const [, letters, text] of (await response.text()).matchAll(
					/<text x="[^"]*" y="[^"]*" ([^>]*)>([^<]*)</g
				))
					texts.set(letters, `${texts.get(letters) ?? ''} ${text}`);
				const [title, subtitle] = texts.values();
				expect(title, address).toBeTruthy();
				expect(subtitle, address).not.toMatch(/\p{L}{2}[.?!] \p{Lu}/u);
			}
		}
	});
}

// Parts that the code puts together can only be read on the finished page
for (const page of [...CHART_PAGES, '/following?plugins=dataview,copilot', '/themes/minimal', '/requests', '/guides', '/data']) {
	test(`${page} has no very short sentences in a row`, async ({ page: tab }) => {
		await tab.goto(page);
		const texts = await tab.locator('main p, main figcaption, main h1, main h2, main h3').evaluateAll((all) =>
			all
				// Descriptions and quotes are in their makers' words, and are inside lists or marked as quotes
				.filter((one) => !one.closest('li, blockquote, table') && !one.querySelector('q'))
				.map((one) => (one as HTMLElement).innerText)
		);
		expect(texts.length).toBeGreaterThan(0);
		expect(texts.flatMap((text) => choppyRuns(text))).toEqual([]);
	});
}
