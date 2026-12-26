import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import { choppyPlaces, choppyRuns, choppyWriteUps, ownWords, textsOf } from '../scripts/gate/check-sentences.mjs';
import { typicalText } from '../src/lib/downloads/change';
import { LOOK_CHOICES } from '../src/lib/embed/looks';

// Very short sentences in a row, such as "59 downloads. All downloads so far." See docs/style-guide.md.

test('No text in the code has very short sentences in a row', () => {
	expect(choppyPlaces()).toEqual([]);
});

test('No write-up of a plugin or a category has very short sentences in a row', () => {
	expect(choppyWriteUps()).toEqual([]);
	// Quotes stay as their authors wrote them
	expect(ownWords({ about: 'Ours', privacyQuote: 'Theirs', needs: [{ what: 'Ours too', quote: 'Theirs' }] })).toEqual([
		['about', 'Ours'],
		['needs.0.what', 'Ours too']
	]);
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
		'59 downloads since [A-Z][a-z]+ 20\d\d, with a new color for each (version|group of versions)',
		'Copilot leads with 2,732,443 downloads in the last 3 months',
		'The numbers come from the stats that Obsidian publishes on GitHub. Observatory collects them once a day.'
	])
		expect(choppyRuns(text), text).toEqual([]);
});

test('The line under a chart is one sentence', () => {
	const file = 'src/lib/cards/pages.ts';
	for (const [line, text] of textsOf(file, fs.readFileSync(file, 'utf8'))) {
		// A place before a name, and the title before the line for people who can't see the picture
		if (!/^\$X\. \$X\.?$/.test(text)) expect(text, `${file}:${line}`).not.toMatch(/[\p{L}\p{N}][.?!] [\p{Lu}$]/u);
	}
});

test('An embedded chart says its number and finding in one sentence', async ({ request }) => {
	for (const { id } of LOOK_CHOICES) {
		const html = await (await request.get(`/embed/plugins/dataview/chart/versions?look=${id}`)).text();
		expect(html, id).toMatch(/>[\d.]+[KM]? downloads since [A-Z][a-z]+ 20\d\d, with a new color for each (version|group of versions)</);
	}
});

test('Sentences built from numbers are whole', () => {
	for (const change of [-0.05, 0, 0.12])
		for (const [up, down] of [[10, 50], [30, 30], [50, 10]])
			expect(choppyRuns(typicalText({ change, up, down, plugins: 60 }))).toEqual([]);
});

// Only pages whose words don't change with the nightly numbers. Others show new plugins every day, and
// a description in its maker's words must never stop an update.
for (const page of ['/guides', '/guides/sync', '/guides/calendar-plugins', '/requests', '/data', '/customize', '/privacy', '/take-ownership', '/how-we-make-this']) {
	test(`${page} has no very short sentences in a row`, async ({ page: tab }) => {
		await tab.goto(page);
		const texts = await tab
			.locator('main p, main figcaption, main h1, main h2, main h3')
			.evaluateAll((all) =>
				all
					// Quotes and tables have their own rhythm
					.filter((one) => !one.closest('li, blockquote, table') && !one.querySelector('q'))
					.map((one) => (one as HTMLElement).innerText)
			);
		expect(texts.length).toBeGreaterThan(0);
		expect(texts.flatMap((text) => choppyRuns(text))).toEqual([]);
	});
}
