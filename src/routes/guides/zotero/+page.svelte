<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const zi = 'https://github.com/community-archive/obsidian-zotero-integration';
	const zl = 'https://github.com/aidenlx/zotlit';
	const zlDocs = `${zl}/blob/HEAD/apps/docs/content/docs`;
	const bbt = 'https://github.com/retorquere/zotero-better-bibtex';
	const forum = 'https://forum.obsidian.md/t';

	const link = {
		ziReadme: `${zi}#readme`,
		ziPage: 'https://community.obsidian.md/plugins/obsidian-zotero-desktop-connector',
		ziTemplating: `${zi}/blob/HEAD/docs/Templating.md`,
		ziImport: `${zi}/blob/HEAD/src/bbt/export.ts`,
		ziMarker: `${zi}/blob/HEAD/src/bbt/template.helpers.ts`,
		ziNotes: `${zi}/blob/HEAD/src/bbt/exportNotes.ts`,
		ziSettings: `${zi}/blob/HEAD/src/settings/settings.tsx`,
		ziDefaults: `${zi}/blob/HEAD/src/main.ts`,
		archive: 'https://github.com/community-archive/.github/blob/HEAD/profile/README.md',
		zlReadme: `${zl}#readme`,
		zlPage: 'https://community.obsidian.md/plugins/zotlit',
		zlVersions: `${zlDocs}/answers/zotero-and-obsidian-versions.mdx`,
		zlContent: `${zl}/blob/2.2.6/packages/templates/defaults/content.liquid`,
		zlTemplates: `${zlDocs}/reference/templates/defaults.mdx`,
		zlRegion: `${zlDocs}/reference/literature-notes.mdx`,
		zlCustomise: `${zlDocs}/how-to/customize-a-template.mdx`,
		zlCite: `${zlDocs}/how-to/insert-citations.mdx`,
		zlExport: `${zlDocs}/how-to/export-note-with-citations.mdx`,
		zlNotes: `${zlDocs}/how-to/import-zotero-notes.mdx`,
		zlNoBbt: `${zlDocs}/answers/zotero-in-obsidian-without-better-bibtex.mdx`,
		zlRefs: `${zlDocs}/how-to/review-copy-troubleshoot-references.mdx`,
		zlThread: `${forum}/zotlit-v2-zotero-integration-for-obsidian/116454`,
		citReadme: 'https://github.com/hans/obsidian-citation-plugin#readme',
		citCode: 'https://github.com/hans/obsidian-citation-plugin/blob/HEAD/src/main.ts',
		citPage: 'https://community.obsidian.md/plugins/obsidian-citation-plugin',
		prlReadme: 'https://github.com/community-archive/obsidian-pandoc-reference-list#readme',
		prlPage: 'https://community.obsidian.md/plugins/obsidian-pandoc-reference-list',
		bprl: 'https://github.com/juantejedor/better-pandoc-reference-list#readme',
		zotflow: 'https://github.com/duanxianpi/obsidian-zotflow#readme',
		zotflowCode:
			'https://github.com/duanxianpi/obsidian-zotflow/blob/HEAD/src/utils/persist-regions.ts',
		suite: 'https://github.com/pan4ratte/obsidian-citation-suite#readme',
		zoteroMenu:
			'https://github.com/zotero/zotero/blob/HEAD/chrome/locale/en-US/zotero/zotero.properties',
		zoteroMarkdown: 'https://github.com/zotero/translators/blob/HEAD/Note%20Markdown.js',
		bbtReadme: `${bbt}#readme`,
		bbtInstall: `${bbt}/blob/HEAD/site/content/installation/_index.md`,
		bbtPandoc: `${bbt}/blob/HEAD/site/content/exporting/pandoc.md`,
		bbtFilter:
			'https://raw.githubusercontent.com/retorquere/zotero-better-bibtex/HEAD/site/content/exporting/zotero.lua',
		pandoc: 'https://github.com/jgm/pandoc/blob/HEAD/MANUAL.txt',
		recovery:
			'https://github.com/obsidianmd/obsidian-help/blob/HEAD/en/Plugins/File%20recovery.md',
		eight: `${forum}/zotero-plugin/111390`,
		fix: `${forum}/zotero-plugin/111390/3`,
		lilyt: `${forum}/zotero-plugin/111390/5`,
		damien: `${forum}/zotero-plugin/111390/6`,
		sunna: `${forum}/highlights-and-annotation-on-pdf-and-epub/118957/2`,
		stuck: `${forum}/problem-with-copying-selected-text-from-zotero-to-obsidian/118371`,
		ticia: `${forum}/recovering-note-content-after-zotero-integration-triggered-note-with-the-same-name/65938`,
		moseph: `${forum}/zotero-integration-import-templates/36310/377`,
		njan: `${forum}/zotlit-v2-zotero-integration-for-obsidian/116454/19`,
		feralflora: `${forum}/error-exporting-citations-and-bibliography-via-enhancing-export/79027/3`
	};

	const options = ['ZotLit', 'Zotero Integration', 'Citations', 'Zotero’s own export'];
	const rows = [
		[
			'Highlights into Obsidian',
			'Yes, though the default note shows them live without saving their text',
			'Yes, as text written by your template',
			'No PDF highlights described',
			'Yes, as a Markdown file that you export by hand'
		],
		[
			'Citing as you write',
			'Type [@ and pick a paper',
			'A command that opens Zotero’s picker',
			'A search box inside Obsidian',
			'No'
		],
		[
			'Importing or updating again',
			'Keeps what you write outside its markers, unless you run “Overwrite”',
			'Rewrites the whole note except protected blocks',
			'Opening an existing note leaves it alone',
			'Replaces a file only if you save over it'
		],
		[
			'Zotero versions',
			'Tested with 9 and 10',
			'Not stated by the developer; people report using it with 8',
			'Reads an exported file, so it does not talk to Zotero',
			'Built into Zotero'
		],
		[
			'Better BibTeX',
			'Needed for citing, not for notes',
			'Required',
			'Used to export the file',
			'Not needed'
		],
		[
			'If you remove it',
			'Your writing stays, but highlights shown live disappear from the note',
			'Notes and copied images stay',
			'Notes stay',
			'Files stay'
		],
		[
			'Latest release',
			'December 2026',
			'August 2024',
			'September 2022',
			'Comes with Zotero'
		],
		['On a phone', 'No', 'No', 'No', 'Not through Obsidian']
	];

	// Versions that were new when they appeared, per month from January 2024
	const releases = [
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
		},
		{
			name: 'ZotFlow',
			id: 'zotflow',
			months: [
				0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 7,
				8, 4, 7, 1, 1, 0
			]
		},
		{
			name: 'Citations',
			id: 'obsidian-citation-plugin',
			empty: 'None since 2022',
			months: [
				0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 0, 0
			]
		},
		{
			name: 'Pandoc Reference List',
			id: 'obsidian-pandoc-reference-list',
			months: [
				1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 0, 0
			]
		}
	];

	const zlTemplate = `{% managed %}
## Annotations

{% for annotation in zt.annotations %}
{% render_annotation annotation %}
{% endfor %}
{% endmanaged %}

## My notes`;

	const ziTemplate = `# {{title}}

## My notes
{% persist "notes" %}
{% if isFirstImport %}
Write here, between the two comment lines.
{% endif %}
{% endpersist %}

## Highlights
{% persist "highlights" %}
{% set fresh = annotations | filterby("date", "dateafter", lastImportDate) %}
{% for a in fresh %}
{% if a.annotatedText %}
> {{a.annotatedText}} ([p. {{a.pageLabel}}]({{a.desktopURI}}))
{% endif %}
{% if a.imageRelativePath %}
![[{{a.imageRelativePath}}]]
{% endif %}
{% if a.comment %}

{{a.comment}}
{% endif %}
{% endfor %}
{% endpersist %}`;

	const liveCommand = 'pandoc -s --lua-filter=zotero.lua draft.md -o draft-live.docx';
	const fixedCommand =
		'pandoc draft.md --citeproc --bibliography=library.bib -o draft-finished.docx';

	const sources: SourceGroup[] = [
		{
			name: 'ZotLit',
			links: [
				['Instructions', link.zlReadme],
				['Plugin page', link.zlPage],
				['Zotero and Obsidian versions', link.zlVersions],
				['The default note, in version 2.2.6', link.zlContent],
				['Default templates', link.zlTemplates],
				['What an update rewrites', link.zlRegion],
				['Changing a template', link.zlCustomise],
				['Inserting citations', link.zlCite],
				['Exporting to Word', link.zlExport],
				['The References Sidebar', link.zlRefs],
				['Importing Zotero’s notes', link.zlNotes],
				['Working without Better BibTeX', link.zlNoBbt],
				['The developer’s forum thread', link.zlThread]
			]
		},
		{
			name: 'Zotero Integration',
			links: [
				['Instructions', link.ziReadme],
				['Plugin page', link.ziPage],
				['Templates and protected blocks', link.ziTemplating],
				['What an import writes, in the code', link.ziImport],
				['The import date line, in the code', link.ziMarker],
				['Importing Zotero’s notes, in the code', link.ziNotes],
				['Settings, in the code', link.ziSettings],
				['Default settings, in the code', link.ziDefaults],
				['Obsidian Community Archive', link.archive]
			]
		},
		{
			name: 'Citations and reference lists',
			links: [
				['Citations', link.citReadme],
				['Citations, in the code', link.citCode],
				['Citations plugin page', link.citPage],
				['Pandoc Reference List', link.prlReadme],
				['Pandoc Reference List plugin page', link.prlPage],
				['Better Pandoc Reference List', link.bprl],
				['Citation Suite', link.suite],
				['ZotFlow', link.zotflow],
				['What ZotFlow keeps on update, in the code', link.zotflowCode]
			]
		},
		{
			name: 'Zotero, Better BibTeX, Pandoc and Obsidian',
			links: [
				['Zotero’s menu labels, in its code', link.zoteroMenu],
				['Zotero’s Markdown note exporter', link.zoteroMarkdown],
				['Better BibTeX', link.bbtReadme],
				['Installing Better BibTeX', link.bbtInstall],
				['Live Zotero citations through Pandoc', link.bbtPandoc],
				['The zotero.lua filter', link.bbtFilter],
				['Pandoc manual', link.pandoc],
				['Obsidian’s File recovery', link.recovery]
			]
		},
		{
			name: 'People who use them',
			links: [
				['koberulz on Zotero 8, February 2026', link.eight],
				['laiagd’s fix, February 2026', link.fix],
				['lilyt, February 2026', link.lilyt],
				['DamDamien, February 2026', link.damien],
				['RepresentatiON, September 2026', link.stuck],
				['Sunnaq445, October 2026', link.sunna],
				['mo-seph on keeping notes apart, January 2026', link.moseph],
				['ticia on an overwritten note, August 2023', link.ticia],
				['NJan on ZotLit, November 2026', link.njan],
				['Feralflora on live citations, March 2024', link.feralflora]
			]
		},
		{
			name: 'Our own data',
			links: [
				['ZotLit releases and downloads', '/plugins/zotlit'],
				['Zotero Integration releases and downloads', '/plugins/obsidian-zotero-desktop-connector'],
				['ZotFlow releases and downloads', '/plugins/zotflow'],
				['Citations releases and downloads', '/plugins/obsidian-citation-plugin'],
				['Pandoc Reference List releases and downloads', '/plugins/obsidian-pandoc-reference-list'],
				['Better Pandoc Reference List', '/plugins/better-pandoc-reference-list'],
				['Citation Suite', '/plugins/citation-suite']
			]
		}
	];
</script>

<GuideLayout slug="zotero" {sources}>
	<svelte:fragment slot="lead"
		>If you are setting up today, we lean toward ZotLit, as long as you change its template so that
		your highlights are saved in the note as text. If you already use Zotero Integration and it
		works, you can stay, but type only between the markers of its protected blocks, and copy your
		writing out of older notes before you import those papers again.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span><i class="green"></i>Your writing, which stays</span>
			<span><i class="orange"></i>Written by the software, and replaced on the next update</span>
		</p>
		<div class="picture notes">
			<div class="panel">
				<p class="heading"><a href="/plugins/zotlit">ZotLit</a>, with the text template</p>
				<div class="orange">Title, authors and other properties from Zotero</div>
				<div class="orange">Highlights, between two marker lines</div>
				<div class="green">Anything you write outside the markers</div>
				<small>An update keeps the green part, but “Overwrite” replaces the whole body</small>
			</div>
			<div class="panel">
				<p class="heading">
					<a href="/plugins/obsidian-zotero-desktop-connector">Zotero Integration</a>
				</p>
				<div class="orange">Properties, headings and anything you typed among them</div>
				<div class="green">What you typed between a protected block’s two markers</div>
				<div class="orange">Anything you typed outside the markers</div>
				<small>An import rewrites the file and copies back only what was between markers</small>
			</div>
			<div class="panel">
				<p class="heading">Zotero’s own export</p>
				<div class="green">The exported file, with your highlights and any edits you make</div>
				<div class="green">Your other notes</div>
				<small>Nothing updates by itself, so new highlights mean a new export</small>
			</div>
		</div>
	</figure>

	<div class="three picks">
		<div>
			<h2>Setting up now: ZotLit</h2>
			<p>
				<a href="/plugins/zotlit">ZotLit</a> is <a href={link.zlReadme}>a browser for your library,
					a PDF reader, literature notes, citations and Word export</a
				> in one plugin. Its developer says version 2 <a href={link.zlVersions}
					>is tested with Zotero 9 and 10</a
				>, and with Zotero 10 you can highlight inside Obsidian and have it saved to Zotero.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It <a href={link.zlPage}>is actively released</a> and it separates your writing from its own.
				We are only leaning because <a href={link.zlThread}>version 2 is new</a> and we found one forum member <a href={link.njan}>praising it</a>,
				without saying how long they had used it. It needs Obsidian 1.15.1 or later with
				<a href={link.zlReadme}>an up-to-date installer</a>, which Obsidian’s own updater does not
				replace.
			</p>
		</div>
		<div>
			<h2>Already working: Zotero Integration</h2>
			<p>
				<a href="/plugins/obsidian-zotero-desktop-connector">Zotero Integration</a> is still the most
				downloaded of these, but its <a href={link.ziPage}>last release was in August 2024</a> and it
				has moved to the <a href={link.archive}>Obsidian Community Archive</a>, a home for plugins
				their creators can no longer look after. We count 248 open issues in its
				repository.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Zotero 8 broke it for some. <a href={link.eight}>koberulz</a> picked a paper and nothing was
				added. <a href={link.fix}>laiagd’s fix</a> was to give every item a citation key and check
				that Zotero accepts local connections, and <a href={link.lilyt}>lilyt</a> and
				<a href={link.damien}>DamDamien</a> said it worked. A new user also
				<a href={link.stuck}>reported in September 2026</a> that highlights would not import, without
				saying which versions they had.
				<a href={link.sunna}>Sunnaq445</a> was still using it in October 2026. We could not confirm
				how it behaves with Zotero 9 or 10.
			</p>
		</div>
		<div>
			<h2>A few papers: no plugin</h2>
			<p>
				In Zotero you can turn a paper’s highlights into a note
				(<a href={link.zoteroMenu}>“Add Note from Annotations”</a>), then export that note
				<a href={link.zoteroMarkdown}>as Markdown</a> into your vault. It is a plain file that stays if you remove every plugin, but saving a new export over it replaces your edits, so give each export a new name.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on Zotero’s own code, and we found no accounts comparing it with the plugins. It
				suits an essay with a dozen sources better than a thesis, since you repeat the steps after
				each reading session.
			</p>
		</div>
	</div>

	<h2>Before you import a second time</h2>
	<p>
		The serious risk is losing what you wrote. Turn on Obsidian’s core plugin
		<a href={link.recovery}>File recovery</a> and keep a separate backup, because by default its
		snapshots are saved at least five minutes apart, kept for seven days and stored on one device.
	</p>
	<ul>
		<li>
			<strong>Zotero Integration</strong>
			<a href={link.ziImport}>replaces the whole file</a>, including properties and tags you added.
			Only text <a href={link.ziTemplating}>between the markers of a protected block</a> (called
			persist) survives, so type between <code>%% begin notes %%</code> and
			<code>%% end notes %%</code>, and never rename or delete a marker, because what it held is then
			lost. Keep the note’s last line, the <a href={link.ziMarker}>import date</a>, at the very end,
			since text written under it is lost and highlights can be added twice.
		</li>
		<li>
			<strong>Notes you imported before you had protected blocks,</strong> or with blocks under other names,
			are not protected by adding them to the template now. Duplicate each one, delete its “Import Date”
			line in the original, and import again, so every highlight is written afresh. Then copy your writing
			from the duplicate back between the markers.
		</li>
		<li>
			<strong>Its “Import notes” command</strong>, for notes written in Zotero,
			<a href={link.ziNotes}>overwrites the file with no protected blocks at all</a>. Its import
			folder is <a href={link.ziDefaults}>the top of your vault</a> unless you change it, so give it
			a folder of its own.
		</li>
		<li>
			<strong>In Zotero Integration, an output path that matches a note you already have</strong>
			overwrites that note. <a href={link.ticia}>ticia lost hand-written notes this way</a> and got
			them back with File recovery.
		</li>
		<li>
			<strong>ZotLit</strong> <a href={link.zlRegion}>keeps what you write outside its two
				<code>zt-managed</code> markers</a> when it updates a note, but “Overwrite literature note”
			replaces the whole body after asking, your writing included. Re-importing a Zotero note that
			became its own file also <a href={link.zlNotes}>discards your edits to that file</a>.
		</li>
	</ul>
	<p>
		Whichever you use, the safest habit is one that
		<a href={link.moseph}>mo-seph built into a template</a>, which is to keep your own thinking in a
		second note and embed it in the literature note.
	</p>

	<h2>Citations that survive Word or PDF</h2>
	<p>
		Cite as <code>[@key]</code>, where the key comes from
		<a href={link.bbtReadme}>Better BibTeX</a>, a free add-on for Zotero. The key is plain text in
		your note, so it outlives any plugin. In Zotero Integration, choose the “Pandoc” output format,
		because a new citation format starts as
		<a href={link.ziSettings}>“Formatted Citation”</a>, which pastes finished text that Zotero cannot
		update later.
	</p>
	<div class="three">
		<div>
			<h3>Live Zotero citations in Word</h3>
			<p>
				Best if your supervisor or journal will edit the Word file. Better BibTeX
				<a href={link.bbtPandoc}>offers a filter for Pandoc</a>, a free converter, that turns keys
				into citations Zotero’s Word plugin can manage.
				On the forum, <a href={link.feralflora}>Feralflora points people to it</a>.
			</p>
		</div>
		<div>
			<h3>Finished text</h3>
			<p>
				<a href={link.pandoc}>Pandoc can format citations itself</a> from a .bib file that you export
				from Zotero. The result looks right but has to be made again if a reference changes.
			</p>
		</div>
		<div>
			<h3>Inside ZotLit</h3>
			<p>
				<a href={link.zlExport}>“Export note with citations”</a> makes a Word file with a reference
				list, after you install its Pandoc engine in the Citations settings. Its documentation does
				not describe them as live Zotero citations, and PDF is not one of its formats.
			</p>
		</div>
	</div>
	<p>
		For a PDF, save the Word file as PDF. A sidebar that shows your references while you write is
		optional, and ZotLit has <a href={link.zlRefs}>its own References Sidebar</a>. Without ZotLit,
		<a href="/plugins/obsidian-pandoc-reference-list">Pandoc Reference List</a>
		<a href={link.prlReadme}>does that with Pandoc and a bibliography file</a> but
		<a href={link.prlPage}>has had no release since January 2024</a>.
		<a href="/plugins/better-pandoc-reference-list">Better Pandoc Reference List</a> is a fork from
		late September 2026 that <a href={link.bprl}>its developer says is maintained</a>, and it can
		read Zotero directly.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the documentation and code of <a href={link.zlVersions}>ZotLit</a>,
		<a href={link.ziReadme}>Zotero Integration</a> and <a href={link.citReadme}>Citations</a>, checked
		on December 24, 2026. Citations <a href={link.citCode}>creates a literature note once</a> and
		then opens it, and ZotLit needs Better BibTeX
		<a href={link.zlNoBbt}>only for citing</a>. We have not tested any of them.
	</p>

	<h2>Which are still being released</h2>
	<MonthlyReleases rows={releases} start={2024} />
	<p class="small mt-3">
		New versions per month from our daily records, to December 22, 2026, all on the same scale, so
		a release after that, such as <a href={link.zlPage}>the ZotLit 2.2.6 listed on December 24</a>,
		may be missing. More releases do not mean better software. Zotero Integration has about 671,000 reported downloads and
		ZotLit about 95,000, figures that include updates and automated requests and are not counts of
		people.
	</p>

	<h2>How to try them</h2>
	<p>
		Copy your vault first, and try each on one paper that already has highlights. Both plugins run on
		a computer only. For citing, <a href={link.bbtInstall}>install Better BibTeX</a> by downloading
		its file, then in Zotero open Tools, Plugins, click the gear and choose “Install Plugin From
		File”.
	</p>
	<h3>ZotLit, saving highlights as text</h3>
	<p>
		By default a ZotLit note holds <a href={link.zlContent}>a small block that shows your highlights
			live</a
		>, so their words are not in the file, and they vanish from it if the plugin goes. Change this
		before you make any notes.
	</p>
	<ol>
		<li>Install ZotLit from Obsidian’s community plugins.</li>
		<li>
			In its settings, on the “Templates and properties” row, click the pencil
			(<a href={link.zlCustomise}>“Edit profile”</a>).
		</li>
		<li>
			On the Note tab, replace the Annotations heading and the <code>zotquery</code> block under it
			with the text below, which <a href={link.zlCustomise}>saves automatically</a>.
		</li>
		<li>
			Run <code>ZotLit: Open literature note quick switcher</code>, choose your paper and check that
			the highlights are there as text.
		</li>
		<li>
			Write under “My notes”, below the closing <code>zt-managed</code> marker. To fetch new
			highlights later, run <code>ZotLit: Update literature note</code>.
		</li>
		<li>To cite, <a href={link.zlCite}>type [@</a> and pick a paper.</li>
	</ol>
	<pre class="wrap">{zlTemplate}</pre>
	<p class="small">
		Changing the profile <a href={link.zlCustomise}>does not change the text of notes made with
			today’s default</a>, even when you update them. “Overwrite literature note” would rebuild one from your template, but it discards your
		writing, so copy that out first. Notes made with an older ZotLit default hold their highlights
		as text between the markers, and if you have not changed the Default profile,
		<a href={link.zlRegion}>updating one replaces that text with the live block</a>.
	</p>
	<h3>Zotero Integration, with protected blocks</h3>
	<ol>
		<li>
			Install <a href={link.ziReadme}>Zotero Integration</a> and keep Zotero open with Better BibTeX
			installed.
		</li>
		<li>Save the template below as a note, for example <code>Templates/Zotero import.md</code>.</li>
		<li>
			In the plugin’s settings, click “Add Import Format”. Set Output Path to
			<code>Zotero/&#123;&#123;citekey&#125;&#125;.md</code>, Image Output Path to
			<code>Zotero/images/&#123;&#123;citekey&#125;&#125;/</code>, and choose your note as Template
			File.
		</li>
		<li>
			Run <code>Zotero Integration: Import #1</code> from the command palette and pick a paper.
		</li>
		<li>
			Type a line between <code>%% begin notes %%</code> and <code>%% end notes %%</code>, add a
			highlight in Zotero, import again, and check that both are there.
		</li>
		<li>
			To cite, click “Add Citation Format”, set Output Format to Pandoc, turn on Include Brackets and
			run <code>Zotero Integration: Format #1</code>.
		</li>
	</ol>
	<p class="small">
		The template adds only highlights changed since the last import, so your edits to older ones
		stay. A highlight you edit in Zotero is added again, and one made on another device that reaches
		this computer late can be missed. The list of highlights it draws on
		<a href={link.ziImport}>covers only the first attachment that has any</a>, so those in a second
		file, such as a supplement, are left out.
	</p>
	<pre class="wrap">{ziTemplate}</pre>
	<h3>Export to Word with live citations</h3>
	<ol>
		<li>
			Install Pandoc 2.16.2 or later and save <a href={link.bbtFilter}>zotero.lua</a> in the same
			folder as your draft.
		</li>
		<li>
			Keep Zotero open, and run the first command below in that folder, or ask an AI assistant to
			run it. Pandoc replaces a file of the same name without asking, so rename any Word file you
			have edited before you run it again.
		</li>
		<li>
			Open the Word file, <a href={link.bbtPandoc}>open Zotero’s document preferences and click OK</a
			> before you refresh. If Word calls the file corrupt,
			<a href={link.bbtPandoc}>run the command again</a>. LibreOffice users need ODT, not Word.
		</li>
	</ol>
	<pre class="wrap">{liveCommand}</pre>
	<p class="small">For finished text instead, with a .bib file beside the draft:</p>
	<pre class="wrap">{fixedCommand}</pre>
	<p class="small">
		Pandoc <a href={link.pandoc}>uses the Chicago author-date style</a> unless you add
		<code>--csl=yourstyle.csl</code> with the style file you need. Pandoc can silently leave out text between two <code>---</code> lines, and it prints comments written between <code>%%</code>, so compare the Word file with your draft.
	</p>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>Citations only, with no highlights.</strong>
			<a href="/plugins/obsidian-citation-plugin">Citations</a>
			<a href={link.citReadme}>reads a file exported from Zotero</a> or another reference manager, so
			a new Zotero version is less likely to break it, but it has had
			<a href={link.citPage}>no release since 2022</a>.
		</li>
		<li>
			<strong><a href="/plugins/citation-suite">Citation Suite</a></strong> is
			<a href={link.suite}>a newer citation plugin</a>, from September 2026, that inserts Pandoc
			keys and footnotes and can work on a phone from a .bib file.
		</li>
		<li>
			<strong><a href="/plugins/zotflow">ZotFlow</a></strong>
			<a href={link.zotflow}>syncs both ways with your online Zotero library</a> using an API key
			that can change it, although you can set a library to read-only, and its support for phones is
			limited. Its updates rewrite the note
			<a href={link.zotflowCode}>except blocks your template marks to keep</a>, so the warning above
			applies here too.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		We would be surer of ZotLit with several accounts of months of use, or if its default note saved
		highlights as text. A new maintainer and release for Zotero Integration would make it a fair
		first choice again, while a Zotero update that stops it working would end our advice to stay.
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
	.picture.notes {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px;
	}
	.notes .panel {
		display: flex;
		flex-direction: column;
		gap: 8px;
		overflow-wrap: anywhere;
	}
	.notes small {
		margin-top: auto;
	}
	h3 {
		margin-top: 18px;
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
		.picture.notes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
