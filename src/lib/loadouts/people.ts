// Loadouts drafted from what people have said in public. Every line carries the
// date of the post it comes from. "reason" stays empty when the person gave none.

export interface Source {
	title: string;
	url: string;
	/** When the post was published, or null for a page with no date on it. */
	date: string | null;
	/** The day we read it, for pages with no date. */
	read?: string;
}

export interface Use {
	job: string;
	tool: string;
	/** Obsidian plugin ID, when the tool is a plugin with a page on Observatory. */
	plugin?: string;
	reason?: string;
	/** True when the person made the tool. */
	maker?: boolean;
	/** True when they recommend the tool without saying that they use it. */
	suggested?: boolean;
	source: number;
}

export interface Change {
	job: string;
	from: string;
	fromPlugin?: string;
	/** Empty when they stopped without naming a replacement. */
	to?: string;
	toPlugin?: string;
	reason?: string;
	source: number;
}

export interface Person {
	id: string;
	name: string;
	/** GitHub login in lowercase, when they have a page as a plugin maker */
	maker?: string;
	summary: string;
	disclosure?: string;
	changes: Change[];
	uses: Use[];
	sources: Source[];
}

export const people: Person[] = [
	{
		id: 'eleanor-konik',
		name: 'Eleanor Konik',
		summary: 'Writes a newsletter from an Obsidian vault. Had Claude Code tidy the vault and build small plugins for it, and now works with Grok Bot and Muse.',
		disclosure: 'Konik said in July 2025 that they do quality testing for Readwise.',
		changes: [
			{
				job: 'Organize notes by their properties',
				from: 'Dataview',
				fromPlugin: 'dataview',
				to: 'Bases, built into Obsidian',
				reason: 'It is lightweight, scripts can edit it, and it doesn’t rely on a plugin that might stop being maintained.',
				source: 1
			},
			{
				job: 'Keep a running record',
				from: 'Daily notes',
				to: 'Log files, one for each theme',
				reason: 'Konik finds logs on one theme more useful than notes for each day.',
				source: 1
			}
		],
		uses: [
			{
				job: 'Have an agent build and publish web pages',
				tool: 'Grok Bot',
				reason: 'Konik also uses Muse, a free agent, for errands. Muse can’t work with the files on Konik’s computer.',
				source: 2
			},
			{
				job: 'Coordinate several agents',
				tool: 'A task board in Notion',
				reason: 'Konik tried Slack first and found it “way too annoying”.',
				source: 2
			},
			{
				job: 'Work with an AI agent inside Obsidian',
				tool: 'Terminal, running Claude Code',
				plugin: 'terminal',
				reason: 'It is closer to how Konik already worked than Claudian, which didn’t offer plan mode at the time.',
				source: 0
			},
			{
				job: 'Capture notes from a phone',
				tool: 'A Telegram bot and a plugin Claude built',
				reason: 'It feels as natural as a chat, and Obsidian Sync struggled with big folder changes.',
				source: 0
			},
			{
				job: 'Undo what an agent changed',
				tool: 'GitHub Desktop',
				reason: 'Claude saves a version after every change, and Konik would rather not use the command line for that.',
				source: 0
			},
			{
				job: 'Search PDFs and images',
				tool: 'Omnisearch',
				plugin: 'omnisearch',
				reason: 'It reads the text inside files such as PDFs. Konik uses it beside Obsidian’s own search.',
				source: 1
			},
			{
				job: 'Publish notes to a website',
				tool: 'Obsidian Publish',
				source: 1
			}
		],
		sources: [
			{
				title: 'Claude + Obsidian Got a Level Up',
				url: 'https://www.eleanorkonik.com/p/claude-obsidian-got-a-level-up',
				date: '2026-01-22'
			},
			{
				title: 'How Claude + Obsidian + MCP Solved My Organizational Problems',
				url: 'https://www.eleanorkonik.com/p/how-claude-obsidian-mcp-solved-my',
				date: '2025-07-16'
			},
			{
				title: 'Muse Was My Gateway Drug to Grok Bot',
				url: 'https://www.eleanorkonik.com/p/muse-was-my-gateway-drug-to-grok',
				date: '2026-10-12'
			}
		]
	},
	{
		id: 'casey-newton',
		name: 'Casey Newton',
		summary: 'Reports on technology at Platformer, with a research wiki of more than 1,440 pages that an AI agent writes and updates in Obsidian.',
		changes: [
			{
				job: 'Follow running news stories',
				from: 'Topic pages written by hand in Capacities',
				to: 'A wiki in Obsidian that an AI agent keeps up to date',
				reason: 'As the pages multiplied, Newton couldn’t keep them all current and became reluctant to start new ones.',
				source: 0
			}
		],
		uses: [
			{
				job: 'Ask questions of the wiki',
				tool: 'Claudian',
				plugin: 'realclaudian',
				reason: 'Newton calls it a simple way to ask.',
				source: 0
			},
			{
				job: 'Save articles',
				tool: 'Obsidian Web Clipper',
				reason: 'It turns web pages into Markdown files that the agent can read.',
				source: 0
			},
			{
				job: 'Make the wiki readable',
				tool: 'GPT-5.6 Sol',
				reason: 'Newton found the first version hard to read, and had the instructions rewritten to be closer to AP style.',
				source: 0
			},
			{
				job: 'Build small apps',
				tool: 'Claude Code',
				source: 0
			},
			{
				job: 'Keep a daily journal',
				tool: 'Capacities',
				reason: 'Newton likes its “simplicity and calm”.',
				source: 0
			}
		],
		sources: [
			{
				title: 'Newton’s 2026 productivity post at Platformer',
				url: 'https://platformer.news/karpathy-llm-wiki-journalism-productivity',
				date: '2026-08-18'
			}
		]
	},
	{
		id: 'andrej-karpathy',
		name: 'Andrej Karpathy',
		summary: 'Has an AI agent build and maintain a personal wiki, and reads it in Obsidian. Casey Newton’s wiki follows this method.',
		changes: [],
		uses: [
			{
				job: 'Build software',
				tool: 'Claude Code, in its Mac desktop app',
				reason: 'Karpathy writes, “I only talk to Claude and have it do everything.”',
				source: 1
			},
			{
				job: 'Work with an AI agent',
				tool: 'An agent open beside Obsidian',
				reason: 'The agent does the writing, and Karpathy browses the results as they appear.',
				source: 0
			},
			{
				job: 'See how notes connect',
				tool: 'Graph view, built into Obsidian',
				reason: 'It is “the best way to see the shape of your wiki”.',
				source: 0
			},
			{
				job: 'Save articles',
				tool: 'Obsidian Web Clipper',
				reason: 'It is quick for getting sources into the wiki.',
				suggested: true,
				source: 0
			},
			{
				job: 'List notes automatically',
				tool: 'Dataview',
				plugin: 'dataview',
				reason: 'It makes tables and lists from note properties.',
				suggested: true,
				source: 0
			}
		],
		sources: [
			{
				title: 'LLM wiki, a public note on GitHub',
				url: 'https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f',
				date: '2026-04-04'
			},
			{
				title: 'HackerTube',
				url: 'https://karpathy.bearblog.dev/hacker-tube/',
				date: '2026-10-31'
			}
		]
	},
	{
		id: 'steph-ango',
		name: 'Steph Ango',
		maker: 'kepano',
		summary: 'Runs Obsidian as its CEO, and writes and publishes a personal site from Obsidian.',
		disclosure: 'Ango is the CEO of Obsidian, and made the Minimal theme, the Flexoki colors and Permalink Opener.',
		changes: [],
		uses: [
			{
				job: 'View notes by category',
				tool: 'Bases, built into Obsidian',
				source: 0
			},
			{
				job: 'Save articles',
				tool: 'Obsidian Web Clipper',
				reason: 'It also fills in note properties from sites such as IMDb.',
				source: 0
			},
			{
				job: 'Show places on a map',
				tool: 'Maps',
				plugin: 'maps',
				reason: 'Some of Ango’s note templates include a map.',
				source: 0
			},
			{
				job: 'Publish notes to a website',
				tool: 'Git, with Jekyll and Netlify',
				plugin: 'obsidian-git',
				reason: 'Ango wants full control over the layout, and suggests Obsidian Publish to anyone who doesn’t.',
				source: 0
			},
			{
				job: 'Compare a draft with the live page',
				tool: 'Permalink Opener',
				plugin: 'permalink-opener',
				maker: true,
				source: 0
			}
		],
		sources: [
			{
				title: 'How I use Obsidian',
				url: 'https://stephango.com/vault',
				date: null,
				read: '2026-12-23'
			}
		]
	},
	{
		id: 'curtis-mchale',
		name: 'Curtis McHale',
		summary: 'Keeps notes and tracks reading in Obsidian, writes for a monthly book club in Emacs, and explains which plugins are still worth having.',
		changes: [
			{
				job: 'Write for a monthly book club',
				from: 'Longform',
				fromPlugin: 'longform',
				to: 'Emacs',
				reason: 'Longform kept losing the order of the files. McHale isn’t leaving Obsidian, and the Emacs files sit inside the vault.',
				source: 1
			},
			{
				job: 'Organize work on a board',
				from: 'Kanban',
				fromPlugin: 'obsidian-kanban',
				source: 0
			}
		],
		uses: [
			{
				job: 'Find connections between notes',
				tool: 'Smart Random Note',
				plugin: 'smart-random-note',
				reason: 'McHale calls it “my best tool for making connections”.',
				source: 0
			},
			{
				job: 'Split long notes',
				tool: 'Note Refactor',
				plugin: 'note-refactor-obsidian',
				reason: 'It keeps a link between the old note and the new one.',
				source: 0
			},
			{
				job: 'Track books',
				tool: 'Book Search',
				plugin: 'obsidian-book-search-plugin',
				reason: 'McHale calls it “a critical part” of tracking a library and taking notes on books.',
				source: 0
			},
			{
				job: 'Save highlights from an e-reader',
				tool: 'Readwise Official',
				plugin: 'readwise-official',
				reason: 'McHale does some reading on a Kobo.',
				source: 0
			},
			{
				job: 'Share book notes on a website',
				tool: 'Easy Bake',
				plugin: 'easy-bake',
				reason: 'It combines many notes into one file.',
				source: 0
			},
			{
				job: 'Sync notes',
				tool: 'Obsidian Sync',
				reason: 'McHale says Sync has been “flawless and it’s fast”.',
				source: 0
			}
		],
		sources: [
			{
				title: 'My 2026 Obsidian Setup',
				url: 'https://curtismchale.ca/2025/12/29/my-2026-obsidian-setup',
				date: '2025-12-29'
			},
			{
				title: 'Goodbye Longform Hello Emacs',
				url: 'https://curtismchale.ca/2026/03/24/goodbye-longform-hello-emacs',
				date: '2026-03-24'
			}
		]
	}
];

export const personById = (id: string) => people.find((p) => p.id === id);

/** "January 2026", or "undated, read December 2026" for a page with no date. */
export function sourceDate(source: Source): string {
	const month = (day: string) =>
		new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC'
		});
	return source.date ? month(source.date) : `undated, read ${month(source.read ?? '')}`;
}

const lower = (text: string) => text[0].toLowerCase() + text.slice(1);

/**
 * Everyone who uses, suggests or has stopped using a plugin, for that plugin's page. Each text
 * goes on from the person's name.
 */
export function usesOfPlugin(pluginId: string) {
	return people.flatMap((person) => {
		const line = (
			lane: 'use' | 'left',
			did: string,
			{ job, reason, source }: Use | Change,
			maker = false
		) => ({
			id: person.id,
			name: person.name,
			lane,
			text: `${did} ${lower(job)}.${reason ? ` ${reason}` : ''}`,
			url: person.sources[source].url,
			date: person.sources[source].date,
			read: person.sources[source].read,
			maker
		});
		return [
			...person.uses
				.filter((u) => u.plugin === pluginId)
				.map((u) =>
					u.maker
						? line('use', 'makes it, and uses it to', u, true)
						: line('use', u.suggested ? 'suggests it as a way to' : 'uses it to', u)
				),
			...person.changes
				.filter((c) => c.toPlugin === pluginId)
				.map((c) => line('use', `moved to it from ${c.from} to`, c)),
			...person.changes
				.filter((c) => c.fromPlugin === pluginId)
				.map((c) => line('left', c.to ? `moved to ${c.to}${c.to.includes(',') ? ',' : ''} to` : 'stopped using it to', c))
		];
	});
}
