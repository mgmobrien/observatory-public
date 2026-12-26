import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { blockedPlugins } from '../src/lib/blocked-plugins';
import { ADD_VAULT, isGone, prepareVaults, problemsOf, type VaultEntry, type VaultFound } from '../src/lib/shared-vaults';

const DIR = 'src/lib/data/shared-vaults';
const files = fs.readdirSync(DIR);
const read = (file: string) => JSON.parse(fs.readFileSync(`${DIR}/${file}`, 'utf8'));
const found: Record<string, VaultFound> = JSON.parse(
	fs.readFileSync('src/lib/data/observatory-derived/shared-vaults.json', 'utf8')
).vaults;
const shown = files.map((file) => file.slice(0, -'.json'.length)).filter((id) => found[id] && !isGone(found[id]));

const entry = (more: object = {}) => ({
	repo: 'ana/garden-notes',
	use: 'life',
	name: 'Garden notes',
	about: 'Plan a vegetable garden through the year.',
	...more
});
const vault = (more: Partial<VaultFound> = {}): VaultFound => ({
	repo: 'ana/garden-notes',
	path: '',
	plugins: ['dataview', 'lost', 'never-heard-of'],
	folders: ['Beds'],
	changed: '2026-12-01',
	checked: '2026-12-20',
	stars: 3,
	...more
});

test.describe('The list of shared vaults', () => {
	test('every file can be shown', () => {
		for (const file of files) {
			expect(file).toMatch(/\.json$/);
			expect(problemsOf(file.slice(0, -'.json'.length), read(file)), `${DIR}/${file}`).toEqual([]);
		}
	});

	test('no vault is in it twice', () => {
		const vaults = files.map((file) => {
			const { repo, path = '' } = read(file) as VaultEntry;
			return `${repo}/${path}`.toLowerCase();
		});
		expect(vaults.filter((one, i) => vaults.indexOf(one) !== i)).toEqual([]);
	});

	test('mistakes are named', () => {
		expect(problemsOf('garden-notes', entry())).toEqual([]);
		expect(problemsOf('garden-notes', entry({ why: { dataview: 'Lists what to sow' }, path: 'vault/' }))).toEqual([]);
		for (const bad of [
			null,
			[],
			entry({ repo: 'garden-notes' }),
			entry({ repo: '--upload-pack=x/y' }),
			entry({ repo: '../../etc/passwd' }),
			entry({ use: 'toString' }),
			entry({ name: 'x' }),
			entry({ about: 'Short' }),
			entry({ about: 'Read everything at https://example.com' }),
			entry({ about: 'Turned \u202E around, so that it reads backwards' }),
			entry({ path: '../up/' }),
			entry({ why: { dataview: '' } }),
			entry({ why: ['dataview'] }),
			entry({ stars: 5 })
		])
			expect(problemsOf('garden-notes', bad), JSON.stringify(bad)).not.toEqual([]);
		// What the button fills in is not a vault yet
		expect(problemsOf('my-vault', entry())).not.toEqual([]);
	});

	test('the button opens a new file with every line it needs', () => {
		const { searchParams, pathname } = new URL(ADD_VAULT);
		expect(pathname).toBe(`/mgmobrien/observatory-public/new/main/${DIR}`);
		expect(problemsOf('garden-notes', JSON.parse(searchParams.get('value')!))).toEqual([]);
	});

	test('a vault that was gone for a week has no page', () => {
		const known = (id: string) =>
			id === 'dataview' ? { name: 'Dataview', listed: true } : id === 'lost' ? { name: 'Lost', listed: false } : undefined;
		const pages = (more: Partial<VaultFound>) =>
			prepareVaults({ garden: entry() as VaultEntry }, { garden: vault(more) }, known, new Set()).pages;
		expect(pages({ missing: '2026-12-13' })).toHaveLength(0);
		const [page] = pages({ missing: '2026-12-15' });
		expect(page.groups.flatMap(({ plugins }) => plugins.map(({ id }) => id))).toEqual(['dataview']);
		expect(page.unlisted.map(({ id, name }) => [id, name])).toEqual([
			['lost', 'Lost'],
			['never-heard-of', undefined]
		]);
	});
});

test('A blocked plugin is left out of the vaults that turn it on', () => {
	const known = (id: string) => ({ name: id, listed: id === 'dataview' });
	const { pages, list, seen } = prepareVaults(
		{ garden: entry() as VaultEntry },
		{ garden: vault({ plugins: ['dataview', 'copied'] }) },
		known,
		new Set(['copied'])
	);
	expect(JSON.stringify([pages, list])).not.toContain('copied');
	expect(pages[0].vault.plugins).toBe(1);
	expect(seen('copied')).toBeUndefined();
});

test('The chart and the list narrow down to the vaults that run the picked plugins', async ({ page }) => {
	await page.goto('/loadouts');
	await expect(page.locator('h1')).toHaveText(`See inside ${shown.length} Obsidian vaults`);
	const list = page.getByTestId('vault-list');
	const both = shown.filter((id) => ['dataview', 'omnisearch'].every((plugin) => found[id].plugins.includes(plugin)));

	const chart = page.getByTestId('vault-chart').filter({ visible: true });
	const name = chart.getByRole('button', { name: 'Dataview', exact: true });
	await expect(async () => {
		if ((await name.getAttribute('aria-pressed')) === 'false') await name.click();
		await expect(name).toHaveAttribute('aria-pressed', 'true', { timeout: 500 });
	}).toPass();
	await page.getByLabel('Add any plugin').fill('Omnisearch');
	await expect(list.getByRole('heading').first()).toHaveText(`${both.length} vaults run Dataview and Omnisearch`);
	const showAll = list.getByRole('button', { name: /^Show all/ });
	if (await showAll.isVisible()) await showAll.click();
	const links = await list.locator('h3 a').evaluateAll((all) => all.map((link) => link.getAttribute('href')));
	expect(links.sort()).toEqual(both.map((id) => `/loadouts/vaults/${id}`).sort());

	await list.getByRole('button', { name: 'Remove Omnisearch' }).click();
	await page.getByRole('button', { name: 'Research', exact: true }).click();
	await expect(list.getByRole('heading').first()).toHaveText(/^\d+ vaults for research run Dataview$/);
});

test('A vault’s page shows its plugins and leads to the vault', async ({ page, request }) => {
	await page.goto('/loadouts/vaults/research-vault');
	await expect(page.locator('h1')).toHaveText('Research Vault');
	const plugins = page.getByTestId('vault-plugins');
	await expect(plugins.locator('li')).toHaveCount(
		found['research-vault'].plugins.filter((id) => !blockedPlugins.has(id)).length
	);
	for (const href of await plugins.locator('a[href^="/plugins/"]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))
		expect((await request.head(href)).status(), href).toBe(200);
	await expect(page.getByRole('link', { name: 'Open the vault on GitHub' })).toHaveAttribute(
		'href',
		'https://github.com/hoonsubin/obsidian-research-vault-template'
	);
	expect((await request.get('/loadouts/vaults/never-was')).status()).toBe(404);
	const list = await request.get('/loadouts/vaults', { maxRedirects: 0 });
	expect([list.status(), list.headers().location]).toEqual([308, '/loadouts']);
});

test('A plugin’s page shows the vaults that run it', async ({ page }) => {
	await page.goto('/plugins/dataview');
	const count = shown.filter((id) => found[id].plugins.includes('dataview')).length;
	const seen = page.getByTestId('seen-in-vaults');
	await expect(seen).toContainText(`turned on in ${count} of the ${shown.length} vaults`);
	await expect(seen.locator('a[href^="/loadouts/vaults/"]').first()).toBeVisible();
});
