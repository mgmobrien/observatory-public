<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = [
		'Mind Map',
		'Outline Mindmap',
		'Excalidraw with Mindmap Builder',
		'Canvas with Canvas Mindmap'
	];
	const rows = [
		[
			'Best for',
			'Seeing a note you already have as a map',
			'Rearranging a long note by its headings',
			'A map you draw, with pictures and sketches',
			'Cards you want to place yourself'
		],
		[
			'Can you edit the map?',
			'No, you edit the note',
			'Yes, and the note changes with it',
			'Yes, in the drawing',
			'Yes, on the canvas'
		],
		[
			'What is saved',
			'Nothing new',
			'Your note, plus view settings kept by the plugin',
			'A drawing file ending .excalidraw.md',
			'A .canvas file'
		],
		[
			'Reads as plain Markdown?',
			'Yes, it is your note',
			'Yes, it is your note',
			'Typed words do, the drawing is compressed',
			'No, it is JSON'
		],
		[
			'On a phone',
			'Listed for phones',
			'Yes, maps open locked at first',
			'Yes',
			'Listed for phones, though built around keys such as Tab'
		],
		[
			'Getting it out',
			'None that still works, going by its code',
			'PNG, SVG or PDF',
			'Pictures, or copy the map as a Markdown list',
			'Canvas saves a PNG, on a computer only'
		],
		['Latest release', 'December 2020', 'December 2026', 'December 2026', 'September 2024']
	];

	/** Versions per month, January 2024 to December 22, 2026, from our daily records. */
	const releases = [
		{
			name: 'Mind Map',
			id: 'obsidian-mind-map',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Outline Mindmap',
			id: 'outline-mindmap',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 4, 1, 5, 2]
		},
		{
			name: 'Excalidraw',
			id: 'obsidian-excalidraw-plugin',
			months: [5, 5, 4, 6, 6, 4, 6, 2, 5, 4, 5, 6, 3, 2, 3, 2, 6, 2, 4, 5, 2, 2, 3, 4, 5, 4, 4, 2, 11, 7, 4, 4, 6, 1, 4, 2]
		},
		{
			name: 'Canvas Mindmap',
			id: 'canvas-mindmap',
			months: [6, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Markmind',
			id: 'obsidian-markmind',
			months: [2, 0, 4, 1, 2, 3, 1, 3, 2, 2, 2, 2, 0, 1, 1, 3, 1, 4, 3, 3, 3, 3, 5, 3, 3, 1, 2, 2, 3, 3, 2, 2, 12, 1, 1, 0]
		},
		{
			name: 'Enhancing Mindmap',
			id: 'obsidian-enhancing-mindmap',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Mindmap NextGen',
			id: 'obsidian-mindmap-nextgen',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 4, 4, 1, 0, 2, 0, 0, 0, 3, 2, 2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0]
		}
	];

	const sample = `# Trip to Como

## Travel
- Train from Milan
- Ferry to Varenna

## Stay
- Book two nights`;

	const mermaid = '```mermaid\nmindmap\n  root((Trip to Como))\n    Travel\n      Train\n      Ferry\n    Stay\n```';

	const forum = 'https://forum.obsidian.md/t';
	const om = 'https://github.com/cimuyang/outline-mindmap';
	const ex = 'https://github.com/zsviczian/obsidian-excalidraw-plugin';
	const page = 'https://community.obsidian.md/plugins';

	const link = {
		mmReadme: 'https://github.com/lynchjames/obsidian-mind-map',
		mmCode: 'https://github.com/lynchjames/obsidian-mind-map/blob/main/src/mindmap-view.ts',
		mmPage: `${page}/obsidian-mind-map`,
		obsidianChanges: 'https://github.com/obsidianmd/obsidian-api/blob/master/CHANGELOG.md',
		canvasHelp: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Canvas.md',
		omCode: `${om}/blob/main/main.js`,
		omReadme: om,
		omManifest: `${om}/blob/main/manifest.json`,
		omForum: `${forum}/117888`,
		builder: `${ex}/blob/master/ea-scripts/Mindmap%20Builder.md`,
		exReadme: ex,
		exCommands: `${ex}/blob/master/src/core/managers/CommandManager.ts`,
		cm: 'https://github.com/quorafind/Obsidian-Canvas-MindMap',
		cmPage: `${page}/canvas-mindmap`,
		list: 'https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json',
		markmind: 'https://github.com/MarkMindCkm/obsidian-markmind',
		markmindManual:
			'https://github.com/MarkMindCkm/obsidian-markmind/blob/main/docs/%E7%94%A8%E6%88%B7%E6%89%8B%E5%86%8C.md',
		enhancing: 'https://github.com/markmindckm/obsidian-enhancing-mindmap',
		gogoga: 'https://github.com/JackWeiGogoga/gogoga-mindmap',
		gogogaCode: 'https://github.com/JackWeiGogoga/gogoga-mindmap/blob/main/src/merge.ts',
		mapdown: 'https://github.com/leftlive/mapdown',
		mapdownCode: 'https://github.com/leftlive/mapdown/blob/main/src/view/MapView.ts',
		simple: 'https://github.com/wanglin2/obsidian-simplemindmap',
		elixir: 'https://github.com/SSShooter/obsidian-mindmap',
		elixirCode: 'https://github.com/SSShooter/obsidian-mindmap/blob/master/src/MindMapView.ts',
		advanced: 'https://github.com/Developer-Mike/obsidian-advanced-canvas',
		lobster: `${forum}/9929/22`,
		caroline: `${forum}/71176/2`,
		cow: `${forum}/74001`,
		empty: `${forum}/9929/42`,
		ward: `${forum}/9929/31`,
		byHand: `${forum}/99569/8`,
		schmolch: `${forum}/99569/10`,
		skate: `${forum}/117888/13`,
		grimoire: `${forum}/111648/2`,
		bmw: `${forum}/102933`,
		uninstalled: `${forum}/20673/17`,
		zoom: `${forum}/20673/16`,
		activationMay: `${forum}/25467/30`,
		activationAugust: `${forum}/25467/31`,
		activationJanuary: `${forum}/25467/32`,
		mermaidForum: `${forum}/64154`
	};

	const sources: SourceGroup[] = [
		{
			name: 'The plugins',
			links: [
				['Mind Map readme', link.mmReadme],
				['Mind Map code', link.mmCode],
				['Mind Map plugin page', link.mmPage],
				['Obsidian’s API changelog', link.obsidianChanges],
				['Obsidian’s help on Canvas', link.canvasHelp],
				['Outline Mindmap readme', link.omReadme],
				['Outline Mindmap manifest', link.omManifest],
				['Outline Mindmap code, as built', link.omCode],
				['Excalidraw readme', link.exReadme],
				['Excalidraw commands, in code', link.exCommands],
				['Mindmap Builder script and notes', link.builder],
				['Canvas Mindmap readme', link.cm],
				['Canvas Mindmap plugin page', link.cmPage],
				['Markmind readme', link.markmind],
				['Markmind manual, in Chinese', link.markmindManual],
				['Enhancing Mindmap readme', link.enhancing],
				['gogoga Mind Map readme', link.gogoga],
				['gogoga Mind Map code that writes to notes', link.gogogaCode],
				['Mapdown readme', link.mapdown],
				['Mapdown code that converts a note', link.mapdownCode],
				['Simple mind map readme, in Chinese', link.simple],
				['Mind Elixir Mind Map readme', link.elixir],
				['Mind Elixir Mind Map code', link.elixirCode],
				['Advanced Canvas readme', link.advanced],
				['Obsidian’s list of community plugins', link.list]
			]
		},
		{
			name: 'People on the Obsidian forum',
			links: [
				['Lobster on Mind Map, 2021', link.lobster],
				['CarolineMathieson on Mind Map, 2023', link.caroline],
				['c0wpoke3 on Mind Map, 2024', link.cow],
				['thaikienkhai, an empty map, 2025', link.empty],
				['Ward on moving to Canvas, 2022', link.ward],
				['anon54506480, placing cards by hand, 2025', link.byHand],
				['schmolch on mind maps on Canvas, 2025', link.schmolch],
				['Outline Mindmap’s forum thread', link.omForum],
				['skiboardskeet on Outline Mindmap, 2026', link.skate],
				['Grimoire on Mindmap Builder, 2026', link.grimoire],
				['bmwr1200c on Excalidraw, 2025', link.bmw],
				['ichmoimeyo on Enhancing Mindmap, 2023', link.uninstalled],
				['Delbruck on Enhancing Mindmap, 2023', link.zoom],
				['joecy1 on Markmind activation, 2024', link.activationMay],
				['s.marta on Markmind activation, 2024', link.activationAugust],
				['Willy.howden on Markmind, 2025', link.activationJanuary],
				['Mermaid mind maps in Obsidian, 2023', link.mermaidForum]
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Mind Map releases and downloads', '/plugins/obsidian-mind-map'],
				['Outline Mindmap releases and downloads', '/plugins/outline-mindmap'],
				['Excalidraw releases and downloads', '/plugins/obsidian-excalidraw-plugin'],
				['Canvas Mindmap releases and downloads', '/plugins/canvas-mindmap'],
				['Markmind releases and downloads', '/plugins/obsidian-markmind'],
				['Simple mind map releases and downloads', '/plugins/simple-mind-map'],
				['Enhancing Mindmap releases and downloads', '/plugins/obsidian-enhancing-mindmap'],
				['Mindmap NextGen releases and downloads', '/plugins/obsidian-mindmap-nextgen'],
				['Should you draw in Excalidraw, Canvas or something else?', '/guides/drawing-and-canvas']
			]
		}
	];
</script>

<GuideLayout slug="mind-maps" {sources}>
	<svelte:fragment slot="lead"
		>If you only want to see a note as a mind map, use Mind Map, which is old but never changes your
		note. If you want to rearrange the note by dragging the map, try Outline Mindmap on a copy first,
		and if you want to draw a map freely, use Mindmap Builder inside Excalidraw.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span class="swatch green"></span> Your own note
			<span class="swatch orange"></span> A separate drawing file
		</p>
		<div class="picture trio">
			<div class="panel">
				<p class="heading">Mind Map: look at it</p>
				<div class="green file">
					<strong>Trip.md</strong><span># Trip</span><span>## Travel</span><span>## Stay</span>
				</div>
				<p class="arrow">↓ one way</p>
				<div class="tree"><b>Trip</b><span><i>Travel</i><i>Stay</i></span></div>
				<p class="answer">The map cannot change your note.</p>
			</div>
			<div class="panel">
				<p class="heading">Outline Mindmap: edit it</p>
				<div class="green file">
					<strong>Trip.md</strong><span># Trip</span><span>## Travel</span><span>## Stay</span>
				</div>
				<p class="arrow">↑↓ both ways</p>
				<div class="tree"><b>Trip</b><span><i>Travel</i><i>Stay</i></span></div>
				<p class="answer">Dragging rewrites your note, and Delete removes whole sections.</p>
			</div>
			<div class="panel">
				<p class="heading">Excalidraw: draw it</p>
				<div class="orange file">
					<strong>Trip.excalidraw.md</strong><span>shapes and lines, compressed</span>
				</div>
				<p class="arrow">↑↓ both ways</p>
				<div class="tree"><b>Trip</b><span><i>Travel</i><i>Stay</i></span></div>
				<p class="answer">The map is its own file, apart from your notes.</p>
			</div>
		</div>
		<figcaption class="small">
			An invented example, not a screenshot. What separates them is whether the map can change a note
			you care about.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Only look: Mind Map</h2>
			<p>
				<a href="/plugins/obsidian-mind-map">Mind Map</a> opens a map beside your note, built from its
				headings and lists, and follows you as you move between notes. It
				<a href={link.mmCode}>reads the file and draws it</a>, so you cannot break a note with it. Its
				<a href={link.mmPage}>last release was in December 2020</a>, although it is still listed and
				had about 186,000 reported downloads in the year to December 22, 2026.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.lobster}>Lobster</a> praised it in 2021,
				<a href={link.caroline}>CarolineMathieson</a> described using it as a graphical table of
				contents in 2023, and <a href={link.cow}>c0wpoke3</a> loved the maps it made from bullet
				lists in 2024, while wishing to write that way too. In 2025
				<a href={link.empty}>thaikienkhai</a> got “no content found” and posted no solution. We found
				no accounts from 2026, and nobody is likely to fix it if an Obsidian update breaks it.
			</p>
		</div>
		<div>
			<h2>Edit the outline: Outline Mindmap</h2>
			<p>
				<a href="/plugins/outline-mindmap">Outline Mindmap</a> makes each heading a node, and when you
				drag a branch <a href={link.omReadme}>its paragraphs move with it</a>, with heading levels
				changing to match where you drop it. Pressing Delete or Backspace on a node
				<a href={link.omCode}>deletes the heading, all its paragraphs and its children</a> without
				asking for confirmation. Lists become nodes only if you turn that on. It keeps colors and
				layout in its own settings, so it adds no properties or hidden markers to your notes, and its
				floating table of contents beside your notes is on by default.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				We choose it for what it writes to your note, going by its documentation and code, and not
				because many people have reported on it. It appeared in August 2026 and has about 4,900
				reported downloads. Its developer
				<a href={link.omForum}>says it was vibe-coded beyond their ability to understand how it works</a>,
				and the one user comment we found is
				<a href={link.skate}>thanks for its search</a>, so keep a backup.
			</p>
		</div>
		<div>
			<h2>Draw freely: Mindmap Builder</h2>
			<p>
				<a href={link.builder}>Mindmap Builder</a> is a script for
				<a href="/plugins/obsidian-excalidraw-plugin">Excalidraw</a>. You add child and sibling nodes
				from the keyboard, it arranges the branches, and you can draw, add pictures or pin a branch
				where you want it. It can copy the map out as a Markdown list and paste one in.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.grimoire}>Grimoire</a> recommended it in March 2026, saying it had worked pretty
				well when they tried it a few weeks earlier. In 2025 <a href={link.bmw}>bmwr1200c</a> wrote
				that they had started to love Excalidraw and its mind mapping tool, without naming this
				script, while having trouble with links to notes titled in Sanskrit. Excalidraw is a large
				plugin, and our <a href="/guides/drawing-and-canvas">drawing guide</a> covers what you keep if
				you remove it.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the readmes of <a href={link.mmReadme}>Mind Map</a>,
		<a href={link.omReadme}>Outline Mindmap</a>, <a href={link.exReadme}>Excalidraw</a> and
		<a href={link.cm}>Canvas Mindmap</a>, the <a href={link.builder}>Mindmap Builder notes</a>,
		<a href={link.canvasHelp}>Obsidian’s help on Canvas</a> and the plugin pages for
		<a href={link.mmPage}>Mind Map</a> and <a href={link.cmPage}>Canvas Mindmap</a>. We have not
		tested any of them. Mind Map’s readme still offers to copy a picture of the map, but
		<a href={link.mmCode}>its code puts that command</a> on a menu hook that
		<a href={link.obsidianChanges}>Obsidian replaced in 2022</a>, so it very likely no longer appears.
	</p>

	<h2>Or lay the map out on Canvas</h2>
	<p>
		Obsidian’s Canvas lets you put cards anywhere and join them, and
		<a href="/plugins/canvas-mindmap">Canvas Mindmap</a> adds
		<a href={link.cm}>Tab for a child, Enter for a sibling</a> and automatic layout. One forum member,
		<a href={link.ward}>Ward</a>, wrote on the day Canvas launched in 2022 that it had changed things
		after ten years of trying mind mapping programs. In 2025
		<a href={link.byHand}>anon54506480</a> wrote that placing cards by hand takes a long time, and that
		Canvas Mindmap’s usability is far from ideal, while <a href={link.schmolch}>schmolch</a> wrote that
		a map on a canvas can fold but does not rearrange properly. The plugin has had no release since
		September 2024, so we would not build a large map around it. To get a picture out,
		<a href={link.canvasHelp}>Canvas exports a PNG on a computer</a> but not in the mobile app.
		<a href="/plugins/advanced-canvas">Advanced Canvas</a> is actively released, but what
		<a href={link.advanced}>its readme offers</a> is flowcharts and presentations rather than mind map
		keys.
	</p>

	<h2>Which are still being released</h2>
	<MonthlyReleases rows={releases} start={2024} />
	<p class="small mt-3">
		Versions per month from our daily records, to December 22, 2026, all on the same scale. Versions
		that already existed on the first day we saw a plugin count as one. Excalidraw’s releases are for
		the whole plugin, not the mind map script alone.
	</p>
	<p>
		If you have been told to install Mindmap NextGen, the newer viewer built on the same idea as Mind
		Map, you will not find it in
		<a href={link.list}>Obsidian’s list of community plugins</a>. It dropped out of our records on
		November 30, 2026, and we do not know why.
	</p>

	<h2>How to try each one</h2>
	<p>Back up your vault first, then make a new note called Trip with this in it:</p>
	<pre>{sample}</pre>
	<div class="three">
		<div>
			<h3>Mind Map</h3>
			<p>
				Install and enable Mind Map, open the Trip note and run
				<a href={link.mmReadme}><code>Mind Map: Preview the current note as a Mind Map</code></a>. The
				map opens in a split beside the note, and it redraws when you change the note.
			</p>
		</div>
		<div>
			<h3>Outline Mindmap</h3>
			<p>
				Install and enable Outline Mindmap, open the Trip note and run
				<a href={link.omReadme}><code>Outline Mindmap: Open mindmap in sidebar</code></a>. You will see
				only the three headings. In the plugin’s settings, under Outline structure, turn on “Show
				unordered list items as nodes” to add the bullets.
			</p>
			<p class="small">
				Drag Stay above Travel and check that its bullet moved with it in the note. Delete and
				Backspace remove a whole section at once, so use <code>Ctrl</code> or <code>⌘</code> with
				<code>Z</code> to undo a slip. The floating table of contents can be turned off in the
				plugin’s settings, and on a phone you need to unlock a map before editing it.
			</p>
		</div>
		<div>
			<h3>Mindmap Builder</h3>
			<ol>
				<li>Install and enable Excalidraw.</li>
				<li>
					Run <code>Excalidraw: Create new drawing - IN A NEW TAB</code>.
				</li>
				<li>
					With the drawing open, run
					<a href={link.exCommands}><code>Excalidraw: Install or update Excalidraw Scripts</code></a>
					and install Mindmap Builder.
				</li>
				<li>
					Still in the drawing, run the command whose name ends in <code>Mindmap Builder</code>.
				</li>
				<li>Copy the sample above and press Paste in the script’s side panel to make a map.</li>
			</ol>
			<p class="small">
				Excalidraw saves the drawing as its own file. The map is a copy of your note, so changing one
				does not change the other.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>With no plugin,</strong> Obsidian can draw a
			<a href={link.mermaidForum}>Mermaid mind map</a> that you type, or that an AI assistant writes
			from your note. It is a picture you edit as text. Paste this into any note:
			<pre>{mermaid}</pre>
		</li>
		<li>
			<strong>For an editor that does more,</strong>
			<a href="/plugins/gogoga-mindmap">gogoga Mind Map</a>
			<a href={link.gogoga}>edits headings and lists</a>, works on phones and exports PNG, SVG, PDF
			and XMind. It can add a <code>mindmap</code> property and, for colors and folding, small
			<code>%%</code> comments to your notes. Its code
			<a href={link.gogogaCode}>tries to rewrite only the lines you changed</a>, but writes the whole
			note again in its own format when it cannot merge an edit exactly. Delete or Backspace removes a
			node with everything under it, and renaming the central topic can rename your note. It has had
			about 250 versions since it appeared in October 2026, which probably also lifts its download
			count, so expect it to keep changing.
		</li>
		<li>
			<strong>Also new and editing the note itself:</strong>
			<a href="/plugins/mapdown">Mapdown</a> asks before converting an ordinary note and, unless you
			switch backups off, <a href={link.mapdownCode}>saves a copy beside it</a> before its first
			change. Converting adds two properties to the note, and Delete removes the
			<a href={link.mapdown}>selected nodes</a>. We read only parts of the code in Mapdown and gogoga,
			so we cannot say that either is safe, and you should try them on a copy.
		</li>
		<li>
			<strong>Be careful with Mind Elixir Mind Map.</strong>
			<a href="/plugins/mindelixir-mindmap">This plugin</a>
			<a href={link.elixir}>draws headings and lists</a>, but its code
			<a href={link.elixirCode}>opens a note read-only</a> unless the text below its
			properties starts with “- ”. If it does, editing the map rewrites the whole file and drops its
			properties, and in our run of its converter headings and paragraphs further down came back as
			bullets, so do not edit such a note with it.
		</li>
		<li>
			<strong>For an established editor,</strong>
			<a href="/plugins/obsidian-markmind">Markmind</a> had about 167,000 reported downloads in the
			year to December 22, 2026, and its last release was in November 2026. It is not our pick because
			it is closed source, keeps maps in its own format, and a few buyers reported activation code
			errors in <a href={link.activationMay}>May</a> and
			<a href={link.activationAugust}>August 2024</a> and
			<a href={link.activationJanuary}>early 2025</a>. Its basic mode is free, while PDF annotation and
			some rich mode features <a href={link.markmind}>cost $16 after a 30 day trial</a>. The basic mode
			<a href={link.markmindManual}>saves a nested list</a>, so do not switch a note full of
			paragraphs to it without a copy.
		</li>
		<li>
			<strong>Also established is</strong>
			<a href="/plugins/simple-mind-map">Simple mind map</a>, with about 33,400 reported downloads
			since June 2026. It is <a href={link.simple}>closed source and sells a Pro version</a>, and its
			developer warns that it is built for computers first and is still far from complete on phones.
		</li>
		<li>
			<strong>We would not start with Enhancing Mindmap,</strong> an older editor by Markmind’s
			author. It <a href={link.enhancing}>supports only a limited kind of Markdown</a> and has had no
			release since 2023. In August 2023 <a href={link.uninstalled}>ichmoimeyo</a> said they had
			uninstalled it and suggested Markmind’s basic mode instead, and
			<a href={link.zoom}>Delbruck</a> had reported being unable to zoom with it on Android.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If Outline Mindmap, gogoga or Mapdown gathered months of accounts from people using them on real
		notes, we could suggest an editor with more confidence. A release of Mind Map, or a return of
		Mindmap NextGen, would make the simple viewer an easier choice, and an Obsidian update that broke
		Mind Map would end it. Built-in mind maps in Obsidian would change all of this.
	</p>
</GuideLayout>

<style lang="postcss">
	figure .trio {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px;
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 10px;
		margin-bottom: 8px;
		font-size: 14px;
	}
	.key .swatch {
		display: inline-block;
		width: 14px;
		height: 14px;
		padding: 0;
		border-radius: 4px;
	}
	.file strong,
	.file span {
		display: block;
		overflow-wrap: anywhere;
	}
	.file {
		min-height: 108px;
	}
	.arrow {
		margin: 8px 0;
		text-align: center;
		font-size: 14px;
	}
	.tree {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0;
	}
	.tree b,
	.tree i {
		padding: 5px 10px;
		border: 2px solid hsl(var(--border));
		border-radius: 8px;
		font-style: normal;
		font-size: 14px;
	}
	.tree span {
		display: flex;
		flex-direction: column;
		gap: 8px;
		margin-left: 22px;
	}
	.tree i {
		position: relative;
	}
	.tree i::before {
		content: '';
		position: absolute;
		top: 50%;
		right: 100%;
		width: 22px;
		border-top: 2px solid hsl(var(--muted-foreground));
	}
	.answer {
		margin-top: 12px;
		text-align: center;
		font-weight: 600;
	}
	ol {
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
	@media (max-width: 860px) {
		figure .trio {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
