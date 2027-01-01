import { test, expect } from '@playwright/test';
import { countChanges, joinVersions, plain, readNotes, type Block } from '../src/lib/changes';
import { describePace } from '../src/lib/versions';
import { KNOWN } from './listed';

const release = (tag: string, date: string, notes = '') => ({
	tag,
	name: tag,
	publishedAt: `${date}T10:00:00Z`,
	prerelease: false,
	notes
});
const file = (...releases: ReturnType<typeof release>[]) => ({
	repo: 'o/r',
	status: 'ok' as const,
	checkedAt: '2026-12-24T00:00:00Z',
	releases
});
const items = (blocks: Block[]) =>
	blocks.flatMap((block) =>
		block.is === 'list' ? block.items.map(([first]) => ('of' in first ? plain(first.of as never) : '')) : []
	);

test('Notes written by strangers keep their words but no HTML, scripts or odd links', () => {
	const notes = readNotes(
		'<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1)) and [site](https://example.com/)\n\n<!-- hidden text -->![shot](https://example.com/a.png)\n\n- a <b onclick="x()">bold</b> word',
		'1.0.0'
	);
	const text = JSON.stringify(notes);
	for (const bad of ['<', 'javascript:', 'onerror', 'onclick', 'hidden text', 'a.png']) {
		expect(text).not.toContain(bad);
	}
	expect(text).toContain('https://example.com/');
	expect(items(notes)).toEqual(['a bold word']);
});

test("GitHub's own lines are left out, and its credits shortened", () => {
	const notes = readNotes(
		"## What's Changed\n* Add tabs by @ada in https://github.com/o/r/pull/12\n\n## New Contributors\n* @ada made their first contribution in https://github.com/o/r/pull/12\n\n**Full Changelog**: https://github.com/o/r/compare/1...2",
		'2'
	);
	expect(items(notes)).toEqual(['Add tabs (#12)']);
	expect(notes).toHaveLength(1);
	expect(readNotes('# v1.2.0', '1.2.0')).toEqual([]);
	expect(readNotes('Release 1.2.0', '1.2.0')).toEqual([]);
});

test('Changes are counted by their own words first, and by the heading otherwise', () => {
	const count = (notes: string) => countChanges(readNotes(notes, '1'));
	expect(count('- feat: tabs\n- Fixed a crash\n- Faster search')).toEqual({ new: 1, fixed: 1, other: 1 });
	expect(count('### Bug fixes\n- Crash on start\n- Wrong date\n\n### Features\n- Tabs')).toEqual({
		new: 1,
		fixed: 2,
		other: 0
	});
	expect(count('Fixes a crash on phones.')).toEqual({ new: 0, fixed: 1, other: 0 });
	expect(count('')).toEqual({ new: 0, fixed: 0, other: 0 });
});

test('Versions from GitHub and from Obsidian are joined, newest first', () => {
	const versions = joinVersions(file(release('v1.1.0', '2026-12-02', 'Tabs'), release('1.0.0', '2026-12-01')), [
		['1.0.0', '2026-12-02'],
		['1.1.0', '2026-12-03'],
		['0.9.0', '2026-11-01']
	]);
	expect(versions.map(({ version, onGitHub }) => [version, onGitHub])).toEqual([
		['v1.1.0', true],
		['1.0.0', true],
		['0.9.0', false]
	]);
	expect(versions.map(({ notes }) => !!notes)).toEqual([true, false, false]);
});

test('Long notes are cut for the page but counted in full', () => {
	const long = Array.from({ length: 200 }, (_, i) => `- Added thing number ${i} to the list`).join('\n');
	const [version] = joinVersions(file(release('1.0.0', '2026-12-01', long)), []);
	expect(version.cut).toBe(true);
	expect(version.counts.new).toBe(200);
	expect(items(version.notes!).length).toBeLessThan(200);
});

test('The pace is said in words', () => {
	const pace = (...dates: string[]) => describePace('X', dates, '2026-12-22');
	expect(pace('2026-12-20')).toBe('X had one new version in the last 90 days');
	expect(pace('2026-12-20', '2026-12-10', '2026-11-20')).toBe(
		'X had 3 new versions in the last 90 days, about one every 4 weeks'
	);
	expect(pace('2026-06-01')).toBe("X's last new version came 6 months ago");
	expect(pace('2023-06-01')).toBe("X's last new version came 3 years ago");
});

test('A plugin with notes has a page with an address for each version, and links to it', async ({ page }) => {
	await page.goto('/plugins/realclaudian/changes#2.3.52');
	await expect(page.getByTestId('changes-headline')).toBeVisible();
	const version = page.locator('[id="2.3.52"]');
	await expect(version).toBeInViewport();
	await expect(version.locator('li').first()).toBeVisible();

	await page.goto('/plugins/realclaudian');
	await expect(page.locator('details a[href="/plugins/realclaudian/changes#2.3.52"]')).toHaveCount(1);
});

test('Summaries only name versions that are on the page', async ({ request }) => {
	const response = await request.get('/observatory/page-data/changes/realclaudian.json');
	const { summary, versions } = await response.json();
	const known = new Set(versions.map(({ version }: { version: string }) => version));
	for (const theme of summary.themes) {
		for (const version of theme.versions) expect(known.has(version), version).toBe(true);
	}
});

test('A plugin without notes sends visitors to its own page, and an unknown one is not found', async ({ request }) => {
	expect((await request.get('/plugins/no-such-plugin-here/changes')).status()).toBe(404);
	expect((await request.get('/plugins/no-such-plugin-here/changes.md')).status()).toBe(404);
	const text = await (await request.get('/plugins/realclaudian/changes.md')).text();
	expect(text).toContain('### 2.3.52 ');
});

test('A maker with a page is linked wherever their name is printed', async ({ request }) => {
	const link = `<a class="text-link" href="/makers/${KNOWN.maker}">${KNOWN.author}</a>`;
	for (const path of [`/plugins/${KNOWN.id}`, `/plugins/${KNOWN.id}/changes`, '/following', '/plugins']) {
		const html = (await (await request.get(path)).text()).replace(/<!--.*?-->/g, '');
		expect(html, path).toContain(link);
	}
	for (const path of ['/new', '/departed', '/categories/vault-organization/all']) {
		expect(await (await request.get(path)).text(), path).toMatch(/by (<!--.*?-->)*<a class="text-link" href="\/makers\//);
	}
	const makerOf: Record<string, string> = await (await request.get('/observatory/page-data/maker-of.json')).json();
	const makers = [...new Set(Object.values(makerOf))];
	expect(makers.length).toBeGreaterThan(1000);
	for (const maker of makers.slice(0, 20)) expect((await request.get(`/makers/${maker}`)).status(), maker).toBe(200);
});
