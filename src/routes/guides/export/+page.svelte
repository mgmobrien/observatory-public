<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const help = 'https://github.com/obsidianmd/obsidian-help/blob/master/en';
	const bep = 'https://github.com/l1xnan/obsidian-better-export-pdf';
	const pandocManual = 'https://github.com/jgm/pandoc/blob/main/MANUAL.txt';
	const links = `${forum}/pdf-export-make-links-within-same-document-functional/16384`;
	const numbers = `${forum}/add-page-numbers-to-pdf-export/32525`;
	const word = `${forum}/export-to-docx/40230`;
	const copy = `${forum}/copy-and-paste-rendered-version-no-markdown-from-the-editor/74252`;

	const link = {
		pdfHelp: `${help}/Linking%20notes%20and%20files/PDFs.md`,
		comments: `${help}/Editing%20and%20formatting/Basic%20formatting%20syntax.md`,
		embeds: `${help}/Linking%20notes%20and%20files/Embed%20files.md`,
		outline: `${forum}/export-to-pdf-export-should-include-a-document-toc-use-headings-as-bookmarks-in-the-pdf-table-of-content/9282`,
		links,
		lajawi: `${links}/96`,
		jtom: `${links}/74`,
		tayhansolo: `${links}/95`,
		numbers,
		craig: `${numbers}/3`,
		sthiessen: `${numbers}/4`,
		mangobee: `${numbers}/15`,
		dlongm: `${numbers}/17`,
		asked2026: `${numbers}/21`,
		sam: 'https://news.ycombinator.com/item?id=43234194',
		tizio: 'https://news.ycombinator.com/item?id=38233948',
		bepReadme: bep,
		bepExport: `${bep}/blob/master/docs/export.md`,
		bepHeader: `${bep}/blob/master/docs/header-footer.md`,
		bepFolder: `${bep}/blob/master/docs/folder.md`,
		bepStyle: `${bep}/blob/master/docs/style.md`,
		bepCode: `${bep}/blob/master/src/main.ts`,
		bepEach: `${bep}/blob/master/src/components/PdfPreview.svelte`,
		bepManifest: `${bep}/blob/master/manifest.json`,
		pandocInstall: 'https://github.com/jgm/pandoc/blob/main/INSTALL.md',
		pandocManual,
		typst: 'https://github.com/typst/typst#installation',
		pyrodusk: `${word}/4`,
		janpeeters: `${word}/2`,
		pauderiba: `${word}/5`,
		maciej: `${forum}/plugin-docx-exporter-with-phone-ipad-support/103865/3`,
		pandocPlugin: 'https://github.com/OliverBalfour/obsidian-pandoc#readme',
		pandocPluginCode: 'https://github.com/OliverBalfour/obsidian-pandoc/blob/master/pandoc.ts',
		pandocPluginMain: 'https://github.com/OliverBalfour/obsidian-pandoc/blob/master/main.ts',
		pandocPluginDefaults: 'https://github.com/OliverBalfour/obsidian-pandoc/blob/master/global.ts',
		pandocGui: 'https://github.com/pan4ratte/obsidian-pandoc-gui#readme',
		pandocGuiWindow:
			'https://github.com/pan4ratte/obsidian-pandoc-gui/blob/main/src/ui/dialogs/ExportDialog.tsx',
		pandocGuiTemplates:
			'https://github.com/pan4ratte/obsidian-pandoc-gui/blob/main/src/templates/export_templates.ts',
		enhancing: 'https://community.obsidian.md/plugins/obsidian-enhancing-export',
		list: 'https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json',
		toword: 'https://github.com/PixeroJan/obsidian-toword#readme',
		towordCode: 'https://github.com/PixeroJan/obsidian-toword/blob/main/converter-mobile.ts',
		towordSave: 'https://github.com/PixeroJan/obsidian-toword/blob/main/main.ts',
		docx: 'https://github.com/kanshurichard/obsidian-docx-exporter#readme',
		docxCode: 'https://github.com/kanshurichard/obsidian-docx-exporter/blob/master/main.ts',
		plus: 'https://github.com/michellegdyason/docx-exporter-plus#readme',
		plusCode: 'https://github.com/michellegdyason/docx-exporter-plus/blob/main/main.ts',
		plusManifest: 'https://github.com/michellegdyason/docx-exporter-plus/blob/main/manifest.json',
		studio: 'https://github.com/megatronjeremy/docx-export-studio#readme',
		copyHtml: 'https://github.com/mvdkwast/obsidian-copy-as-html#readme',
		copyStaff: `${copy}/32`,
		copyBefore: `${copy}/21`
	};

	const options = ['Obsidian’s Export to PDF', 'Better Export PDF', 'Pandoc, typed by you'];
	const rows = [
		['What you can send', 'PDF', 'PDF', 'Word, or PDF with Typst or LaTeX added'],
		[
			'Page numbers, headers and footers',
			'No setting for them',
			'Yes, with numbers on by default',
			'Numbers in PDF with one option; in Word, from a template you make'
		],
		[
			'Clickable outline of headings',
			'No',
			'Yes',
			'Word headings, or PDF bookmarks'
		],
		[
			'Links to a heading, such as [[#Costs]]',
			'Look like links but do nothing',
			'Work',
			'Broken in Word, and they stopped our Typst PDF'
		],
		[
			'Links to other notes',
			'Lead nowhere for your reader',
			'Work only if that note is in the same PDF',
			'Lead nowhere for your reader'
		],
		['Embedded notes', 'Included', 'Included', 'Left out, only the name appears'],
		['Callouts', 'Drawn as callouts', 'Drawn as callouts', 'Plain quotes with [!note] showing'],
		[
			'Images',
			'Included',
			'Included, and very wide ones can be clipped',
			'Included if Pandoc is told their folder; a width such as |300 is ignored'
		],
		['Maths', 'As Obsidian draws it', 'As Obsidian draws it', 'Real equations you can edit in Word'],
		['Your %% comments %%', 'Hidden', 'Hidden', 'Printed for your reader to see'],
		[
			'Several notes in one file',
			'Embed them in one note',
			'A folder, or a list note',
			'Name each file in the command'
		],
		['Phone', 'Yes, from Obsidian 1.15', 'No', 'No'],
		['What you install', 'Nothing', 'One plugin', 'Pandoc, and Typst for PDF'],
		['Latest release', 'Part of Obsidian', 'November 2026', 'December 2026']
	];

	// Versions that were new when they appeared, per month from January 2025
	const releases = [
		{
			name: 'Better Export PDF',
			id: 'better-export-pdf',
			months: [2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 1, 0, 0, 0, 2, 0]
		},
		{
			name: 'Pandoc Plugin',
			id: 'obsidian-pandoc',
			empty: 'None since 2022',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Pandoc GUI',
			id: 'pandoc-gui',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 7, 1, 1]
		},
		{
			name: 'Enhancing Export',
			id: 'obsidian-enhancing-export',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 3, 1, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0]
		},
		{
			name: 'ToWord',
			id: 'to-word',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'DOCX Exporter',
			id: 'docx-exporter',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		}
	];

	const format =
		'"markdown+wikilinks_title_after_pipe+mark+hard_line_breaks+lists_without_preceding_blankline-blank_before_header-blank_before_blockquote-implicit_figures"';
	const inputs = `pandoc -f ${format} "My note.md" --resource-path . --resource-path attachments`;
	const shellName = (end: string) => `-o "export-$(date +%Y%m%d-%H%M%S).${end}"`;
	const windowsName = (end: string) => `-o "export-$(Get-Date -Format yyyyMMdd-HHmmss).${end}"`;
	const toPdf = '--pdf-engine=typst -V page-numbering=1';
	const wordMac = `${inputs} ${shellName('docx')}`;
	const wordWindows = `${inputs} ${windowsName('docx')}`;
	const pdfMac = `${inputs} ${toPdf} ${shellName('pdf')}`;
	const pdfWindows = `${inputs} ${toPdf} ${windowsName('pdf')}`;
	const notes = `pandoc -f ${format} --file-scope "First note.md" "Second note.md" -M "title=My report" --resource-path . --resource-path attachments`;
	const severalMac = `${notes} ${shellName('docx')}`;
	const severalWindows = `${notes} ${windowsName('docx')}`;

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['PDFs and Export to PDF', link.pdfHelp],
				['Comments', link.comments],
				['Embedding notes', link.embeds],
				['Community plugin list', link.list],
				['Forum: request for a PDF outline', link.outline],
				['Forum: request for working links in PDF', link.links],
				['Forum: request for page numbers', link.numbers],
				['Staff on copying formatted text, 2026', link.copyStaff]
			]
		},
		{
			name: 'Better Export PDF',
			links: [
				['README', link.bepReadme],
				['Exporting one note', link.bepExport],
				['Headers and footers', link.bepHeader],
				['Folders and several notes', link.bepFolder],
				['Styles and page breaks', link.bepStyle],
				['Default settings, in code', link.bepCode],
				['Exporting each file in a folder, in code', link.bepEach],
				['Manifest', link.bepManifest]
			]
		},
		{
			name: 'Pandoc and Typst',
			links: [
				['Installing Pandoc', link.pandocInstall],
				['Pandoc manual', link.pandocManual],
				['Installing Typst', link.typst]
			]
		},
		{
			name: 'Other plugins',
			links: [
				['Pandoc Plugin', link.pandocPlugin],
				['Pandoc Plugin: how it writes files', link.pandocPluginCode],
				['Pandoc Plugin: how it names files', link.pandocPluginMain],
				['Pandoc Plugin: default settings, in code', link.pandocPluginDefaults],
				['Pandoc GUI', link.pandocGui],
				['Pandoc GUI: export window, in code', link.pandocGuiWindow],
				['Pandoc GUI: export templates, in code', link.pandocGuiTemplates],
				['Enhancing Export', link.enhancing],
				['ToWord', link.toword],
				['ToWord: conversion code', link.towordCode],
				['ToWord: how it saves', link.towordSave],
				['DOCX Exporter', link.docx],
				['DOCX Exporter code', link.docxCode],
				['DOCX Exporter Plus', link.plus],
				['DOCX Exporter Plus code', link.plusCode],
				['DOCX Exporter Plus manifest', link.plusManifest],
				['DOCX Export Studio', link.studio],
				['Copy Document as HTML', link.copyHtml]
			]
		},
		{
			name: 'People who use them',
			links: [
				['sthiessen, 2022', link.sthiessen],
				['tizio13, 2023', link.tizio],
				['SamCoding, 2025', link.sam],
				['lajawi, March 2026', link.lajawi],
				['MangoBee, 2024', link.mangobee],
				['dlongm01, 2024', link.dlongm],
				['jtom, 2024', link.jtom],
				['tayhansolo, January 2026', link.tayhansolo],
				['A request for page numbers, August 2026', link.asked2026],
				['Craig on Pandoc, 2022', link.craig],
				['Pyrodusk, 2023', link.pyrodusk],
				['janpeeters, 2023', link.janpeeters],
				['maciej1, 2025', link.maciej],
				['pauderiba on Enhancing Export, 2023', link.pauderiba],
				['bwat47 on copying, 2025', link.copyBefore]
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Better Export PDF releases and downloads', '/plugins/better-export-pdf'],
				['Pandoc Plugin releases and downloads', '/plugins/obsidian-pandoc'],
				['Pandoc GUI releases and downloads', '/plugins/pandoc-gui'],
				['Enhancing Export releases and downloads', '/plugins/obsidian-enhancing-export'],
				['ToWord releases and downloads', '/plugins/to-word'],
				['DOCX Exporter releases and downloads', '/plugins/docx-exporter'],
				['How should you publish your notes as a website?', '/guides/publish-notes']
			]
		}
	];
</script>

<GuideLayout slug="export" {sources}>
	<svelte:fragment slot="lead"
		>If the other person only needs to read your note, start with Obsidian’s own Export to PDF, and
		use the Better Export PDF plugin when you want page numbers, a clickable outline or working links
		between headings. If they need to edit it, make a Word file with Pandoc, and compare that file with
		your note before you send it, because Pandoc can leave text out without saying so.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span><i class="green"></i>Your reader gets this</span>
			<span><i class="missing"></i>Missing</span>
		</p>
		<div class="picture ways">
			<div class="panel">
				<p class="heading">Obsidian’s Export to PDF</p>
				<p class="where">They read it</p>
				<div class="sheet">
					<b>Trip plan</b>
					<span class="missing">Outline</span>
					<span class="missing">See Costs ↓ (does nothing)</span>
					<span class="missing">Page number</span>
				</div>
			</div>
			<div class="panel">
				<p class="heading">Better Export PDF</p>
				<p class="where">They read it and find their way</p>
				<div class="sheet">
					<b>Trip plan</b>
					<span class="green">Outline</span>
					<span class="green">See Costs ↓</span>
					<span class="green">1 / 3</span>
				</div>
			</div>
			<div class="panel">
				<p class="heading">Pandoc to Word</p>
				<p class="where">They change it</p>
				<div class="sheet">
					<b>Trip plan</b>
					<span class="green">Text they can edit</span>
					<span class="green">Word’s own headings</span>
					<span class="missing">Callout styling</span>
				</div>
			</div>
		</div>
		<figcaption class="small">
			The question that decides it is whether your reader will only read the note or also change it.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>To be read: Export to PDF</h2>
			<p>
				It is built in, and since version 1.15 it <a href={link.pdfHelp}>works on phones too</a>. You
				choose the paper size, margins and scale, and the result looks much like your note in light
				colors.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.tizio}>tizio13</a> wrote that the PDF keeps the styling you see on screen, and
				<a href={link.sthiessen}>sthiessen</a> found it did a better job than the Pandoc plugin, while
				still missing page numbers. The main complaint is links:
				<a href={link.sam}>SamCoding</a> in 2025 and <a href={link.lajawi}>lajawi</a> in March 2026
				found that internal links did not work in the PDF.
			</p>
		</div>
		<div>
			<h2>For long documents: Better Export PDF</h2>
			<p>
				<a href="/plugins/better-export-pdf">Better Export PDF</a> adds
				<a href={link.bepReadme}>a preview, page numbers, an outline and links that work</a>, and can
				join a folder of notes into one PDF. It <a href={link.bepManifest}>runs on computers only</a>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.mangobee}>MangoBee</a> and <a href={link.dlongm}>dlongm01</a> used it for page
				numbers, and <a href={link.jtom}>jtom</a> and <a href={link.tayhansolo}>tayhansolo</a> for
				working links. Its own documentation warns that with “Save next to the note” turned on it
				<a href={link.bepExport}>replaces a PDF of the same name without asking</a>, so leave that
				off, as it is by default. Its folder command “Export each file to PDF” also
				<a href={link.bepEach}>writes into the folder you pick without asking</a>, so pick an empty
				one.
			</p>
		</div>
		<div>
			<h2>To be edited: a Word file from Pandoc</h2>
			<p>
				Pandoc is a free program that converts documents, and one typed command gives you a Word
				file with real headings, lists, tables and editable equations.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.maciej}>maciej1</a> got properly styled paragraphs from Pandoc where an early
				version of a simpler plugin did not. We are only leaning, because
				<a href={link.janpeeters}>janpeeters</a> found it unfriendly, <a href={link.craig}>Craig</a>
				struggled with embeds and images, and <a href={link.pyrodusk}>Pyrodusk</a> favoured the
				Pandoc Plugin over the command line. That plugin
				<a href={link.pandocPluginDefaults}>converts the page as Obsidian draws it</a> by default, so
				what we found with typed commands may not apply to it.
			</p>
		</div>
	</div>

	<h2>Check these before you send it</h2>
	<p>
		We ran Pandoc 3.9 on test notes, and the most serious problem was that text can vanish without
		any warning. Pandoc can take what sits between two <code>---</code> lines for
		<a href={link.pandocManual}>a block of settings</a>, and in our runs lines such as
		<code>Owner: Sam</code>, or a lone heading, were then missing from the file. Other text in that
		position turned into a table or stopped Pandoc with a YAML error. Leave an empty line before and
		after each <code>---</code> in the body of your note (not the pair around the properties at the
		very top), and compare the finished file with your note from top to bottom. Text that looks like code can vanish too: in our run <code>C:\Users\sam</code> came out as <code>C:</code>, and <code>&lt;your name&gt;</code> disappeared.
	</p>
	<p>
		Other things reach your reader in a form you may not want. Text between <code>%%</code> marks,
		which Obsidian <a href={link.comments}>hides outside editing view</a>, was printed, and a heading
		inside those marks became a real heading. An <a href={link.embeds}>embedded note</a> written as
		<code>![[Other note]]</code> came out as just its name, and callouts became plain quotes that still
		showed their <code>[!note]</code> labels. The properties <code>title</code>, <code>author</code>,
		<code>date</code>, <code>subtitle</code> and <code>abstract</code> were printed, as were block IDs
		such as <code>^abc123</code>, while Mermaid diagrams and Dataview queries came out as code. Make
		your changes in a duplicate of the note if you want to keep the original as it is.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s <a href={link.pdfHelp}>export help</a> and the forum requests for
		<a href={link.numbers}>page numbers</a>, an <a href={link.outline}>outline</a> and
		<a href={link.links}>links</a>, Better Export PDF’s <a href={link.bepReadme}>documentation</a>, and
		our own runs of Pandoc on Linux. We have not tested any plugin, and what the two PDF exports do
		with callouts, maths and embeds is what we expect from their printing your formatted note. For
		websites, see our <a href="/guides/publish-notes">guide to publishing notes</a>.
	</p>

	<h2>How often each plugin has been released</h2>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		New versions per month from our daily records, to December 22, 2026, all on the same scale.
		Versions that already existed on the first day we saw a plugin count as one. A quiet plugin may
		still work.
	</p>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Export to PDF</h3>
			<ol>
				<li>Open the note.</li>
				<li>
					Open the command palette and choose <a href={link.pdfHelp}>“Export to PDF...”</a>.
				</li>
				<li>Choose the page size and margin, then select Export to PDF.</li>
				<li>Choose where to save it, using a new name if a file is already there.</li>
			</ol>
		</div>
		<div>
			<h3>Better Export PDF</h3>
			<ol>
				<li>Install and enable Better Export PDF from the community plugins.</li>
				<li>
					Open the note and run
					<a href={link.bepExport}>“Better Export PDF: Export Current File to PDF”</a>.
				</li>
				<li>Check the preview, click Export and choose where to save it.</li>
			</ol>
			<p class="small">
				To join notes in your own order, make a note with <code>toc: true</code> in its properties and
				<a href={link.bepFolder}>a list of links to them</a>, then export that note.
			</p>
		</div>
		<div>
			<h3>Pandoc</h3>
			<ol>
				<li><a href={link.pandocInstall}>Install Pandoc</a>, or update it if yours is old.</li>
				<li>Open a terminal in your vault folder.</li>
				<li>
					Paste a command from below, with your note’s name, and its folder if it is in one, in place of <code>My note.md</code> and
					your attachments folder in place of <code>attachments</code>. An image stored beside a note
					in a subfolder is not found unless you also add <code>--resource-path</code> and that
					folder’s name.
				</li>
				<li>
					Open the new file in the vault folder, whose name starts with <code>export-</code>, and
					compare it with your note.
				</li>
			</ol>
		</div>
	</div>

	<h3 class="apart">A Word file</h3>
	<p>On a Mac or Linux:</p>
	<pre class="wrap">{wordMac}</pre>
	<p>In Windows PowerShell:</p>
	<pre class="wrap">{wordWindows}</pre>
	<p class="small">
		The command reads your note and writes a new file named after the date and time, so it replaces
		neither your note nor an earlier export. The long <code>-f</code> part
		<a href={link.pandocManual}>tells Pandoc to read wikilinks, highlights and line breaks</a> more as
		Obsidian does, and its last item, <code>-implicit_figures</code>, stops a caption such as the file
		name appearing under a picture.
	</p>

	<h3 class="apart">A PDF with page numbers and bookmarks</h3>
	<p><a href={link.typst}>Install Typst</a> as well, then use this on a Mac or Linux:</p>
	<pre class="wrap">{pdfMac}</pre>
	<p>In Windows PowerShell:</p>
	<pre class="wrap">{pdfWindows}</pre>
	<p class="small">
		If it stops with “label does not exist” or “missing argument: body”, your note has a link to a
		heading or a block, such as <code>[[#Costs]]</code>. Take those links out of a copy of the note,
		put the copy’s name in the command in place of <code>My note.md</code> and run it again. For links
		to headings, you can use Better Export PDF instead.
	</p>

	<h3 class="apart">Several notes in one Word file</h3>
	<p>List them in the order you want, like this on a Mac or Linux:</p>
	<pre class="wrap">{severalMac}</pre>
	<p>In Windows PowerShell:</p>
	<pre class="wrap">{severalWindows}</pre>

	<h2>Other ways</h2>
	<h3>Copy and paste a passage</h3>
	<p>
		For a few paragraphs, switch the note to reading view, select the text, copy it and paste it into
		Word or Google Docs. Obsidian staff wrote in February 2026 that from version 1.12.2
		<a href={link.copyStaff}>an ordinary copy would carry the formatting</a>, which
		<a href={link.copyBefore}>often got lost before</a>. Check that pictures arrived. For a whole note
		with images, <a href="/plugins/copy-document-as-html">Copy Document as HTML</a>
		<a href={link.copyHtml}>packs them into what you copy</a>, on computers only, and it has had no
		release since June 2024.
	</p>

	<h3 class="apart">Buttons for Pandoc</h3>
	<ul>
		<li>
			<strong><a href="/plugins/pandoc-gui">Pandoc GUI</a></strong> is the most active choice here. Its
			developer says it
			<a href={link.pandocGui}>writes in embedded notes, keeps highlights and can run on a phone</a>.
			It dates from August 2026 and we found no accounts from people using it. In its export window,
			turn on “Overwrite confirmation”, which
			<a href={link.pandocGuiWindow}>is off until you do</a>. Do not export to Markdown into the
			note’s own folder, where it saves by default, because the
			<a href={link.pandocGuiTemplates}>new file takes your note’s name</a> and would overwrite your
			note. We expect the warning about <code>---</code> lines to apply here too.
		</li>
		<li>
			<strong><a href="/plugins/obsidian-pandoc">Pandoc Plugin</a></strong> has had far more reported
			downloads, about 577,000, but no release since September 2022. It needs Pandoc installed, saves
			<code>Report.docx</code> beside <code>Report.md</code>, and
			<a href={link.pandocPluginCode}>replaces an existing file of that name</a>.
		</li>
		<li>
			<strong><a href="/plugins/obsidian-enhancing-export">Enhancing Export</a></strong>, which
			<a href={link.pauderiba}>a forum user recommended in 2023</a>, also needs Pandoc. Its
			<a href={link.enhancing}>page is still up</a>, but it has been
			<a href={link.list}>missing from the plugin list you install from</a> since November 30, 2026,
			and we found no published reason.
		</li>
	</ul>

	<h3 class="apart">Word files without installing Pandoc</h3>
	<p>
		These matter most on a phone. <a href={link.towordSave}>ToWord</a> and
		<a href={link.plusCode}>DOCX Exporter Plus</a> replace a Word file of the same name without
		asking, so move or rename the old one first. <a href={link.docxCode}>DOCX Exporter</a> asks.
	</p>
	<ul>
		<li>
			<a href="/plugins/to-word">ToWord</a> <a href={link.toword}>works on phones</a>, but its code
			<a href={link.towordCode}>turns maths into plain text</a>, and we found nothing in it that hides
			<code>%%</code> comments or pulls in embedded notes.
		</li>
		<li>
			<a href="/plugins/docx-exporter">DOCX Exporter</a> <a href={link.docx}>also works on phones</a>,
			but has had no release since December 2025.
		</li>
		<li>
			<a href="/plugins/docx-exporter-plus">DOCX Exporter Plus</a>
			<a href={link.plus}>includes embedded notes</a> and runs on computers only.
		</li>
		<li>
			<a href="/plugins/docx-export-studio">DOCX Export Studio</a>, from October 2026, numbers new
			files instead of replacing old ones and makes equations, on computers only. Its developer says
			<a href={link.studio}>it has not been tried in Microsoft Word</a>, and footnotes need a $12
			upgrade.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If Obsidian’s export gained <a href={link.numbers}>page numbers</a> and
		<a href={link.links}>working links</a>, most people would not need a plugin for PDF, and people were
		<a href={link.asked2026}>still asking for the first</a> in August 2026. A Word export with a longer
		record, or accounts from people using Pandoc GUI, could also replace the typed command as our
		suggestion.
	</p>
</GuideLayout>

<style lang="postcss">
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
		border-radius: 4px;
		vertical-align: -3px;
	}
	.missing {
		border: 1px dashed hsl(var(--muted-foreground));
		color: hsl(var(--muted-foreground));
	}
	.picture.ways {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px;
	}
	.sheet {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-top: 8px;
		padding: 14px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
	}
	.sheet span {
		padding: 6px 10px;
		border-radius: 8px;
	}
	.where {
		margin: 0;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.apart {
		margin-top: 28px;
	}
	ol {
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
	@media (max-width: 860px) {
		.picture.ways {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
