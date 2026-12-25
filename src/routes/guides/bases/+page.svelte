<script lang="ts">
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';
	import BookViews from './BookViews.svelte';

	const help = 'https://obsidian.md/help';
	const link = {
		bases: `${help}/bases`,
		create: `${help}/bases/create-base`,
		views: `${help}/bases/views`,
		syntax: `${help}/bases/syntax`,
		formulas: `${help}/formulas`,
		functions: `${help}/bases/functions`,
		properties: `${help}/properties`,
		roadmap: 'https://obsidian.md/roadmap/'
	};

	const fence = '```';
	const bookNote = `---
type: book
author: "[[Susanna Clarke]]"
status: Finished
rating: 5
pages: 272
finished: 2026-09-12
cover: "[[piranesi.jpg]]"
---`;
	const books = `## Books

${fence}base
filters:
  and:
    - type == "book"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: All books
    order:
      - file.name
      - author
      - status
      - rating
      - finished
    sort:
      - property: finished
        direction: DESC
  - type: cards
    name: Covers
    image: note.cover
    imageAspectRatio: 1.5
    order:
      - file.name
      - author
  - type: kanban
    name: Board
    groupBy:
      property: note.status
      direction: ASC
    groupOrder:
      - To read
      - Reading
      - Finished
    order:
      - file.name
      - author
${fence}`;
	const due = `## Due

${fence}base
filters:
  and:
    - type == "task"
    - status != "Done"
    - '!file.inFolder("Templates")'
formulas:
  left: 'if(due, (due - today()).days.round() + " days", "")'
  late: 'if(due && due < today(), "Overdue", "")'
views:
  - type: table
    name: Due
    order:
      - file.name
      - due
      - formula.left
      - formula.late
    sort:
      - property: due
        direction: ASC
${fence}`;
	const recent = `## Changed this week

${fence}base
filters:
  and:
    - file.ext == "md"
    - file.mtime > now() - "7 days"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Changed this week
    limit: 20
    order:
      - file.name
      - file.folder
      - file.mtime
    sort:
      - property: file.mtime
        direction: DESC
${fence}`;
	const loose = `## Loose notes

${fence}base
filters:
  and:
    - file.ext == "md"
    - file.backlinks.length == 0
    - file.tags.length == 0
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Loose notes
    order:
      - file.name
      - file.folder
      - file.ctime
${fence}`;
	const author = `## Books by this author

${fence}base
filters:
  and:
    - type == "book"
    - author == this
views:
  - type: table
    name: Books by this author
    order:
      - file.name
      - status
      - rating
${fence}`;
	const average = `## Ratings

${fence}base
filters:
  and:
    - type == "book"
    - '!file.inFolder("Templates")'
summaries:
  Rated only: 'values.filter(value).mean().round(1)'
views:
  - type: table
    name: Ratings
    order:
      - file.name
      - rating
    summaries:
      note.rating: Rated only
${fence}`;

	const formulas = [
		['Days until a date', '(due - today()).days.round()'],
		['Show “Overdue”', 'if(due && due < today(), "Overdue", "")'],
		['Changed in the last week', 'file.mtime > now() - "7 days"'],
		['A date in your own format', 'due.format("YYYY-MM-DD")'],
		['Two decimals and a currency', 'if(price, "$" + price.toFixed(2), "")'],
		['The status of a linked project', 'project.asFile().properties.status'],
		['Linked tasks that aren’t done', 'tasks.filter(value.asFile().properties.status != "Done").length'],
		['Hours of all linked tasks', 'tasks.map(value.asFile().properties.hours).reduce(acc + if(value, value, 0), 0)']
	];

	const views: Array<{ want: string; plugins: Array<[name: string, id: string]>; what: string }> = [
		{ want: 'A calendar', plugins: [['Calendar Bases', 'calendar-bases']], what: 'puts notes on their dates, and dragging one to another day changes the date in the note' },
		{ want: 'Tasks', plugins: [['TaskNotes', 'tasknotes']], what: 'keeps each task in its own note, and adds task list, board and calendar views' },
		{ want: 'A map', plugins: [['Maps', 'maps']], what: 'is Obsidian’s own plugin, and shows notes with coordinates as markers' },
		{ want: 'Charts', plugins: [['Bases Charts', 'bases-charts'], ['Bases Chart Views', 'bases-chart-views']], what: 'draw lines and bars from number properties, and the second adds pies and radar charts' },
		{ want: 'A timeline', plugins: [['Chronos Timeline', 'chronos'], ['Bases Timeline View', 'bases-timeline-view']], what: 'plot notes by their dates, and both can group them' },
		{ want: 'The full text of each note', plugins: [['Feed Bases', 'feed-bases']], what: 'shows whole notes in one scrolling list, where you can edit them' },
		{ want: 'Richer cards', plugins: [['Dynamic Views', 'dynamic-views']], what: 'adds text previews and several images to each card' },
		{ want: 'Habits and streaks', plugins: [['Life Tracker', 'life-tracker']], what: 'charts what you log each day, with heatmaps and goals' },
		{ want: 'A tree of notes', plugins: [['Link Structure', 'link-structure']], what: 'arranges notes under their parents' }
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian’s help',
			links: [
				['Introduction to Bases', link.bases],
				['Create a base', link.create],
				['Views and their app versions', link.views],
				['Bases syntax', link.syntax],
				['Formulas', link.formulas],
				['Functions', link.functions],
				['Properties', link.properties],
				['Roadmap', link.roadmap]
			]
		}
	];
</script>

<GuideLayout slug="bases" {sources}>
	<svelte:fragment slot="lead"
		>Bases comes with Obsidian and turns notes into tables, cards, boards and lists that update by
		themselves. Give your notes a few properties, paste one of the examples below, and change the
		names to yours. We ran every example in Obsidian 1.16.2.</svelte:fragment
	>

	<BookViews />

	<h2 id="start">Make your first base</h2>
	<div class="steps">
		<div>
			<h3>1. Give a few notes the same properties</h3>
			<p>
				<a href={link.properties}>Properties</a> are the fields at the top of a note. Type
				<code>---</code> on the first line of a note to add one, or paste a block like this at the very top.
				Obsidian then shows it as a small form. Do it for two or three books. For the covers, add a picture to your vault and put its
				name after <code>cover</code>.
			</p>
			<CopyBlock name="the properties of a book" text={bookNote} />
			<p>
				You can also start without any code. Run <code>Bases: Insert new base</code> from the command palette, and it makes a
				<code>.base</code> file and shows it in your note. A new base lists every file in your vault, images included, so your first step
				is the <strong>Filter</strong> button above it.
			</p>
			<p>
				The rows are your notes, so a change goes both ways. When we dragged a card from “To read” to “Reading”,
				the status in that book’s note changed. The <strong>+</strong> button makes a new note that already has the property the
				filter asks for, here <code>type: book</code>.
			</p>
		</div>
		<div>
			<h3>2. Paste a base into another note</h3>
			<p>
				Make a note called Books, open the menu at its top right and tick <strong>Source</strong>. Paste this in, remove the
				tick, and click the heading “Books” to see the table. The view’s name, above the table on the left, switches between the
				table, the covers and the board.
			</p>
			<CopyBlock name="the books base" text={books} />
		</div>
	</div>

	<h2 id="examples">Five more to paste</h2>
	<div class="steps">
		<div>
			<h3>What is due, and what is late</h3>
			<p>
				For tasks that each have a note, with <code>type: task</code>, a <code>status</code> and a <code>due</code> date. It counts the days
				left and marks what is overdue.
			</p>
			<CopyBlock name="the list of what is due" text={due} />
		</div>
		<div>
			<h3>What you worked on this week</h3>
			<p>This one needs no properties, so it works in any vault as it is.</p>
			<CopyBlock name="the list of recent notes" text={recent} />
		</div>
		<div>
			<h3>Notes you have lost track of</h3>
			<p>
				Notes without tags that no other note links to. Obsidian <a href={link.syntax}>warns</a> that looking up
				links to a note is slow in a big vault, so keep it in a note you only open now and then.
			</p>
			<CopyBlock name="the list of loose notes" text={loose} />
		</div>
		<div>
			<h3>A list that knows which note it is in</h3>
			<p>
				Paste this into an author’s note and it lists that author’s books. <code>this</code> stands for the note that holds
				the base, so the same block works for every author, if each book links to its author’s note.
			</p>
			<CopyBlock name="the list for one author" text={author} />
		</div>
		<div>
			<h3 id="average">An average that skips the blanks</h3>
			<p>
				Bases can get averages wrong. Three of our six books had a rating, 5, 5 and 4, and the built-in <strong>Average</strong>
				under the column said 2.33, because it counted the three empty ratings as zeros. This base says 4.7, and it
				skips a rating of 0 as well.
			</p>
			<CopyBlock name="the base with a fair average" text={average} />
		</div>
	</div>
	<p>
		Our other guides have bases for <a href="/guides/managing-projects">projects</a>, a
		<a href="/guides/crm">CRM</a> and <a href="/guides/school">school</a>, and one compares
		<a href="/guides/kanban">ways to make a Kanban board</a>.
	</p>

	<h2 id="formulas">Formulas worth keeping</h2>
	<p>
		A formula makes a new column. Click <strong>Properties</strong> above the base, then <strong>Add formula</strong>, and
		use the names of your own properties. Obsidian <a href={link.functions}>lists every function</a>.
	</p>
	<div class="grid-table overflow-x-auto">
		<table class="w-full text-left">
			<thead><tr><th>What you want</th><th>Formula</th></tr></thead>
			<tbody>
				{#each formulas as [want, formula] (want)}
					<tr><td>{want}</td><td><code>{formula}</code></td></tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p>
		The last three read <a href={link.formulas}>properties of linked notes</a>, so <code>project</code> and
		<code>tasks</code> have to be links. If you change only the linked note, the base may show the old value until you
		open it again.
	</p>

	<h2 id="plugins">Plugins that add other views</h2>
	<p>
		Obsidian has tables, cards, lists and, <a href={link.views}>since version 1.14</a>, boards. Plugins add
		the rest, and more than 200 in Obsidian’s list now mention Bases. These are among the most downloaded for each kind of
		view. Our <a href="/guides/calendar-plugins">guide to calendar plugins</a> has a calendar to paste. We haven’t tested the others, and there are
		<a href="/categories/vault-organization/bases-lists">more plugins for Bases</a> to compare.
	</p>
	<div class="grid-table overflow-x-auto">
		<table class="w-full text-left">
			<thead><tr><th>What you want</th><th>Plugin</th></tr></thead>
			<tbody>
				{#each views as { want, plugins, what } (want)}
					<tr>
						<td>{want}</td>
						<td>
							{#each plugins as [name, id], i (id)}{i ? ' and ' : ''}<a href="/plugins/{id}">{name}</a>{/each}
							{what}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<h2 id="limits">What Bases can’t do</h2>
	<ul>
		<li>
			<strong>It doesn’t list the checkboxes inside notes.</strong> Every row is a file, so for to-dos inside notes, see our
			<a href="/guides/task-management">guide to keeping track of tasks</a>.
		</li>
		<li>
			<strong>It only knows a note’s properties and facts about the file,</strong> such as its tags, links and dates, and not
			a value written in the text, such as <code>[pages:: 272]</code>. <a href="/plugins/dataview">Dataview</a> can read those. Our
			<a href="/guides/dataview-datacore-or-bases">guide to Dataview, Datacore and Bases</a> compares them.
		</li>
		<li>
			<strong>Other apps can’t show the table.</strong> They see only the code of a <code>base</code> block, without the rows. To take a table elsewhere,
			click the number of results above it, and <a href={link.views}>copy it or export it as CSV</a>.
		</li>
	</ul>

	<h2 id="problems">When a base stays empty or shows too much</h2>
	<ul>
		<li>
			<strong>Check the spelling in the filter.</strong> <code>type == "book"</code> doesn’t find a note that says
			<code>books</code>.
		</li>
		<li>
			<strong>Check the type of a date.</strong> Click the icon beside the property in a note, choose “Property type” and
			then “Date”. One name has <a href={link.properties}>one type</a> in the whole vault.
		</li>
		<li>
			<strong>Leave out your templates.</strong> A template with <code>type: book</code> counts as a book. The line with
			<code>Templates</code> in our examples keeps a folder of that name out, so put your own folder’s name there.
		</li>
		<li>
			<strong>If you see code and no table,</strong> click the heading above the block, and check that Source isn’t ticked in the menu at the top right.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Obsidian is <a href={link.roadmap}>still adding to Bases</a>. A calendar or a chart of its own would make some of
		the plugins above unnecessary.
	</p>
</GuideLayout>

<style lang="postcss">
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
		margin: 20px 0;
	}
	.grid-table {
		margin: 18px 0;
	}
	.grid-table th,
	.grid-table td {
		padding: 10px 24px 10px 0;
		vertical-align: top;
	}
	.grid-table tr {
		border-bottom: 1px solid hsl(var(--border));
	}
	.grid-table td:first-child {
		min-width: 9rem;
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
