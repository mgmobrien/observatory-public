<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const tools = [
		['Templates', ''],
		['Quick capture', ''],
		['Templater', '/plugins/templater-obsidian'],
		['QuickAdd', '/plugins/quickadd']
	];
	type State = 'yes' | 'part' | 'no';
	const jobs: { name: string; cells: [State, string][] }[] = [
		{
			name: 'Adds today’s date',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		},
		{
			name: 'Works out tomorrow',
			cells: [
				['no', 'No'],
				['no', 'No'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		},
		{
			name: 'Asks you for details',
			cells: [
				['no', 'No'],
				['part', 'One box'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		},
		{
			name: 'Fills notes by folder',
			cells: [
				['no', 'No'],
				['no', 'No'],
				['yes', 'Opt in'],
				['no', 'No']
			]
		},
		{
			name: 'Names and files a note',
			cells: [
				['part', 'By hand'],
				['yes', 'Yes'],
				['part', 'In code'],
				['yes', 'Yes']
			]
		},
		{
			name: 'Adds a line to a closed note',
			cells: [
				['no', 'No'],
				['yes', 'Yes'],
				['no', 'No'],
				['yes', 'Yes']
			]
		},
				{
			name: 'Works on a phone',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		},
		{
			name: 'Works on a computer',
			cells: [
				['yes', 'Yes'],
				['no', 'No'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		}
	];

	const options = ['Obsidian’s Templates', 'Quick capture', 'Templater', 'QuickAdd'];
	const rows = [
		[
			'What it is for',
			'Dropping set text into the note you have open',
			'Saving a thought from your phone',
			'Templates that work things out as they are filled in',
			'One command that asks, names, files or appends'
		],
		[
			'What can go in a template',
			'The title, date and time',
			'Your text, the date, time and location',
			'Dates, file details, prompts and JavaScript',
			'Dates, prompts, lists to pick from and JavaScript'
		],
		[
			'How a new note gets one',
			'You insert it, except for daily and unique notes, which can have their own',
			'Each capture location can have one',
			'You insert it or create from it, or a folder rule applies it if switched on',
			'You run a choice you made, or its “New note from template” command'
		],
		[
			'Can it run code?',
			'Its documented variables are only title, date and time',
			'Its documented placeholders only fill in values',
			'Yes, JavaScript, and system commands if switched on',
			'Yes, JavaScript'
		],
		[
			'On a phone',
			'Yes',
			'iPhone with iOS 26, or Android 8 or later',
			'Yes, but system commands do not work, and its docs and code disagree on whether your own scripts do',
			'Yes'
		],
		[
			'What you install',
			'Nothing, it is built in',
			'Nothing, it is in the mobile app',
			'A community plugin',
			'A community plugin'
		],
		[
			'Latest release',
			'Updated with Obsidian',
			'Updated with Obsidian',
			'November 2026',
			'December 2026'
		]
	];

	/** Versions per month, January 2025 to December 22, 2026, from our daily records. */
	const releases = [
		{
			name: 'Templater',
			id: 'templater-obsidian',
			months: [1, 2, 2, 0, 2, 2, 2, 3, 3, 2, 0, 2, 4, 0, 0, 5, 5, 4, 3, 1, 1, 1, 1, 0]
		},
		{
			name: 'QuickAdd',
			id: 'quickadd',
			months: [0, 1, 3, 0, 1, 5, 2, 4, 4, 2, 2, 5, 1, 1, 1, 0, 3, 2, 11, 4, 8, 6, 2, 6]
		}
	];

	const coreTemplate = `---
date: "{{date:YYYY-MM-DD}}"
---
# {{title}}

## Notes`;

	const templaterDaily = `<< [[<% tp.date.now("YYYY-MM-DD", -1, tp.file.title, "YYYY-MM-DD") %>]] | [[<% tp.date.now("YYYY-MM-DD", 1, tp.file.title, "YYYY-MM-DD") %>]] >>

# <% tp.file.title %>

Focus: <% await tp.system.prompt("What matters today?") %>`;

	const meetingName = '{{DATE:YYYY-MM-DD}} {{VALUE:topic}}';
	const meetingTemplate = `---
type: meeting
---
# {{TITLE}}

Topic: {{VALUE:topic}}
Follow up: {{DATE+7}}`;
	const captureLine = '- {{DATE:HH:mm}} {{VALUE}}';
	const valueToken = '{{VALUE:topic}}';
	const tagStart = '<%';
	const tagEnd = '%>';

	const help = 'https://obsidian.md/help';
	const tp = 'https://github.com/SilentVoid13/Templater';
	const tpDocs = `${tp}/blob/master/docs/src`;
	const qa = 'https://github.com/chhoumann/quickadd';
	const qaDocs = `${qa}/blob/master/docs/src/content/docs/docs`;
	const forum = 'https://forum.obsidian.md/t';
	const hn = 'https://news.ycombinator.com/item?id=';

	const link = {
		templates: `${help}/plugins/templates`,
		daily: `${help}/plugins/daily-notes`,
		unique: `${help}/plugins/unique-note`,
		capture: `${help}/quick-capture`,
		clipper: `${help}/web-clipper`,
		tpReadme: tp,
		tpSettings: `${tpDocs}/settings.md`,
		tpFunctions: `${tp}/blob/master/docs/documentation.toml`,
		tpUser: `${tpDocs}/user-functions/overview.md`,
		tpDefaults: `${tp}/blob/2.27.0/src/settings/LocalSettings.ts`,
		qaReadme: qa,
		qaTemplate: `${qaDocs}/Choices/TemplateChoice.md`,
		qaCapture: `${qaDocs}/Choices/CaptureChoice.md`,
		qaFormat: `${qaDocs}/FormatSyntax.md`,
		qaFromTemplater: `${qaDocs}/ComingFromTemplater.md`,
		qaPackages: `${qaDocs}/Choices/Packages.md`,
		borland: `${hn}47765111`,
		cawlin: `${forum}/new-to-obsidian-what-features-are-best-for-journaling/118940/4`,
		tinke: `${forum}/add-date-functions-yesterday-tomorrow-etc-to-the-template-plugin/4755/7`,
		elric: `${hn}38780686`,
		qaadika: `${hn}47644789`,
		shrike: `${hn}39042325`,
		fred: `${hn}50379612`,
		ismail: `${hn}47321841`,
		joseph: `${forum}/getting-rid-of-quickadd-with-templater/96161`,
		holroy: `${forum}/getting-rid-of-quickadd-with-templater/96161/2`,
		yurcee: `${forum}/getting-rid-of-quickadd-with-templater/96161/6`,
		insertAfter: `${forum}/problem-with-quickadd-and-templater-not-working-with-insert-after-selected/99865`,
		twice: `${forum}/quickadd-running-templater-code-twice/70565`,
		yaml: `${forum}/core-templates-date-inside-yaml-frontmatter-ignores-templates-date-format-and-falls-back-to-system-locale/111903`,
		koreanBug: `${forum}/ios-quick-capture-voice-note-fails-with-javascript-exception-occurred-when-the-destination-folder-has-a-korean-name/122847`,
		bookmarkBug: `${forum}/ios-quick-capture-suggests-dead-bookmarks/122760`
	};

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Templates', link.templates],
				['Daily notes', link.daily],
				['Unique note creator', link.unique],
				['Quick capture', link.capture],
				['Web Clipper', link.clipper]
			]
		},
		{
			name: 'Templater',
			links: [
				['README', link.tpReadme],
				['Settings', link.tpSettings],
				['Functions', link.tpFunctions],
				['User functions', link.tpUser],
				['Default settings in code', link.tpDefaults]
			]
		},
		{
			name: 'QuickAdd',
			links: [
				['README', link.qaReadme],
				['Template choices', link.qaTemplate],
				['Capture choices', link.qaCapture],
				['Format syntax', link.qaFormat],
				['Coming from Templater', link.qaFromTemplater],
				['Packages', link.qaPackages]
			]
		},
		{
			name: 'People who use them',
			links: [
				['al_borland on Hacker News, 2026', link.borland],
				['CawlinTeffid on the forum, 2026', link.cawlin],
				['TinkeBot on the forum, 2022', link.tinke],
				['elric on Hacker News, 2023', link.elric],
				['qaadika on Hacker News, 2026', link.qaadika],
				['theshrike79 on Hacker News, 2024', link.shrike],
				['FrameworkFred on Hacker News, 2026', link.fred],
				['ismailmaj on Hacker News, 2026', link.ismail],
				['Forum: replacing QuickAdd with Templater, 2025', link.joseph],
				['Forum: Templater needs an open editor, 2025', link.holroy],
				['Forum: staying with Templater, 2025', link.yurcee],
				['Forum: a combined capture stopped working, 2025', link.insertAfter],
				['Forum: prompted twice, 2023', link.twice],
				['Forum: template dates in properties, 2026', link.yaml],
				['Forum: Quick capture and a Korean folder name, 2026', link.koreanBug],
				['Forum: Quick capture and deleted bookmarks, 2026', link.bookmarkBug]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Templater releases and downloads', '/plugins/templater-obsidian'],
				['QuickAdd releases and downloads', '/plugins/quickadd']
			]
		}
	];
</script>

<GuideLayout slug="templates" {sources}>
	<svelte:fragment slot="lead"
		>Start with Obsidian’s own templates, which are enough if a new note only needs its title, the
		date and the same headings and properties each time. Add Templater when a template has to work
		something out, such as tomorrow’s date, or should fill new notes according to their folder. Use
		QuickAdd when you want one hotkey that asks a question and files the answer, although on a phone
		it is worth trying Obsidian’s own Quick capture first.</svelte:fragment
	>

	<figure>
		<div class="scroller">
			<table class="grid-table">
				<thead>
					<tr
						><td></td>{#each tools as [tool, href]}<th scope="col"
								>{#if href}<a {href}>{tool}</a>{:else}{tool}{/if}</th
							>{/each}</tr
					>
				</thead>
				<tbody>
					{#each jobs as { name, cells }}
						<tr>
							<th scope="row">{name}</th>
							{#each cells as [state, text]}
								<td><span class={state}>{text}</span></td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<figcaption class="small">
			What each one does by itself, from its documentation. “No” means we found no built-in way, and
			with scripts Templater and QuickAdd can be made to do more. We have not tested any of them.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Start with the built-in templates</h2>
			<p>
				Turn on the <a href={link.templates}>Templates core plugin</a>, point it at a folder, and
				insert a template into any note to get its text, its properties and the title, date and
				time. <a href={link.daily}>Daily notes</a> and the
				<a href={link.unique}>Unique note creator</a> can each apply a template by themselves, which may
				be all you need.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.borland}>al_borland</a> runs daily notes at work with the built-in template,
				adding only a calendar plugin, and
				<a href={link.cawlin}>a forum moderator</a> recommends the two core plugins for journaling.
				People may outgrow it when they need date arithmetic, and <a href={link.tinke}>one forum member</a> wrote in 2022 that yesterday’s and tomorrow’s dates
				were the only thing they used Templater for.
			</p>
		</div>
		<div>
			<h2>Add Templater when a template has to work things out</h2>
			<p>
				<a href="/plugins/templater-obsidian">Templater</a> fills in commands written between
				{tagStart} and {tagEnd}. It can
				<a href={link.tpFunctions}>offset dates, ask you questions</a>, run JavaScript and, if you
				switch it on,
				<a href={link.tpSettings}>apply a template to empty new files in a folder</a>. You write the
				commands yourself or have an AI assistant write them, and you should read them before you
				run them.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.qaadika}>qaadika</a> has used one template consistently to fence off
				AI-written text, and <a href={link.yurcee}>another forum member</a> mostly stuck with
				Templater after finding QuickAdd’s steps unintuitive. One catch is that inserting a
				Templater template
				<a href={link.holroy}>needs an open editor</a>, so it can fail on an empty tab.
			</p>
		</div>
		<div>
			<h2>Capture and file with QuickAdd</h2>
			<p>
				<a href="/plugins/quickadd">QuickAdd</a> turns a routine into a command you can give a
				hotkey. A <a href={link.qaTemplate}>Template choice</a> asks for what it needs, then names
				and files the new note, and a <a href={link.qaCapture}>Capture choice</a> adds a line to a note
				without opening it.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.shrike}>theshrike79</a> captures to an inbox note with it by double-tapping one key,
				<a href={link.fred}>FrameworkFred</a> starts work plans with its commands, and
				<a href={link.ismail}>ismailmaj</a> logs daily measures with its scripts. Not everyone keeps
				it, and one long-time user
				<a href={link.joseph}>replaced all their QuickAdd actions with Templater</a> to have one system
				to look after.
			</p>
		</div>
	</div>

	<h2>Capturing on a phone: try Quick capture first</h2>
	<p>
		Recent versions of Obsidian have <a href={link.capture}>Quick capture</a>, a widget that saves
		text or a voice note without waiting for your vault to load. It can make a new note in a folder
		or add to your daily note or another note, under a heading if you like, with a template of its
		own. It needs Obsidian 1.14 and iOS 26 on an iPhone, or Obsidian 1.16 and Android 8 on Android.
	</p>
	<Confidence level="Leaning this way" />
	<p class="small">
		This rests on Obsidian’s documentation alone, because the feature is new and we found no long
		accounts of using it. People have reported bugs, such as
		<a href={link.koreanBug}>voice notes failing to save into a folder with a Korean name</a> and
		<a href={link.bookmarkBug}>deleted bookmarks still being offered</a>, so check that your first
		few captures arrive.
	</p>

	<h2>Templater can run code, so know what you paste</h2>
	<p>
		Its README says that Templater
		<a href={link.tpReadme}>“allows you to execute arbitrary JavaScript code and system commands”</a
		>, and that you should only run what you understand, from sources you trust. System commands
		need the setting “Enable user system command functions”. The setting “Trigger Templater on new
		file creation” deserves the same care, because it
		<a href={link.tpSettings}>runs the commands it finds in new files</a>, including files you did
		not write, unless you limit it to your own rules. According to
		<a href={link.tpDefaults}>its code</a>, both are off until you turn them on, on each device.
	</p>
	<p>
		QuickAdd can run JavaScript too. Its <a href={link.qaPackages}>importable packages</a> can contain
		scripts with full access to your vault and the network, so read every script on the import screen, with “View contents” for files and “View code” for choices, before you accept.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s help on <a href={link.templates}>Templates</a>,
		<a href={link.daily}>Daily notes</a> and <a href={link.capture}>Quick capture</a>, Templater’s
		<a href={link.tpSettings}>settings</a>, <a href={link.tpFunctions}>functions</a> and
		<a href={link.tpUser}>user functions</a>, QuickAdd’s <a href={link.qaReadme}>README</a> and
		pages on <a href={link.qaFormat}>format syntax</a> and
		<a href={link.qaFromTemplater}>moving from Templater</a>, and our records of releases.
	</p>

	<h2>Using Templater and QuickAdd together</h2>
	<p>
		You can run both. A common split is that Templater does the work inside the template while
		QuickAdd decides when it runs, what the note is called and where it goes. QuickAdd’s
		documentation says it
		<a href={link.qaCapture}>already runs Templater in what it captures</a>, and that Templater
		syntax works in <a href={link.qaFormat}>files it pulls in as templates</a>.
		<a href={link.elric}>elric</a> described having about twenty templates set up this way in 2023.
	</p>
	<ul>
		<li>
			<strong>Let one of them ask each question.</strong> QuickAdd’s docs warn that if both prompt
			in one template, <a href={link.qaFromTemplater}>you answer twice</a>.
		</li>
		<li>
			<strong>Don’t run the template a second time.</strong> Adding Templater’s “Replace templates
			in the active file” as a step after a QuickAdd choice
			<a href={link.qaFromTemplater}>makes the code run twice</a>, QuickAdd’s docs say.
		</li>
		<li>
			<strong>Test after updates.</strong> People have reported a
			<a href={link.insertAfter}>combined capture that stopped filling in</a> when set to insert after a chosen line and
			<a href={link.twice}>a script that prompted twice</a> only when run through QuickAdd, in reports
			from 2025 and 2023.
		</li>
	</ul>
	<p>
		If you would rather have one plugin, QuickAdd publishes
		<a href={link.qaFromTemplater}>a map from Templater’s jobs to its own</a>. It cannot apply a template by itself when a note appears in a folder, though.
	</p>

	<h2>Both plugins are still being released</h2>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		Versions per month from our daily records, to December 22, 2026, both on the same scale. More releases do not mean better software. The current versions of both need Obsidian
		1.13 or later.
	</p>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Built-in templates</h3>
			<p>
				Turn on Templates under Settings, Core plugins, and set “Template folder location”. Save
				this as a note in that folder, editing it in Source mode so that the properties panel does
				not overwrite the variables:
			</p>
			<pre class="wrap">{coreTemplate}</pre>
			<p>
				Then run <code>Templates: Insert template</code> from the command palette. For daily notes, choose
				the file under Daily notes, “Template file location”.
			</p>
			<p class="small">
				Keep the quotes and the format on the date in properties. One person
				<a href={link.yaml}>got their system’s date style there</a> without the format.
			</p>
		</div>
		<div>
			<h3>Templater</h3>
			<p>
				Install and enable it, and set “Template folder location” to a folder for Templater templates. Save the text below as a note there. It suits daily notes named like 2026-12-24, because it links to the days on either side of the note’s own date:
			</p>
			<pre class="wrap">{templaterDaily}</pre>
			<p>
				Open a note named that way and run <code>Templater: Open insert template modal</code>. To
				have it fill in new notes by itself, turn on “Trigger Templater on new file creation”, set
				“Template matching mode” to “Folder templates” and add a rule for the folder. A rule only
				fills empty notes, so leave the Daily notes template field empty. Also turn on “Only trigger
				for files matching a template rule”, which
				<a href={link.tpSettings}>leaves commands in other new files alone</a>. Leave that off only if another plugin writes
				Templater commands into new notes and relies on them running.
			</p>
		</div>
		<div>
			<h3>QuickAdd</h3>
			<p>
				For a capture, choose New choice, then Capture, in QuickAdd’s settings. Set “Capture to” to
				<code>Inbox.md</code>, turn on “Create file if it doesn’t exist” and use this as the
				<a href={link.qaReadme}>capture format</a>:
			</p>
			<pre class="wrap">{captureLine}</pre>
			<p>
				For meeting notes, make a Template choice. Point “Template path” at a file with the text
				below, set “New note location” to “In a specific folder”, add a Meetings folder and set “File name” to
				<code>{meetingName}</code>.
			</p>
			<pre class="wrap">{meetingTemplate}</pre>
			<p>
				You are asked for the topic once, and <code>{valueToken}</code> puts the same answer in the name
				and the note. Click the lightning icon beside each choice to add it to the command palette, then
				give it a hotkey.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>For saving web pages,</strong> Obsidian’s free
			<a href={link.clipper}>Web Clipper</a> is a browser extension with templates of its own for particular
			sites.
		</li>
		<li>
			<strong>For timestamped note names,</strong> the core
			<a href={link.unique}>Unique note creator</a> makes a new note named by the time and can apply a
			template to it.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If the built-in templates learned date arithmetic or could be assigned to folders, fewer people
		would need Templater. We would be surer about Quick capture with accounts from people who have
		used it for some months, and it would replace more of QuickAdd if it came to computers.
	</p>
</GuideLayout>

<style lang="postcss">
	.scroller {
		overflow-x: auto;
		padding: clamp(10px, 2.5vw, 28px);
		border-radius: 14px;
		background: hsl(var(--muted));
	}
	.grid-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 4px;
		table-layout: fixed;
		font-size: 14px;
	}
	.grid-table thead td {
		width: 28%;
	}
	.grid-table th {
		text-align: left;
		font-weight: 600;
		vertical-align: middle;
	}
	.grid-table thead th {
		text-align: center;
		vertical-align: bottom;
	}
	.grid-table span {
		display: block;
		padding: 7px 4px;
		border-radius: 6px;
		text-align: center;
		line-height: 1.2;
	}
	.yes {
		@apply bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100;
	}
	.part {
		@apply bg-orange-200 text-orange-950 dark:bg-orange-900 dark:text-orange-100;
	}
	.no {
		border: 1px dashed hsl(var(--muted-foreground));
		color: hsl(var(--foreground) / 0.75);
	}
	@media (max-width: 600px) {
		.scroller {
			padding: 10px 6px;
		}
		.grid-table {
			border-spacing: 2px;
			font-size: 12px;
		}
		.grid-table thead td {
			width: 25%;
		}
		.grid-table span {
			padding: 7px 1px;
			font-size: 11px;
		}
		.grid-table thead th {
			font-size: 11px;
			letter-spacing: -0.03em;
		}
	}
</style>
