<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const help = 'https://github.com/obsidianmd/obsidian-help/blob/HEAD/en';

	const threads = {
		research: `${forum}/research-phd-academics/1446`,
		struggles: `${forum}/a-phd-student-facing-difficulties-with-his-6-months-zk/105172`,
		thesis: `${forum}/start-using-obsidian-for-masters-thesis-when-you-already-have-a-rough-outline-in-mind/24228`
	};

	const link = {
		verma: `${forum}/obsidian-gems-of-the-year-2021-nomination-achievements/28228/6`,
		jandrews: `${threads.thesis}/3`,
		bepl: `${forum}/track-file-changes-get-a-list-of-file-edit-dates/57475`,
		atiz: `${threads.research}/90`,
		arthur: `${threads.struggles}/3`,
		damien: `${threads.research}/89`,
		damienNote: `${threads.research}/56`,
		damienWord: `${threads.research}/84`,
		kevin: `${forum}/philosophical-question-on-best-practices-for-historic-biographical-atomic-notes/89881/6`,
		bgt: `${forum}/note-taking-ideas-for-academics-eg-political-science/106915/2`,
		ego: `${threads.research}/55`,
		sharul: `${threads.research}/72`,
		jop: `${threads.struggles}/5`,
		tribo: `${threads.struggles}/10`,
		andresni: `${forum}/is-obsidian-a-good-solution-for-me/12431/2`,
		cad: `${forum}/is-the-zettelkasten-method-useful-in-technical-disciplines/44134/2`,
		drosophila: `${forum}/laboratory-notebook-integrated-task-management-system-for-bench-scientists/45338`,
		eln: `${forum}/obsidian-electronic-lab-notebook-vault-released/86577/14`,
		elnReply: `${forum}/obsidian-electronic-lab-notebook-vault-released/86577/20`,
		elnBeta: `${forum}/laboratory-notebook-integrated-task-management-system-for-bench-scientists/45338/9`,
		drosophilaLater: `${forum}/laboratory-notebook-integrated-task-management-system-for-bench-scientists/45338/8`,
		heino: `${forum}/obsidian-electronic-lab-notebook-vault-released/86577/19`,
		felix: `${forum}/quick-question-to-the-academics-in-here/27908/3`,
		bases: `${help}/Bases/Introduction%20to%20Bases.md`,
		templates: `${help}/Plugins/Templates.md`,
		security: `${help}/Extending%20Obsidian/Plugin%20security.md`,
		shared: `${help}/Obsidian%20Sync/Collaborate%20on%20a%20shared%20vault.md`,
		pdfplus: 'https://github.com/RyotaUshio/obsidian-pdf-plus#readme',
		pdfplusPage: 'https://community.obsidian.md/plugins/pdf-plus',
		annotator: 'https://github.com/elias-sundqvist/obsidian-annotator#readme',
		zotlit:
			'https://github.com/aidenlx/zotlit/blob/HEAD/apps/docs/content/docs/how-to/keep-notes-updated.mdx',
		zi: 'https://github.com/community-archive/obsidian-zotero-integration/blob/HEAD/docs/Templating.md'
	};

	const options = ['A note per paper', 'A note per question', 'A note per idea'];
	const rows = [
		[
			'What goes in it',
			'What one source claims, how it knows, and what you make of it',
			'Where you stand, and the papers on each side',
			'One claim in your own words'
		],
		[
			'When you write it',
			'When you read something you may cite',
			'When a second paper bears on the same thing',
			'As you read, then again when you link it'
		],
		[
			'What it costs',
			'Some writing for every paper',
			'Rewriting it as you change your mind',
			'Much more time, and many links to keep meaningful'
		],
		[
			'At chapter time',
			'You can find what each source said',
			'Much of a section’s argument is already there',
			'Pieces to arrange, if you kept them up'
		],
		['Our advice', 'Start here', 'Add as you go', 'Only if you enjoy it and it pays']
	];

	// Versions that were new when they appeared, per month from January 2024
	const releases = [
		{
			name: 'PDF++',
			id: 'pdf-plus',
			months: [
				0, 11, 58, 13, 4, 8, 0, 1, 2, 2, 0, 7, 4, 3, 1, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 0, 0, 0
			]
		},
		{
			name: 'Annotator',
			id: 'obsidian-annotator',
			months: [
				1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 9, 2
			]
		},
		{
			name: 'ZotLit',
			id: 'zotlit',
			months: [
				0, 0, 1, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0,
				0, 4, 3, 1, 4, 0
			]
		},
		{
			name: 'Zotero Integration',
			id: 'obsidian-zotero-desktop-connector',
			months: [
				5, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 0, 0
			]
		}
	];

	const paper = `---
status: to read
topics: []
finding:
---

## What they claim

## How they know

## What I make of it
`;

	const literature = `## Papers by status

\`\`\`base
filters:
  and:
    - file.inFolder("Papers")
views:
  - type: table
    name: To read
    filters:
      and:
        - status == "to read"
    order:
      - file.name
      - topics
  - type: table
    name: By status
    groupBy:
      property: status
      direction: ASC
    order:
      - file.name
      - topics
      - finding
\`\`\``;

	const question = `## Where I stand

## Papers

\`\`\`base
filters:
  and:
    - file.inFolder("Papers")
    - file.hasLink(this.file)
views:
  - type: table
    name: Papers on this question
    order:
      - file.name
      - status
      - finding
\`\`\``;

	const meeting = `---
date: {{date}}
---

## Since last time

## Decided

## To do
- [ ] 
`;

	const todos = `## Unfinished tasks

\`\`\`query
path:Meetings/ task-todo:/\\] +\\S/
\`\`\``;

	const log = `---
date: {{date}}
project:
---

## Aim

## What I did

## What happened

## Where the data is
`;

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian and plugin developers',
			links: [
				['Bases', link.bases],
				['Templates', link.templates],
				['Plugin security', link.security],
				['Shared vaults in Sync', link.shared],
				['PDF++ instructions', link.pdfplus],
				['PDF++ plugin page', link.pdfplusPage],
				['Annotator instructions', link.annotator],
				['ZotLit: keeping notes up to date', link.zotlit],
				['Zotero Integration: templates', link.zi]
			]
		},
		{
			name: 'How researchers work',
			links: [
				['verma, after finishing a PhD, December 2021', link.verma],
				['JAndrews2 on reading notes, September 2021', link.jandrews],
				['bepl on a dissertation, April 2023', link.bepl],
				['atiz on reading notes, July 2021', link.atiz],
				['arthurocrome, September 2025', link.arthur],
				['Dpthomas87 on one note per source, October 2020', link.damienNote],
				['Dpthomas87 on summaries and finishing in Word, July 2021', link.damienWord],
				['Dpthomas87 on dropping atomic notes, July 2021', link.damien],
				['KevinRussell on history, November 2024', link.kevin],
				['BGT on a historian’s system, October 2025', link.bgt],
				['CAD_O on a lab notebook, September 2022', link.cad],
				['drosophila’s lab notebook, October 2022', link.drosophila],
				['drosophila on inventory, May 2025', link.drosophilaLater],
				['fcskit on a lab notebook vault, November 2024', link.eln],
				['heinohv on the same vault, August 2025', link.heino],
				['fcskit’s reply on the lag, August 2025', link.elnReply],
				['fcskit on a beta plugin version, February 2026', link.elnBeta],
				['felixchenier, November 2021', link.felix],
				['TriboKiv, October 2025', link.tribo]
			]
		},
		{
			name: 'People who found note-taking heavy',
			links: [
				['EgoLTR, October 2020', link.ego],
				['sharulhafiz, April 2021', link.sharul],
				['jop, September 2025', link.jop],
				['andresni, February 2021', link.andresni]
			]
		},
		{
			name: 'Our own data',
			links: [
				['PDF++ releases and downloads', '/plugins/pdf-plus'],
				['Annotator releases and downloads', '/plugins/obsidian-annotator'],
				['ZotLit releases and downloads', '/plugins/zotlit'],
				['Zotero Integration releases and downloads', '/plugins/obsidian-zotero-desktop-connector']
			]
		}
	];
</script>

<GuideLayout slug="research" {sources}>
	<svelte:fragment slot="lead"
		>Start with one note for each paper you may cite, a list of those notes made with Obsidian’s
		own Bases, and a note for a question once a second paper bears on it. Leave your PDFs and
		references in Zotero, and leave shared data and co-written manuscripts outside the vault. None of
		the basic setup needs a community plugin.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span><i class="green"></i>Plain text in your vault</span>
			<span><i class="orange"></i>Kept somewhere else</span>
		</p>
		<div class="picture flow">
			<div class="panel">
				<p class="heading">About one paper</p>
				<div class="green">A paper note: status, topics, finding, your view</div>
				<div class="orange">The PDF, highlights and reference, in Zotero</div>
			</div>
			<div class="panel">
				<p class="heading">About two or more</p>
				<div class="green">A question note: where you stand, with a table of its papers</div>
			</div>
			<div class="panel">
				<p class="heading">About your own work</p>
				<div class="green">Dated log entries and supervision notes</div>
			</div>
			<div class="panel">
				<p class="heading">Other people write in it</p>
				<div class="orange">Shared data, and the manuscript once others edit it</div>
			</div>
		</div>
	</figure>

	<div class="three picks">
		<div>
			<h2>One note per paper</h2>
			<p>
				Give each note a <code>status</code>, its <code>topics</code> and a one-line
				<code>finding</code>. Obsidian’s <a href={link.bases}>Bases</a> turns those properties into a
				list you can filter and edit, so there is no index to keep up by hand.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Researchers in different fields describe keeping a note for each source:
				<a href={link.verma}>verma</a>, <a href={link.jandrews}>JAndrews2</a>,
				<a href={link.bepl}>bepl</a>, <a href={link.atiz}>atiz</a>,
				<a href={link.arthur}>arthurocrome</a> and <a href={link.damienNote}>Dpthomas87</a>. The most
				striking account is verma’s, who finished a PhD in materials science and wrote that being
				able to search literature notes made it possible to answer a journal’s reviewers in under a
				month. That was about seven months after verma started using Obsidian, and verma also wrote idea
				notes. None of them describes using Bases for it, so the list and its properties are our
				suggestion, and the confidence mark is for the note itself. We found nobody looking back over
				a whole PhD. Not everyone finds it easy, since <a href={link.jop}>jop</a>, late in a PhD,
				keeps a note for each article too and found that reading slowed down and that it was hard to
				find where an idea had come up before.
			</p>
		</div>
		<div>
			<h2>A question note when papers meet</h2>
			<p>
				When a second paper agrees or disagrees with a first, make a note named for the question and
				link both papers to it. Write there, in your own words, what you now think. This is the part
				a chapter is made from.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.bepl}>bepl</a> gathered what different authors said into topic notes, and <a href={link.jandrews}>JAndrews2</a>, sketching a workflow they called very preliminary,
				would give a thought its own note only when it deserves more than a sentence or two. The “second paper” rule is our own way of drawing that line. People
				differ here: <a href={link.bgt}>BGT</a>, a historian, builds larger notes out of many small
				ones, while <a href={link.damien}>Dpthomas87</a> dropped idea notes in favour of tags and search,
				gathers quotations into one note only when ready to write, and said that no longer writing
				index descriptions saved a lot of time.
			</p>
		</div>
		<div>
			<h2>Highlight in Zotero, think in Obsidian</h2>
			<p>
				Obsidian opens PDFs, but in our test of version 1.16.2 its viewer offered to copy a
				quotation or a link to it and saved no highlight. Zotero stays your library and the place you
				mark up, and our <a href="/guides/zotero">guide to connecting Zotero</a> covers bringing
				highlights into notes.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.tribo}>TriboKiv</a> links idea notes to a Zotero note and opens the PDF there.
				<a href="/plugins/pdf-plus">PDF++</a> does highlight inside Obsidian, but its developer
				<a href={link.pdfplus}>warns that it may well break when Obsidian is updated</a>, and it has
				had <a href={link.pdfplusPage}>no release since August 2025</a>.
				<a href="/plugins/obsidian-annotator">Annotator</a>
				<a href={link.annotator}>keeps annotations as Markdown</a>, but its reader was rebuilt in November
				2026, so the new one is less proven.
			</p>
		</div>
	</div>

	<h2>Three kinds of reading note</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		This is our judgement from the accounts above. History is one field where small notes can lose
		what matters, because <a href={link.kevin}>as KevinRussell puts it</a>, what you need to remember
		is which scholar claimed a thing, and why you might doubt them.
	</p>

	<h2>What to leave out at first</h2>
	<p>
		The common failure in these accounts is spending the reading time on the notes.
		<a href={link.ego}>EgoLTR</a>, three days into a new method, was taking more than two days over
		about 50 notes from one article, where a short summary used to take 15 minutes, and wondered
		whether it would get faster. <a href={link.sharul}>sharulhafiz</a> had been writing up thoughts for almost two years, not necessarily all of that time in Obsidian, and had not used any of them. <a href={link.andresni}>andresni</a>, a neuroscience PhD student who didn’t say they had tried it
		in Obsidian, said note-taking was far more than they had time for, and that their own articles
		and talks served as notes. <a href={link.damienWord}>Dpthomas87</a> stopped writing summaries in
		their own words while reading, and writes them only for points they know they will use.
	</p>
	<p>
		So skip tag schemes, dashboards, a folder tree and the graph until you miss something. Do not
		write notes on a paper that serves no purpose you can name, and import highlights only if you
		will reread them. We found no account from anyone who gave up Obsidian partway through a PhD, and
		people who quit rarely post on its forum, so treat the favourable accounts with that in mind.
	</p>

	<h2>Lab and fieldwork logs, and supervisor meetings</h2>
	<p>
		We suggest beginning with a dated note for each session or experiment, saying what you did and
		where the data is. <a href={link.cad}>CAD_O</a> jots down what happens during experiments so
		that it forms a timeline. <a href={link.drosophila}>drosophila</a> keeps a note per experiment
		with its status, and <a href={link.drosophilaLater}>later said that a spreadsheet handled inventory
			better</a>. Be wary of
		downloading an elaborate notebook vault: one that
		<a href={link.eln}>relies on Dataview</a> drew a report of
		<a href={link.heino}>typing that lagged by several words</a>. Its developer
		<a href={link.elnReply}>thought Dataview’s JavaScript was the likely cause</a>, and has since
		<a href={link.elnBeta}>released a beta plugin version</a> that was not yet ready for everyday
		use. If your lab or funder requires
		signed or tamper-proof records, use the system they name.
	</p>
	<p>
		We found almost nothing from researchers about supervisor meetings, so this is only our
		suggestion: keep one note per meeting with what was decided and what you will do, and let one
		search collect the unfinished tasks. For daily entries, see the
		<a href="/guides/daily-notes">daily notes guide</a>.
	</p>

	<h2>Set it up</h2>
	<h3>If Zotero writes your paper notes</h3>
	<p>
		Check what an update keeps. ZotLit <a href={link.zotlit}>keeps properties you added</a>, and you
		can insert the Paper template at the end of one of its notes and move that note into
		<code>Papers</code>, but its overwrite command replaces the body. Zotero Integration
		<a href={link.zi}>replaces the whole file on each import</a>, including these three properties,
		so don’t insert the template into its notes or let it import over one you wrote. Keep its imports
		in a folder of their own, as the <a href="/guides/zotero">Zotero guide</a> sets up, and keep your
		status, topics, finding and view in a second note in <code>Papers</code>. That guide also shows how
		to protect text inside an imported note.
	</p>
	<h3>Paper notes and the list</h3>
	<ol>
		<li>
			Make folders called <code>Papers</code>, <code>Questions</code> and <code>Templates</code>, plus
			<code>Meetings</code> and <code>Log</code> if you want them.
		</li>
		<li>
			Open Settings, then <a href={link.templates}>Templates</a> under Core plugins, and set
			“Template folder location” to <code>Templates</code>.
		</li>
		<li>Make a note called <code>Paper</code> in <code>Templates</code> and paste this in.</li>
	</ol>
	<CopyBlock text={paper} name="the paper template" />
	<ol start="4">
		<li>
			For each new paper, make a note in <code>Papers</code> and run
			<code>Templates: Insert template</code> from the command palette and choose
			<strong>Paper</strong>, once. Running it again on a
			note sets <code>status</code> back to “to read”. If Zotero writes your paper notes, read “If
			Zotero writes your paper notes” above before you do this.
		</li>
		<li>
			Make a note called <code>Literature</code>, paste this in and press Enter to see the table. Use
			the menu above it to switch between the two views.
		</li>
	</ol>
	<CopyBlock text={literature} name="the literature list" />
	<ol start="6">
		<li>
			For a question, make a note in <code>Questions</code> named after it and paste this in. Then,
			in each relevant paper’s <code>topics</code> property, type <code>[[</code> and pick the
			question. The table fills itself.
		</li>
	</ol>
	<CopyBlock text={question} name="the question note" />
	<h3>Meetings and logs</h3>
	<p>
		Save this as <code>Meeting</code> in <code>Templates</code> and insert it into a new note in
		<code>Meetings</code> each time.
	</p>
	<CopyBlock text={meeting} name="the meeting template" />
	<p>Paste this into a note called <code>Supervision</code> to see every unfinished task.</p>
	<CopyBlock text={todos} name="the unfinished tasks search" />
	<p>For a log, save this as <code>Log</code> in <code>Templates</code> and insert it into a new note in
		<code>Log</code> each time.</p>
	<CopyBlock text={log} name="the log template" />

	<h2>From notes to a chapter</h2>
	<p>
		Start an outline note with the claims the chapter has to make as headings, and link the question
		notes under each. Where a heading has nothing under it, you have found what to read or run next.
		Then write in sentences of your own, citing as you go, instead of pasting notes end to end. The
		<a href="/guides/long-writing">thesis guide</a> covers chapter files and joining them, and the
		<a href="/guides/export">export guide</a> covers getting a Word file or PDF.
	</p>
	<p>
		Once a supervisor or co-author is editing, make their Word or Overleaf file the only live copy.
		<a href={link.felix}>felixchenier</a> suggests using Obsidian to think and outline and a word
		processor to write, and <a href={link.damienWord}>Dpthomas87</a> does the final edit of an article
		in Word. Drafting in Obsidian can work well: <a href={link.verma}>verma</a> wrote a first thesis
		draft in it in under three months.
	</p>

	<h2>When Obsidian is the wrong place</h2>
	<ul>
		<li>
			<strong>Data other people enter or analyse</strong> belongs in the database, spreadsheet or
			repository your group uses. A shared Sync vault has
			<a href={link.shared}>no live co-editing and gives everyone the same permissions</a>.
		</li>
		<li>
			<strong>Regulated or confidential data,</strong> such as identifiable interviews or patient
			records, should stay where your ethics approval and data plan allow, which also covers every
			copy a sync or backup makes. Obsidian says community plugins
			<a href={link.security}>can read your files and connect to the internet</a>, and an AI plugin
			may send note text to a service.
		</li>
		<li>
			<strong>A manuscript with co-authors</strong> belongs in whatever they will actually open, such
			as Word, Google Docs or Overleaf.
		</li>
	</ul>

	<h2>What lasts if a plugin stops</h2>
	<ul>
		<li>
			<strong>Notes and properties</strong> are Markdown files that any editor opens. Bases,
			Templates and search are part of Obsidian, though in another program the blocks above show only
			as code.
		</li>
		<li>
			<strong>Highlights made in Zotero</strong> stay in Zotero. Text copied into a note stays too,
			but a live block that only displays them does not.
		</li>
		<li>
			<strong>PDF++ highlights</strong> are
			<a href={link.pdfplus}>ordinary links in your notes by default</a>, which you keep even though
			the coloured marks on the page would go.
		</li>
		<li>
			<strong>Dashboards built with <a href="/plugins/dataview">Dataview</a></strong> stop showing,
			while the properties they read remain.
		</li>
	</ul>
	<p>
		None of this replaces a copy of the vault elsewhere, so set one up before the first year’s notes
		are in it, using the <a href="/guides/back-up-and-undo">backup guide</a>.
	</p>

	<h2>Reading plugins come and go</h2>
	<MonthlyReleases rows={releases} start={2024} />
	<p class="small mt-3">
		New versions per month from our daily records, January 2024 to December 22, 2026, all on the same
		scale. Over a PhD of several years, expect at least one of these to change under you, and keep
		what you write in text that does not depend on it.
	</p>

	<h2>What would change this advice</h2>
	<p>
		We would be surer with accounts written by people looking back over a whole PhD, including ones
		who stopped. If Obsidian saved PDF highlights itself, there would be less reason to leave it to mark up a paper,
		and that <a href={link.annotator}>is on Obsidian’s public roadmap as planned</a>, according to
		Annotator’s developer in November 2026.
	</p>
</GuideLayout>

<style>
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin: 0 0 12px;
		font-size: 14px;
	}
	.key i {
		display: inline-block;
		width: 16px;
		height: 16px;
		margin-right: 8px;
		padding: 0;
		border: 1px solid hsl(var(--border));
		border-radius: 4px;
		vertical-align: -3px;
	}
	.picture.flow {
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 14px;
	}
	.flow .panel {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}
	h3 {
		margin-top: 18px;
	}
	ol {
		max-width: 680px;
		margin: 14px 0;
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
	@media (max-width: 860px) {
		.picture.flow {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 520px) {
		.picture.flow {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
