<script lang="ts">
	import { tipFor } from '$lib/downloads/pointing';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	type Need = {
		need: string;
		guide?: string;
		builtIn: string;
		/** When to add something, then the plugins as name and id */
		when: string;
		plugins: [string, string][];
	};
	const needs: Need[] = [
		{ need: 'Daily notes', guide: 'daily-notes', builtIn: 'Daily notes', when: 'One for a month to click on, the other for weekly notes', plugins: [['Calendar', 'calendar'], ['Journals', 'journals']] },
		{ need: 'To-dos', guide: 'task-management', builtIn: 'Checkboxes', when: 'For due dates and repeats, or planning on a calendar', plugins: [['Tasks', 'obsidian-tasks-plugin'], ['TaskNotes', 'tasknotes']] },
		{ need: 'Drawing', guide: 'drawing-and-canvas', builtIn: 'Canvas', when: 'To sketch or draw diagrams', plugins: [['Excalidraw', 'obsidian-excalidraw-plugin']] },
		{ need: 'Templates', guide: 'templates', builtIn: 'Templates', when: 'When a template has to work something out, or for capture by hotkey', plugins: [['Templater', 'templater-obsidian'], ['QuickAdd', 'quickadd']] },
		{ need: 'Lists and tables of notes', guide: 'dataview-datacore-or-bases', builtIn: 'Bases', when: 'For dashboards beyond Bases', plugins: [['Datacore', 'datacore']] },
		{ need: 'Kanban boards', guide: 'kanban', builtIn: 'Kanban view in Bases', when: 'For short cards you order by hand', plugins: [['Kanban', 'obsidian-kanban']] },
		{ need: 'Search', builtIn: 'Search and Quick switcher', when: 'If you want results ranked by relevance', plugins: [['Omnisearch', 'omnisearch']] },
		{ need: 'AI', guide: 'ai-plugins', builtIn: 'Nothing, but an agent can work on your folder', when: 'For AI inside Obsidian, or related notes', plugins: [['Copilot', 'copilot'], ['Smart Connections', 'smart-connections']] },
		{ need: 'Undo and backup', guide: 'back-up-and-undo', builtIn: 'File recovery, for recent changes', when: 'Before an AI agent or teammate edits much', plugins: [['Git', 'obsidian-git'], ['Local Backup', 'local-backup']] },
		{ need: 'Sync', guide: 'sync', builtIn: 'Obsidian Sync (paid)', when: 'Free routes mostly need no plugin', plugins: [] },
		{ need: 'PDF and Word', guide: 'export', builtIn: 'Export to PDF', when: 'For page numbers or an outline (a Word file takes Pandoc, a separate program)', plugins: [['Better Export PDF', 'better-export-pdf']] },
		{ need: 'Publishing', guide: 'publish-notes', builtIn: 'Obsidian Publish (paid)', when: 'To publish for free', plugins: [['Digital Garden', 'digitalgarden']] },
		{ need: 'Zotero papers', guide: 'zotero', builtIn: 'Nothing', when: 'To bring in references and highlights', plugins: [['ZotLit', 'zotlit']] },
		{ need: 'Flashcards', guide: 'flashcards', builtIn: 'Nothing', when: 'To review cards kept in your notes', plugins: [['Spaced Repetition', 'obsidian-spaced-repetition']] },
		{ need: 'Mind maps', guide: 'mind-maps', builtIn: 'Canvas, by hand', when: 'To see a note as a map', plugins: [['Mind Map', 'obsidian-mind-map']] },
		{ need: 'Books and theses', guide: 'long-writing', builtIn: 'Embeds, to join chapters', when: 'For a novel written scene by scene', plugins: [['Longform', 'longform']] },
		{ need: 'Locked notes', guide: 'lock-notes', builtIn: 'Nothing for single notes', when: 'After encrypting your disks', plugins: [['Meld Encrypt', 'meld-encrypt']] }
	];

	/** The 20 with the most reported downloads on December 24, 2026, and their latest release. */
	const top = [
		{ name: 'Excalidraw', id: 'obsidian-excalidraw-plugin', downloads: 9469500, latest: 'December 2026' },
		{ name: 'Templater', id: 'templater-obsidian', downloads: 6448709, latest: 'November 2026' },
		{ name: 'Dataview', id: 'dataview', downloads: 5560752, latest: 'April 2025', old: true },
		{ name: 'Tasks', id: 'obsidian-tasks-plugin', downloads: 4818724, latest: 'December 2026' },
		{ name: 'Copilot', id: 'copilot', downloads: 4809845, latest: 'December 2026' },
		{ name: 'Git', id: 'obsidian-git', downloads: 3663629, latest: 'December 2026' },
		{ name: 'Advanced Tables', id: 'table-editor-obsidian', downloads: 3478788, latest: 'May 2026' },
		{ name: 'Calendar', id: 'calendar', downloads: 3375179, latest: 'April 2021', old: true },
		{ name: 'Claudian', id: 'realclaudian', downloads: 3080732, latest: 'December 2026' },
		{ name: 'TaskNotes', id: 'tasknotes', downloads: 3075008, latest: 'December 2026' },
		{ name: 'Style Settings', id: 'obsidian-style-settings', downloads: 2946682, latest: 'August 2024', old: true },
		{ name: 'Kanban', id: 'obsidian-kanban', downloads: 2908884, latest: 'May 2024', old: true },
		{ name: 'QuickAdd', id: 'quickadd', downloads: 2487555, latest: 'December 2026' },
		{ name: 'Remotely Save', id: 'remotely-save', downloads: 2463123, latest: 'October 2024', old: true },
		{ name: 'Editing Toolbar', id: 'editing-toolbar', downloads: 2355242, latest: 'December 2026' },
		{ name: 'Iconize', id: 'obsidian-icon-folder', downloads: 2354581, latest: 'January 2025', old: true },
		{ name: 'Omnisearch', id: 'omnisearch', downloads: 2240461, latest: 'October 2026' },
		{ name: 'Importer', id: 'obsidian-importer', downloads: 2014334, latest: 'November 2026' },
		{ name: 'Minimal Theme Settings', id: 'obsidian-minimal-settings', downloads: 1941091, latest: 'July 2026' },
		{ name: 'Outliner', id: 'obsidian-outliner', downloads: 1594784, latest: 'December 2026' }
	];
	const most = top[0].downloads;
	const millions = (n: number) => `${(n / 1e6).toFixed(1)} million`;

	const help = 'https://github.com/obsidianmd/obsidian-help/blob/master/en';
	const forum = 'https://forum.obsidian.md/t';
	const first = `${forum}/what-would-your-list-of-essential-obsidian-plugins-for-new-users-be/74380`;
	const tip = `${forum}/new-to-obsidian-whats-one-small-tip-that-made-a-big-difference/116023`;
	const many = `${forum}/there-are-10-683-plugins-as-of-2026-11-21-feeling-sad-and-overwhelmed/118891`;

	const link = {
		survey: 'https://obsidian.md/2026/',
		core: `${help}/Plugins/Core%20plugins.md`,
		community: `${help}/Extending%20Obsidian/Community%20plugins.md`,
		security: `${help}/Extending%20Obsidian/Plugin%20security.md`,
		tables: `${help}/Editing%20and%20formatting/Advanced%20formatting%20syntax.md`,
		callouts: `${help}/Editing%20and%20formatting/Callouts.md`,
		recovery: `${help}/Plugins/File%20recovery.md`,
		list: 'https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json',
		v15: 'https://obsidian.md/changelog/2023-12-26-desktop-v1.5.3',
		v111: 'https://obsidian.md/changelog/2025-12-10-desktop-v1.11.0/',
		v116: 'https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/',
		kanbanNote: 'https://github.com/community-archive/obsidian-kanban/blob/main/MAINTAINERS.md',
		iconize: 'https://github.com/FlorianWoelki/obsidian-iconize/discussions/646',
		omni: 'https://github.com/scambier/obsidian-omnisearch',
		importer: `${help}/Import%20notes/Importer.md`,
		none: `${first}/2`,
		agree: `${first}/3`,
		stripped: `${first}/4`,
		holroy: `${first}/6`,
		wall: `${tip}/5`,
		learn: `${tip}/3`,
		critical: `${many}/5`,
		emperor: `${forum}/plugin-recommendations/88771/2`
	};

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Survey of 2026', link.survey],
				['Core plugins', link.core],
				['Community plugins', link.community],
				['Plugin security', link.security],
				['Tables', link.tables],
				['Callouts', link.callouts],
				['File recovery', link.recovery],
				['Importer', link.importer],
				['The list of community plugins', link.list],
				['Version 1.5.3: the table editor', link.v15],
				['Version 1.11: pasting links', link.v111],
				['Version 1.16: renaming tags', link.v116]
			]
		},
		{
			name: 'Developers',
			links: [
				['Kanban: note from its author', link.kanbanNote],
				['Iconize: end of maintenance', link.iconize],
				['Omnisearch README', link.omni]
			]
		},
		{
			name: 'People on the forum',
			links: [
				['ariehen: start with none, 2024', link.none],
				['CawlinTeffid agrees, 2024', link.agree],
				['dcw96161: stripping back, 2024', link.stripped],
				['holroy: what they installed early, 2024', link.holroy],
				['oldsagemonkey: learn Obsidian first, 2026', link.learn],
				['chriswadams: search when you hit a wall, 2026', link.wall],
				['luckman212: eight plugins they need, 2026', link.critical],
				['blue_emperor: advice to a new user, 2024', link.emperor]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Calendar releases and downloads', '/plugins/calendar'],
				['Dataview releases and downloads', '/plugins/dataview'],
				['Excalidraw releases and downloads', '/plugins/obsidian-excalidraw-plugin'],
				['Tasks releases and downloads', '/plugins/obsidian-tasks-plugin']
			]
		}
	];
</script>

<GuideLayout slug="first-plugins" {sources}>
	<svelte:fragment slot="lead"
		>You need no plugins to start. The best Obsidian plugins are the ones that fix a problem you have
		already run into, so learn what is built in first, then add one at a time. Find your problem
		below to see which one we would pick.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span class="green">Comes with Obsidian</span>
			<span class="orange">A community plugin you add</span>
		</p>
		<div class="map">
			{#each needs as { need, guide, builtIn, when, plugins }}
				<div class="row">
					<p class="need">
						{#if guide}<a href="/guides/{guide}">{need}</a>{:else}{need}{/if}
					</p>
					<p class={builtIn.startsWith('Nothing') ? 'plain' : 'green'}>{builtIn}</p>
					<p class={plugins.length ? 'orange' : 'plain'}>
						<span>{when}{plugins.length ? ':' : ''}</span>
						{#each plugins as [name, id], i}{i ? ', ' : ' '}<a href="/plugins/{id}">{name}</a>{/each}
					</p>
				</div>
			{/each}
		</div>
		<figcaption class="small">
			Each linked need opens our guide to it, with the reasons, the other choices and what can go
			wrong. We have not tested most of these plugins.
		</figcaption>
	</figure>

	<div class="pair picks">
		<div>
			<h2>Start with none</h2>
			<p>
				Obsidian already has <a href={link.core}>search, backlinks, templates, daily notes, Canvas,
				Bases and more</a>, although some are switched off until you turn them on under Settings, Core
				plugins. Community plugins are off until you allow them, and for good reason, because a plugin
				<a href={link.security}>can read the files on your computer and connect to the internet</a>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				On the forum, <a href={link.none}>ariehen suggests none to start with</a>, with a possible exception or two, and
				<a href={link.agree}>CawlinTeffid agrees</a>. <a href={link.learn}>oldsagemonkey</a> advises
				learning how Obsidian works first, and <a href={link.stripped}>dcw96161</a> installed what
				videos recommended and then had to strip back to tell what was doing what. Others add plugins
				sooner: <a href={link.holroy}>holroy</a>, who has a programming background, soon installed
				<a href="/plugins/dataview">Dataview</a> and
				<a href="/plugins/templater-obsidian">Templater</a>.
			</p>
		</div>
		<div>
			<h2>Then add one, when you hit a wall</h2>
			<p>
				If you want names to expect, the three walls we would guess come first are a month to click
				on (<a href="/plugins/calendar">Calendar</a>), to-dos with due dates
				(<a href="/plugins/obsidian-tasks-plugin">Tasks</a>) and drawing
				(<a href="/plugins/obsidian-excalidraw-plugin">Excalidraw</a>). Install one only when that
				is your problem, and use it for a week before the next.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.wall}>chriswadams</a> suggests searching the plugin list only when you catch
				yourself wishing Obsidian did something, and <a href={link.emperor}>blue_emperor</a> points new
				users to Calendar and Tasks. The order of the three is our own judgment.
			</p>
		</div>
	</div>

	<h2>How many plugins do other people use?</h2>
	<p>
		Most often 6 to 15, according to <a href={link.survey}>Obsidian’s survey of October 2026</a>, and 1 to 5
		is the next most common answer. About one in ten uses more than 30, and 228 people use none. The 3,785
		people who took part mostly found the survey through Obsidian’s website and community, which makes them keener than most, so a typical number may
		well be lower.
	</p>

	<h2>Popular plugins you may be able to skip</h2>
	<p>
		Older lists and videos can name plugins whose job Obsidian has since taken on, or whose developer
		has stopped. Check this table before you follow one.
	</p>
	<table class="skip">
		<thead>
			<tr><th scope="col">Plugin</th><th scope="col">What changed</th><th scope="col">What we would do</th></tr>
		</thead>
		<tbody>
			<tr>
				<th scope="row"><a href="/plugins/url-into-selection">Paste URL into selection</a></th>
				<td>Since version 1.11, <a href={link.v111}>pasting a web address over selected text makes a link</a></td>
				<td>Skip it, unless you use its command for pasting text onto a selected address</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/table-editor-obsidian">Advanced Tables</a></th>
				<td>Obsidian has had <a href={link.v15}>a table editor since 1.5</a>, where you can <a href={link.tables}>add, move and sort rows and columns</a></td>
				<td>Try the built-in one first. Add this for formulas or its keyboard handling; <a href={link.critical}>one long-time user</a> still counts it among eight plugins they need</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/obsidian-admonition">Admonition</a></th>
				<td>Obsidian has its own <a href={link.callouts}>callout boxes</a></td>
				<td>Use callouts in new notes, and keep it if your notes have <code>```ad-</code> blocks or you use its custom types</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/tag-wrangler">Tag Wrangler</a></th>
				<td>Since version 1.16, released to everyone on December 22, 2026, you can <a href={link.v116}>rename and move tags</a> in the Tags view</td>
				<td>Update Obsidian and skip it, unless you use its tag pages</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/dataview">Dataview</a></th>
				<td>Bases is built in, and Dataview has had no release since April 2025</td>
				<td><a href="/guides/dataview-datacore-or-bases">Start with Bases</a>, and keep Dataview for queries you already rely on</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/obsidian-kanban">Kanban</a></th>
				<td>Bases now has a Kanban view, and the plugin’s author <a href={link.kanbanNote}>can no longer maintain it</a></td>
				<td><a href="/guides/kanban">Use the built-in view</a> unless you want short cards ordered by hand</td>
			</tr>
			<tr>
				<th scope="row"><a href="/plugins/obsidian-icon-folder">Iconize</a></th>
				<td>Its developer <a href={link.iconize}>ended maintenance in March 2025</a></td>
				<td>Don’t start on it. A commenter there suggested <a href="/plugins/iconic">Iconic</a> in 2025, and another replied that it lacked outside icon packs</td>
			</tr>
		</tbody>
	</table>
	<p class="small mt-3">
		Old does not always mean broken. <a href="/plugins/calendar">Calendar</a>,
		<a href="/plugins/obsidian-mind-map">Mind Map</a> and
		<a href="/plugins/obsidian-style-settings">Style Settings</a> have gone more than a year without a
		release, and we still suggest them for small jobs, although a fault in any of them may never be
		fixed.
	</p>

	<h2>6 of the 20 most downloaded have had no release in a year</h2>
	<p>
		A high download count tells you a plugin has been popular, but not that someone still looks after
		it. Of the 20 plugins with the most reported downloads, 14 had a release in 2026 and six had none
		for more than a year.
	</p>
	<p class="key">
		<span class="fresh">Released in 2026</span>
		<span class="stale">No release for over a year</span>
	</p>
	<div class="bars">
		{#each top as { name, id, downloads, latest, old }}
			<a
				class="bar"
				href="/plugins/{id}"
				data-mark
				use:tipFor={{
					value: `${millions(downloads)} reported downloads`,
					note: `${name}, latest release ${latest}`
				}}
			>
				<span class="name">{name}</span>
				<span class="track"
					><i class={old ? 'stale' : 'fresh'} style="width: {(downloads / most) * 100}%"></i></span
				>
				<span class="date">{latest}</span>
			</a>
		{/each}
	</div>
	<p class="small mt-3">
		All-time reported downloads on December 24, 2026, with the month of each latest release. The
		counts include updates and automated requests, so they are not people, and a plugin that releases
		often collects more of them. A recent release does not show that a plugin works well. Before you
		install anything, open its page here or in Obsidian and look at when it last changed.
	</p>

	<h2>How to add your first plugin</h2>
	<ol>
		<li>
			Copy your vault folder somewhere outside it.
			<a href={link.recovery}>File recovery</a> restores recent notes and canvases, but it is not a
			full backup.
		</li>
		<li>
			Open Settings, then Community plugins, and select
			<a href={link.community}>Turn on community plugins</a>.
		</li>
		<li>Select Browse, find the plugin by name and check who made it.</li>
		<li>Select Install, then Enable, and try it on a test note.</li>
		<li>
			Now and then, open Settings, Community plugins, select “Check for updates” and then “Update all”,
			because
			<a href={link.community}>plugins don’t update by themselves</a>.
		</li>
	</ol>
	<p>
		If it isn’t for you, uninstall it with the trash icon beside it under Installed plugins. Your notes
		stay, but anything only the plugin could draw, such as a query block, shows as plain code or text,
		so try a new plugin on a few notes before you build your vault around it.
	</p>
	<p>
		If you already have a pile of plugins, an AI assistant that can read your vault folder, including
		the hidden <code>.obsidian</code> folder, can help you thin it. You could paste this:
	</p>
	<pre
		class="wrap">Read .obsidian/community-plugins.json in my vault. For each plugin listed, tell me what it does, when it last had a release, whether Obsidian now does the same thing built in, and which of my notes would look different without it. Do not change or delete anything.</pre>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>Moving from another app?</strong> <a href="/plugins/obsidian-importer">Importer</a> is
			<a href={link.importer}>made by the Obsidian team</a>.
		</li>
		<li>
			<strong>Using a community theme?</strong> It may ask for
			<a href="/plugins/obsidian-style-settings">Style Settings</a> to change its options, and
			<a href={link.none}>ariehen</a> named it as a possible exception to starting with none.
		</li>
		<li>
			<strong>Search missing things?</strong> <a href="/plugins/omnisearch">Omnisearch</a>
			<a href={link.omni}>puts up with typos, according to its README</a>, and can search PDFs and
			images if you also add Text Extractor.
		</li>
		<li>
			<strong>Working with other people, or running a game?</strong> See our guides to
			<a href="/guides/working-together">working together</a> and
			<a href="/guides/tabletop-games">tabletop campaigns</a>.
		</li>
		<li>
			<strong>Something else?</strong> Obsidian’s list held
			<a href={link.list}>about 12,100 community plugins</a> on December 25, 2026, so search it by the
			job you want done.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		A built-in calendar view would make Calendar unnecessary for many people. A release from Calendar or
		Kanban would make us less wary of them, while an Obsidian update that broke either one would
		end our suggestion of it.
	</p>
</GuideLayout>

<style lang="postcss">
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 8px 14px;
		margin-bottom: 10px;
		font-size: 13px;
	}
	.key span {
		padding: 3px 9px;
		border-radius: 6px;
	}
	.map {
		padding: clamp(10px, 2.5vw, 24px);
		border-radius: 14px;
		@apply bg-zinc-100 dark:bg-zinc-900;
	}
	.row {
		display: grid;
		grid-template-columns: 170px minmax(0, 1fr) minmax(0, 2.2fr);
		gap: 6px;
		margin-bottom: 6px;
		font-size: 14px;
		line-height: 1.3;
	}
	.row p {
		max-width: none;
		margin: 0;
		padding: 7px 10px;
		border-radius: 6px;
	}
	.row .need {
		padding-left: 0;
		font-weight: 600;
	}
	.row .plain {
		border: 1px dashed hsl(var(--muted-foreground));
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
	}
	.skip {
		width: 100%;
		border-collapse: collapse;
		table-layout: fixed;
		font-size: 15px;
	}
	.skip th,
	.skip td {
		padding: 10px 14px 10px 0;
		border-bottom: 1px solid hsl(var(--border));
		text-align: left;
		vertical-align: top;
		font-weight: 400;
	}
	.skip thead th,
	.skip tbody th {
		font-weight: 600;
	}
	.skip thead th:first-child {
		width: 24%;
	}
	.key .fresh,
	.bar .fresh {
		@apply bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950;
	}
	.key .stale,
	.bar .stale {
		@apply bg-orange-600 text-white dark:bg-orange-400 dark:text-orange-950;
	}
	.bar {
		display: grid;
		grid-template-columns: 170px minmax(0, 1fr) 110px;
		align-items: center;
		gap: 12px;
		padding: 3px 0;
		font-size: 14px;
	}
	.bars .bar {
		color: inherit;
		text-decoration: none;
	}
	.bar:hover .name {
		text-decoration: underline;
	}
	.bar:hover .track {
		background: hsl(var(--muted));
	}
	.track i {
		display: block;
		height: 13px;
		border-radius: 0 3px 3px 0;
	}
	.date {
		color: hsl(var(--muted-foreground));
		white-space: nowrap;
		font-size: 13px;
	}
	ol {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
	@media (max-width: 860px) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 600px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
			margin-bottom: 16px;
		}
		.row .need {
			padding-bottom: 0;
		}
		.bar {
			grid-template-columns: 118px minmax(0, 1fr) 90px;
			gap: 8px;
			font-size: 12px;
		}
		.date {
			font-size: 11px;
		}
		.skip,
		.skip tbody,
		.skip tr,
		.skip th,
		.skip td {
			display: block;
		}
		.skip thead {
			display: none;
		}
		.skip tr {
			padding: 10px 0;
			border-bottom: 1px solid hsl(var(--border));
		}
		.skip th,
		.skip td {
			padding: 1px 0;
			border: 0;
		}
	}
</style>
