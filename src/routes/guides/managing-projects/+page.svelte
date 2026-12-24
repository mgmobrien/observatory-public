<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import People, { type PeopleGroup } from '$lib/guides/People.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const help = 'https://obsidian.md/help';

	const link = {
		wagner: `${forum}/tips-for-organizing-project-notes-in-obsidian/105860/2`,
		moderator: `${forum}/tips-for-organizing-project-notes-in-obsidian/105860/3`,
		paz: 'https://brunopaz.dev/blog/how-i-use-obsidian-to-take-notes-and-manage-all-my-knowledge/',
		jsliang: `${forum}/simple-task-management-workflow-w-o-daily-notes/35118`,
		thib: 'https://ergaster.org/posts/2024/07/16-obsidian-contractor/',
		vaults: `${forum}/how-do-you-keep-a-projects-notes-files-and-open-tabs-together/121595/4`,
		hessi: `${forum}/using-obsidian-at-work-project-manager-project-lead/33137`,
		new: `${forum}/my-project-management-workflow-an-in-depth-explanation/82508`,
		moy: `${forum}/a-bases-template-for-project-tracking-or-task-management/104249`,
		ltroj: 'https://ltroj.medium.com/engineering-project-management-in-obsidian-e6aade82dfff',
		duo: `${forum}/20210608-update-my-project-management-workflow-using-obsidian-dataview/18932`,
		arminta: `${forum}/dataview-task-and-project-examples/17011`,
		rupert: 'https://daverupert.com/2025/05/notion-to-obsidian/',
		ptkm: 'https://ptkm.substack.com/p/how-to-manage-240-projects-without',
		ptkmGantt: 'https://ptkm.substack.com/p/how-to-manage-long-term-projects',
		schroder: 'https://winoda.de/en/2026/10/13/markdown-3-my-obsidian-setup/',
		basu: 'https://www.makeuseof.com/obsidian-plugin-project-manager/',
		syed: 'https://mandalivia-astro.pages.dev/obsidian/weekly-project-review-with-claude-code-and-obsidian-cli/',
		kerckhoven:
			'https://www.kevinvankerckhoven.com/blog/how-i-actually-use-obsidian-with-claude-code-and-cowork',
		khare: 'https://mohitkhare.me/blog/obsidian-claude-code-developer-setup-2026/',
		kunhardt: 'https://lukasvonkunhardt.com/obsidian-claude-code-setup/',
		nest: 'https://www.whytryai.com/p/obsidian-claude-code-control-center',
		omnifocus: `${forum}/engineering-project-management-in-obsidian/56351/5`,
		bases: `${help}/bases`,
		kanban: `${help}/bases/views/kanban`,
		syntax: `${help}/bases/syntax`,
		templates: `${help}/plugins/templates`,
		dotpm: 'https://github.com/dotpm/obsidian-pm',
		projects: 'https://github.com/obsmd-projects/obsidian-projects',
		tasknotes: 'https://github.com/callumalpass/tasknotes',
		operon: `${forum}/operon-is-live-task-and-project-management-system-for-obsidian/114551`
	};

	const people: PeopleGroup[] = [
		{
			way: 'Keep each project together',
			list: [
				{ who: 'Mitch Wagner', url: link.wagner, when: '2025', what: 'A writer who starts with one note, and makes a folder once a project has two', plugins: [] },
				{ who: 'A forum member', url: link.vaults, when: '2026', what: 'A separate vault for each big project, with one page that lists its files by type', plugins: [] },
				{ who: 'Bruno Paz', url: link.paz, when: '2026', what: 'A folder for each active project, with its specs, documents and diagrams', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian']], note: 'and 7 more' },
				{ who: 'jsliang', url: link.jsliang, when: '2022', what: 'A note for each project with its contacts, tasks and meetings, and one note for what is due today', plugins: [['Tasks', 'obsidian-tasks-plugin']], note: 'and Zoom' },
				{ who: 'Thib', url: link.thib, when: '2024', what: 'A contractor whose dated work notes hold the action items and add up the hours for each week', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian']] },
				{ who: 'hessi', url: link.hessi, when: '2022', what: 'Leads one program with about 150 people, from daily notes linked to a note for each meeting', plugins: [['Templater', 'templater-obsidian'], ['QuickAdd', 'quickadd'], ['Tasks', 'obsidian-tasks-plugin']], note: 'and others' }
			]
		},
		{
			way: 'See where every project stands',
			list: [
				{ who: 'Moy', url: link.moy, when: '2025', what: 'A project list you can copy, with status, deadline and a progress bar', plugins: [] },
				{ who: 'New', url: link.new, when: '2024', what: 'A landing page of open, waiting and finished projects, explained step by step', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian'], ['QuickAdd', 'quickadd'], ['Buttons', 'buttons']], note: 'and 2 more' },
				{ who: 'PTKM', url: link.ptkm, when: '2025', what: 'More than 240 projects in five years, most of which end up paused, not finished', plugins: [['Dataview', 'dataview'], ['Task Marker', 'obsidian-task-marker']] },
				{ who: 'Dave Rupert', url: link.rupert, when: '2025', what: 'Left Notion, with writing and projects on a board and their open tasks in one list', plugins: [['Projects', 'obsidian-projects'], ['Dataview', 'dataview'], ['Longform', 'longform']], note: 'and others' },
				{ who: 'ltroj', url: link.ltroj, when: '2023', what: 'Engineering projects, each with an overview of goals, cost and time', plugins: [['Projects', 'obsidian-projects'], ['Kanban', 'obsidian-kanban'], ['Dataview', 'dataview'], ['Tasks', 'obsidian-tasks-plugin']], note: 'and others' },
				{ who: 'Duo', url: link.duo, when: '2021', what: 'Shows how many actions are done, and which projects have none they can work on', plugins: [['Dataview', 'dataview']] },
				{ who: 'arminta', url: link.arminta, when: '2021', what: 'Shows progress and the next task for each project', plugins: [['Dataview', 'dataview'], ['Buttons', 'buttons']] }
			]
		},
		{
			way: 'Plan a schedule',
			list: [
				{ who: 'Asta von Schröder', url: link.schroder, when: '2026', what: 'Tracks a house renovation, and uses other tools for team projects at work', plugins: [['dotpm', 'project-manager'], ['Task List Kanban', 'task-list-kanban']], note: 'and others' },
				{ who: 'Saikat Basu', url: link.basu, when: '2026', what: 'Tried it on a made-up book project, where the timeline showed two phases clashing', plugins: [['dotpm', 'project-manager']] }
			]
		},
		{
			way: 'Work with an AI assistant',
			list: [
				{ who: 'Tabrez Syed', url: link.syed, when: '2026', what: 'Claude Code finds projects that have gone quiet, then asks whether to keep, hold or drop each', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian']] },
				{ who: 'Kevin Van Kerckhoven', url: link.kerckhoven, when: '2026', what: 'Each project has one hub note, which the assistant reads first', plugins: [['Dataview', 'dataview']] },
				{ who: 'Mohit Khare', url: link.khare, when: '2026', what: 'Each project folder has notes for decisions, bugs and design, which Claude looks up while coding', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian'], ['Kanban', 'obsidian-kanban']], note: 'and others' },
				{ who: 'Lukas von Kunhardt', url: link.kunhardt, when: '2026', what: 'Starts Claude Code in the folder of the project at hand', plugins: [['Tasks', 'obsidian-tasks-plugin'], ['Kanban', 'obsidian-kanban'], ['Dataview', 'dataview']], note: 'and others' },
				{ who: 'Daniel Nest', url: link.nest, when: '2026', what: 'One note lists every project, and Claude updates it as small steps get done', plugins: [] }
			]
		}
	];

	const options = ['Keep each project together', 'See where every project stands', 'Plan a schedule', 'Work with an AI assistant'];
	const rows = [
		['Best for', 'A few projects you can hold in your head', 'More projects than you can hold in your head', 'Work with fixed dates, where one step waits for another', 'Projects you don’t get around to reviewing'],
		['What you make', 'A note or folder for each project', 'The same, plus a status, a due date and a next step', 'A timeline typed by hand, or a note for each task in dotpm', 'Project notes that all follow one template'],
		['What you do each time', 'Write in the project’s note', 'Change the status and the next step', 'Change a date, or drag a bar in dotpm', 'Answer its questions and check its changes'],
		['Community plugins needed', 'None', 'None', 'None to draw a timeline, dotpm to drag dates', 'None, but you need an assistant that can read your files'],
		['Where it falls short', 'Won’t show what you have forgotten', 'Doesn’t know which step waits for which', 'More upkeep, and dotpm is new', 'Usually costs money, and the assistant’s company sees the notes it reads']
	];

	const projectTemplate = `---
type: project
status: Idea
due:
next_step:
---
## Goal

## To do
- [ ] 

## Log

## Linked notes

\`\`\`base
filters:
  and:
    - file.hasLink(this.file)
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Linked notes
    order:
      - file.name
      - file.mtime
    sort:
      - property: file.mtime
        direction: DESC
\`\`\``;
	const listNote = `## Active

\`\`\`base
filters:
  and:
    - type == "project"
    - status == "Active"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Active
    order:
      - file.name
      - next_step
      - due
    sort:
      - property: due
        direction: ASC
\`\`\`

## Gone quiet

\`\`\`base
filters:
  and:
    - type == "project"
    - status == "Active"
    - file.mtime < now() - "14 days"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Gone quiet
    order:
      - file.name
      - next_step
      - file.mtime
\`\`\``;
	const boardNote = `## Board

\`\`\`base
filters:
  and:
    - type == "project"
    - '!file.inFolder("Templates")'
views:
  - type: kanban
    name: Projects
    groupBy:
      property: note.status
      direction: ASC
    groupOrder:
      - Idea
      - Active
      - Waiting
      - Done
    order:
      - file.name
      - next_step
      - due
\`\`\``;

	const timeline = `\`\`\`mermaid
gantt
  dateFormat YYYY-MM-DD
  Choose the tiles :a, 2027-01-04, 5d
  Order the tiles :b, after a, 12d
  Fit the units :c, after b, 12d
\`\`\``;
	const prompt = `Look through the notes in my Projects folder. List the projects with the status Active that haven't changed in two weeks or have no next step. Ask me about each one in turn: keep it, move it to Waiting, or mark it Done. Don't change any note until I answer.`;

	const sources: SourceGroup[] = [
		{
			name: 'People who keep each project together',
			links: [
				['Mitch Wagner, September 2025', link.wagner],
				['A forum member with a vault for each project, November 2026', link.vaults],
				['Bruno Paz, February 2026', link.paz],
				['jsliang, April 2022', link.jsliang],
				['Thib, July 2024', link.thib],
				['hessi, February 2022', link.hessi]
			]
		},
		{
			name: 'People who see where every project stands',
			links: [
				['Moy, August 2025', link.moy],
				['New, May 2024', link.new],
				['PTKM, July 2025', link.ptkm],
				['Dave Rupert, May 2025', link.rupert],
				['ltroj, March 2023', link.ltroj],
				['Duo, May 2021', link.duo],
				['arminta, April 2021', link.arminta]
			]
		},
		{
			name: 'People who plan a schedule',
			links: [
				['Asta von Schröder, October 2026', link.schroder],
				['Saikat Basu, April 2026', link.basu],
				['PTKM on timelines, August 2024', link.ptkmGantt]
			]
		},
		{
			name: 'People who use an AI assistant',
			links: [
				['Tabrez Syed, March 2026', link.syed],
				['Kevin Van Kerckhoven, March 2026', link.kerckhoven],
				['Mohit Khare, March 2026', link.khare],
				['Lukas von Kunhardt, August 2026', link.kunhardt],
				['Daniel Nest, May 2026', link.nest]
			]
		},
		{
			name: 'People who suggest another tool',
			links: [
				['A forum moderator, September 2025', link.moderator],
				['An OmniFocus user, May 2023', link.omnifocus]
			]
		},
		{
			name: 'Obsidian and plugins',
			links: [
				['Bases', link.bases],
				['Kanban view', link.kanban],
				['Bases syntax', link.syntax],
				['Templates', link.templates],
				['dotpm README', link.dotpm],
				['TaskNotes README', link.tasknotes],
				['Operon’s announcement', link.operon],
				['Projects README', link.projects]
			]
		}
	];
</script>

<GuideLayout slug="managing-projects" {sources}>
	<svelte:fragment slot="lead"
		>Give each project one note with a status and a next step, and let Bases, the part of Obsidian
		that turns notes into tables and boards, list them all. Add a plugin when you want to drag dates
		around and have later tasks move. This comes from reading how 20 people do it, and from trying
		the setup ourselves.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#together">Keep each project together</a></p>
				<p class="when">You lose track of where things are</p>
				<div class="mock">
					<b>Kitchen renovation</b>
					<span>Goal: a kitchen we can cook in by March</span>
					<span class="muted">Linked notes</span>
					<span><i>Builder visit</i> <i>Tile prices</i></span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#overview">See where every project stands</a></p>
				<p class="when">You have many projects and some go quiet</p>
				<div class="mock grid">
					<span class="muted">Active</span><span class="muted">Next step</span>
					<b>Kitchen</b><span>Order the tiles</span>
					<b>Website</b><span>Agree the page list</span>
					<span class="muted">Gone quiet</span><span class="muted">Last changed</span>
					<b>Garden shed</b><span class="due">3 weeks ago</span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#schedule">Plan a schedule</a></p>
				<p class="when">One step can’t start before another ends</p>
				<div class="mock bars">
					<span class="bar">Choose the tiles</span>
					<span class="bar second">Order the tiles</span>
					<span class="bar third">Fit the units</span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading">
					<a class="cover-link" href="#assistant">Work with an AI assistant</a>
				</p>
				<p class="when">You don’t get around to reviewing them</p>
				<div class="mock">
					<span class="muted">What it might ask</span>
					<span class="said">“Garden shed hasn’t changed in 3 weeks. Keep it, pause it or drop it?”</span>
					<span class="muted">You answer</span>
					<span>Pause it until spring</span>
				</div>
			</div>
		</div>
		<figcaption class="small">
			Four ways to manage the same projects. Start with the first two, which the setup below covers.
			Add a timeline or an assistant later if you need one.
		</figcaption>
	</figure>

	<p class="gap">
		This guide is about whole projects: where each one stands and what comes next. For the to-dos
		inside them, our <a href="/guides/task-management">guide to keeping track of tasks</a> helps you
		choose between Tasks, TaskNotes and no plugin.
	</p>

	<div class="three four picks">
		<div>
			<h2 id="together">Keep each project together: one note</h2>
			<p>
				Write the goal, the tasks and a short log in one note, and link to it from meeting notes and
				anything else that belongs to it. Make a folder once the project has a
				second note, as <a href={link.wagner}>Wagner</a> does.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Nearly all of the 20 give each project a note or folder of its own. The exceptions are
				<a href={link.nest}>Nest</a>, who lists all projects in one note, and
				<a href={link.hessi}>hessi</a>, who leads a single large program from daily notes.
			</p>
		</div>
		<div>
			<h2 id="overview">See where every project stands: add a status</h2>
			<p>
				With a status, a due date and a next step in each note, a <a href={link.bases}>Base</a> can
				list what is active and what has gone quiet, and show it all on a
				<a href={link.kanban}>board</a>. The <a href="#setup">setup below</a> does this.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.moy}>Moy</a> built a list like this with Bases.
				<a href={link.new}>New</a>, <a href={link.duo}>Duo</a> and
				<a href={link.arminta}>arminta</a> made theirs with
				<a href="/plugins/dataview">Dataview</a> before Bases existed, and it still does more, such
				as counting the open tasks in each project. Our
				<a href="/guides/dataview-datacore-or-bases">guide to Dataview, Datacore and Bases</a>
				compares them.
			</p>
		</div>
		<div>
			<h2 id="schedule">Plan a schedule: a timeline or dotpm</h2>
			<p>
				Obsidian can draw a timeline from a few typed lines, with no plugin.
				<a href={link.ptkmGantt}>PTKM</a> uses one as a reminder of a project’s main dates. To
				drag dates around, use <a href="/plugins/project-manager">dotpm</a>, where each task
				<a href={link.dotpm}>knows which tasks it waits for</a>. When we moved one task a week later,
				the tasks after it moved too.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.schroder}>Von Schröder</a> uses dotpm for renovating a house and calls it a game changer.
				<a href={link.basu}>Basu</a> liked it on a made-up project. We are less sure because dotpm only
				joined Obsidian’s plugin list in May 2026, and we found few people who have used it for long.
			</p>
		</div>
		<div>
			<h2 id="assistant">Work with an AI assistant</h2>
			<p>
				An assistant that can read your files, such as Claude Code, can look for projects that need a
				decision. <a href={link.syed}>Syed</a> has it flag the ones that have gone quiet or have no
				next step, and then goes through those with it. There is a
				<a href="#prompt">prompt to copy</a> below.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Syed calls that last step only lightly tested, and we haven’t tested it. It works best when
				every project note is laid out the same way, and
				<a href={link.kerckhoven}>Van Kerckhoven</a> spends 15 to 20 minutes a day on upkeep.
				<a href={link.kunhardt}>Von Kunhardt</a> starts it in one project’s folder, and warns that it
				can still read other files when told to.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />

	<h2 id="setup">Set it up without installing anything</h2>
	<p>
		We ran these steps in Obsidian 1.16.2, and the board needs version 1.14 or later. Bases and
		Templates come with Obsidian. Check that both are on in Settings, under Core plugins. Then make a
		folder called <code>Templates</code>, choose it as the
		<a href={link.templates}>template folder</a> in the Templates settings, and make a second folder
		called <code>Projects</code>. If you already have a template folder, keep it, and put its name in
		place of <code>Templates</code> in the blocks below.
	</p>
	<p>
		Before you paste a block, open the menu at the top right of the note and check
		that <strong>Source</strong> is ticked. If it isn’t, click it. It shows the plain text exactly as
		typed, and it often stays on for the next note, so look before you click. When all the blocks are
		in, open the Project list note and click Source to remove the tick, and the lists appear. If one still shows as text, click
		somewhere outside it.
	</p>
	<div class="steps">
		<div>
			<h3>1. A template for projects</h3>
			<p>
				Make a note called <code>Project</code> in the Templates folder and paste this into it. The last part lists every note
				that links to the project.
			</p>
			<CopyBlock name="the template for projects" text={projectTemplate} />
		</div>
		<div>
			<h3>2. Your list</h3>
			<p>
				Make a note called <code>Project list</code> in the Projects folder and paste this into it. “Gone quiet” shows active
				projects whose note hasn’t changed for two weeks.
			</p>
			<CopyBlock name="the list of projects" text={listNote} />
		</div>
	</div>
	<div class="steps">
		<div>
			<h3>3. Your board</h3>
			<p>
				Make a note called <code>Project board</code> in the Projects folder and paste this into it. Dragging a card changes the
				status in the project’s note.
			</p>
			<CopyBlock name="the board of projects" text={boardNote} />
		</div>
		<div>
			<h3>4. Your first project</h3>
			<p>
				Make a note in the Projects folder with the project’s name. Open the command palette
				(Ctrl+P, or Cmd+P on a Mac), run <code>Templates: Insert template</code> and choose Project.
			</p>
			<p>
				The boxes at the top of the note are its properties. Change <code>status</code> to
				<code>Active</code> and write the <code>next_step</code>. The first time, click the icon beside
				<code>due</code>, then “Property type” and “Date”, and fill in the date.
			</p>
			<p>Now open Project list, and your project should be there.</p>
			<p>
				When you write about the project in another note, type <code>[[</code> and choose its name.
				That note then appears under Linked notes in the project.
			</p>
			<p>
				The statuses are Idea, Active, Waiting and Done. The list only shows projects spelled exactly
				<code>Active</code>, so if you rename a status, change it wherever it appears in the blocks.
			</p>
		</div>
	</div>
	<p>
		Nothing here sends a reminder, so pick a time each week to open the list. Give every active
		project a next step, move what you aren’t working on to Waiting, and set finished projects to
		Done. <a href={link.ptkm}>PTKM</a>, with more than 240 projects, says most of them end up paused,
		and works on only a few at a time.
	</p>

	<h3 class="gap">When you need a timeline</h3>
	<p>
		Paste this into the project’s note, under a heading of its own,
		with Source switched on. Each of the last three lines is a task, with a short letter, when it starts and how many days it takes. A task that starts
		<code>after a</code> moves when you change the date of task <code>a</code>.
	</p>
	<div class="narrow">
		<CopyBlock name="the timeline" text={timeline} />
	</div>
	<p>
		To drag bars instead, install dotpm from Obsidian’s community plugins. Add a property called
		<code>pm-project</code> to the project’s note, choose Checkbox as its property type, tick it, and
		run <code>dotpm: Open current file as project</code>. Then add the tasks in dotpm, since it doesn’t
		pick up the ones you already typed. In our test the project stayed in the list and on the board. Clicking it opened dotpm’s own page for
		the project, and “Open as note” there led back to the note. dotpm made a note for each new task,
		moved the project into a folder of its own, and planned work on weekends too.
	</p>
	<p>
		<strong>Check your headings first.</strong> dotpm keeps its own list under a heading called
		<code>Tasks</code> at the end of the note, and
		each time we added a task it replaced everything from that heading down. That is why our template
		says <code>To do</code>. If your note already has a <code>Tasks</code> heading, rename it before you
		add dotpm. After that, write above dotpm’s list, because anything you type below it is lost.
	</p>

	<h3 id="prompt" class="gap">A prompt for an AI assistant</h3>
	<p>
		Open the assistant in your vault’s folder and paste this in. Whatever it reads goes to the company
		that runs it, so keep private projects somewhere else.
	</p>
	<div class="narrow">
		<CopyBlock name="the prompt" text={prompt} wrap />
	</div>

	<h2>What 20 people do</h2>
	<p>Each name links to their own account. Dataview is the plugin that comes up most, and
		several of these accounts are from before Bases existed.</p>
	<People {people} />
	<p class="small mt-3">
		Nest sells a starter kit, and PTKM makes Task Marker. Basu and von Schröder call dotpm by its
		earlier name, Project Manager.
	</p>

	<h2>Other plugins</h2>
	<ul>
		<li>
			<strong>If you want every task to be a note,</strong>
			<a href="/plugins/tasknotes">TaskNotes</a>
			<a href={link.tasknotes}>links each task to its project</a> and lets one task wait for another.
			dotpm can <a href={link.dotpm}>import its tasks</a> later.
		</li>
		<li>
			<strong>If you want checkboxes and task notes in one place,</strong>
			<a href="/plugins/operon">Operon</a> <a href={link.operon}>handles both</a>, with a calendar and
			boards. It is new too, from May 2026.
		</li>
		<li>
			<strong>If another guide tells you to install the Projects plugin,</strong> choose something else.
			Its maker
			<a href={link.projects}>discontinued it in May 2025</a>, and it has left Obsidian’s plugin list.
		</li>
	</ul>

	<h2>When to use a project tool instead</h2>
	<p>
		Several of these people have doubts about using this for a team.
		<a href={link.ltroj}>ltroj</a> would look for another tool for a whole team that is new to
		Obsidian, and <a href={link.schroder}>von Schröder</a> doubts that dotpm is enough for a large team
		spread over many places. <a href={link.thib}>Thib</a> tracks only their own tasks this way.
		dotpm also <a href={link.dotpm}>doesn’t let several people edit</a> at the same moment.
	</p>
	<p>
		A dedicated project app also comes ready-made. <a href={link.omnifocus}>One forum member</a> lost
		weeks to making a project manager in a notes app, and
		<a href={link.moderator}>a forum moderator</a> tracks issues for some projects in Linear, and points out that
		some apps can link straight to notes in Obsidian. If you want to share project notes with a few people, our
		<a href="/guides/working-together">guide to working together</a> compares the ways to do it.
	</p>

	<h2>What would change this advice</h2>
	<p>
		If Bases could list the checkboxes inside notes, or gained a timeline you can drag, fewer people would
		need a plugin. If more people wrote about a year with dotpm, we could be surer about it.
	</p>
</GuideLayout>

<style lang="postcss">
	@media (min-width: 861px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
		}
	}
	.when {
		color: hsl(var(--muted-foreground));
	}
	.mock {
		display: grid;
		gap: 6px;
		align-content: start;
		margin-top: 14px;
		padding: 14px 16px;
		border-radius: 8px;
		background: hsl(var(--muted));
	}
	.mock.grid {
		grid-template-columns: 1fr 1fr;
	}
	.muted {
		font-size: 13px;
		color: hsl(var(--muted-foreground));
	}
	.mock i {
		display: inline-block;
		margin: 2px 6px 0 0;
		padding: 0 10px;
		border-radius: 999px;
		background: hsl(var(--card));
		font-style: normal;
	}
	.due {
		@apply font-semibold text-orange-800 dark:text-orange-300;
	}
	.said {
		font-style: italic;
	}
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 44px;
		margin: 20px 0;
	}
	h3.gap {
		margin-top: 26px;
	}
	p.gap {
		margin-top: 40px;
	}
	.narrow {
		max-width: 640px;
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.mock.bars {
		gap: 8px;
	}
	.bar {
		width: 34%;
		padding: 5px 10px;
		border-radius: 6px;
		font-size: 14px;
		@apply bg-emerald-200 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50;
	}
	.bar.second {
		margin-left: 33%;
	}
	.bar.third {
		margin-left: 66%;
	}
	@media (max-width: 600px) {
		.bar {
			width: 56%;
		}
		.bar.second {
			margin-left: 22%;
		}
		.bar.third {
			margin-left: 44%;
		}
	}
</style>
