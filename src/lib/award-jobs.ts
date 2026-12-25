/**
 * What an award is for, in a few everyday words. It is read on its own in a README, after "Most
 * downloaded Obsidian plugin for", by people who have never seen our categories. So it names the
 * job, and it covers everything in the category: a narrower or a wider phrase would claim something
 * that we didn't count. The words are saved with each award, so a change here only affects later months.
 */
export const AWARD_JOBS: Record<string, string> = {
	// Categories
	'text-editing': 'writing and editing',
	'vault-organization': 'organizing notes',
	'visualization-mindmaps': 'visual thinking',
	'media-files': 'media and files',
	'backup-sync': 'sync and backup',
	'import-external-services': 'imports and other apps',
	'ai-assistance': 'AI',
	'ui-appearance': 'look and layout',
	'data-analytics': 'data and charts',
	'task-management': 'tasks and projects',
	'collaboration-teamwork': 'teamwork',
	'publishing-export': 'publishing and export',
	'workflow-navigation': 'a faster workflow',
	'search-discovery': 'search and discovery',
	'citations-references': 'citations and research',
	'developer-tools': 'developers',
	'security-privacy': 'security and privacy',
	'gaming-ttrpg': 'games and TTRPGs',
	'study-flashcards': 'studying',
	'daily-notes-journaling': 'daily notes and journaling',
	'health-money-habits': 'health, money and habits',

	// Text Editing & Formatting
	'format-text': 'text formatting',
	'clean-up-text': 'tidying up text',
	tables: 'tables',
	'lists-outlines': 'lists and outlines',
	'keyboard-editing': 'keyboard and Vim editing',
	'snippets-autocomplete': 'autocomplete and snippets',
	templates: 'templates and forms',
	'spelling-style': 'spelling and grammar',
	languages: 'translation and languages',
	'math-latex': 'math and LaTeX',
	'code-blocks': 'code blocks',
	callouts: 'callouts',
	'footnotes-numbering': 'footnotes and numbering',
	'drafts-comments': 'comments and drafts',
	'novels-scripts': 'writing books and scripts',

	// Vault Organization
	folders: 'folders and files',
	'file-names': 'naming files',
	tags: 'tags',
	properties: 'note properties',
	links: 'links and backlinks',
	hierarchies: 'note hierarchies',
	indexes: 'indexes and overviews',
	'bases-lists': 'lists and views of notes',
	'vault-clean-up': 'vault clean-up',
	'vault-setup': 'setting up a vault',

	// Visualization & Mind Maps
	graphs: 'graph views',
	'mind-maps': 'mind maps',
	diagrams: 'diagrams',
	drawing: 'drawing and handwriting',
	canvas: 'canvas',
	timelines: 'timelines',
	'maps-travel': 'maps and travel',

	// Media & Files
	attachments: 'images and attachments',
	'image-viewing': 'viewing images',
	pdf: 'PDFs',
	'books-reading': 'reading books',
	'voice-transcripts': 'voice notes and meetings',
	'audio-music': 'audio and music',
	'video-podcasts': 'video and podcasts',
	'scans-to-text': 'text from images',
	'file-formats': 'more file types',

	// Backup & Sync
	'cloud-storage-sync': 'cloud storage sync',
	'own-server-sync': 'self-hosted sync',
	'hosted-sync': 'hosted sync',
	git: 'Git and GitHub',
	'backup-versions': 'backups and versions',
	'settings-sync': 'syncing settings',

	// Import & External Services
	'web-clipping': 'saving web pages',
	'web-viewer': 'embedding websites',
	'feeds-email': 'feeds and email',
	'reading-highlights': 'reading highlights',
	'other-note-apps': 'moving from other apps',
	'work-tools': 'work tools and wikis',
	'books-films-collections': 'books, films and games',

	// AI Assistance
	'ai-chat': 'chatting with your notes',
	'ai-agents': 'AI agents',
	'ai-writing': 'AI writing',
	'ai-summaries-research': 'AI summaries and research',
	'ai-organizing': 'AI note organizing',
	'ai-connections': 'connecting AI tools',
	'ai-prompts-control': 'AI prompts and skills',
	'ai-images': 'AI images',

	// UI & Appearance
	'themes-fonts': 'themes, colors and fonts',
	'file-icons': 'file icons and colors',
	'inside-a-note': 'styling notes',
	'toolbars-windows': 'toolbars and sidebars',
	'home-pages': 'home pages',
	'focus-comfort': 'focus and reading comfort',
	'fun-decoration': 'pets and effects',

	// Data & Analytics
	charts: 'charts',
	'writing-stats': 'writing and vault stats',
	calculations: 'calculations',
	'data-files': 'data files and databases',
	'buttons-apps': 'buttons and mini apps',

	// Task & Project Management
	'task-lists': 'to-do lists',
	kanban: 'Kanban boards',
	projects: 'projects and goals',
	'calendars-planning': 'calendars and planning',
	'time-tracking': 'timers and time tracking',
	'task-apps': 'connecting task apps',
	'people-business': 'contacts and clients',
	'task-rewards': 'task rewards',

	// Collaboration & Teamwork
	'live-editing': 'live co-editing',
	'shared-folders': 'shared vaults',
	'team-discussion': 'team discussion',

	// Publishing & Export
	websites: 'publishing websites',
	'blogs-social': 'blogs and social media',
	documents: 'exporting documents',
	'share-links': 'sharing a note',
	slides: 'slides and presenting',

	// Workflow & Navigation
	'tabs-workspaces': 'tabs and workspaces',
	'open-notes': 'opening notes quickly',
	'long-notes': 'moving around in notes',
	'commands-shortcuts': 'commands and shortcuts',
	'quick-capture': 'quick capture',
	automation: 'automation',
	'view-modes': 'reading and locked modes',
	'phone-tablet': 'phones and tablets',

	// Search & Discovery
	'text-search': 'text search',
	'search-by-meaning': 'semantic search',
	'related-notes': 'finding related notes',
	rediscover: 'rediscovering old notes',
	definitions: 'definitions and look-ups',

	// Citations & References
	citing: 'citations',
	zotero: 'Zotero',
	papers: 'finding papers',
	scripture: 'scripture and prayer',
	'research-notes': 'research notes',

	// Developer Tools
	'manage-plugins': 'managing plugins',
	'build-plugins': 'plugin developers',
	terminal: 'using a terminal',
	'run-code': 'running code',
	'software-docs': 'software documentation',
	systems: 'servers and networks',

	// Security & Privacy
	'encryption-locks': 'encryption',
	'hide-private': 'hiding private details',
	'secrets-safety': 'secrets and safety checks',

	// Gaming & TTRPG
	'run-a-game': 'tabletop RPGs',
	'dice-tables': 'dice and random tables',
	worldbuilding: 'worldbuilding',
	'play-games': 'playing games',

	// Study & Flashcards
	flashcards: 'flashcards',
	anki: 'Anki',
	'quizzes-exams': 'quizzes and exams',
	'language-learning': 'language learning',
	courses: 'courses and classes',

	// Daily Notes & Journaling
	'daily-notes': 'daily notes',
	journals: 'journaling',
	'weekly-reviews': 'weekly reviews',
	'weather-moon': 'weather and moon phases',

	// Health, Money & Habits
	money: 'money and budgets',
	'health-fitness': 'health and fitness',
	habits: 'habit tracking',
	food: 'recipes and meals'
};
