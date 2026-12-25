<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Canvas', 'Advanced Canvas', 'Excalidraw', 'Ink'];
	const rows = [
		[
			'Best for',
			'Laying out notes, pictures and web pages and joining them with lines',
			'Flowcharts and presentations made on a canvas',
			'Sketches and diagrams',
			'Handwriting and drawings between paragraphs'
		],
		[
			'How you get it',
			'Built into Obsidian',
			'A community plugin on top of Canvas',
			'A community plugin',
			'A community plugin'
		],
		[
			'What it saves',
			'A .canvas file in the open JSON Canvas format',
			'The same .canvas file with extra settings added',
			'A Markdown file ending .excalidraw.md, with the drawing data compressed inside',
			'An SVG picture with the pen strokes inside'
		],
		[
			'Shown inside a note',
			'Shapes of the cards, without their text',
			'A single card, with its content',
			'The whole drawing',
			'The whole drawing'
		],
		[
			'Without the plugin',
			'Nothing to remove',
			'Cards and lines are plain Canvas, the extra styling is not',
			'Typed words stay readable, the drawing does not show',
			'The picture stays, but it is hard to see in a dark theme and you cannot edit it'
		],
		[
			'Drawing with a pen',
			'No',
			'No',
			'Yes',
			'Yes'
		],
		[
			'Open source',
			'No, though the file format is open',
			'Yes (GPL)',
			'Yes (AGPL)',
			'No, the source is public under a license that limits reuse'
		],
		['Latest release', 'Updated with Obsidian', 'December 2026', 'December 2026', 'November 2026']
	];

	/** What shows where. Keep the words short, because cells are narrow on a phone. */
	const grid: { name: string; href?: string; cells: ['yes' | 'part' | 'no', string][] }[] = [
		{
			name: 'Canvas',
			cells: [
				['part', 'Card outlines'],
				['no', 'No'],
				['yes', 'Built in']
			]
		},
		{
			name: 'Advanced Canvas',
			href: '/plugins/advanced-canvas',
			cells: [
				['part', 'One card'],
				['no', 'No'],
				['part', 'Plain cards']
			]
		},
		{
			name: 'Excalidraw',
			href: '/plugins/obsidian-excalidraw-plugin',
			cells: [
				['yes', 'Whole drawing'],
				['yes', 'Yes'],
				['part', 'Typed words']
			]
		},
		{
			name: 'Ink',
			href: '/plugins/ink',
			cells: [
				['yes', 'Whole drawing'],
				['yes', 'Yes'],
				['part', 'Black strokes']
			]
		}
	];

	/** Reported downloads in the year to December 22, 2026, and releases, from our daily records. */
	const downloads = [
		{ name: 'Excalidraw', id: 'obsidian-excalidraw-plugin', count: 4408028, releases: 55 },
		{ name: 'Advanced Canvas', id: 'advanced-canvas', count: 645929, releases: 26 },
		{ name: 'Ink', id: 'ink', count: 106310, releases: 8 },
		{ name: 'Diagrams (draw.io)', id: 'drawio-obsidian', count: 53062, releases: 0 },
		{ name: 'tldraw', id: 'tldraw', count: 41744, releases: 12 }
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Canvas', 'https://obsidian.md/help/plugins/canvas'],
				['Embedding a canvas', 'https://obsidian.md/help/embeds'],
				['File recovery', 'https://obsidian.md/help/plugins/file-recovery'],
				['Sync conflicts', 'https://obsidian.md/help/sync/troubleshoot'],
				['Diagrams with Mermaid', 'https://obsidian.md/help/advanced-syntax'],
				['JSON Canvas format', 'https://github.com/obsidianmd/jsoncanvas/blob/main/spec/1.0.md']
			]
		},
		{
			name: 'The plugins',
			links: [
				['Excalidraw readme', 'https://github.com/zsviczian/obsidian-excalidraw-plugin'],
				[
					'Excalidraw default settings',
					'https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/core/settings.ts'
				],
				[
					'Excalidraw setting descriptions',
					'https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/lang/locale/en.ts'
				],
				['Excalidraw plugin page', 'https://community.obsidian.md/plugins/obsidian-excalidraw-plugin'],
				['Advanced Canvas readme', 'https://github.com/Developer-Mike/obsidian-advanced-canvas'],
				[
					'Advanced Canvas file format',
					'https://github.com/Developer-Mike/obsidian-advanced-canvas/blob/main/assets/formats/advanced-json-canvas/spec/1.0-1.0.md'
				],
				[
					'Advanced Canvas settings',
					'https://github.com/Developer-Mike/obsidian-advanced-canvas/blob/main/src/settings.ts'
				],
				['Advanced Canvas: the rebuilt option, February 2026', 'https://github.com/Developer-Mike/obsidian-advanced-canvas/commit/635961b'],
				['Advanced Canvas plugin page', 'https://community.obsidian.md/plugins/advanced-canvas'],
				['Ink readme', 'https://github.com/daledesilva/obsidian_ink'],
				[
					'Ink file format',
					'https://github.com/daledesilva/obsidian_ink/blob/main/docs/file-format-and-conversion.md'
				],
				['Ink colors', 'https://github.com/daledesilva/obsidian_ink/blob/main/docs/ink-colours-and-theming.md'],
				['Ink transcription', 'https://github.com/daledesilva/obsidian_ink/blob/main/docs/writing-transcription.md'],
				['Ink commands', 'https://github.com/daledesilva/obsidian_ink/blob/main/src/main.ts'],
				['Ink plugin page', 'https://community.obsidian.md/plugins/ink'],
				['tldraw readme', 'https://github.com/tldraw/obsidian-plugin'],
				['Diagrams plugin page', 'https://community.obsidian.md/plugins/drawio-obsidian'],
				['draw.io plugin page', 'https://community.obsidian.md/plugins/drawio'],
				['Handwriting plugin page', 'https://community.obsidian.md/plugins/handwriting']
			]
		},
		{
			name: 'People who use them',
			links: [
				['Forum: seeing a canvas inside a note', 'https://forum.obsidian.md/t/51614'],
				['Forum: drawing in Canvas', 'https://forum.obsidian.md/t/50245'],
				['Forum: a pencil on a canvas, January 2026', 'https://forum.obsidian.md/t/110594/2'],
				['Forum: handwritten notes, 2026', 'https://forum.obsidian.md/t/110773/2'],
				['Forum: stylus notes inside a note, September 2026', 'https://forum.obsidian.md/t/118217/3'],
				['Forum: handwriting on an iPad, August 2025', 'https://forum.obsidian.md/t/104417'],
				['Forum: opening drawings on excalidraw.com', 'https://forum.obsidian.md/t/74626'],
				['Forum: drawings after a July 2026 update', 'https://forum.obsidian.md/t/116112'],
				['Forum: canvases after removing Advanced Canvas', 'https://forum.obsidian.md/t/85602'],
				['Forum: the fix for damaged canvases, 2024', 'https://forum.obsidian.md/t/85602/6'],
				['Forum: links added by Advanced Canvas', 'https://forum.obsidian.md/t/108138'],
				['Hacker News: diagrams in notes, March 2026', 'https://news.ycombinator.com/item?id=47572016'],
				['Hacker News: diagrams with LaTeX, March 2025', 'https://news.ycombinator.com/item?id=43352795'],
				['Hacker News: Excalidraw over Canvas, 2024', 'https://news.ycombinator.com/item?id=39673197'],
				['Hacker News: Canvas for project updates, 2025', 'https://news.ycombinator.com/item?id=43977819'],
				['Hacker News: Canvas for diagrams, November 2025', 'https://news.ycombinator.com/item?id=46030206']
			]
		},
		{
			name: 'Our own data',
			links: [
				['Excalidraw releases and downloads', '/plugins/obsidian-excalidraw-plugin'],
				['Advanced Canvas releases and downloads', '/plugins/advanced-canvas'],
				['Ink releases and downloads', '/plugins/ink'],
				['Diagrams releases and downloads', '/plugins/drawio-obsidian'],
				['tldraw releases and downloads', '/plugins/tldraw'],
				['Handwriting releases and downloads', '/plugins/handwriting']
			]
		}
	];
</script>

<GuideLayout slug="drawing-and-canvas" {sources}>
	<svelte:fragment slot="lead"
		>To lay notes out and connect them, use Canvas, which is already built into Obsidian. To sketch
		or draw a diagram, especially one that should show inside a note, install Excalidraw, and if you
		want to handwrite between your paragraphs with a pen, try Ink. You can have all three, because
		each keeps its own files.</svelte:fragment
	>

	<figure>
		<div class="picture tools">
			<div class="panel">
				<p class="heading">Canvas: your notes as cards</p>
				<div class="board">
					<div class="card">Trip budget.md</div>
					<div class="link" />
					<div class="card">Packing list.md</div>
				</div>
				<small>Saved as Trip.canvas</small>
			</div>
			<div class="panel">
				<p class="heading">Excalidraw: a drawing</p>
				<div class="board">
					<div class="sketch">Tent</div>
					<div class="arrow">↓</div>
					<div class="sketch round">Lake</div>
				</div>
				<small>Saved as Camp.excalidraw.md</small>
			</div>
			<div class="panel">
				<p class="heading">Ink: handwriting in a note</p>
				<div class="board note">
					<span>The two tents sleep seven, so</span>
					<svg class="hand" viewBox="0 0 168 44" role="img" aria-label="Handwritten: x + y = 7">
						<path
							d="M6 14 C14 18 18 28 26 34 M26 13 C18 19 14 28 5 35 M46 14 C46 20 45 27 46 33 M37 24 C43 23 49 23 55 23 M68 14 C69 24 77 27 82 14 M83 13 C82 26 79 40 68 41 M97 20 C104 19 109 19 114 19 M97 28 C104 27 109 27 115 27 M129 12 C136 11 143 11 149 10 C144 18 140 26 138 35"
						/>
					</svg>
					<span>and we need one more mat.</span>
				</div>
				<small>The handwriting is saved as an SVG picture</small>
			</div>
		</div>
		<figcaption class="small">An invented example, not a screenshot of any of these.</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Lay out notes with Canvas</h2>
			<p>
				<a href="https://obsidian.md/help/plugins/canvas">Canvas</a> puts notes, pictures and web
				pages on an endless board where you can group them and join them with labelled lines. A note card shows the real note, so you can edit it there, and the board is saved in an
				<a href="https://github.com/obsidianmd/jsoncanvas/blob/main/spec/1.0.md">open format</a>. It is not a drawing tool, as a
				<a href="https://forum.obsidian.md/t/110594/2">forum moderator told someone</a> who wanted to
				use a pencil on it.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				The documentation is clear about what it does, and one person describes using it to
				<a href="https://news.ycombinator.com/item?id=43977819">gather project notes in one place</a
				>. If you need flowchart shapes or slides,
				<a href="/plugins/advanced-canvas">Advanced Canvas</a>
				<a href="https://github.com/Developer-Mike/obsidian-advanced-canvas">adds them</a> to the same
				files.
			</p>
		</div>
		<div>
			<h2>Sketch and diagram with Excalidraw</h2>
			<p>
				<a href="/plugins/obsidian-excalidraw-plugin">Excalidraw</a> gives you shapes, arrows,
				freehand lines and text in a hand-drawn style, and a drawing
				<a href="https://github.com/zsviczian/obsidian-excalidraw-plugin">can sit inside a note</a>
				and link to other notes. It works on computers and phones. It has a great many features, and
				its own readme says it can feel intimidating at first.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				People use it for <a href="https://news.ycombinator.com/item?id=47572016"
					>diagrams inside their notes</a
				>, and one points out that it
				<a href="https://news.ycombinator.com/item?id=43352795">handles LaTeX</a>. Another
				<a href="https://news.ycombinator.com/item?id=39673197">chose it over Canvas</a>, and some
				recommend it because a
				<a href="https://forum.obsidian.md/t/51614">canvas embedded in a note shows no text</a>. Not
				everyone needs it, since
				<a href="https://news.ycombinator.com/item?id=46030206">one person manages</a> with Canvas and
				Obsidian’s text diagrams.
			</p>
		</div>
		<div>
			<h2>Handwrite in a note with Ink</h2>
			<p>
				<a href="/plugins/ink">Ink</a>
				<a href="https://github.com/daledesilva/obsidian_ink"
					>adds a writing or drawing area between paragraphs</a
				>
				for a stylus or Apple Pencil, which its readme suggests for sketches and equations. Your handwriting is not searchable text unless you pay for Ink’s
				<a href="https://community.obsidian.md/plugins/ink">transcription subscription</a>, which
				<a href="https://github.com/daledesilva/obsidian_ink/blob/main/docs/writing-transcription.md"
					>uses the developer’s online service</a
				>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				One forum member <a href="https://forum.obsidian.md/t/110773/2">recommends Ink for handwriting</a
				>, but we found few accounts of using it for long. Another
				<a href="https://forum.obsidian.md/t/118217/3">who compared the two</a> suggested the newer
				<a href="/plugins/handwriting">Handwriting</a> plugin first for a OneNote feel, and Ink for drawings
				that each get their own canvas.
			</p>
		</div>
	</div>

	<h2>What you keep if a plugin goes away</h2>
	<p>
		This matters more for drawings than for text, because a drawing is only useful if something can
		still show it.
	</p>
	<table class="keep">
		<thead>
			<tr>
				<td />
				<th scope="col">Embedded in a note</th>
				<th scope="col">Draw with a pen</th>
				<th scope="col">Without the plugin</th>
			</tr>
		</thead>
		<tbody>
			{#each grid as { name, href, cells }}
				<tr>
					<th scope="row">{#if href}<a {href}>{name}</a>{:else}{name}{/if}</th>
					{#each cells as [state, label]}
						<td><span class={state}>{label}</span></td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="small mt-3">
		The last column is what you still have if you remove the community plugin.
	</p>
	<ul>
		<li>
			<strong>Canvas</strong> files are readable JSON that
			<a href="https://github.com/obsidianmd/jsoncanvas/blob/main/spec/1.0.md">other apps can use</a>, but
			<a href="https://obsidian.md/help/embeds">an embedded canvas shows shapes only</a>.
		</li>
		<li>
			<strong>Advanced Canvas</strong>
			<a
				href="https://github.com/Developer-Mike/obsidian-advanced-canvas/blob/main/assets/formats/advanced-json-canvas/spec/1.0-1.0.md"
				>writes its shapes, line styles and other extras into the canvas file</a
			>. Plain Canvas has no use for them, so expect to lose that styling, along with presentations and single-card embeds, without the plugin.
		</li>
		<li>
			<strong>Excalidraw</strong> keeps the words you typed as text, but the drawing itself is
			<a
				href="https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/core/settings.ts"
				>compressed by default</a
			>. You can have it
			<a
				href="https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/lang/locale/en.ts"
				>save an SVG copy each time a drawing is saved</a
			>, which any browser can open.
		</li>
		<li>
			<strong>Ink</strong> files are
			<a
				href="https://github.com/daledesilva/obsidian_ink/blob/main/docs/file-format-and-conversion.md"
				>SVG pictures</a
			>, so they still load without the plugin, but
			<a href="https://github.com/daledesilva/obsidian_ink/blob/main/docs/ink-colours-and-theming.md"
				>the strokes are saved in black</a
			> and will be hard to see in a dark theme. Each one also leaves an “Edit Writing” or “Edit
			Drawing” link in your note, and only Ink can edit the strokes.
		</li>
	</ul>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the help pages for <a href="https://obsidian.md/help/plugins/canvas">Canvas</a> and
		<a href="https://obsidian.md/help/embeds">embeds</a>, the readmes of
		<a href="https://github.com/zsviczian/obsidian-excalidraw-plugin">Excalidraw</a>,
		<a href="https://github.com/Developer-Mike/obsidian-advanced-canvas">Advanced Canvas</a> and
		<a href="https://github.com/daledesilva/obsidian_ink">Ink</a>, and their plugin pages for
		<a href="https://community.obsidian.md/plugins/obsidian-excalidraw-plugin">Excalidraw</a>,
		<a href="https://community.obsidian.md/plugins/advanced-canvas">Advanced Canvas</a> and
		<a href="https://community.obsidian.md/plugins/ink">Ink</a>. All four work on computers and
		phones, although Canvas
		<a href="https://obsidian.md/help/plugins/canvas">cannot export an image on a phone or tablet</a>.
	</p>

	<h2>Excalidraw is by far the most downloaded</h2>
	<div class="bars">
		{#each downloads as { name, id, count, releases }}
			<div class="bar">
				<a href="/plugins/{id}">{name}</a>
				<div class="track"><i style="width: {(count / downloads[0].count) * 100}%" /></div>
				<span
					>{count.toLocaleString('en-US')} reported downloads, {releases === 0
						? 'no releases'
						: `${releases} releases`}</span
				>
			</div>
		{/each}
	</div>
	<p class="small mt-3">
		The year to December 22, 2026, from our daily records. Reported downloads include updates and
		automated requests, so they are not people, and a plugin that releases often collects more of
		them. Canvas is built in and has no count.
	</p>

	<h2>What people ran into</h2>
	<ul>
		<li>
			A <a href="https://forum.obsidian.md/t/51614">long-running forum request</a> asks for canvas
			embeds to show their text, and a few people there say that without it a diagram is better made
			in Excalidraw.
		</li>
		<li>
			Drawing on a canvas with a pen is a
			<a href="https://forum.obsidian.md/t/50245">popular request</a> going back to 2022.
		</li>
		<li>
			Someone who wanted to share drawings found that
			<a href="https://forum.obsidian.md/t/74626">excalidraw.com would not open the .excalidraw.md file</a
			>. Exporting the drawing in Excalidraw format from inside Obsidian worked.
		</li>
		<li>
			After an Excalidraw update in July 2026, some people
			<a href="https://forum.obsidian.md/t/116112">saw drawings hidden behind a white layer</a> and
			went back a version. One of them later reported that the newest version worked with its “Dynamic
			styling” setting off.
		</li>
		<li>
			With Advanced Canvas, one person in 2024
			<a href="https://forum.obsidian.md/t/85602">had canvases that would not open</a> after removing
			it, and the developer offered to repair the files. In 2025 another
			<a href="https://forum.obsidian.md/t/108138">traced broken links written into their notes</a> to
			its option that adds canvases to backlinks. The first was
			<a href="https://forum.obsidian.md/t/85602/6">due to be fixed in Obsidian 1.7</a>, although files
			already damaged stayed damaged. Advanced Canvas <a href="https://github.com/Developer-Mike/obsidian-advanced-canvas/commit/635961b">rebuilt that option in February 2026</a>, but we found nothing saying the second fault is fixed.
		</li>
	</ul>

	<h2>How to try each one</h2>
	<p>
		Back up your vault before adding a plugin. Obsidian’s
		<a href="https://obsidian.md/help/plugins/file-recovery">File recovery</a> can bring back only
		Markdown and canvas files, so it does not cover Ink’s drawings. If you use Obsidian Sync, avoid
		changing the same canvas or Ink drawing on two devices before they have synced, because
		<a href="https://obsidian.md/help/sync/troubleshoot">the newer copy replaces the other</a> instead of being merged. Excalidraw drawings are merged as text, <a href="https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/lang/locale/en.ts">which can damage them</a>, so take the same care there.
	</p>
	<div class="three">
		<div>
			<h3>Canvas</h3>
			<p>
				Open the command palette and run <code>Canvas: Create new canvas</code>. Double-click to add a
				card, drag notes in from the file list, and drag from the edge of one card to another to
				join them. On a phone, touch and hold an empty spot.
			</p>
			<p class="small">
				Links typed into a text card
				<a href="https://obsidian.md/help/plugins/canvas">do not show in Backlinks</a> until you
				right-click the card and choose “Convert to file”.
			</p>
			<p>
				To add <a href="/plugins/advanced-canvas">Advanced Canvas</a>, install it from Community
				plugins (it needs Obsidian 1.13 or later), then turn off
				<a
					href="https://github.com/Developer-Mike/obsidian-advanced-canvas/blob/main/src/settings.ts"
					>“Enable canvas metadata compatibility”</a
				> in its settings and restart Obsidian, because one person traced broken links in their notes to
				it. Leave it on only if you need canvases in your backlinks.
			</p>
		</div>
		<div>
			<h3>Excalidraw</h3>
			<p>
				Install and enable <a href="/plugins/obsidian-excalidraw-plugin">Excalidraw</a>, and in its
				settings turn on “Auto-export SVG” and “Keep the .SVG and/or .PNG filenames in sync with the drawing file”. Then open a note, place the cursor where the drawing
				should go, and run the command
				<code
					>Excalidraw: Create new drawing - IN A NEW TAB - and embed into active document</code
				>.
			</p>
			<p class="small">
				The SVG copy
				<a
					href="https://github.com/zsviczian/obsidian-excalidraw-plugin/blob/master/src/lang/locale/en.ts"
					>is saved beside the drawing</a
				>
				when the drawing is saved. Treat it as a copy for reading and sharing, not as a backup. The plugin
				also warns against letting a linter or another plugin rewrite drawing files.
			</p>
		</div>
		<div>
			<h3>Ink</h3>
			<p>
				Install <a href="/plugins/ink">Ink</a>, by <a href="/makers/daledesilva">Dale de Silva</a>, open a note on the device with your
				pen, and
				<a href="https://github.com/daledesilva/obsidian_ink/blob/main/src/main.ts">run</a>
				<code>Ink: New handwriting section</code> or <code>Ink: New drawing</code> where you want it.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you would rather type a diagram,</strong> Obsidian already draws flowcharts and
			timelines from <a href="https://obsidian.md/help/advanced-syntax">Mermaid code</a>, which an AI
			assistant can write for you, and it stays readable text in your note.
		</li>
		<li>
			<strong>If you want your handwriting turned into typed text on an iPad,</strong> Apple’s
			Scribble lets you
			<a href="https://forum.obsidian.md/t/104417">write with the Pencil straight into a note</a>
			with no plugin.
		</li>
		<li>
			<strong>If you prefer tldraw’s whiteboard,</strong> <a href="/plugins/tldraw">its plugin</a>
			<a href="https://github.com/tldraw/obsidian-plugin">saves drawings in Markdown files</a> too,
			and by default fetches fonts and icons from tldraw’s servers.
		</li>
		<li>
			<strong>If you need draw.io files,</strong>
			<a href="/plugins/drawio-obsidian">Diagrams</a>
			<a href="https://community.obsidian.md/plugins/drawio-obsidian">edits them on desktop only</a>,
			and its latest release was in January 2025. A newer plugin, <a href="/plugins/drawio">draw.io</a>, is <a href="https://community.obsidian.md/plugins/drawio">also desktop only</a> and was last updated in June 2026.
		</li>
		<li>
			<strong>If you want ink on top of the note itself or on PDFs,</strong>
			<a href="/plugins/handwriting">Handwriting</a>
			<a href="https://community.obsidian.md/plugins/handwriting">does that</a> but keeps the strokes in a hidden folder that sync services often skip, so turn on its
			“Compatibility with Obsidian Sync, iCloud and Dropbox” setting, and “Sync all other types” in
			Obsidian Sync. It only appeared in August 2026.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If embedded canvases started showing their text, or Canvas gained pen drawing, many people could
		do without a second tool. Excalidraw’s readme describes it as
		<a href="https://github.com/zsviczian/obsidian-excalidraw-plugin">one person’s hobby project</a>,
		so we would look again if its releases stopped. More accounts from people who have used Ink or Handwriting for a few months would make us surer which to suggest.
	</p>
</GuideLayout>

<style lang="postcss">
	figure .tools {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.board {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 150px;
	}
	.card {
		width: 80%;
		padding: 10px 12px;
		border: 2px solid hsl(var(--border));
		border-radius: 8px;
		text-align: center;
	}
	.link {
		width: 2px;
		height: 30px;
		background: hsl(var(--muted-foreground));
	}
	.sketch {
		width: 60%;
		padding: 10px 12px;
		border: 2px solid #c2540f;
		border-radius: 14px 5px 12px 7px;
		text-align: center;
		transform: rotate(-2deg);
	}
	.sketch.round {
		border-radius: 50%;
		transform: rotate(2deg);
	}
	.arrow {
		font-size: 24px;
		line-height: 1.3;
		color: #c2540f;
	}
	.board.note {
		align-items: flex-start;
		gap: 14px;
	}
	.hand {
		width: 168px;
		height: 44px;
		fill: none;
		stroke: #c2540f;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.keep {
		width: 100%;
		max-width: 760px;
		margin-bottom: 8px;
		border-collapse: separate;
		border-spacing: 4px;
		table-layout: fixed;
		font-size: 14px;
	}
	.keep th {
		font-weight: 600;
		vertical-align: middle;
	}
	.keep thead th {
		vertical-align: bottom;
	}
	.keep th[scope='row'] {
		text-align: left;
	}
	.keep span {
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
	.bars {
		margin-top: 18px;
		max-width: 900px;
	}
	.bar {
		display: grid;
		grid-template-columns: 160px minmax(0, 1fr) 320px;
		align-items: center;
		gap: 14px;
		min-height: 36px;
		border-top: 1px solid hsl(var(--border));
		font-size: 14px;
	}
	.bar:hover,
	.bar:focus-within {
		background: hsl(var(--muted));
	}
	.bar .track i {
		display: block;
		min-width: 3px;
		height: 12px;
		border-radius: 3px;
		background: #c2540f;
	}
	@media (max-width: 860px) {
		figure .tools {
			grid-template-columns: minmax(0, 1fr);
		}
		.bar {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
			padding: 8px 0;
		}
	}
	@media (max-width: 600px) {
		.keep {
			font-size: 12px;
		}
	}
</style>
