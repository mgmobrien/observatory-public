<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const gh = 'https://github.com';
	const help = `${gh}/obsidianmd/obsidian-help/blob/master/en`;
	const forum = 'https://forum.obsidian.md/t';
	const hn = 'https://news.ycombinator.com/item?id=';

	const link = {
		lf: `${gh}/kevboh/longform#readme`,
		lfScenes: `${gh}/kevboh/longform/blob/main/docs/MULTIPLE_SCENE_PROJECTS.md`,
		lfCompile: `${gh}/kevboh/longform/blob/main/docs/COMPILE.md`,
		lfCounts: `${gh}/kevboh/longform/blob/main/docs/WORD_COUNTS.md`,
		lfWorkflow: `${gh}/kevboh/longform/blob/main/src/compile/index.ts`,
		lfSettings: `${gh}/kevboh/longform/blob/main/src/model/types.ts`,
		lfLinks: `${gh}/kevboh/longform/blob/main/src/compile/steps/remove-links.ts`,
		lfStrip: `${gh}/kevboh/longform/blob/main/src/compile/steps/strip-frontmatter.ts`,
		lfSave: `${gh}/kevboh/longform/blob/main/src/compile/steps/write-to-note.ts`,
		lfDraft: `${gh}/kevboh/longform/blob/main/src/view/project-lifecycle/new-draft-modal/NewDraftModal.svelte`,
		binders: `${gh}/fyresmith/binders#readme`,
		bindersLf: `${gh}/fyresmith/binders/blob/HEAD/docs/longform.md`,
		bindersFiles: `${gh}/fyresmith/binders/blob/HEAD/docs/files.md`,
		bindersLimits: `${gh}/fyresmith/binders/blob/HEAD/docs/limitations.md`,
		storyline: `${gh}/pixerojan/obsidian-storyline#readme`,
		storylineOrder: `${forum}/plugin-storyline-obsidian-plugin-for-writers/111494/164`,
		inkswell: `${gh}/leethobbit/obsidian-inkswell-plugin#readme`,
		feuillets: `${gh}/sargon01/Feuillets#readme`,
		nwc: `${gh}/isaaclyman/novel-word-count-obsidian#readme`,
		goals: `${gh}/lynchjames/obsidian-writing-goals#readme`,
		pandoc: `${gh}/jgm/pandoc/blob/main/MANUAL.txt`,
		outline: `${help}/Plugins/Outline.md`,
		wordCount: `${help}/Plugins/Word%20count.md`,
		embeds: `${help}/Linking%20notes%20and%20files/Embed%20files.md`,
		recovery: `${help}/Plugins/File%20recovery.md`,
		history: `${help}/Obsidian%20Sync/Version%20history.md`,
		syncSettings: `${help}/Obsidian%20Sync/Sync%20settings%20and%20selective%20syncing.md`,
		kiru: `${forum}/plugin-storyline-obsidian-plugin-for-writers/111494/148`,
		rx: `${forum}/plugin-storyline-obsidian-plugin-for-writers/111494/141`,
		leethobbit: `${forum}/nanowrimo-obsidian/25076/10`,
		dor: `${forum}/nanowrimo-obsidian/25076/11`,
		gnulinux: `${hn}41439584`,
		mitch: `${forum}/writing-with-obsidian/65088/7`,
		gkionism: `${forum}/wrote-my-first-academic-paper-manuscript-publication-in-obsidian/91724/1`,
		schnake: `${hn}49347669`,
		jeet: `${forum}/writing-academic-papers-suggestions/58253/2`,
		thesisGoals: `${forum}/writing-goals-and-footnotes/93149/1`,
		loumf: `${hn}45138807`,
		turk: `${hn}36960516`,
		peter: `${forum}/export-to-whatever-but-the-whole-thing-or-so/59126/6`,
		ryan: `${forum}/corkboard-style-movable-notecards-in-obsidian/86409/1`
	};

	const situations = ['Novel', 'Thesis or academic book', 'Non-fiction book or report'];
	const situationRows = [
		['One note for each', 'Scene', 'Chapter', 'Chapter, or one note for a short report'],
		[
			'What keeps the order',
			'Longform’s list',
			'Numbers in the file names',
			'A contents note, or headings in one note'
		],
		[
			'What joins it',
			'Longform’s Compile',
			'Pandoc, with --file-scope',
			'Export to PDF on the contents note'
		],
		[
			'Word count',
			'Longform, per scene and draft',
			'Novel word count, per folder',
			'Novel word count, or the built-in count for one note'
		],
		[
			'Footnotes once joined',
			'Not renumbered, so give each its own label',
			'Kept apart',
			'Start again at 1 in each chapter'
		],
		['Finished file', 'A Markdown note, then export it', 'Word', 'PDF'],
		[
			'If you drop the tool',
			'Notes and a readable list remain',
			'Plain numbered files',
			'Plain notes and links'
		]
	];

	const plugins = ['Longform', 'Binders', 'StoryLine', 'Inkswell'];
	const pluginRows = [
		[
			'Where the order is kept',
			'A list in the project’s index note',
			'A list in a note in the book’s folder',
			'Properties on each scene',
			'Longform’s list, plus its own settings'
		],
		[
			'Where you see the order',
			'Longform’s pane',
			'The file list and Binders’ views',
			'StoryLine’s views',
			'Inkswell’s views'
		],
		[
			'Word goals',
			'For each writing session',
			'Scene, chapter and book, with a deadline',
			'Day, week and month',
			'Day, week, month and book, with a deadline'
		],
		[
			'What it makes',
			'A Markdown note',
			'Word, PDF, EPUB, Scrivener or one note',
			'Word, PDF, HTML, Markdown and more',
			'Markdown, HTML, Word; PDF and EPUB with Pandoc'
		],
		['Listed since', 'August 2021', 'October 2026, public beta', 'May 2026', 'June 2026'],
		['Reported downloads', 'About 206,000', 'About 3,300', 'About 68,000', 'About 9,200']
	];

	/** New versions per month, January 2025 to December 22, 2026, from our daily records. */
	const months = (marks: Record<number, number>) =>
		Array.from({ length: 24 }, (_, i) => marks[i] ?? 0);
	const releases = [
		{ name: 'Longform', id: 'longform', months: months({ 2: 1, 23: 3 }) },
		{ name: 'Binders', id: 'binders', months: months({ 21: 13, 23: 2 }) },
		{
			name: 'StoryLine',
			id: 'storyline',
			months: months({ 16: 11, 17: 16, 18: 16, 19: 10, 20: 14, 21: 13, 22: 8, 23: 5 })
		},
		{
			name: 'Inkswell',
			id: 'inkswell',
			months: months({ 17: 5, 18: 10, 19: 7, 20: 5, 21: 7, 22: 3, 23: 11 })
		}
	];

	// The export guide's format string without -implicit_figures, so that pictures keep their captions
	const format =
		'"markdown+wikilinks_title_after_pipe+mark+hard_line_breaks+lists_without_preceding_blankline-blank_before_header-blank_before_blockquote"';
	const inputs = `pandoc -f ${format} --file-scope`;
	const cite = '--citeproc --bibliography=library.bib';
	const unix = `${inputs} [0-9]*.md ${cite} -o "thesis-$(date +%Y%m%d-%H%M%S).docx"`;
	const windows = `${inputs} (Get-ChildItem [0-9]*.md).Name ${cite} -o "thesis-$(Get-Date -Format yyyyMMdd-HHmmss).docx"`;
	const chapter = `# Methods

The survey ran for six weeks [@smith2020].[^1]

[^1]: Two sites closed early.`;
	const contents = `![[01 Why this matters]]
![[02 What we found]]
![[03 What to do]]`;

	const sources: SourceGroup[] = [
		{
			name: 'Longform',
			links: [
				['README', link.lf],
				['Projects with many scenes', link.lfScenes],
				['Compile', link.lfCompile],
				['Word counts and goals', link.lfCounts],
				['The default workflow, in code', link.lfWorkflow],
				['The Remove Links step, in code', link.lfLinks],
				['The Strip Frontmatter step, in code', link.lfStrip],
				['The Save as Note step, in code', link.lfSave],
				['Default settings, in code', link.lfSettings],
				['New drafts, in code', link.lfDraft]
			]
		},
		{
			name: 'Other plugins',
			links: [
				['Binders README', link.binders],
				['Binders: coming from Longform', link.bindersLf],
				['Binders: your files', link.bindersFiles],
				['Binders: known limitations', link.bindersLimits],
				['StoryLine README', link.storyline],
				['StoryLine’s developer on file order', link.storylineOrder],
				['Inkswell README', link.inkswell],
				['Feuillets README', link.feuillets],
				['Novel word count README', link.nwc],
				['Writing Goals README', link.goals]
			]
		},
		{
			name: 'Obsidian and Pandoc',
			links: [
				['Outline', link.outline],
				['Word count', link.wordCount],
				['Embedding notes', link.embeds],
				['File recovery', link.recovery],
				['Sync version history', link.history],
				['Sync settings', link.syncSettings],
				['Pandoc manual', link.pandoc]
			]
		},
		{
			name: 'People who wrote about it',
			links: [
				['kiru, on Longform and StoryLine', link.kiru],
				['rxbracho, on a novel in Longform', link.rx],
				['leethobbit, on Longform', link.leethobbit],
				['Dor, against splitting', link.dor],
				['gnulinux, on one file per chapter', link.gnulinux],
				['MitchWagner, on one note', link.mitch],
				['gkionism, a paper and a converter', link.gkionism],
				['schnake, a thesis and a converter', link.schnake],
				['jeetsukumaran, on two manuscripts', link.jeet],
				['cristinadias7, a master’s thesis', link.thesisGoals],
				['loumf, on a book that left Obsidian', link.loumf],
				['themadturk, on editors and Word', link.turk],
				['nathschlaeger, staying with Scrivener', link.peter],
				['ryan1992reading, on corkboards', link.ryan]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Longform releases and downloads', '/plugins/longform'],
				['Binders releases and downloads', '/plugins/binders'],
				['StoryLine releases and downloads', '/plugins/storyline'],
				['Inkswell releases and downloads', '/plugins/inkswell']
			]
		}
	];
</script>

<GuideLayout slug="long-writing" {sources}>
	<svelte:fragment slot="lead"
		>For a novel, write one note for each scene and let Longform keep them in order. For a thesis or
		academic book, write one note for each chapter and join them with Pandoc, which keeps every
		chapter’s footnotes apart. For a non-fiction book or long report, one note for each chapter and
		a contents note that pulls them together is enough.</svelte:fragment
	>

	<figure>
		<p class="key small">
			The choice turns on what the joining has to get right.
			<span class="green">Green is your writing</span>
			<span class="orange">Orange puts it in order and joins it</span>
		</p>
		<div class="picture trio">
			<div class="panel">
				<p class="heading">Novel: an order you keep changing</p>
				<div class="green">
					<div>The arrival</div>
					<div>The letter</div>
					<div>Night crossing</div>
				</div>
				<div class="orange">A list you drag in Longform, then Compile</div>
			</div>
			<div class="panel">
				<p class="heading">Thesis: footnotes and citations</p>
				<div class="green">
					<div>01-introduction: a claim.[^1]</div>
					<div>02-methods: another claim.[^1]</div>
				</div>
				<div class="orange">Pandoc with --file-scope, so the two [^1] stay separate</div>
			</div>
			<div class="panel">
				<p class="heading">Report: just reading in order</p>
				<div class="green">
					<div>01 Why this matters</div>
					<div>02 What we found</div>
				</div>
				<div class="orange">A contents note that embeds each chapter</div>
			</div>
		</div>
	</figure>

	<div class="three picks">
		<div>
			<h2>Novel: scenes in Longform</h2>
			<p>
				<a href="/plugins/longform">Longform</a> keeps
				<a href={link.lfScenes}>a list of your scene notes that you reorder by dragging</a>, nests
				them into chapters, and <a href={link.lfCompile}>compiles them into one manuscript</a>. Reordering <a href={link.lf}>rewrites only the project’s index note</a>, not your scenes. Its
				default Compile can leave text out, so follow the steps below.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.rx}>rxbracho</a> is writing a novel with it, and
				<a href={link.leethobbit}>leethobbit</a>, who now makes the rival Inkswell, said in 2021
				that dragging scenes was the reason to use it. <a href={link.kiru}>kiru</a> used it for four
				or five years and in September 2026 was moving two book drafts to StoryLine, and
				<a href={link.dor}>Dor</a> argued for one long note with headings instead. It also
				<a href="/plugins/longform">had no release from March 2025 until December 2026</a>.
			</p>
		</div>
		<div>
			<h2>Thesis: chapters and Pandoc</h2>
			<p>
				Name the chapter notes <code>01-introduction</code>, <code>02-methods</code> and so on, and
				give them all to Pandoc at once. Its
				<a href={link.pandoc}><code>--file-scope</code> option</a> reads each file by itself, which
				matters because chapters usually number their own footnotes from 1. When we ran Pandoc 3.9 without it on two such files, the first chapter’s footnote was replaced by the second’s,
				with only a warning.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				The footnote problem is certain, but we found little from people about the whole method.
				Two who wrote in Obsidian built their own route to LaTeX, <a href={link.gkionism}
					>gkionism</a
				>
				for a paper and <a href={link.schnake}>schnake</a> for a thesis.
				gkionism still <a href={link.gkionism}>wrote the final parts in Overleaf</a> to work with others, and
				jeetsukumaran
				<a href={link.jeet}>gave up on writing two manuscripts in Obsidian and wrote them in LaTeX</a
				>. If your department requires a LaTeX template,
				expect to need it.
			</p>
		</div>
		<div>
			<h2>Non-fiction: chapters and a contents note</h2>
			<p>
				A contents note holds one <a href={link.embeds}>embed</a> per chapter, so it shows the whole
				book, and moving a line moves a chapter. A short report can stay in one note, where
				<a href={link.outline}>dragging a heading in Outline moves its section</a>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This needs no plugin. <a href={link.gnulinux}>gnulinux</a> uses one file per chapter (for
				fiction and poetry), and <a href={link.mitch}>MitchWagner</a>, a journalist, writes articles
				of 750 to 1,500 words in one note and would not hesitate to go longer. If you later join the book with Pandoc, name the chapter files, because Pandoc does not follow Obsidian’s embeds.
			</p>
		</div>
	</div>

	<h2>Side by side</h2>
	<Compare options={situations} rows={situationRows} />

	<h2>Choosing a manuscript plugin</h2>
	<p>
		<a href="/plugins/binders">Binders</a> is the one to watch. It
		<a href={link.binders}>puts your order in Obsidian’s own file list</a>, shows the book as one
		editable page, and adds targets, snapshots and Word export. It also
		<a href={link.bindersLf}>opens Longform projects as they are</a>, so you can try it without
		converting. It is a public beta that is new to the plugin list, its developer says its
		<a href={link.bindersLimits}>Word export has not yet been opened in Word</a> (it does open in
		LibreOffice), and we found no writer’s report on it.
	</p>
	<Compare options={plugins} rows={pluginRows} />
	<p class="small mt-3">
		From the READMEs of <a href={link.lf}>Longform</a>, <a href={link.binders}>Binders</a>,
		<a href={link.storyline}>StoryLine</a> and <a href={link.inkswell}>Inkswell</a>.
		<a href="/plugins/storyline">StoryLine</a> suits writers who also want plotlines and
		characters, though its developer says <a href={link.storylineOrder}
			>Obsidian’s file list does not follow its order</a
		>, and <a href="/plugins/inkswell">Inkswell</a> can take over a Longform project. All four
		keep scenes as Markdown notes. Downloads are reported figures from December 23, 2026, not a
		number of writers.
	</p>

	<h2>Longform has just started releasing again</h2>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		New versions per month to December 22, 2026, from our daily records. Versions present on the
		first day we saw a plugin count as one release. Frequent releases show activity, not quality.
	</p>

	<h2>Set up your book</h2>
	<div class="three">
		<div>
			<h3>Novel</h3>
			<ol>
				<li>
					Install <a href="/plugins/longform">Longform</a>, right-click a folder and choose
					<strong>Create Longform Project</strong>. Keep <strong>Multi</strong>, type a title and click
					<strong>Create</strong>. Longform makes a new folder with your title inside the one you
					clicked.
				</li>
				<li>
					Run <code>Longform: Open Longform pane</code>, type a scene name in <strong>New Scene</strong> and press Enter. For
					notes you already have, move them into that new folder, click <strong>Add all</strong>,
					then drag them into order.
				</li>
				<li>
					On the <strong>Compile</strong> tab, with <strong>Default Workflow</strong>, click
					<strong>+ Add Step</strong>, pick <strong>Remove Comments</strong> and drag it above
					<strong>Concatenate Text</strong>. The default
					<a href={link.lfWorkflow}>leaves your comments in</a>.
				</li>
				<li>
					Under <strong>Remove Links</strong>, untick <strong>Remove External Links</strong>,
					because with it on, a link followed later by a stray “)” (as in “a)”)
					<a href={link.lfLinks}>can cut everything between them</a> out of the manuscript.
				</li>
				<li>
					In the <strong>Save as Note</strong> step, change <strong>Output path</strong> to a name
					you haven’t used, such as <code>manuscript-2026-12-24.md</code>, and click
					<strong>Compile</strong>. Do this every time, because Compile
					<a href={link.lfSave}>writes over any note with that name</a>, including your edits to
					it. If Longform offers to add the new note as a scene, click <strong>Ignore</strong>.
				</li>
			</ol>
			<p class="small">
				The default also removes the brackets from links between notes, puts each scene’s name
				above it as a heading and puts a divider between scenes. Compile does not renumber
				footnotes, so give each one a different label. Inside a scene, mark a break with
				<code>***</code> rather than <code>---</code>, because Compile
				<a href={link.lfStrip}>can delete everything between two <code>---</code> lines</a>. Read
				the compiled file through for gaps before you send it.
			</p>
		</div>
		<div>
			<h3>Thesis</h3>
			<ol>
				<li>Put the chapters in one folder, numbered, each starting with its heading:</li>
			</ol>
			<pre class="wrap">{chapter}</pre>
			<ol start="2">
				<li>
					Get <code>library.bib</code> and citation keys from Zotero, as in
					<a href="/guides/zotero">our Zotero guide</a>, and put the file in the same folder.
				</li>
				<li>
					Add a last file, <code>99-references.md</code>, containing <code># References</code>.
				</li>
				<li>Put your pictures in the same folder, then install Pandoc and run this there, on a Mac
					or Linux:</li>
			</ol>
			<pre class="wrap">{unix}</pre>
			<p>In Windows PowerShell:</p>
			<pre class="wrap">{windows}</pre>
			<p class="small">
				Each run writes a new Word file named after the date and time, so it does not replace one
				that you or your supervisor have edited. The <code>-f</code> part is the one in
				<a href="/guides/export">our export guide</a> without its last item, so that pictures keep
				their captions. With <code>--file-scope</code>, footnotes and links can’t point from one
				file into another.
			</p>
			<p class="small">
				<strong>Check the Word file against your chapters before you send it.</strong> Text between
				<code>%%</code> marks is printed for your reader to see, so write private notes as
				<code>&lt;!-- like this --&gt;</code> and search the file for <code>%%</code>. An embedded
				note comes out as just its name. Write pictures as <code>![caption](figure.png)</code>,
				with no spaces in the file name, because <code>![[figure.png]]</code> prints the file name
				as the caption. For a break within a chapter use <code>***</code> with an empty line on each
				side, because Pandoc
				<a href={link.pandoc}>can silently drop text between two <code>---</code> lines</a>. It can
				also drop text that looks like code, such as <code>&lt;your name&gt;</code>.
			</p>
		</div>
		<div>
			<h3>Non-fiction</h3>
			<ol>
				<li>Write each chapter in its own note, starting with its heading.</li>
				<li>Make a note for the book, and embed the chapters in reading order:</li>
			</ol>
			<pre class="wrap">{contents}</pre>
			<ol start="3">
				<li>
					Open that note and export it to PDF, using a new name if a file is already there. In our
					test each chapter’s footnotes stayed at the end of that chapter and started again at 1,
					and each note’s name was printed above its heading, so read the result before you send
					it.
				</li>
			</ol>
			<p class="small">
				<a href="/guides/export">Our export guide</a> covers Word, page numbers and what goes missing
				on the way. For diagrams, see <a href="/guides/drawing-and-canvas">drawing and Canvas</a>.
			</p>
		</div>
	</div>

	<h2>Word counts, goals and earlier drafts</h2>
	<p>
		Obsidian’s own <a href={link.wordCount}>word count covers the open note</a>. Longform
		<a href={link.lfCounts}>counts the scene and the whole draft</a>, and its goal is for a writing
		session, <a href={link.lfSettings}>500 words unless you change it</a> in
		<strong>Session word count goal</strong>. For a book-length target without Longform,
		<a href="/plugins/novel-word-count">Novel word count</a> shows totals beside folders, and if you
		add a <code>word-goal</code> property to each chapter and choose
		<strong>% of Word Goal</strong> in its settings, the folder
		<a href={link.nwc}>compares those chapters with the sum of their goals</a>.
		<a href="/plugins/writing-goals">Writing Goals</a> can
		<a href={link.goals}>set a goal on a folder</a>, though it has had no release since August 2024,
		and one <a href={link.thesisGoals}>master’s student who liked it</a> wanted it to leave footnotes
		out of the count.
	</p>
	<p>
		Before a big revision, make a copy. In Longform, use the new draft button on the
		<strong>Project</strong> tab and turn on <strong>Copy Scenes</strong>, which
		<a href={link.lfDraft}>is off by default</a>, or the new draft will not have your text. Without
		Longform, copy the book’s folder. Obsidian’s
		<a href={link.recovery}>File recovery</a> keeps snapshots for 7 days by default, only on that
		device, and <a href={link.history}>Sync keeps note versions for 1 or 12 months</a> depending on
		the plan, so neither replaces a dated copy you keep yourself.
	</p>
	<p>
		If you stop using Longform, your scenes and the list in the index note stay, but your writing
		session history sits in the plugin’s settings unless you
		<a href={link.lfCounts}>move it into the vault</a>. Binders’ order also stays readable in a
		note, while its snapshots are <a href={link.bindersFiles}>separate files</a> that Obsidian Sync
		carries only with <a href={link.syncSettings}>Sync all other types</a> turned on.
	</p>

	<h2>When Word or Scrivener is the better tool</h2>
	<p>
		If your supervisor, editor or publisher works with tracked changes, plan to move to Word when
		they start reading. <a href={link.turk}>themadturk</a> drafts fiction outside word processors
		but finds that everyone who would edit it uses only Word.
		<a href={link.loumf}>loumf</a> started a book in Obsidian, drafted it in Scrivener, and had to
		rebuild all the references after it went to Word for editors. If your book has many
		cross-references, choose that final tool early. Our
		<a href="/guides/comments">guide to comments</a> covers reviewing inside Obsidian.
	</p>
	<p>
		Scrivener is the better choice if you want a corkboard and finished formatting without
		assembling them. <a href={link.peter}>nathschlaeger</a> kept drafting a novel there and used
		Obsidian for the notes, finding the export tools unintuitive, and
		<a href={link.ryan}>ryan1992reading</a> left partly for its index cards, which Binders now also
		offers.
	</p>

	<h2>Other options</h2>
	<ul>
		<li>
			<a href="/plugins/feuillets">Feuillets</a> is a newer writing studio that aims at
			<a href={link.feuillets}>theses too, with citations and Word export</a>. We found nothing from
			users about writing one with it.
		</li>
		<li>
			If your book is still in the planning stage, ordinary notes and links are enough until you
			have chapters to put in order.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		We would move the novel pick to Binders if it leaves beta and writers report finishing books
		with it, or move away from Longform if it goes quiet again while Obsidian changes around it. A
		way to renumber footnotes when joining, in Longform or Obsidian itself, would make Pandoc
		unnecessary for some theses.
	</p>
</GuideLayout>

<style lang="postcss">
	div.picture.trio {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		margin-top: 10px;
	}
	.key span {
		display: inline-block;
		margin: 4px 0 0 8px;
		padding: 2px 8px;
		color: hsl(var(--foreground));
	}
	.panel .green,
	.panel .orange {
		margin-top: 10px;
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
		div.picture.trio {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
