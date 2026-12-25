<script lang="ts">
	import { formatDate } from '$lib/downloads/axis';
	import { tipFor } from '$lib/downloads/pointing';
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Bases', 'Datacore', 'Dataview'];
	const rows = [
		['Where it comes from', 'Built into Obsidian', 'A community plugin', 'A community plugin'],
		[
			'What it can read',
			'Properties, tags, links and file details such as dates',
			'All of that, plus tasks, sections, paragraphs and values in the text',
			'All of that, plus tasks and values in the text'
		],
		[
			'What one row can be',
			'A note or other file',
			'A note, a section, a paragraph, a task or a list item',
			'A note, a task or a list item'
		],
		[
			'How you set it up',
			'Menus, with formulas if you want them',
			'JavaScript, which an assistant can write',
			'A short written query, or JavaScript'
		],
		[
			'Changing notes from the view',
			'Yes, for properties',
			'Yes, if the view is built to',
			'Ticking tasks, or with JavaScript'
		],
		[
			'Ways to show results',
			'Table, cards, list, kanban, and a map with Obsidian’s Maps plugin',
			'Tables and lists, or anything you can build',
			'Table, list, task list and calendar'
		],
		['Latest release', 'Updated with Obsidian', 'March 2026', 'April 2025']
	];

	const timeline = [
		{
			name: 'Bases',
			color: 'bg-emerald-700 dark:bg-emerald-400',
			href: 'https://obsidian.md/roadmap/',
			hint: 'Open Obsidian’s roadmap',
			marks: [
				{ year: 2025, month: 8, label: 'Launch', what: 'Bases launched' },
				{ year: 2025, month: 11, label: 'List, map, groups', wide: true, what: 'List and map views, grouping and plugin support' },
				{ year: 2026, month: 2, label: 'Search', what: 'Search in Bases' },
				{ year: 2026, month: 10, label: 'Kanban', what: 'Kanban view' }
			]
		},
		{
			name: 'Datacore',
			color: 'bg-orange-700 dark:bg-orange-400',
			href: '/plugins/datacore',
			hint: 'Open Datacore’s page',
			marks: [
				{ year: 2025, month: 9, label: 'Listed', what: 'Joined Obsidian’s plugin list' },
				{ year: 2026, month: 3, label: 'Last release', what: 'Last release so far' }
			]
		},
		{
			name: 'Dataview',
			color: 'bg-zinc-500',
			href: '/plugins/dataview',
			hint: 'Open Dataview’s page',
			marks: [
				{ year: 2025, month: 3, what: 'A new version' },
				{ year: 2025, month: 4, label: 'Last releases', what: 'Last release so far' }
			]
		}
	] as {
		name: string;
		color: string;
		href: string;
		hint: string;
		marks: { year: number; month: number; label?: string; wide?: boolean; what: string }[];
	}[];

	/** How far along a line from January 2025 to December 2026 the middle of a month falls, in percent. */
	const position = (year: number, month: number) => (((year - 2025) * 12 + month - 0.5) / 24) * 100;

	const monthOf = (year: number, month: number) =>
		formatDate(`${year}-${String(month).padStart(2, '0')}-01`, { month: 'long', year: 'numeric' });

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Introduction to Bases', 'https://obsidian.md/help/bases'],
				['Bases views', 'https://obsidian.md/help/bases/views'],
				['Bases syntax', 'https://obsidian.md/help/bases/syntax'],
				['Search', 'https://obsidian.md/help/plugins/search'],
				['Roadmap', 'https://obsidian.md/roadmap/'],
				[
					'A developer on what Bases reads, June 2025',
					'https://forum.obsidian.md/t/bases-support-for-tasks/103074/10'
				]
			]
		},
		{
			name: 'Datacore',
			links: [
				['Documentation', 'https://blacksmithgu.github.io/datacore/'],
				['Queries', 'https://blacksmithgu.github.io/datacore/data/query'],
				['Views', 'https://blacksmithgu.github.io/datacore/code-views'],
				['Compared with Dataview', 'https://blacksmithgu.github.io/datacore/dataview'],
				['Plugin page', 'https://community.obsidian.md/plugins/datacore']
			]
		},
		{
			name: 'Dataview',
			links: [
				['Queries', 'https://blacksmithgu.github.io/obsidian-dataview/queries/query-types'],
				['Fields', 'https://blacksmithgu.github.io/obsidian-dataview/annotation/add-metadata'],
				[
					'Inline queries',
					'https://blacksmithgu.github.io/obsidian-dataview/queries/dql-js-inline'
				],
				['Plugin page', 'https://community.obsidian.md/plugins/dataview']
			]
		},
		{
			name: 'People who use them',
			links: [
				['Mike Schmitz', 'https://practicalpkm.com/moving-to-obsidian-bases-from-dataview/'],
				[
					'Sébastien Dubois, updated November 2026',
					'https://www.dsebastien.net/the-complete-guide-to-dataview-in-obsidian/'
				],
				['Rob Coles', 'https://robcoles.net/posts/dataview-and-inline-to-datacore-bases-and-yaml/'],
				[
					'Abdulkader Safi, updated November 2026',
					'https://abdulkadersafi.com/blog/dataview-vs-datacore-vs-bases'
				],
				[
					'Forum: Dataview vs. Bases, April 2026',
					'https://forum.obsidian.md/t/dataview-vs-bases/113073'
				],
				[
					'Forum: moving vault checks to Bases, October 2026',
					'https://forum.obsidian.md/t/has-anyone-actually-switched-their-audit-stuff-from-dataview-to-bases/119464'
				],
				[
					'Forum: a Datacore view built with AI, March 2025',
					'https://forum.obsidian.md/t/dataview-killer/98441/3'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Dataview releases and downloads', '/plugins/dataview'],
				['Datacore releases and downloads', '/plugins/datacore']
			]
		}
	];
</script>

<GuideLayout slug="dataview-datacore-or-bases" {sources}>
	<svelte:fragment slot="lead"
		>Start with Bases for lists and tables of your notes, because it is built into Obsidian and
		needs no code. When you need more, such as the tasks inside your notes or a dashboard you can
		click on, build it in Datacore, the successor to Dataview from the same developer. Datacore
		views are written in JavaScript, but an AI assistant can write that for you.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel note">
				<strong>Kitchen renovation</strong>
				<div class="green">
					<div class="fields">
						<span>status</span><span>active</span><span>budget</span><span>12,000</span><span
							>tags</span
						><span>project</span>
					</div>
					<small>All three read the properties</small>
				</div>
				<div>Met the builder on Tuesday and agreed the layout.</div>
				<div class="orange">
					<div>The quote came to [quote:: 9,400] before tax.</div>
					<div class="task">Choose the tiles</div>
					<div class="task">Book the electrician</div>
					<small>Datacore and Dataview also read values and tasks in the text</small>
				</div>
			</div>
			<div class="grid gap-[18px]">
				<div class="panel">
					<p class="heading">What Bases can show: one row for each note</p>
					<table class="mini">
						<tr><th>Note</th><th>status</th><th>budget</th></tr><tr
							><td>Kitchen renovation</td><td>active</td><td>12,000</td></tr
						><tr><td>Garden shed</td><td>active</td><td>2,500</td></tr><tr
							><td>Loft insulation</td><td>planned</td><td>1,800</td></tr
						>
					</table>
				</div>
				<div class="panel">
					<p class="heading">What Datacore can build: a dashboard from what is inside</p>
					<div class="bt">
						<span>Kitchen renovation</span><span class="small">6 of 8 tasks done</span>
					</div>
					<div class="bar"><i style="width:75%"></i></div>
					<div class="task">Choose the tiles</div>
					<div class="task">Book the electrician</div>
					<div class="bt"><span>Garden shed</span><span class="small">1 of 4 tasks done</span></div>
					<div class="bar"><i style="width:25%"></i></div>
				</div>
			</div>
		</div>
		<figcaption class="small">An example note, and what each tool could make from it.</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Start with Bases</h2>
			<p>
				A base is a view of your notes as <a href="https://obsidian.md/help/bases/views"
					>a table, cards, a list or a kanban board</a
				>. You choose filters and columns from menus, and changing a value in the table changes it
				in the note.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Obsidian is <a href="https://obsidian.md/roadmap/">still adding to Bases</a>. We found seven
				people who wrote about using both. Six have moved much of their work to Bases or suggest it
				first (<a href="https://practicalpkm.com/moving-to-obsidian-bases-from-dataview/">Schmitz</a
				>,
				<a href="https://www.dsebastien.net/the-complete-guide-to-dataview-in-obsidian/">Dubois</a>,
				<a href="https://robcoles.net/posts/dataview-and-inline-to-datacore-bases-and-yaml/"
					>Coles</a
				>, <a href="https://abdulkadersafi.com/blog/dataview-vs-datacore-vs-bases">Safi</a> and
				<a href="https://forum.obsidian.md/t/dataview-vs-bases/113073/2">two</a>
				<a href="https://forum.obsidian.md/t/dataview-vs-bases/113073/3">forum members</a>), while
				<a
					href="https://forum.obsidian.md/t/has-anyone-actually-switched-their-audit-stuff-from-dataview-to-bases/119464/7"
					>the seventh</a
				>
				splits the work between the two. Its limit is clear: an Obsidian developer
				<a href="https://forum.obsidian.md/t/bases-support-for-tasks/103074/10">said in June 2025</a
				>
				that it does not read what is in a note’s text, and the
				<a href="https://obsidian.md/help/bases/syntax">current help page</a> lists no way to, apart from
				tags and links.
			</p>
		</div>
		<div>
			<h2>Build bigger things in Datacore</h2>
			<p>
				Datacore can <a href="https://blacksmithgu.github.io/datacore/data/query"
					>find tasks, sections and single paragraphs</a
				>, and turn them into almost any view, with buttons and progress bars if you want them.
				Describe the view to an AI assistant and paste in the code it writes.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It comes from Dataview’s own developer, who <a
					href="https://blacksmithgu.github.io/datacore/dataview">says it is much faster</a
				>, and we found two people who built views in it with an AI assistant (<a
					href="https://robcoles.net/posts/dataview-and-inline-to-datacore-bases-and-yaml/">Coles</a
				>
				and <a href="https://forum.obsidian.md/t/dataview-killer/98441/3">a forum member</a>). We
				are less sure because it still
				<a href="https://community.obsidian.md/plugins/datacore">calls itself a work in progress</a>
				and has had <a href="/plugins/datacore">one release in 2026</a>.
			</p>
		</div>
		<div>
			<h2>Keep Dataview where it works</h2>
			<p>
				There is no rush to replace queries that do their job. Dataview is also still the simplest
				way to <a href="https://blacksmithgu.github.io/obsidian-dataview/queries/query-types"
					>write a short task list</a
				>
				by hand, or to
				<a href="https://blacksmithgu.github.io/obsidian-dataview/queries/dql-js-inline">show</a> a calculated
				value in the middle of a sentence.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://practicalpkm.com/moving-to-obsidian-bases-from-dataview/">Schmitz</a> and
				<a href="https://www.dsebastien.net/the-complete-guide-to-dataview-in-obsidian/">Dubois</a>
				use Bases for tables or dashboards and still keep Dataview, Schmitz for a few inline values and
				scripts and Dubois for tasks and much more. We would not start a large new setup on it, because
				it has had
				<a href="/plugins/dataview">no release since April 2025</a>.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the Obsidian help pages on <a href="https://obsidian.md/help/bases">Bases</a> and its
		<a href="https://obsidian.md/help/bases/views">views</a>, the
		<a href="https://obsidian.md/roadmap/">Obsidian roadmap</a>, Datacore’s pages on
		<a href="https://blacksmithgu.github.io/datacore/data/query">queries</a>
		and <a href="https://blacksmithgu.github.io/datacore/code-views">views</a>, and Dataview’s pages
		on <a href="https://blacksmithgu.github.io/obsidian-dataview/queries/query-types">queries</a>
		and
		<a href="https://blacksmithgu.github.io/obsidian-dataview/annotation/add-metadata">fields</a>,
		with details on editing from the plugin pages for
		<a href="https://community.obsidian.md/plugins/datacore">Datacore</a>
		and <a href="https://community.obsidian.md/plugins/dataview">Dataview</a>.
	</p>

	<h2>Bases is moving fastest, and Dataview has stopped</h2>
	<div
		class="timeline"
		role="group"
		aria-label="Timeline from January 2025 to December 2026. Dataview released versions in March and April 2025 and none since. Datacore joined Obsidian’s plugin list in September 2025 and last released in March 2026. Bases launched in August 2025, gained list and map views, grouping and plugin support in November 2025, search in February 2026 and kanban in October 2026."
	>
		{#each timeline as { name, color, href, hint, marks }}
			<div class="line">
				<b>{name}</b>
				{#each marks as { year, month, label, wide, what }}
					<a
						{href}
						data-mark
						class="dot {color}"
						style="left: {position(year, month)}%"
						aria-label="{name}, {monthOf(year, month)}: {what}"
						use:tipFor={{ value: what, note: `${name}, ${monthOf(year, month)}`, hint, tap: true }}
					></a>
					{#if label}
						<span class="label" class:wide style="left: {position(year, month)}%">{label}</span>
					{/if}
				{/each}
			</div>
		{/each}
		<div class="years">
			<span>January 2025</span><span>January 2026</span><span>December 2026</span>
		</div>
	</div>
	<p class="mt-5">
		Dataview is still far more widely downloaded, at about 6,000 a day over the last 30 days against
		about 250 for Datacore. Few of Dataview’s downloads are likely to be existing users updating,
		because there has been no new version since April 2025. Most examples you find online are
		therefore likely to be for Dataview, and an assistant may mix the two up unless you point it at
		Datacore’s documentation.
	</p>
	<p class="small">
		Release dates and downloads come from our daily records of <a href="/plugins/dataview"
			>Dataview</a
		>
		and <a href="/plugins/datacore">Datacore</a>, and Bases dates from the Obsidian roadmap.
		Downloads also count repeat installs and automated requests, so they are not a number of people.
	</p>

	<h2>If you already use Dataview, move one piece at a time</h2>
	<p>
		All three can run side by side. Tables and lists that use note properties are the easiest to
		rebuild as bases. When a complicated query or script needs changing anyway, that is a good
		moment to have an assistant rewrite it for Datacore.
	</p>
	<p>These are some of the people who have done it:</p>
	<ul>
		<li>
			Rob Coles <a href="https://robcoles.net/posts/dataview-and-inline-to-datacore-bases-and-yaml/"
				>moved most Dataview tables to Bases</a
			> while Bases was still being tested, and used Datacore for progress bars. Asking an AI assistant
			for Datacore code did not get far, but asking for the same thing in React, which Datacore runs,
			worked with a couple of tweaks.
		</li>
		<li>
			A forum member <a href="https://forum.obsidian.md/t/dataview-killer/98441/3"
				>built an elaborate Datacore view</a
			> without writing a line of the code themselves, by building it up in small steps with AI assistants.
		</li>
		<li>
			Mike Schmitz, who wrote about a vault of more than 50,000 notes, <a
				href="https://practicalpkm.com/moving-to-obsidian-bases-from-dataview/"
				>replaced those Dataview queries with Bases</a
			> and found it nearly instant, but kept a few inline expressions and scripts.
		</li>
		<li>
			<a href="/makers/dsebastien">Sébastien Dubois</a>, who makes a plugin that builds on Dataview, <a
				href="https://www.dsebastien.net/the-complete-guide-to-dataview-in-obsidian/"
				>suggests Bases first for dashboards</a
			> and still uses Dataview for tasks and inline values.
		</li>
	</ul>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Bases</h3>
			<p>
				Open the command palette, run <code>Bases: Create new base</code>, and add a filter for a
				tag or folder you already use. You can also put a base inside a note, as in this example
				from the Obsidian help:
			</p>
			<pre>```base
filters:
  and:
    - file.hasTag("example")
views:
  - type: table
    name: Table
```</pre>
			<p>
				Our <a href="/guides/bases">guide to Bases</a> has more to paste, with formulas and boards.
			</p>
		</div>
		<div>
			<h3>Datacore</h3>
			<p>
				Install Datacore from Obsidian’s community plugins, then give your AI assistant a request
				like this one and paste its answer into a note:
			</p>
			<pre
				class="wrap">Write a Datacore view for Obsidian, as a React component in a datacorejsx code block. List my unfinished tasks grouped by note, with a progress bar for each note. Read the documentation first, and don’t use Dataview syntax: https://blacksmithgu.github.io/datacore/</pre>
		</div>
		<div>
			<h3>Dataview</h3>
			<p>
				Install Dataview from Obsidian’s community plugins, then paste this into any note to see
				your unfinished tasks. Ticking one here also ticks it in the original note.
			</p>
			<pre>```dataview
TASK
WHERE !completed
GROUP BY file.link
```</pre>
		</div>
	</div>
	<p>
		Have a backup before you run code that someone else or an assistant wrote. <a
			href="https://community.obsidian.md/plugins/dataview">Dataview’s own page warns</a
		> that JavaScript queries can change or delete your files, and it is safest to assume the same of
		Datacore.
	</p>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you only need to look up a task now and then,</strong> Obsidian’s own search does
			it without a plugin. For example, <code>task-todo:call</code> finds unfinished tasks that
			mention “call”, and a
			<a href="https://obsidian.md/help/plugins/search"><code>query</code> block</a> keeps the results
			in a note.
		</li>
		<li>
			<strong>If your tasks need due dates or repeats,</strong> the
			<a href="/plugins/obsidian-tasks-plugin">Tasks</a> plugin is made for that. We compare it with
			others in the <a href="/guides/task-management">guide to keeping track of tasks</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		We would be more confident in Datacore if it started releasing regularly again, or gained the
		simpler, code-free queries that <a href="https://blacksmithgu.github.io/datacore/"
			>its developer plans</a
		>. If Bases learned to read tasks, many people would need neither plugin. That is a
		<a href="https://forum.obsidian.md/t/bases-support-for-tasks/103074">much-discussed request</a>
		on the forum, but it is not on <a href="https://obsidian.md/roadmap/">Obsidian’s roadmap</a>.
	</p>
</GuideLayout>

<style>
	.note {
		display: flex;
		flex-direction: column;
		gap: 12px;
	}
	.note > strong {
		font-size: 20px;
		font-weight: 600;
	}
	.mini {
		width: 100%;
		border-collapse: collapse;
	}
	.mini th,
	.mini td {
		padding: 5px 8px 5px 0;
		border-bottom: 1px solid hsl(var(--border));
		font-weight: 400;
		text-align: left;
	}
	.mini th {
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.bt {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		margin-top: 8px;
	}
	.bar {
		height: 9px;
		margin: 5px 0 8px;
		overflow: hidden;
		border-radius: 5px;
		background: hsl(var(--border));
	}
	.bar i {
		display: block;
		height: 100%;
		background: #c2540f;
	}
	.timeline {
		margin-top: 18px;
		overflow: hidden;
	}
	.line {
		position: relative;
		height: 104px;
		border-top: 1px solid hsl(var(--border));
	}
	.line b {
		position: absolute;
		left: 0;
		top: 8px;
		font-size: 15px;
		font-weight: 600;
	}
	.dot {
		position: absolute;
		top: 52px;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		transform: translateX(-50%);
	}
	/* A larger target than the dot itself, but no wider, since two dots can touch on a phone */
	.dot::before {
		content: '';
		position: absolute;
		inset: -8px 0;
	}
	.dot:hover,
	.dot:focus-visible {
		outline: 2px solid currentColor;
		outline-offset: 2px;
	}
	.label {
		position: absolute;
		top: 72px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
		white-space: nowrap;
		transform: translateX(-50%);
	}
	.years {
		display: flex;
		justify-content: space-between;
		padding-top: 6px;
		border-top: 1px solid hsl(var(--border));
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	@media (max-width: 760px) {
		.label.wide {
			top: 28px;
		}
	}
</style>
