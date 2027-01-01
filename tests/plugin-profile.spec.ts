import fs from 'fs';
import { test, expect } from '@playwright/test';
import {
	prepareWriteUp,
	sourceLink,
	type PluginProfile,
	type Voice
} from '../src/lib/plugin-profile';
import { KNOWN } from './listed';

const DIR = 'src/lib/data/plugin-profiles';
const files = fs.readdirSync(DIR);

const profile = (fields: Partial<PluginProfile>): PluginProfile => ({
	id: 'a',
	description: 'Does something.',
	about: null,
	uses: [],
	suits: null,
	notFor: null,
	needs: [],
	mobile: 'not stated',
	mobileQuote: null,
	leavesDevice: 'not stated',
	goesTo: [],
	privacyQuote: null,
	related: [],
	changes: null,
	...fields
});
const read = (pieces: ReturnType<typeof prepareWriteUp>['needs']) =>
	pieces.map((piece) => (typeof piece === 'string' ? piece : piece.text)).join('');

/** Everything people said, whatever list it is in */
const said = (voices: PluginProfile['voices']) =>
	Object.values(voices ?? {})
		.filter(Array.isArray)
		.flat() as Voice[];

test.describe('Our own write-ups', () => {
	test('leave out what is not known', () => {
		expect(prepareWriteUp(profile({}), 'x/y', {})).toMatchObject({
			suits: [],
			needs: [],
			notes: [],
			related: [],
			changes: null
		});
	});

	test('turn the facts into sentences', () => {
		const written = prepareWriteUp(
			profile({
				uses: ['list tasks I wrote in my notes'],
				suits: 'People who write a lot.',
				needs: [
					{ what: 'An account', optional: false, quote: 'needs an account and a key' },
					{ what: 'An API key', optional: false, quote: 'a key' },
					{ what: 'Pandoc', optional: true, quote: 'or Pandoc' }
				],
				mobile: 'no',
				related: [{ name: 'Data View', relation: 'partner', quote: 'with Data View' }]
			}),
			'x/y',
			{ 'data-view': 'dataview' }
		);
		expect(written.uses).toEqual(['list tasks you wrote in your notes']);
		expect(written.suits).toEqual(['It suits people who write a lot.']);
		expect(read(written.needs)).toBe(
			'You need an account and an API key. You can also add Pandoc. Source It runs only on computers, not on phones or tablets.'
		);
		expect(written.related).toContainEqual({ text: 'Data View', href: '/plugins/dataview' });
	});

	test('join two things clearly when the first has commas', () => {
		const goesTo = ['the provider you choose, such as A or B', 'any services you add'];
		const { notes } = prepareWriteUp(profile({ leavesDevice: 'yes', goesTo }), undefined, {});
		expect(read(notes)).toBe(
			'Using it sends your notes, or parts of them, to the provider you choose, such as A or B, and any services you add.'
		);
	});

	test('link to the words they rest on', () => {
		expect(sourceLink('x/y', '**Read-only**, by [default](https://evil.example)')).toBe(
			'https://github.com/x/y#:~:text=Read%2Donly%2C%20by%20default'
		);
	});

	test('use the finished sentences, and link only the plugins in them', () => {
		const { needs, notes, related } = prepareWriteUp(
			profile({
				needs: [{ what: 'Ollama', optional: false, quote: 'runs on Ollama' }],
				needsText: 'You need Ollama.',
				leavesDevice: 'no',
				privacyText: 'Your notes stay on your device.',
				privacyQuote: 'stays local',
				related: [
					{ name: 'Tasks', relation: 'partner', quote: 'Tasks' },
					{ name: 'Tasks Calendar', relation: 'partner', quote: 'Tasks Calendar' },
					{ name: 'Ollama', relation: 'requirement', quote: 'runs on Ollama', isApp: true }
				],
				relatedText: 'It shows Tasks Calendar beside Tasks, and runs on Ollama.'
			}),
			'x/y',
			{ tasks: 'tasks-id', 'tasks-calendar': 'calendar-id', ollama: 'ollama' }
		);
		expect(read(needs)).toBe('You need Ollama. Source');
		expect(read(notes)).toBe('Your notes stay on your device. Source');
		expect(related.slice(0, 5)).toEqual([
			'It shows ',
			{ text: 'Tasks Calendar', href: '/plugins/calendar-id' },
			' beside ',
			{ text: 'Tasks', href: '/plugins/tasks-id' },
			', and runs on Ollama.'
		]);
	});

	test('keep a whole sentence about who it suits', () => {
		const { suits } = prepareWriteUp(profile({ suits: 'It is built for one school.' }), 'x/y', {});
		expect(suits).toEqual(['It is built for one school.']);
	});

	test('hold plain text only', () => {
		const wrong: string[] = [];
		for (const file of files) {
			// Quotes are copied from the source, so they can hold anything
			const { id, needs, related, mobileQuote, privacyQuote, onlineQuote, voices, ...rest } =
				JSON.parse(fs.readFileSync(`${DIR}/${file}`, 'utf-8')) as PluginProfile;
			const words = JSON.stringify([
				rest,
				needs.map(({ what }) => what),
				related.map(({ name }) => name),
				said(voices).map(({ claim }) => claim)
			]);
			for (const { sources } of said(voices)) {
				if (
					!sources.length ||
					sources.some(({ url }) => !/^https:\/\/[\w.-]+\/[^\s"<>]*$/.test(url))
				) {
					wrong.push(`${file} sources`);
				}
			}
			if (`${id}.json` !== file || /https?:|www\.|<\/?[a-z]|`|\]\(|—/i.test(words))
				wrong.push(file);
		}
		expect(wrong).toEqual([]);
	});

	test('appear on the page', async ({ request }) => {
		const { description } = JSON.parse(fs.readFileSync(`${DIR}/${KNOWN.id}.json`, 'utf-8'));
		const html = await (await request.get(`/plugins/${KNOWN.id}`)).text();
		expect(html).toContain('data-testid="write-up"');
		expect(html).not.toContain('What people say</h3>');
		expect(html).toContain(description);
		for (const [, href] of html.matchAll(/<a[^>]*href="(https:[^"]+)"[^>]*title=/g)) {
			expect(href).toMatch(new RegExp(`^https://github\\.com/${KNOWN.maker}/`, 'i'));
		}
	});
});
