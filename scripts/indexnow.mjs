// Tells Bing and the other search engines behind IndexNow which pages are new or changed, so that
// they don't have to find out by themselves. Google doesn't take part.
//
//   node scripts/indexnow.mjs            pages that changed in the newest data
//   node scripts/indexnow.mjs --all      every page in the sitemap, once after a large change
//   node scripts/indexnow.mjs --dry-run  only shows what it would send
//
// The key isn't a secret. It has to be readable at the address below, which proves that whoever
// sends the list controls the site.
const SITE = 'https://observatory.md';
const KEY = 'b83c8826a8023061cb4a9d96a2a14c47';
const LIMIT = 10_000; // addresses in one request

async function read(path) {
	const response = await fetch(SITE + path);
	if (!response.ok) throw new Error(`${path} answered ${response.status}`);
	return response;
}

async function everyPage() {
	const sitemap = await (await read('/sitemap.xml')).text();
	return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, address]) => address);
}

/** Download counts change on every page every day. That isn't news, a new plugin or version is. */
async function changedPages() {
	const lists = await Promise.all(
		['new', 'updates'].map(async (name) =>
			(await read(`/observatory/page-data/${name}.json`)).json()
		)
	);
	const plugins = lists.flatMap(({ dataDate, plugins }) =>
		plugins.filter(({ date }) => date === dataDate).map(({ id }) => `${SITE}/plugins/${id}`)
	);
	const hubs = ['/', '/new', '/updates', '/this-week', '/leaders'].map((path) => SITE + path);
	return [...new Set([...hubs, ...plugins])];
}

const pages = process.argv.includes('--all') ? await everyPage() : await changedPages();
console.log(`${pages.length} pages, such as ${pages.slice(-3).join(', ')}`);

if (!process.argv.includes('--dry-run')) {
	const live = (await (await read(`/${KEY}.txt`)).text()).trim();
	if (live !== KEY) throw new Error('The key on the site is a different one');
	for (let i = 0; i < pages.length; i += LIMIT) {
		const response = await fetch('https://api.indexnow.org/indexnow', {
			method: 'POST',
			headers: { 'content-type': 'application/json; charset=utf-8' },
			body: JSON.stringify({
				host: new URL(SITE).host,
				key: KEY,
				keyLocation: `${SITE}/${KEY}.txt`,
				urlList: pages.slice(i, i + LIMIT)
			})
		});
		// 202 means that the key is still being checked
		if (![200, 202].includes(response.status)) {
			throw new Error(`IndexNow answered ${response.status}: ${await response.text()}`);
		}
		console.log(`Sent ${Math.min(i + LIMIT, pages.length)} (${response.status})`);
	}
}
