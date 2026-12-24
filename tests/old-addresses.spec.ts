import { test, expect } from '@playwright/test';

test('The old history files of each category lead to the new ones', async ({ request }) => {
	const old = await request.get('/observatory/by-category/text-editing.json', { maxRedirects: 0 });
	expect(old.status()).toBe(308);
	expect(old.headers().location).toBe('/observatory/plugin-history/text-editing.json');

	const followed = await request.get('/observatory/by-category/text-editing.json');
	expect(followed.status()).toBe(200);
	expect(Object.keys((await followed.json()).plugins).length).toBeGreaterThan(100);

	expect((await request.get('/observatory/by-category/no-such-category.json')).status()).toBe(404);
});
