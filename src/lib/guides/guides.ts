/** The parts of the list of guides, in this order */
export const TOPICS = [
	'Start here',
	'Organize your notes',
	'Tasks and projects',
	'Write, draw and publish',
	'Study, research and play',
	'Work with AI',
	'Work with other people',
	'Sync and protect your notes',
	'Understand the numbers',
] as const;

export interface Guide {
	slug: string;
	topic: (typeof TOPICS)[number];
	title: string;
	/** Title for search results, when people search with other words than the heading's */
	searchTitle?: string;
	/** One sentence with the answer, for the guide list and search results. */
	answer: string;
	/** The day every claim was last compared with its source. */
	checked: string;
	/** Ids of the plugins it is about, whose pages link to it */
	plugins: string[];
	/** Set when it explains the numbers on this site instead of comparing plugins */
	explains?: true;
	/** A short answer to one question. Its text is in short/{slug}.md, and docs/short-guides.md has the rules. */
	short?: true;
}

export const guides: Guide[] = [
	{
		slug: 'dataview-datacore-or-bases',
		topic: 'Organize your notes',
		title: 'Should you use Dataview, Datacore or Bases?',
		answer:
			'Start with Bases for lists and tables of your notes, and build bigger things in Datacore, the successor to Dataview.',
		checked: 'December 24, 2026',
		plugins: ['dataview', 'datacore']
	},
	{
		slug: 'ai-plugins',
		topic: 'Work with AI',
		title: 'Which AI plugin should you use in Obsidian?',
		answer:
			'Run the agent you already pay for on your vault folder, start with Copilot if you want AI inside Obsidian, and use Smart Connections to find related notes.',
		checked: 'December 24, 2026',
		plugins: [
			'copilot',
			'realclaudian',
			'smart-connections',
			'agent-client',
			'gemini-scribe',
			'chatgpt-md',
			'obsidian-textgenerator-plugin',
			'smart-composer'
		]
	},
	{
		slug: 'sync',
		topic: 'Sync and protect your notes',
		title: 'How should you sync Obsidian between your devices?',
		answer:
			'Pay for Obsidian Sync for the least effort, or go free with iCloud between Apple devices or Syncthing when you mix systems.',
		checked: 'December 24, 2026',
		plugins: [
			'obsidian-git',
			'obsidian-livesync',
			'remotely-save',
			'fast-note-sync',
			'google-drive-sync',
			'onedrive-sync'
		]
	},
	{
		slug: 'task-management',
		topic: 'Tasks and projects',
		title: 'How should you keep track of tasks in Obsidian?',
		answer:
			'Start with Tasks for to-dos that turn up in your notes, and use TaskNotes to plan them on a calendar or board.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-tasks-plugin', 'tasknotes']
	},
	{
		slug: 'working-together',
		topic: 'Work with other people',
		title: 'How can you work together in Obsidian?',
		answer:
			'Use Obsidian Sync to share a whole vault, a live plugin such as Relay or Peerdraft to type in the same note, or GitHub if your group already works there.',
		checked: 'December 24, 2026',
		plugins: ['system3-relay', 'peerdraft', 'nectenda', 'obsidian-git']
	},
	{
		slug: 'templates',
		topic: 'Organize your notes',
		title: 'Should you use Templater, QuickAdd or Obsidian’s own templates?',
		searchTitle: 'Obsidian templates, Templater or QuickAdd: which to use',
		answer:
			'Start with Obsidian’s own templates, add Templater when a template has to work things out or fill new notes by folder, and use QuickAdd to capture and file notes from a hotkey.',
		checked: 'December 24, 2026',
		plugins: ['templater-obsidian', 'quickadd']
	},
	{
		slug: 'drawing-and-canvas',
		topic: 'Write, draw and publish',
		title: 'Should you draw in Excalidraw, Canvas or something else?',
		answer:
			'Lay notes out with Canvas, which is built in, draw diagrams and sketches with Excalidraw, and try Ink to handwrite between paragraphs.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-excalidraw-plugin', 'advanced-canvas', 'ink', 'handwriting', 'tldraw', 'drawio-obsidian', 'drawio']
	},
	{
		slug: 'publish-notes',
		topic: 'Write, draw and publish',
		title: 'How should you publish your Obsidian notes as a website?',
		answer:
			'Pay for Obsidian Publish for the least setup, or go free with the Digital Garden plugin from inside Obsidian or with Quartz if you are happy in a terminal.',
		checked: 'December 24, 2026',
		plugins: ['digitalgarden', 'quartz-syncer', 'share-note', 'webpage-html-export']
	},
	{
		slug: 'kanban',
		topic: 'Tasks and projects',
		title: 'Which kanban board should you use in Obsidian?',
		answer:
			'Use Obsidian’s own Kanban view when each card can be a note, keep the Kanban plugin for short cards you order by hand, and use TaskNotes when your cards are tasks with dates.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-kanban', 'kanban-pro-boards', 'kanban-bases-view', 'task-list-kanban', 'kanban-to-bases']
	},
	{
		slug: 'daily-notes',
		topic: 'Organize your notes',
		title: 'Which plugins do you need for daily notes?',
		searchTitle: 'Obsidian daily notes: plugins and a template to copy',
		answer:
			'Obsidian’s own Daily notes is enough for daily entries, with Calendar for a month to click on. For weekly and monthly notes, we lean toward Journals if you are starting now.',
		checked: 'December 24, 2026',
		plugins: ['calendar', 'periodic-notes', 'journals', 'notebook-navigator']
	},
	{
		slug: 'flashcards',
		topic: 'Study, research and play',
		title: 'Should you study flashcards in Obsidian or Anki?',
		answer:
			'Review with the Spaced Repetition plugin if you want cards to live in your notes, and use Anki for long-term study, with cards sent from Obsidian if you like to write them there.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-spaced-repetition', 'yanki', 'flashcards-obsidian', 'decks', 'flashcard-studio', 'learnkit', 'true-recall', 'weave']
	},
	{
		slug: 'crm',
		topic: 'Tasks and projects',
		title: 'How do you run a CRM in Obsidian?',
		answer:
			'Make a note for each person, and let Obsidian’s own Bases list who to contact next and which deals are open. You don’t need a CRM plugin.',
		checked: 'December 24, 2026',
		plugins: ['personal-crm', 'cadence-planner', 'google-contacts']
	},
	{
		slug: 'managing-projects',
		topic: 'Tasks and projects',
		title: 'How do you manage projects in Obsidian?',
		answer:
			'Give each project one note with a status and a next step, and let Obsidian’s own Bases list them all. Add dotpm when you want to drag dates and have later tasks move.',
		checked: 'December 24, 2026',
		plugins: ['project-manager', 'tasknotes', 'operon']
	},
	{
		slug: 'school',
		topic: 'Study, research and play',
		title: 'How do you use Obsidian for school?',
		answer:
			'Make one note for each course and each lecture, and let Obsidian’s own Bases list what is due and what to review first. Save the linking for after class.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-latex-suite', 'pdf-plus', 'omnisearch']
	},
	{
		slug: 'back-up-and-undo',
		topic: 'Sync and protect your notes',
		title: 'How do you back up your vault and undo mistakes?',
		answer:
			'Use Git to undo an AI agent’s or a teammate’s changes, or Local Backup with copies kept online if Git isn’t for you.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-git', 'local-backup', 'drift', 'vault-time-machine']
	},
	{
		slug: 'zotero',
		topic: 'Study, research and play',
		title: 'How should you connect Zotero to Obsidian?',
		answer:
			'Start with ZotLit and set its template to save highlights as text, or stay with Zotero Integration if it works for you, and copy your own writing out of older notes before you import them again.',
		checked: 'December 24, 2026',
		plugins: ['zotlit', 'obsidian-zotero-desktop-connector', 'obsidian-citation-plugin', 'obsidian-pandoc-reference-list', 'zotflow', 'citation-suite', 'better-pandoc-reference-list']
	},
	{
		slug: 'export',
		topic: 'Write, draw and publish',
		title: 'How should you export Obsidian notes to PDF or Word?',
		answer:
			'Use Obsidian’s own Export to PDF for a note someone only reads, Better Export PDF for page numbers or an outline, and Pandoc for a Word file they will edit, then compare it with your note, because Pandoc can drop text.',
		checked: 'December 24, 2026',
		plugins: ['better-export-pdf', 'obsidian-pandoc', 'pandoc-gui', 'obsidian-enhancing-export', 'to-word', 'docx-exporter', 'docx-exporter-plus', 'docx-export-studio', 'copy-document-as-html']
	},
	{
		slug: 'mind-maps',
		topic: 'Write, draw and publish',
		title: 'Which mind map plugin should you use in Obsidian?',
		answer:
			'See a note as a map with Mind Map, try Outline Mindmap on a copy to rearrange a note by dragging its headings, and draw free maps with Mindmap Builder in Excalidraw.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-mind-map', 'outline-mindmap', 'obsidian-excalidraw-plugin', 'canvas-mindmap', 'gogoga-mindmap', 'mapdown', 'mindelixir-mindmap', 'obsidian-markmind', 'simple-mind-map', 'obsidian-enhancing-mindmap', 'obsidian-mindmap-nextgen']
	},
	{
		slug: 'comments',
		topic: 'Work with other people',
		title: 'How do you comment on and review a note together in Obsidian?',
		answer:
			'Use Track Changes for suggested edits or Document Comments for margin notes if you both use Obsidian, and put a copy in Google Docs if the other person doesn’t.',
		checked: 'December 24, 2026',
		plugins: ['track-changes', 'document-comments', 'sidemark', 'tandem-comments', 'review-comments', 'relay-comments', 'inkling-markup', 'diachronic', 'obelisk', 'redline', 'margin-comments']
	},
	{
		slug: 'outside-obsidian',
		topic: 'Work with other people',
		title: 'How do you work on a note with someone who doesn’t use Obsidian?',
		answer:
			'Send a Share Note link if they only read, share a copy through Peerdraft if they will edit in a browser, and hand over a copy if they insist on Google Docs or Word.',
		checked: 'December 24, 2026',
		plugins: ['share-note', 'peerdraft', 'google-docs-sync', 'notecolab', 'jotbird', 'hedgesync']
	},
	{
		slug: 'long-writing',
		topic: 'Write, draw and publish',
		title: 'How do you write a book or thesis in Obsidian?',
		answer:
			'Write a novel as one note per scene in Longform, after changing its Compile settings, which can drop text. Write a thesis as one note per chapter, joined with Pandoc.',
		checked: 'December 24, 2026',
		plugins: ['longform', 'binders', 'storyline', 'inkswell', 'novel-word-count', 'writing-goals', 'feuillets']
	},
	{
		slug: 'tabletop-games',
		topic: 'Study, research and play',
		title: 'How do you run a D&D or other tabletop campaign in Obsidian?',
		answer:
			'Keep sessions, people and places in plain notes, add Dice Roller, Fantasy Statblocks and Initiative Tracker when you run fights, and add a map, calendar or player screen only when a session needs one.',
		checked: 'December 24, 2026',
		plugins: ['obsidian-5e-statblocks', 'initiative-tracker', 'obsidian-dice-roller', 'zoom-map', 'atlas-vtt', 'calendarium', 'chronos', 'obsidian-leaflet-plugin', 'ttrpg-tools-screen']
	},
	{
		slug: 'research',
		topic: 'Study, research and play',
		title: 'How do you use Obsidian for research or a PhD?',
		answer:
			'Keep one note for each paper you may cite, list them with Bases, and add a note for a question once a second paper bears on it. Leave PDFs and references in Zotero, and shared data and co-written manuscripts outside the vault.',
		checked: 'December 24, 2026',
		plugins: ['pdf-plus', 'obsidian-annotator', 'zotlit', 'obsidian-zotero-desktop-connector', 'dataview']
	},
	{
		slug: 'lock-notes',
		topic: 'Sync and protect your notes',
		title: 'How do you lock or encrypt notes in Obsidian?',
		answer:
			'Encrypt your devices’ disks first, create sensitive notes encrypted from the start with Meld Encrypt, lock them before switching away, and keep passwords in a password manager.',
		checked: 'December 24, 2026',
		plugins: ['meld-encrypt', 'inline-encrypter', 'gpg-crypt', 'enclave', 'password-protection', 'obsidian-lock-screen-plugin', 'password-protect', 'protected-note']
	},
	{
		slug: 'team-vault',
		topic: 'Work with other people',
		title: 'How do you run a shared team vault in Obsidian?',
		answer:
			'Use one team vault, apart from personal vaults, if everyone may see and change all of it, and shared folders beside private notes if access has to differ.',
		checked: 'December 24, 2026',
		plugins: ['system3-relay', 'obsidian-git']
	},
	{
		slug: 'second-brain',
		topic: 'Work with AI',
		title: 'How do you build a second brain that AI can use?',
		answer:
			'Let an AI assistant read your notes, but write only in a folder of its own, and decide yourself what is worth keeping. Add a note with your rules and one with what is true now.',
		checked: 'December 24, 2026',
		plugins: []
	},
	{
		slug: 'llm-wiki',
		topic: 'Work with AI',
		title: 'How do you build an LLM wiki in Obsidian?',
		searchTitle: 'LLM wiki in Obsidian: set up Karpathy’s idea',
		answer:
			'Save sources in one folder, let an assistant such as Claude Code or Codex write linked pages in another, and have it copy the sentence behind every claim so that you can check it.',
		checked: 'December 29, 2026',
		plugins: ['karpathywiki', 'gemma-litert-wiki', 'auto-llm-wiki', 'llm-wiki-tutor']
	},
	{
		slug: 'bases',
		topic: 'Organize your notes',
		title: 'What can you do with Obsidian Bases?',
		searchTitle: 'Obsidian Bases: examples to paste, formulas and views',
		answer:
			'Turn notes into tables, cards and boards that update by themselves. Give the notes a few properties, then paste one of our tested examples and change the names.',
		checked: 'December 25, 2026',
		plugins: ['calendar-bases', 'maps', 'bases-charts', 'bases-chart-views', 'chronos', 'bases-timeline-view', 'feed-bases', 'dynamic-views', 'life-tracker', 'link-structure', 'tasknotes']
	},
	{
		slug: 'calendar-plugins',
		topic: 'Organize your notes',
		title: 'Which calendar plugin should you use in Obsidian?',
		searchTitle: 'Obsidian calendar plugins, with Google Calendar',
		answer:
			'Calendar for daily notes, Calendar Bases for notes with a date, Day Planner for the hours of today, and Full Calendar Remastered for events from Google.',
		checked: 'December 25, 2026',
		plugins: ['calendar', 'calendar-bases', 'obsidian-day-planner', 'full-calendar-remastered', 'ics', 'tasknotes', 'ical', 'obsidian-full-calendar', 'google-calendar', 'prisma-calendar']
	},
	{
		slug: 'tables',
		topic: 'Write, draw and publish',
		title: 'How do you make good tables in Obsidian?',
		searchTitle: 'Obsidian tables: totals, colors, merged cells and spreadsheets',
		answer:
			'Start with Obsidian’s own tables, which need no plugin. Add gogoga Table for totals, colors and column widths, or Sheet Plus for a real spreadsheet, and use Bases when each row deserves a note.',
		checked: 'December 25, 2026',
		plugins: ['gogoga-table', 'sheet-plus', 'table-editor-obsidian', 'sheets', 'table-calc', 'powertables', 'table-checkbox-renderer', 'csv-lite']
	},
	{
		slug: 'graph-view',
		topic: 'Start here',
		title: 'What is Obsidian’s graph view good for?',
		searchTitle: 'Obsidian graph view: how to make it useful, and the best plugins',
		answer:
			'Keep the local graph of the note you’re in beside your writing. Filter and color the big graph before you read anything into it, and add Extended Graph only if you want more than links in it.',
		checked: 'December 26, 2026',
		plugins: ['extended-graph', 'persistent-graph', 'new-3d-graph', 'juggl', 'excalibrain', 'infranodus-graph-view']
	},
	{
		slug: 'first-plugins',
		topic: 'Start here',
		title: 'Which Obsidian plugins should you install first?',
		searchTitle: 'Best Obsidian plugins to install first',
		answer:
			'None at first. Use what is built in, and add one plugin when you hit a problem it solves, such as Calendar for a month view, Tasks for due dates or Excalidraw for drawing.',
		checked: 'December 25, 2026',
		plugins: ['calendar', 'obsidian-tasks-plugin', 'obsidian-excalidraw-plugin']
	},
	{
		slug: 'connect-ai',
		topic: 'Work with AI',
		title: 'How do you connect Claude or another AI app to Obsidian?',
		searchTitle: 'Connect Claude to Obsidian, with or without MCP',
		answer:
			'Open your vault folder with an AI app that can, such as Claude Code or Codex, and use an Obsidian MCP server only if your app cannot or should only read.',
		checked: 'December 25, 2026',
		plugins: ['mcp-tools-istefox', 'obsidian-local-rest-api', 'semantic-vault-mcp']
	},
	{
		slug: 'git',
		topic: 'Sync and protect your notes',
		title: 'How do you use Git with Obsidian?',
		searchTitle: 'Obsidian Git: set up the plugin with GitHub',
		answer:
			'Use the Git plugin with a private GitHub repository if you want old versions of your notes and mostly write on a computer, and sync your phone another way.',
		checked: 'December 25, 2026',
		plugins: ['obsidian-git', 'fit', 'github-gitless-sync', 'git-obsi-sync']
	},
	{
		slug: 'falling-downloads',
		topic: 'Understand the numbers',
		title: 'Are people downloading fewer Obsidian plugins?',
		answer:
			'Somewhat fewer, as is common near the end of the year, but about two thirds of the fall since October is automated requests that mostly stopped in early November.',
		checked: 'December 24, 2026',
		plugins: [],
		explains: true
	},
	{
		slug: 'track-books',
		topic: 'Study, research and play',
		title: 'How do you keep track of the books you read in Obsidian?',
		searchTitle: 'How to track books and reading in Obsidian',
		answer:
			'Make one note per book with Book Search, and add Bookshelf if you also want to log pages and see statistics.',
		checked: 'January 2, 2027',
		plugins: ['obsidian-book-search-plugin', 'bookshelf', 'dogear'],
		short: true
	},
	{
		slug: 'edit-properties-in-many-notes',
		topic: 'Organize your notes',
		title: 'How do you change a property in many Obsidian notes at once?',
		searchTitle: 'Bulk edit properties in Obsidian',
		answer:
			'Obsidian can rename a property everywhere by itself, and to set or remove a value in many notes you need a plugin such as MetaEdit or Multi Properties.',
		checked: 'January 2, 2027',
		plugins: ['multi-properties', 'metaedit', 'bases-toolbox'],
		short: true
	},
	{
		slug: 'sidenotes',
		topic: 'Write, draw and publish',
		title: 'How do you show footnotes as sidenotes in Obsidian?',
		searchTitle: 'Sidenotes and margin notes in Obsidian',
		answer:
			'Keep writing ordinary footnotes and let Side-Notes show them in the margin, so that your notes still work without the plugin.',
		checked: 'January 2, 2027',
		plugins: ['side-notes', 'sidenotes', 'micropatches'],
		short: true
	},
	{
		slug: 'fastest-growing-categories',
		topic: 'Understand the numbers',
		title: 'Which kinds of Obsidian plugins are growing fastest?',
		searchTitle: 'The fastest-growing Obsidian plugin categories',
		answer:
			'This page ranks every category by how its part of all plugin downloads changed in twelve months, and is worked out again every night.',
		checked: 'January 2, 2027',
		plugins: [],
		explains: true,
		short: true
	}
];

export function guideBySlug(slug: string): Guide {
	const guide = guides.find((g) => g.slug === slug);
	if (!guide) throw new Error(`No guide called ${slug}`);
	return guide;
}

export interface SourceGroup {
	name: string;
	links: [label: string, url: string][];
}
