<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Obsidian’s Kanban view', 'Kanban plugin', 'TaskNotes', 'Tasks columns'];
	const rows = [
		[
			'What a card is',
			'A note',
			'A line in the board’s file',
			'A task that is a note of its own',
			'A checkbox line in any note'
		],
		[
			'Where the board is kept',
			'A property in each note, and a .base file for the view',
			'One Markdown file',
			'Properties in each task note, and a .base file for the view',
			'A query in any note, with the tasks left where they are'
		],
		[
			'What the columns are',
			'The values of a property you choose',
			'Headings you name',
			'The values of a property you choose',
			'A grouping you choose, but you can drag only between priorities or dates'
		],
		[
			'Drag cards into order within a column',
			'No, they follow the view’s sort',
			'Yes',
			'Yes, when sorted by its manual order property',
			'Not described in its documentation'
		],
		['Rows across the board (swimlanes)', 'No', 'No', 'Yes', 'Not described'],
		[
			'What you need',
			'Obsidian 1.14 or later',
			'A community plugin',
			'A community plugin, Bases and Obsidian 1.13.1',
			'The Tasks plugin, 8.4.0 or later'
		],
		['Latest release', 'Updated with Obsidian', 'May 2024', 'December 2026', 'December 2026']
	];

	/** Versions per month, January 2024 to December 22, 2026, from our daily records. */
	const releases = [
		{
			name: 'Kanban',
			id: 'obsidian-kanban',
			months: [
				0, 0, 0, 30, 21, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
				0, 0, 0, 0, 0, 0
			]
		},
		{
			name: 'Kanban Pro Boards',
			id: 'kanban-pro-boards',
			months: [
				0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0, 0, 0, 2
			]
		},
		{
			name: 'TaskNotes',
			id: 'tasknotes',
			months: [
				0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 16, 11, 11, 8, 7, 3, 3, 4, 2, 2, 9,
				5, 0, 6, 7, 5, 16, 3
			]
		},
		{
			name: 'Kanban Bases View',
			id: 'kanban-bases-view',
			months: [
				0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 8, 9, 9, 1,
				0, 0, 4, 0, 3, 1
			]
		}
	];

	const columns: [string, string[]][] = [
		['To do', ['Order the tiles', 'Book the plumber']],
		['Doing', ['Measure the floor']]
	];
	const pictures = [
		{ name: 'Obsidian’s Kanban view', order: false, saved: 'note' },
		{ name: 'Kanban plugin', order: true, saved: 'file' },
		{ name: 'TaskNotes', order: true, saved: 'task' }
	];

	const cardNote = `---
status: To do
---
Ask the shop for a price.`;

	const boardFile = `---

kanban-plugin: board

---

## To do

- [ ] Order the tiles @{2027-01-08}

## Doing

- [ ] Measure the floor

## Done

**Complete**
- [x] Pick a layout`;

	const tasksQuery = '```tasks\nnot done\nview columns by priority\n```';

	const help = 'https://obsidian.md/help';
	const kb = 'https://github.com/community-archive/obsidian-kanban';
	const pro = 'https://github.com/icarian-systems/kanban-pro-plugin';
	const tn = 'https://github.com/callumalpass/tasknotes';
	const forum = 'https://forum.obsidian.md/t';
	const order = `${forum}/bases-kanban-manual-card-ordering-within-a-column-drag-and-drop-persisted-to-a-property/119092`;
	const hn = 'https://news.ycombinator.com/item?id=';

	const link = {
		view: `${help}/bases/views/kanban`,
		views: `${help}/bases/views`,
		create: `${help}/bases/create-base`,
		roadmap: 'https://obsidian.md/roadmap/',
		release: 'https://obsidian.md/changelog/2026-10-05-desktop-v1.14.4/',
		latest: 'https://obsidian.md/changelog/2026-12-22-desktop-v1.16.2/',
		kbPage: 'https://community.obsidian.md/plugins/obsidian-kanban',
		kbNote: `${kb}/blob/main/MAINTAINERS.md`,
		kbReleases: `${kb}/releases`,
		kbCode: `${kb}/blob/main/src/parsers/formats/list.ts`,
		proReadme: pro,
		proCode: `${pro}/blob/main/src/main.ts`,
		tnReadme: tn,
		tnKanban: `${tn}/blob/main/docs/views/kanban-view.md`,
		tasksViews:
			'https://github.com/obsidian-tasks-group/obsidian-tasks/blob/main/docs/Queries/Views.md',
		kbv: 'https://github.com/xiwcx/obsidian-bases-kanban',
		kbvChanges: 'https://github.com/xiwcx/obsidian-bases-kanban/blob/main/CHANGELOG.md',
		converter: 'https://community.obsidian.md/plugins/kanban-to-bases',
		tlk: 'https://github.com/ErikaRS/task-list-kanban',
		cardboard: 'https://github.com/roovo/obsidian-card-board',
		taskBoard: 'https://github.com/tu2-atmanand/Task-Board',
		rob: order,
		
		mm: `${order}/6`,
		lia: `${order}/7`,
		swim: `${forum}/bases-swimlanes-in-kanban-view/118054`,
		patbem: `${forum}/it-would-be-great-if-we-could-directly-create-a-kanban-inside-a-note-or-just-insert-one/116283/2`,
		daniel: `${forum}/bases-kanban-view/101593/36`,
		sen: `${hn}44166824`,
		grecht: `${hn}44872659`,
		dubois: 'https://www.dsebastien.net/tasknotes-obsidian-plugin-task-management/',
		shah: 'https://www.xda-developers.com/turned-obsidian-into-complete-productivity-app-with-one-free-plugin/'
	};

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Kanban view', link.view],
				['Views and groups', link.views],
				['Create a base', link.create],
				['Roadmap', link.roadmap],
				['Obsidian 1.14 release notes', link.release],
				['Obsidian 1.16.2 release notes', link.latest]
			]
		},
		{
			name: 'Plugins',
			links: [
				['Kanban plugin page', link.kbPage],
				['Kanban: note from its author', link.kbNote],
				['Kanban releases', link.kbReleases],
				['Kanban file format, in code', link.kbCode],
				['Kanban Pro Boards README', link.proReadme],
				['Kanban Pro Boards code', link.proCode],
				['TaskNotes README', link.tnReadme],
				['TaskNotes Kanban view', link.tnKanban],
				['Tasks views', link.tasksViews],
				['Kanban Bases View README', link.kbv],
				['Kanban Bases View changes', link.kbvChanges],
				['Kanban to Bases', link.converter],
				['Task List Kanban', link.tlk],
				['CardBoard', link.cardboard],
				['Task Board', link.taskBoard]
			]
		},
		{
			name: 'People who use them',
			links: [
				['Forum: ordering cards in the new view, 2026', link.rob],
				
				['mm511 on the forum, 2026', link.mm],
				['Lia_the_nun on the forum, 2026', link.lia],
				['Forum: asking for swimlanes, 2026', link.swim],
				['patbem on the forum, 2026', link.patbem],
				['DanielSchloss on the forum, 2026', link.daniel],
				['sen on Hacker News, 2025', link.sen],
				['grecht on Hacker News, 2025', link.grecht],
				['Sébastien Dubois on TaskNotes, updated November 2026', link.dubois],
				['Parth Shah on TaskNotes, November 2026', link.shah]
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Kanban releases and downloads', '/plugins/obsidian-kanban'],
				['Kanban Pro Boards releases and downloads', '/plugins/kanban-pro-boards'],
				['TaskNotes releases and downloads', '/plugins/tasknotes'],
				['Kanban Bases View releases and downloads', '/plugins/kanban-bases-view'],
				['How should you keep track of tasks?', '/guides/task-management']
			]
		}
	];
</script>

<GuideLayout slug="kanban" {sources}>
	<svelte:fragment slot="lead"
		>If each card can be a note, start with the Kanban view that is now built into Obsidian, as long
		as you can live without dragging cards into order within a column. For short cards that you stack
		by hand, the Kanban plugin still does the job, although it has had no release since May 2024. If
		your cards are tasks with due dates, use TaskNotes.</svelte:fragment
	>

	<figure>
		<div class="picture boards">
			{#each pictures as { name, order, saved }}
				<div class="panel">
					<p class="heading">{name}</p>
					<div class="board" aria-hidden="true">
						{#each columns as [title, cards]}
							<div class="column">
								<b>{title}</b>
								{#each cards as card}<span>{card}</span>{/each}
							</div>
						{/each}
					</div>
					<p class="order">
						Drag cards into order: <strong class={order ? 'yes' : 'no'}>{order ? 'Yes' : 'No'}</strong>
					</p>
					<p class="where">What is saved</p>
					{#if saved === 'file'}
						<div class="green">
							<strong>Kitchen.md</strong>
							<p class="line">## To do</p>
							<div class="task">Order the tiles</div>
							<div class="task">Book the plumber</div>
							<p class="line">## Doing</p>
							<div class="task">Measure the floor</div>
						</div>
						<p class="where">One file for the whole board</p>
					{:else}
						<div class="orange">
							<strong>Order the tiles.md</strong>
							<div class="fields">
								<span>status</span><span>To do</span>
								{#if saved === 'task'}<span>due</span><span>January 8, 2027</span>{/if}
							</div>
						</div>
						<p class="where">
							A note for each card, {saved === 'task' ? 'with dates and priorities' : 'three in all'}
						</p>
					{/if}
				</div>
			{/each}
		</div>
		<figcaption class="small">
			The same board in each. What differs is what gets saved, and whether you decide the order.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Obsidian’s view, when cards are notes</h2>
			<p>
				<a href={link.roadmap}>Version 1.14</a>,
				<a href={link.release}>released to everyone in October 2026</a>, added
				<a href={link.view}>a Kanban layout to Bases</a>. You pick a property such as status to make
				the columns, and dragging a card to another column changes that property in its note. There
				is nothing to install, and cards can show properties and a cover image.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.rob}>robg760</a> moved some notes over from the Kanban plugin, found dragging
				smooth and then hit the main gap, which is that a card’s place in its column follows the
				view’s sort.  Twelve people had posted on that
				<a href={link.rob}>request for manual ordering</a> by November 2026. One of them,
				<a href={link.lia}>Lia_the_nun</a>, was still using the Kanban plugin because they found the way Bases
				groups cards unintuitive. There are
				<a href={link.swim}>no swimlanes</a> either. The view is new, so we have found few accounts of
				living with it.
			</p>
		</div>
		<div>
			<h2>Kanban plugin, for quick cards in one file</h2>
			<p>
				<a href="/plugins/obsidian-kanban">Kanban</a> lets you type a line, drag it anywhere and turn
				it into a note only if it grows. Its author wrote in January 2026 that they
				<a href={link.kbNote}>no longer have the bandwidth to maintain it</a> and were looking for new
				maintainers. The plugin is now listed under the
				<a href={link.kbPage}>Obsidian Community Archive</a>, and the
				<a href={link.kbReleases}>last release</a> is still 2.0.51 from May 2024.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.sen}>sen</a> and <a href={link.grecht}>grecht</a> described liking it in 2025,
				and <a href={link.patbem}>patbem</a> wrote in July 2026 that it has everything they need,
				while wondering whether it was still maintained.
				<a href={link.mm}>mm511</a> uses it to lay out chapters.
				<a href={link.rob}>robg760</a> said it never felt snappy and was unhappy with dragging cards on
				a phone. A future Obsidian update could break it with nobody there to fix it.
			</p>
		</div>
		<div>
			<h2>TaskNotes, when cards are tasks</h2>
			<p>
				<a href="/plugins/tasknotes">TaskNotes</a> makes each task a note and shows the same notes as
				a board, list or calendar. Its <a href={link.tnKanban}>board</a> has swimlanes, limits on how
				many cards a column should hold, and an order you set by dragging, which its default board is
				already sorted by.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.dubois}>Dubois</a>, who also makes a board plugin, and
				<a href={link.shah}>Shah</a> both describe using its boards. One forum member who wanted only board and calendar
				views found it <a href={link.daniel}>overpowered, with hours of setup</a>, in January 2026. If your tasks are checkboxes in
				ordinary notes, the Tasks plugin can show those in columns instead, and our
				<a href="/guides/task-management">guide to tasks</a> helps you choose between the two.
			</p>
		</div>
	</div>

	<h2>Missing card order or swimlanes? Add one plugin to Bases</h2>
	<p>
		<a href="/plugins/kanban-bases-view">Kanban Bases View</a> is a separate board layout for Bases
		with <a href={link.kbv}>swimlanes, column colours and manual card order</a>. Your cards remain
		ordinary notes. After you install it, the plugin’s layout is also called Kanban, so look for the
		one that has “Card order” among its view options, and choose your column property under its own
		“Group by”.
	</p>
	<p>
		If the view has no sort, the order you drag is kept in the .base file. To save each card’s
		position in its note instead, choose a number property under “Card order”. That second way
		<a href={link.kbvChanges}>arrived in version 0.12.0</a> in December 2026, so it is very new. We found no accounts from people using this plugin.
	</p>

	<h2>Keeping your old board files: Kanban Pro Boards</h2>
	<p>
		<a href="/plugins/kanban-pro-boards">Kanban Pro Boards</a>, listed in Obsidian as Kanban for
		Professionals, is made by another developer, who says it
		<a href={link.proReadme}>reads and writes the same files as the Kanban plugin</a>, so your boards
		open without conversion. The board, table and list views are free. A one-time $5.99 adds saved
		filters, a dashboard, repeating cards, time tracking and calendar export. Its README says your
		notes are not uploaded, although the plugin does contact the developer’s licence server once a
		day, even if you have not paid.
	</p>
	<p>
		We would treat it as something to try on a copy rather than a proven successor. It first appeared
		in June 2026, has about 1,700 reported downloads in all, and we found no long accounts of people
		using it.
	</p>
	<p>To try it safely:</p>
	<ol>
		<li>Duplicate one board to practise on.</li>
		<li>
			Turn off Kanban, then install and enable Kanban for Professionals. It
			<a href={link.proCode}>opens board files by itself</a>, as Kanban does, so run one at a
			time.
		</li>
		<li>
			Open the copy and run <a href={link.proReadme}><code>Validate board</code></a>, which
			reports whether saving would change the file.
		</li>
		<li>
			Move a card, then open the file in a text editor, or turn the plugin off and open the note, and
			check that nothing went missing.
		</li>
	</ol>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s pages on the <a href={link.view}>Kanban view</a> and
		<a href={link.views}>groups</a>, the Kanban plugin’s <a href={link.kbCode}>code</a>, TaskNotes’
		<a href={link.tnKanban}>board documentation</a> and <a href={link.tnReadme}>README</a>, and the
		Tasks page on <a href={link.tasksViews}>views</a>. We have not tested any of them.
	</p>

	<h2>Which are still being released</h2>
	<MonthlyReleases rows={releases} start={2024} />
	<p class="small mt-3">
		Versions per month from our daily records, to December 22, 2026, all on the same scale. Versions that
		already existed on the first day we saw a plugin count as one. More releases do not mean better
		software. The Kanban plugin is still downloaded about 1,800 times a
		day, a figure that includes updates, reinstalls and automated requests and is not a count of
		people. Obsidian’s own view is not a plugin, so it is not on the chart, and
		<a href={link.latest}>version 1.16.2</a> was still adjusting it in December.
	</p>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Obsidian’s Kanban view</h3>
			<p>
				Update to Obsidian 1.14 or later and turn on Bases under Settings, Core plugins. Make a folder
				called <code>Cards</code> and save three notes like this in it, one with each of the statuses To do,
				Doing and Done, so that each gets a column:
			</p>
			<pre class="wrap">{cardNote}</pre>
			<p>
				Outside that folder, run
				<a href={link.create}><code>Bases: Create new base</code></a>. Click the view name, choose
				<a href={link.views}>Add view</a> and pick the Kanban layout. Add a filter for files in the
				folder <code>Cards</code>, then open Group and choose <code>status</code>. On a phone, Group is
				under Display.
			</p>
		</div>
		<div>
			<h3>Kanban plugin</h3>
			<p>
				Install and enable Kanban, then run <code>Kanban: Create new board</code> and add lists and
				cards. To see what is saved, choose “Open as markdown” from the tab’s More options menu, which shows something like this, followed
				by a hidden block of board settings:
			</p>
			<pre class="wrap">{boardFile}</pre>
		</div>
		<div>
			<h3>TaskNotes or Tasks</h3>
			<p>
				For TaskNotes, turn on Bases, install the plugin, create a few tasks and run
				<a href={link.tnReadme}><code>TaskNotes: Open Kanban board</code></a>.
			</p>
			<p>If you already use Tasks, paste this into any note to get columns by priority:</p>
			<pre>{tasksQuery}</pre>
			<p class="small">
				Dragging between columns <a href={link.tasksViews}>edits priority or a date</a>. You can group
				by status, but you cannot yet drag between status columns.
			</p>
		</div>
	</div>

	<h2>How to move a board, or stop using one</h2>
	<p>
		Whichever way you go, first copy your whole vault, or at least the board file and every note it
		links to, somewhere outside the vault.
	</p>
	<div class="three">
		<div>
			<h3>Kanban to Obsidian’s view</h3>
			<p>
				<a href={link.converter}>Kanban to Bases</a> makes a note for each card and a .base file, and
				says it leaves the original board untouched, although for a card that is only a link to an existing
				note it writes <code>status</code>, <code>position</code> and <code>board</code> into that note,
				replacing any status the note had. It is a small plugin from October 2026, with
				about 100 downloads, so check its work.
			</p>
			<ol>
				<li>Install and enable Kanban to Bases.</li>
				<li>Open the board and select “Convert to Bases”.</li>
				<li>Read the preview, including its warnings, before you confirm.</li>
				<li>Compare the number of cards in each column with the old board.</li>
				<li>Keep the old file until you have used the new board for a while.</li>
			</ol>
			<p class="small">
				The new view is sorted by each card’s old position. Archived cards are left out unless you
				include them.
			</p>
		</div>
		<div>
			<h3>Back to a single file</h3>
			<p>
				We found no tool for turning a Bases board back into a Kanban file. An AI assistant that can
				read your vault can do it, and you could ask:
			</p>
			<pre
				class="wrap">Read the notes in my [folder name] folder and write a new file in the Kanban plugin’s Markdown format, with “kanban-plugin: board” in its properties, a heading for each status value and one checkbox card linking to each note. Keep cards in the order of their position property if they have one, tick the ones that are done and keep any due dates. Do not change or delete the notes. Then list how many cards went under each heading.</pre>
		</div>
	</div>

	<h3 class="apart">If you uninstall</h3>
	<ul>
		<li>
			<strong>Kanban plugin.</strong> Each board stays in your vault as
			<a href={link.kbCode}>a Markdown file</a> with headings and checkboxes. You lose the columns on
			screen until another plugin draws them, and settings you chose for all boards are stored with
			the plugin, so do not count on keeping them.
		</li>
		<li>
			<strong>Obsidian’s Kanban view.</strong> The notes and their properties stay. The .base file
			holds the view, so if you turn Bases off you still have the notes but no board.
		</li>
		<li>
			<strong>Kanban Bases View or TaskNotes.</strong> Your notes stay, but a view made with the
			plugin’s own layout stops working. You can point Obsidian’s Kanban layout at the same property
			instead, without the extras.
		</li>
		<li>
			<strong>Tasks columns.</strong> Your checkboxes stay in your notes, and only the query stops
			drawing.
		</li>
	</ul>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>For a board of checkboxes from all over your vault,</strong>
			<a href="/plugins/task-list-kanban">Task List Kanban</a> can
			<a href={link.tlk}>match columns to tags, status, priority or files</a> and writes each move back
			to the original line. It also has swimlanes and an order you set by hand. It had releases in December 2026.
		</li>
		<li>
			<a href="/plugins/task-board">Task Board</a> also <a href={link.taskBoard}>collects tasks</a>
			from across the vault, and its developer warns against relying on its map view for now.
		</li>
		<li>
			<a href="/plugins/card-board">CardBoard</a> does
			<a href={link.cardboard}>a similar job</a>, but it has had no release since February 2024.
		</li>
		<li>
			Many smaller board plugins have appeared, and we have not looked at them closely enough to
			suggest one.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If Obsidian’s view let you drag cards into order within a column, we would suggest it for nearly
		every new board. If the Kanban plugin got new maintainers and a release, it would be easier to
		recommend for the long term, and a serious breakage after an Obsidian update would end that
		recommendation. Longer accounts from people using Kanban Pro Boards could make it the natural home
		for existing board files.
	</p>
</GuideLayout>

<style lang="postcss">
	.boards {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px;
	}
	.board {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin-top: 10px;
	}
	.column {
		padding: 8px;
		border-radius: 8px;
		background: hsl(var(--muted));
		font-size: 13px;
	}
	.column b,
	.column span {
		display: block;
	}
	.column span {
		margin-top: 6px;
		padding: 6px 8px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
		background: hsl(var(--card));
		line-height: 1.3;
	}
	.order {
		margin: 12px 0 14px;
		font-size: 14px;
	}
	.order strong {
		padding: 2px 9px;
		border-radius: 6px;
	}
	.yes {
		@apply bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100;
	}
	.no {
		border: 1px dashed hsl(var(--muted-foreground));
	}
	.where {
		margin: 8px 0 6px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.apart {
		margin-top: 32px;
	}
	@media (max-width: 860px) {
		.boards {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.line {
		margin: 8px 0 2px;
		font-weight: 600;
	}
	ol {
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
</style>
