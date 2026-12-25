<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Tasks', 'TaskNotes', 'Obsidian on its own'];
	const rows = [
		[
			'What a task is',
			'A checkbox line in any note',
			'A note of its own',
			'A checkbox line in any note'
		],
		[
			'Due dates',
			'Dates, without a time of day',
			'Dates and times',
			'Only as text you type yourself'
		],
		[
			'Repeating tasks',
			'Yes, and each one you finish adds a new line',
			'Yes, kept in the same note',
			'No'
		],
		[
			'Seeing tasks together',
			'Lists you describe in a short query, or columns you drag tasks between',
			'List, board, calendar and agenda',
			'A saved search'
		],
		['Calendar', 'No', 'Yes, with Google and Outlook sync', 'No'],
		['Reminders', 'No', 'Yes', 'No'],
		[
			'If you stop using the plugin',
			'Your checkboxes stay in your notes',
			'Your task notes stay in your vault',
			'Nothing changes'
		],
		['Latest release', 'December 2026', 'December 2026', 'Updated with Obsidian']
	];

	const sources: SourceGroup[] = [
		{
			name: 'Tasks',
			links: [
				['Plugin page', 'https://community.obsidian.md/plugins/obsidian-tasks-plugin'],
				['Dates', 'https://publish.obsidian.md/tasks/Getting+Started/Dates'],
				['Reminders', 'https://publish.obsidian.md/tasks/Advanced/Notifications'],
				['Release notes', 'https://github.com/obsidian-tasks-group/obsidian-tasks/releases']
			]
		},
		{
			name: 'TaskNotes',
			links: [
				['Plugin page', 'https://community.obsidian.md/plugins/tasknotes'],
				['Documentation', 'https://tasknotes.dev/obsidian/'],
				['Turning checkboxes into tasks', 'https://tasknotes.dev/features/inline-tasks/']
			]
		},
		{
			name: 'Obsidian',
			links: [
				['Search', 'https://obsidian.md/help/plugins/search'],
				['Roadmap', 'https://obsidian.md/roadmap/']
			]
		},
		{
			name: 'People who use them',
			links: [
				[
					'Ryan P. Randall on Tasks, updated October 2026',
					'https://github.com/ryan-p-randall/ryan-p-randall.github.io/blob/develop/_notes/Note-taking/Obsidian/obsidian-tasks-plugin-patterns.md'
				],
				[
					'Sébastien Dubois on TaskNotes, updated November 2026',
					'https://www.dsebastien.net/tasknotes-obsidian-plugin-task-management/'
				],
				[
					'Parth Shah on TaskNotes, November 2026',
					'https://www.xda-developers.com/turned-obsidian-into-complete-productivity-app-with-one-free-plugin/'
				],
				[
					'Jan Bergholz on checkboxes and task notes, September 2026',
					'https://nosy.science/2026/09/03/checkbox-or-task-note-how-to-choose-in-obsidian/'
				],
				[
					'Forum: a simple workflow for tasks, July to October 2026',
					'https://forum.obsidian.md/t/anyone-else-feel-like-theres-no-simple-workflow-for-tasks/116578'
				],
				[
					'Forum: one note for each task or not, November 2025',
					'https://forum.obsidian.md/t/trying-to-solve-inline-tasks-bloating-with-properties-problem/108503'
				],
				[
					'Forum: moving to TaskNotes, November 2025',
					'https://forum.obsidian.md/t/help-with-a-bases-filter-for-tasknotes-use/108230/2'
				]
			]
		},
		{
			name: 'Other comparisons',
			links: [
				['VaultPicks', 'https://vaultpicks.net/best-obsidian-plugin-task-management/'],
				[
					'TaskForge, which sells a phone app for Obsidian tasks',
					'https://taskforge.md/blog/obsidian-task-plugins-guide/'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Tasks releases and downloads', '/plugins/obsidian-tasks-plugin'],
				['TaskNotes releases and downloads', '/plugins/tasknotes'],
				['Kanban releases and downloads', '/plugins/obsidian-kanban']
			]
		}
	];
</script>

<GuideLayout slug="task-management" {sources}>
	<svelte:fragment slot="lead"
		>If your to-dos turn up while you write, start with the Tasks plugin, which adds dates, repeats
		and lists to ordinary checkboxes. If you would rather plan your tasks on a calendar or
		board, use TaskNotes, which makes each task a note of its own.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel">
				<p class="heading">Tasks: a line in the note you are writing</p>
				<div class="page">
					<strong>Meeting with the builder</strong>
					<p>We agreed the layout, and the tiles have to be ordered this week.</p>
					<div class="green">
						<div class="task">Order the tiles 📅 2027-01-08</div>
						<small>The task stays beside the notes that explain it</small>
					</div>
				</div>
			</div>
			<div class="panel">
				<p class="heading">TaskNotes: a note for each task</p>
				<div class="page">
					<strong>Order the tiles</strong>
					<div class="orange">
						<div class="fields">
							<span>status</span><span>open</span>
							<span>due</span><span>2027-01-08, 10:00</span>
							<span>project</span><span>Kitchen renovation</span>
						</div>
						<small>The details fill in lists, boards and a calendar</small>
					</div>
					<p>The shop needs the floor plan before it can give a price.</p>
				</div>
			</div>
		</div>
		<figcaption class="small">The same task, as each plugin keeps it.</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Tasks, for to-dos inside your notes</h2>
			<p>
				You write a normal checkbox and add a date. A <a
					href="https://community.obsidian.md/plugins/obsidian-tasks-plugin">short query</a
				> then gathers matching tasks from your whole vault, and ticking one there ticks it where you
				wrote it.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Two comparisons suggest it for most people: <a
					href="https://vaultpicks.net/best-obsidian-plugin-task-management/">VaultPicks</a
				>
				and <a href="https://taskforge.md/blog/obsidian-task-plugins-guide/">TaskForge</a>, which
				sells an app that works with it.
				<a
					href="https://github.com/ryan-p-randall/ryan-p-randall.github.io/blob/develop/_notes/Note-taking/Obsidian/obsidian-tasks-plugin-patterns.md"
					>Randall</a
				>
				calls it the most flexible option they have found, and
				<a
					href="https://forum.obsidian.md/t/anyone-else-feel-like-theres-no-simple-workflow-for-tasks/116578/16"
					>a forum member</a
				>
				runs each day from it. We are less sure because its queries take some learning, and
				<a
					href="https://forum.obsidian.md/t/anyone-else-feel-like-theres-no-simple-workflow-for-tasks/116578/13"
					>another</a
				> found it powerful but not simple.
			</p>
		</div>
		<div>
			<h2>TaskNotes, for planning on a calendar or board</h2>
			<p>
				Each task has room for notes, links and files, and appears in <a
					href="https://community.obsidian.md/plugins/tasknotes"
					>lists, boards, a calendar and an agenda</a
				>. It also has reminders, a timer, and sync with Google and Outlook calendars.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://www.dsebastien.net/tasknotes-obsidian-plugin-task-management/">Dubois</a>
				and
				<a
					href="https://www.xda-developers.com/turned-obsidian-into-complete-productivity-app-with-one-free-plugin/"
					>Shah</a
				>
				use it in place of separate productivity apps. We found
				<a
					href="https://forum.obsidian.md/t/trying-to-solve-inline-tasks-bloating-with-properties-problem/108503/2"
					>two</a
				>
				<a href="https://forum.obsidian.md/t/help-with-a-bases-filter-for-tasknotes-use/108230/2"
					>people</a
				>
				who were moving to it from Tasks, and nobody who described moving back. The catch is that every
				to-do becomes a file, which
				<a
					href="https://forum.obsidian.md/t/trying-to-solve-inline-tasks-bloating-with-properties-problem/108503/3"
					>one plugin developer</a
				> finds a burden for small ones.
			</p>
		</div>
		<div>
			<h2>No plugin, for a short list</h2>
			<p>
				Obsidian has checkboxes already, and searching for <code>task-todo:call</code> finds
				<a href="https://obsidian.md/help/plugins/search">unfinished tasks</a> that mention “call”.
				If you want them in a side panel, add
				<a href="/plugins/obsidian-checklist-plugin">Checklist</a>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				On one forum topic about simple workflows, <a
					href="https://forum.obsidian.md/t/anyone-else-feel-like-theres-no-simple-workflow-for-tasks/116578/13"
					>one person</a
				>
				moved from Tasks to Checklist and then to a plain note, though they expect to go back to Checklist,
				and a
				<a
					href="https://forum.obsidian.md/t/anyone-else-feel-like-theres-no-simple-workflow-for-tasks/116578/7"
					>forum moderator</a
				> suggested Obsidian’s own search. That is only two people.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the plugin pages for <a href="https://community.obsidian.md/plugins/obsidian-tasks-plugin"
			>Tasks</a
		>
		and <a href="https://community.obsidian.md/plugins/tasknotes">TaskNotes</a>, the Tasks pages on
		<a href="https://publish.obsidian.md/tasks/Getting+Started/Dates">dates</a> and
		<a href="https://publish.obsidian.md/tasks/Advanced/Notifications">reminders</a>, its
		<a href="https://github.com/obsidian-tasks-group/obsidian-tasks/releases">release notes</a>, and
		the Obsidian help page on <a href="https://obsidian.md/help/plugins/search">search</a>.
	</p>

	<h2>You can use both</h2>
	<p>
		<a href="/makers/janb987">Jan Bergholz</a>, a freelance engineer and project manager, <a
			href="https://nosy.science/2026/09/03/checkbox-or-task-note-how-to-choose-in-obsidian/"
			>starts by listing the steps</a
		>
		they can foresee as checkboxes, and turns some of them into notes of their own as the work
		becomes clearer. TaskNotes supports that way of working, because it can
		<a href="https://tasknotes.dev/features/inline-tasks/">turn a checkbox into a task note</a> and leave
		a link in its place.
	</p>
	<p>
		The risk is having two places to look, because TaskNotes’ lists don’t show ordinary checkboxes.
		<a
			href="https://forum.obsidian.md/t/trying-to-solve-inline-tasks-bloating-with-properties-problem/108503/2"
			>One heavy Tasks user</a
		> was trying TaskNotes for everything, partly for that reason.
	</p>

	<h2>Both are active, and TaskNotes is catching up</h2>
	<p>
		TaskNotes joined Obsidian’s plugin list in July 2025, four years after Tasks. Over the last 30
		days it was downloaded about 8,700 times a day, against about 5,200 for Tasks. Part of that gap
		may be existing users updating, because TaskNotes released 62 versions in the past year and
		Tasks released 13.
	</p>
	<p class="small">
		From our daily records of <a href="/plugins/obsidian-tasks-plugin">Tasks</a> and
		<a href="/plugins/tasknotes">TaskNotes</a>, up to December 22, 2026. Downloads count updates,
		repeat installs and automated requests, so they are not a number of people.
	</p>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Tasks</h3>
			<p>
				Install Tasks from Obsidian’s community plugins and add a date to a checkbox. Then paste
				this into any note to see what is due:
			</p>
			<pre>```tasks
not done
due before tomorrow
```</pre>
		</div>
		<div>
			<h3>TaskNotes</h3>
			<p>
				Turn on Bases in Obsidian’s core plugins, install TaskNotes, and create a few tasks for one
				real project. It needs <a href="https://tasknotes.dev/obsidian/">Obsidian 1.13.1 or later</a
				>.
			</p>
		</div>
		<div>
			<h3>With an AI assistant</h3>
			<p>
				Both plugins keep tasks as plain text in your vault, so an assistant that can open your
				files can read and change them. You could ask it:
			</p>
			<pre
				class="wrap">Look through this week’s notes for things I said I would do. List them for me first, then add the ones I choose as checkboxes, with due dates in the format the Tasks plugin uses.</pre>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you mainly want a board,</strong> Obsidian now has
			<a href="https://obsidian.md/roadmap/">its own kanban view</a> for notes, added in October
			2026, and Tasks can show
			<a href="https://github.com/obsidian-tasks-group/obsidian-tasks/releases"
				>columns you drag tasks between</a
			>. The popular <a href="/plugins/obsidian-kanban">Kanban</a> plugin has had no release since May
			2024.
		</li>
		<li>
			<strong>If you want one plugin for both kinds of task,</strong>
			<a href="/plugins/operon">Operon</a> handles checkboxes and task notes together. It only appeared
			in May 2026, and we found too few people writing about it to say more.
		</li>
		<li>
			<strong>If you want Tasks but need reminders,</strong> look at
			<a href="/plugins/obsidian-reminder-plugin">Reminder</a>.
		</li>
		<li>
			<strong>If you already use Todoist,</strong>
			<a href="/plugins/todoist-sync-plugin">Todoist Sync</a> shows its tasks inside your notes.
		</li>
	</ul>

	<p>
		To keep track of whole projects and not only their to-dos, see our
		<a href="/guides/managing-projects">guide to managing projects</a>.
	</p>

	<h2>What would change this advice</h2>
	<p>
		If Tasks gained times of day and a calendar, fewer people would need TaskNotes. If more people
		wrote about using TaskNotes for a year or more, and how it copes with thousands of tasks, we
		could be surer about it. Obsidian also plans
		<a href="https://obsidian.md/roadmap/">a calendar view for Bases</a>, which would help anyone
		who keeps tasks as notes without a plugin.
	</p>
</GuideLayout>

<style>
	.page {
		display: flex;
		flex-direction: column;
		gap: 12px;
		margin-top: 12px;
		padding-top: 14px;
		border-top: 1px solid hsl(var(--border));
	}
	.page p {
		margin: 0;
	}
	.page strong {
		font-size: 19px;
		font-weight: 600;
	}
</style>
