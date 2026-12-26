import { expect, test } from '@playwright/test';
import { creditOf } from '../src/lib/chart-credits';

const maker = { page: '/plugins/dataview', chart: 'downloads', name: 'Ada Example', link: 'https://example.com' };

test('A credit covers the chart on every page of its kind, and no other chart', () => {
	expect(creditOf('/plugins/templater-obsidian', 'downloads', [maker])).toBe(maker);
	expect(creditOf('/plugins/dataview', 'compare', [maker])).toBeUndefined();
	expect(creditOf('/new', 'downloads', [maker])).toBeUndefined();
});
