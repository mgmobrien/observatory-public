import { expect, test } from '@playwright/test';

// Relay is shown like every other plugin. The footer says who makes this site, on every page.
const NOTICE =
	/which also makes this site|makes both\s+Observatory|makes Observatory and also|the company behind Relay|we make Relay|Relay, which we make|by us, the people behind/i;

for (const path of [
	'/plugins/system3-relay',
	'/plugins/system3-relay.md',
	'/plugins/peerdraft',
	'/categories/collaboration-teamwork',
	'/categories/collaboration-teamwork/live-editing',
	'/categories/collaboration-teamwork/live-editing.md',
	'/makers/no-instructions',
	'/guides/working-together',
	'/guides/team-vault',
	'/guides/comments',
	'/guides/crm',
	'/privacy',
	'/llms.txt',
	'/openapi.json'
])
	test(`${path} has no notice about Relay`, async ({ request }) => {
		const response = await request.get(path);
		expect(response.status()).toBe(200);
		const text = await response.text();
		expect(text).not.toMatch(NOTICE);
		if (response.headers()['content-type'].includes('text/html'))
			expect(text).toMatch(/Observatory by\s*<a href="https:\/\/system3\.md"/);
	});
