<script lang="ts">
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';
	import NoteGraph from './NoteGraph.svelte';
	import { everything, filtered, pesto } from './graphs';

	const topic = 'https://forum.obsidian.md/t/whats-the-point-of-the-graph-view-how-are-you-using-it/71316';
	const older = 'https://forum.obsidian.md/t/how-do-you-use-the-graph-view/2785';
	const imported = 'https://forum.obsidian.md/t/how-to-properly-utilize-the-graph-view/122087';
	const link = {
		help: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Graph%20view.md',
		search: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Search.md',
		bookmarks: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Plugins/Bookmarks.md',
		bases: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Bases/Bases%20syntax.md',
		off: `${topic}/4`,
		doto: `${topic}/20`,
		month: `${topic}/21`,
		translate: `${topic}/27`,
		learn: `${topic}/28`,
		unlinked: `${older}/4`,
		stragglers: `${older}/5`,
		localOnly: `${older}/9`,
		moy: 'https://forum.obsidian.md/t/you-all-say-the-graph-is-useless-let-me-show-you-how-to-use-it/116738',
		tags: 'https://forum.obsidian.md/t/how-i-made-the-local-graph-usable/22534',
		mentions: `${imported}/2`,
		hubs: `${imported}/4`,
		freeze: 'https://news.ycombinator.com/item?id=45342233',
		extended: 'https://github.com/ElsaTam/obsidian-extended-graph',
		persistent: 'https://github.com/Sanqui/obsidian-persistent-graph',
		three: 'https://github.com/Apoo711/obsidian-3d-graph',
		brain: 'https://github.com/zsviczian/excalibrain',
		infra: 'https://github.com/noduslabs/infranodus-obsidian-plugin',
		infraNotes: 'https://github.com/noduslabs/infranodus-obsidian-plugin/blob/HEAD/src/utils/files.ts'
	};

	const lonely = `# Notes without links

\`\`\`base
filters:
  and:
    - file.ext == "md"
    - file.path != this.file.path
    - file.links.isEmpty()
    - file.backlinks.isEmpty()
views:
  - type: table
    name: Notes without links
    order:
      - file.name
      - file.folder
      - file.mtime
\`\`\``;

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian and the plugins',
			links: [
				['Obsidian Help: graph view', link.help],
				['Obsidian Help: search', link.search],
				['Obsidian Help: bookmarks', link.bookmarks],
				['Obsidian Help: Bases syntax', link.bases],
				['Extended Graph', link.extended],
				['New 3D Graph', link.three],
				['Persistent Graph', link.persistent],
				['ExcaliBrain', link.brain],
				['InfraNodus AI Graph View', link.infra],
				['InfraNodus: which notes it reads', link.infraNotes]
			]
		},
		{
			name: 'People who use the graph, or don’t',
			links: [
				['Moy on making the graph useful, August 2026', link.moy],
				['Bob Doto on the local graph, July 2024', link.doto],
				['louis030195 on 10,000 notes, July 2024', link.month],
				['tobei on using only the local graph, November 2022', link.localOnly],
				['danitrusca on filtering the local graph, August 2021', link.tags],
				['Mephi on tracking translations, September 2025', link.translate],
				['Shaydelity on tracking what to learn, September 2025', link.learn],
				['Mike on finding unlinked notes, July 2020', link.unlinked],
				['Conrad on linking stray notes, July 2020', link.stragglers],
				['AlanG on turning the graph off, November 2023', link.off],
				['joshuaobu423 on linking imported notes, December 2026', link.mentions],
				['CarlosMoya on topic notes, December 2026', link.hubs],
				['A graph that froze with 6,000 notes, September 2025', link.freeze]
			]
		}
	];
</script>

<GuideLayout slug="graph-view" {sources}>
	<svelte:fragment slot="lead"
		>Keep the small graph of the note you’re in beside your writing, and filter the big one before you expect it to tell
		you anything. We tried both in Obsidian 1.16.2 on a computer, along with four graph plugins.</svelte:fragment
	>

	<figure>
		<div class="three">
			<div>
				<h2 class="want">Every note at once</h2>
				<NoteGraph
					graph={everything}
					label="98 gray dots joined by so many lines that no groups can be made out"
				/>
				<p>This is how the graph opens. Its 45 daily notes link across all the topics and draw more than half of the lines.</p>
			</div>
			<div>
				<h2 class="want">Filtered and colored</h2>
				<NoteGraph
					graph={filtered}
					colored
					label="46 colored dots in four groups, Garden, Cooking, Lisbon and Books, with six gray dots around them that have no lines"
				/>
				<p>Without the daily notes, four topics appear, and the six loose dots are notes without any links.</p>
			</div>
			<div>
				<h2 class="want">Around one note</h2>
				<NoteGraph
					graph={pesto}
					named
					label="The note Pesto in the middle, joined to Basil, Pasta, Kimchi, Soup, Fermenting, Cooking and two daily notes"
				/>
				<p>The local graph of the note Pesto shows only what it links to and what links to it.</p>
			</div>
		</div>
		<figcaption class="small mt-5">
			The same made-up notes three times, where Obsidian placed them. One dot in the first is a note that only daily notes link to and nobody has written yet, so it goes when they do. Point at a dot to see its name and links.
		</figcaption>
	</figure>

	<div class="steps">
		<div>
			<h2 id="local">Start with the local graph</h2>
			<p>
				Open a note and run <code>Graph view: Open local graph</code> from the command palette. It follows you from note to note,
				and a click on a dot opens that note. Drag its tab into the right sidebar to keep it in view while you write.
			</p>
			<p>
				Under Filters, raise <strong>Depth</strong> to 2 to see what the linked notes link to. If that is too much, type
				a search such as <code>tag:#recipe</code> in the search box, which is how
				<a href={link.tags}>one person made theirs readable</a>.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				<a href={link.moy}>Moy</a> glances at it while writing, and <a href={link.doto}>Bob Doto</a> and
				<a href={link.month}>louis030195</a> open it now and then. <a href={link.localOnly}>tobei</a> kept only this one, but
				calls it little more than a fancier list of backlinks.
			</p>
		</div>
		<div>
			<h2 id="filter">Filter the big graph, then color it</h2>
			<p>
				Click the cog in <code>Graph view: Open graph view</code>, and work in this order:
			</p>
			<ol>
				<li>
					<strong>Hide what links to everything.</strong> Under Filters, type <code>-path:"Daily/"</code>, with the name of your own folder.
				</li>
				<li>
					<strong>Color what is left.</strong> Under Groups, click New group and type <code>tag:#garden</code> or
					<code>path:Garden</code>. Obsidian picks a color, and you can change it.
				</li>
				<li>
					<strong>Keep the view.</strong> Choose Bookmark in the menu with three dots, and the graph comes back later with its
					filter, as ours did. This works for the big graph, while a local one <a href={link.bookmarks}>can’t be bookmarked</a>.
				</li>
			</ol>
			<p>
				Properties work too, with a group such as <code>[status:done]</code>. <a href={link.learn}>Shaydelity</a> colors
				subjects to learn by a status property, much as <a href={link.translate}>Mephi</a> colors pages by how far their
				translation is.
			</p>
			<Confidence level="Fairly confident" />
		</div>
	</div>

	<h2 id="unlinked">Find the notes you never linked</h2>
	<p>
		Loose dots have no links to anything the graph shows. If you filtered it, they may still link to notes you hid. In the whole graph they are notes without any links, and <a href={link.unlinked}>some people</a>
		<a href={link.stragglers}>go through them</a> now and then to link them. A list is easier to work through than dots.
		This one found the same six notes as our graph:
	</p>
	<CopyBlock name="a list of notes without links" text={lonely} />
	<p>
		Paste it into an empty note. It uses Bases, which comes with Obsidian, but the help <a href={link.bases}>warns that looking up backlinks is slow</a>
		and that the list doesn’t refresh by itself, so open the note again after you have linked a few.
	</p>

	<h2 id="empty">If your graph is only loose dots</h2>
	<p>
		The graph draws links, so notes you imported often have nothing to show yet. Three things help without linking every note by hand:
	</p>
	<ul>
		<li>Turn on <strong>Tags</strong> under Filters, and notes with the same tag <a href={link.mentions}>gather around it</a>.</li>
		<li>
			Open the notes on your 10 or 20 main topics and look at <a href={link.mentions}>unlinked mentions</a> under Backlinks, where
			each has a button that links it.
		</li>
		<li>
			Link each note to a few topic notes instead of to each other. <a href={link.hubs}>CarlosMoya</a> has an AI do it, and
			learned to make it reuse a topic first and add a new one only when at least two notes need it.
		</li>
	</ul>

	<h2 id="plugins">When a plugin is worth it</h2>
	<div class="steps close">
		<div>
			<h3 id="extended">Extended Graph, to show more than links</h3>
			<p>
				<a href="/plugins/extended-graph">Extended Graph</a> adds to Obsidian’s own graph. It can put pictures on the dots, show tags and
				properties as colored arcs around them, hide some kinds of links, pin notes and save several views.
				<a href={link.moy}>Moy</a> calls it “the one true god of graph plugins”.
			</p>
			<p>
				Two settings made us think it was broken. It does nothing while the graph has more than 20 dots, so filter the graph or raise
				<strong>Maximum number of nodes</strong>, and every feature starts switched off. Afterwards, close the graph’s
				settings and click the new button below the cog.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It works only on a computer. The last version is from October 2025. To be extra careful, its maker
				<a href={link.extended}>suggests copying</a> <code>.obsidian/graph.json</code>, in case Obsidian closes badly and your graph
				settings are lost.
			</p>
		</div>
		<div>
			<h3 id="others">Others for one purpose</h3>
			<ul>
				<li>
					<strong>Dots that stay put.</strong> Obsidian arranged our notes differently each time we opened the graph. With
					<a href="/plugins/persistent-graph">Persistent Graph</a> we saved the arrangement and got it back. Its maker is
					<a href={link.persistent}>looking for someone to take over</a>.
				</li>
				<li>
					<strong>A graph to fly through.</strong> <a href="/plugins/new-3d-graph">New 3D Graph</a> shows yours in 3D, to turn and zoom, with
					<a href={link.three}>filters and color groups</a> of its own that know folders and tags but not properties. Of the plugins with that name it is the most recently updated, and we found it more fun than useful.
				</li>
				<li>
					<strong>Parents and children.</strong> <a href="/plugins/excalibrain">ExcaliBrain</a> draws a note’s
					<a href={link.brain}>parents, children and siblings</a> in fixed places. It needs Dataview and Excalidraw, and we haven’t
					tried it.
				</li>
				<li>
					<strong>Topics and the gaps between them.</strong> <a href="/plugins/infranodus-graph-view">InfraNodus</a> looks at the words in
					your notes as well as the links. It <a href={link.infra}>sends the text you choose to its
					servers</a>, and for an empty note also passages from <a href={link.infraNotes}>notes that link to it or mention it</a>.
					Its maker says that the servers don’t keep the text, and that the AI features send some of it to OpenAI. We haven’t tried it, and it costs money beyond
					a free allowance.
				</li>
				<li>
					<strong>Older favorites.</strong> <a href="/plugins/juggl">Juggl</a> has had no new version since November 2023. It still opened a
					note’s graph for us, but we wouldn’t start with it now.
				</li>
				<li>There are <a href="/categories/visualization-mindmaps/graphs">more graph plugins</a> to compare.</li>
			</ul>
		</div>
	</div>

	<h2 id="skip">When to leave the graph alone</h2>
	<p>
		At depth 1, the local graph shows mostly the same links as the Backlinks and Outgoing links panes, only as a picture. If lists suit you
		better, use those: <a href={link.off}>AlanG</a>, who doesn’t think in pictures, switched the graph off. Very large vaults can also be too much for it:
		one person’s <a href={link.freeze}>froze when they zoomed in</a> on more than 6,000 notes, so filter by folder first if yours is slow.
	</p>

	<h2>What would change this advice</h2>
	<p>
		If Obsidian kept every dot in its place, the big graph could become a map you learn by heart. We would be surer about Extended Graph
		if new versions came out again.
	</p>
</GuideLayout>

<style lang="postcss">
	.three {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 36px;
		margin-top: 32px;
	}
	.want {
		margin: 0 0 8px !important;
		font-size: 20px !important;
	}
	.three p {
		margin: 10px 0 0;
		font-size: 15px;
	}
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
		margin: 44px 0 20px;
	}
	.steps.close {
		margin-top: 20px;
	}
	.steps h2 {
		margin-top: 0;
	}
	ol {
		margin-bottom: 14px;
		padding-left: 22px;
		list-style: decimal;
	}
	@media (max-width: 860px) {
		.three,
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
