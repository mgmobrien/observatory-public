<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import People, { type PeopleGroup } from '$lib/guides/People.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const help = 'https://obsidian.md/help';
	const struggles = `${forum}/my-struggles-with-obsidian-for-college-asking-for-organization-advice/96108`;

	const link = {
		dragon: `${struggles}/8`,
		hardy: `${struggles}/1`,
		matebitte: `${struggles}/14`,
		zestastic: `${struggles}/20`,
		halfsugar: `${forum}/obsidian-for-students/4983/9`,
		daemon: `${forum}/obsidian-for-students/4983/10`,
		norton: `${forum}/how-use-obsidian-with-mathematics-at-the-university-zettelkasten-and-or-anything-else/90472/4`,
		yilmaz: 'https://cem-yilmaz.github.io/blog/2024/how-i-use-obsidian',
		amirghofran: 'https://amirghofran.com/blog/how-i-study/',
		lorenzo: 'https://obsidian-guide.neocities.org/guide',
		lorenzoStart: `${forum}/how-do-you-organize-academic-work-in-obsidian-heres-my-approach-after-4-years/100587/15`,
		methemuppet: `${forum}/any-cs-students-able-to-share-their-obsidian-setup/46672/4`,
		grayson: 'https://grazen.xyz/blog/my-note-taking-workflow/',
		santarsiero: `${forum}/manage-handwritten-content-in-particular-math-physics-notes/103866`,
		lurker: `${forum}/pdf-annotation-workflow-for-students/20243`,
		gadkari: 'https://srg.id.au/posts/notes',
		siv: 'https://www.sivwuk.com/5-steps-to-study-with-obsidian/',
		koziorz: 'https://adamkoziorz.github.io/blog/my-learning-workflow',
		texas: 'https://note.com/texasstudy/n/n904588756d1d?hl=en',
		haley: `${forum}/teachers-unite/36856/4`,
		atiz: `${forum}/obsidian-for-course-management/17730/6`,
		sieverts: `${forum}/obsidian-for-course-management/17730/7`,
		burke: `${forum}/obsidian-for-teaching-digitalising-paper-notebooks/59389/2`,
		cork: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12961065',
		bases: `${help}/bases`,
		syntax: `${help}/bases/syntax`,
		templates: `${help}/plugins/templates`
	};

	const people: PeopleGroup[] = [
		{
			way: 'Keep a note for every course and lecture',
			list: [
				{ who: 'ADragon', url: link.dragon, when: '2025', what: 'A folder for each class. Every lecture note has a date, a topic and how well they understood it', plugins: [['Dataview', 'dataview'], ['Omnisearch', 'omnisearch']], note: 'and others' },
				{ who: 'HalfSugar', url: link.halfsugar, when: '2020', what: 'One page for each course with its books, homework and main results, reread to review', plugins: [] },
				{ who: 'Charles Norton', url: link.norton, when: '2024', what: 'An engineering student with a home page for each semester, who writes by hand and types it up later', plugins: [['Latex Suite', 'obsidian-latex-suite'], ['Homepage', 'homepage']], note: 'and others' },
				{ who: 'zestastic', url: link.zestastic, when: '2025', what: 'A template for each kind of note, with the week’s tags already filled in', plugins: [] },
				{ who: 'matebitte', url: link.matebitte, when: '2025', what: 'Skips links and tags in class to save time, and sometimes leaves a task to add a link at home', plugins: [['QuickAdd', 'quickadd'], ['Templater', 'templater-obsidian']] }
			]
		},
		{
			way: 'Write a note for every idea',
			list: [
				{ who: 'Cem Yilmaz', url: link.yilmaz, when: '2024', what: 'A note for each lecture, which links to a note for each topic that will come up again', plugins: [['PDF++', 'pdf-plus'], ['Quick Latex', 'quick-latex'], ['Excalidraw', 'obsidian-excalidraw-plugin']], note: 'and others' },
				{ who: 'methemuppet', url: link.methemuppet, when: '2022', what: 'Raw notes in class, then short notes on each concept and longer ones that compare them', plugins: [['Calendar', 'calendar']], note: 'and an Anki plugin' },
				{ who: '_Lorenzo', url: link.lorenzo, when: '2025', what: 'A philosophy student who files nothing by course, and links reading notes to ideas', plugins: [['Omnisearch', 'omnisearch'], ['Dataview', 'dataview']], note: 'and others' },
				{ who: 'Daemon', url: link.daemon, when: '2020', what: 'One collection of notes for a whole biology degree, with tags to pull out a subject before a test', plugins: [] },
				{ who: 'José Daniel Grayson', url: link.grayson, when: '2025', what: 'Links and tags in place of folders, and class notes published for others to read', plugins: [['Latex Suite', 'obsidian-latex-suite'], ['Git', 'obsidian-git'], ['Extended MathJax', 'obsidian-latex']], note: 'and Excalidraw' },
				{ who: 'Gianpaolo Santarsiero', url: link.santarsiero, when: '2025', what: 'A physics student who types equations in class, and hasn’t found a good way to add sketches', plugins: [['Latex Suite', 'obsidian-latex-suite']] }
			]
		},
		{
			way: 'Keep lists of what’s due and what to review',
			list: [
				{ who: 'Shaunak Gadkari', url: link.gadkari, when: '2026', what: 'A medical student with a note for each of 585 conditions, ranked and ticked off in a Bases table', plugins: [['Omnisearch', 'omnisearch'], ['Note Toolbar', 'note-toolbar'], ['Obsidian_to_Anki', 'obsidian-to-anki-plugin']], note: 'and their own' },
				{ who: 'Yousef Amirghofran', url: link.amirghofran, when: '2025', what: 'Each topic note holds the last score and the next study date, which shows up in that day’s note', plugins: [] }
			]
		},
		{
			way: 'Test yourself',
			list: [
				{ who: 'Siv W', url: link.siv, when: '2022', what: 'Turns study notes into questions with hidden answers, then moves them to a flashcard app', plugins: [] },
				{ who: 'Adam Koziorz', url: link.koziorz, when: '2026', what: 'A software developer who practices with an hour-long test that Claude writes from the notes and grades', plugins: [['Local REST API', 'obsidian-local-rest-api']] },
				{ who: 'A student in Texas', url: link.texas, when: '2026', what: 'An engineering student who has Claude write practice problems, and checks its answers elsewhere', plugins: [['Claudian', 'realclaudian']], note: 'and a timer' }
			]
		},
		{
			way: 'Teach with it',
			list: [
				{ who: 'Thomas Haley', url: link.haley, when: '2022', what: 'Teaches law. A table shows which case came up in which class, for each term', plugins: [['Dataview', 'dataview']] },
				{ who: 'atiz', url: link.atiz, when: '2021', what: 'Keeps notes by course and not by semester, and reuses what fits each time', plugins: [] },
				{ who: 'Lisa K.', url: link.sieverts, when: '2021', what: 'One page for this year’s class, with the syllabus copied over from last year', plugins: [] }
			]
		}
	];

	const options = ['A note for every course and lecture', 'A note for every idea', 'Lists of what’s due and what to review', 'Test yourself'];
	const rows = [
		['Best for', 'Keeping up while the term runs', 'Subjects that build on each other over years', 'Several courses with deadlines and exams', 'Facts and methods you must know without notes'],
		['When you do the work', 'In class', 'After class', 'A score after each class, and a look each week', 'A little on most days'],
		['Community plugins needed', 'None', 'None', 'None', 'A flashcard plugin, or the Anki app'],
		['Where it falls short', 'The same idea ends up in several places', 'Takes time you may not have in a busy week', 'Only as honest as the scores you give', 'Writing good questions is slow']
	];

	const courseTemplate = `---
type: course
---
## About

## Lectures

\`\`\`base
filters:
  and:
    - type == "lecture"
    - file.hasLink(this.file)
views:
  - type: table
    name: Lectures
    order:
      - date
      - file.name
      - understanding
    sort:
      - property: date
        direction: ASC
\`\`\`

## Assignments and exams

\`\`\`base
filters:
  and:
    - type == "assignment"
    - file.hasLink(this.file)
views:
  - type: table
    name: Assignments and exams
    order:
      - file.name
      - due
      - status
    sort:
      - property: due
        direction: ASC
\`\`\`

## Notes`;
	const lectureTemplate = `---
type: lecture
course:
date: "{{date:YYYY-MM-DD}}"
understanding: 1
---
## Notes

## Questions`;
	const assignmentTemplate = `---
type: assignment
course:
due: "{{date:YYYY-MM-DD}}"
status: To do
---
## What to hand in

## Work`;
	const schoolNote = `## Due next

\`\`\`base
filters:
  and:
    - type == "assignment"
    - status != "Done"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Due next
    order:
      - file.name
      - course
      - due
    sort:
      - property: due
        direction: ASC
\`\`\`

## Review first

\`\`\`base
filters:
  and:
    - type == "lecture"
    - understanding < 3
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Review first
    order:
      - file.name
      - course
      - understanding
    sort:
      - property: understanding
        direction: ASC
      - property: date
        direction: ASC
\`\`\``;
	const prompt = `Read my lecture notes for [course]. Ask me ten questions about them, one at a time, starting with the lectures where "understanding" is lowest. Wait for my answer before you say whether it is right, and tell me which note to reread when it isn't. Don't write answers for me, and don't change any notes.`;

	const sources: SourceGroup[] = [
		{
			name: 'Students who keep a note for every course and lecture',
			links: [
				['ADragon, February 2025', link.dragon],
				['HalfSugar, September 2020', link.halfsugar],
				['Charles Norton, December 2024', link.norton],
				['zestastic, September 2025', link.zestastic],
				['matebitte, May 2025', link.matebitte],
				['Ryan Hardy, February 2025', link.hardy]
			]
		},
		{
			name: 'Students who write a note for every idea',
			links: [
				['Cem Yilmaz, November 2024', link.yilmaz],
				['methemuppet, November 2022', link.methemuppet],
				['_Lorenzo’s guide, May 2025', link.lorenzo],
				['_Lorenzo on where to start, March 2026', link.lorenzoStart],
				['Daemon, December 2020', link.daemon],
				['José Daniel Grayson, July 2025', link.grayson],
				['Gianpaolo Santarsiero, August 2025', link.santarsiero]
			]
		},
		{
			name: 'Students on reviewing and testing themselves',
			links: [
				['Shaunak Gadkari, January 2026', link.gadkari],
				['Yousef Amirghofran, July 2025', link.amirghofran],
				['Siv W, April 2022', link.siv],
				['Adam Koziorz, March 2026', link.koziorz],
				['A student in Texas, April 2026', link.texas],
				['Lurrrrrker, June 2021', link.lurker],
				['Study of Anki at University College Cork', link.cork]
			]
		},
		{
			name: 'Teachers',
			links: [
				['Thomas Haley, May 2022', link.haley],
				['atiz, October 2021', link.atiz],
				['Lisa K., October 2021', link.sieverts],
				['Mike Burke, May 2023', link.burke]
			]
		},
		{
			name: 'Obsidian',
			links: [
				['Bases', link.bases],
				['Bases syntax', link.syntax],
				['Templates', link.templates]
			]
		}
	];
</script>

<GuideLayout slug="school" {sources}>
	<svelte:fragment slot="lead"
		>Make one note for each course and one for each lecture, and let Bases, the part of Obsidian that
		turns notes into tables, show what is due and what to review first. Save the linking for after
		class. This comes from reading how 19 students and teachers do it, and from trying the setup
		ourselves.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#lectures">A note for every course and lecture</a></p>
				<p class="when">In class, when you have to keep up</p>
				<div class="mock">
					<b>Biology 101</b>
					<span class="muted">Lectures</span>
					<span>January 11: Cell membranes</span>
					<span>January 13: Photosynthesis</span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#ideas">A note for every idea</a></p>
				<p class="when">After class, for what will come up again</p>
				<div class="mock">
					<b>Osmosis</b>
					<span>Water crosses a membrane toward the side with more dissolved in it</span>
					<span class="muted">Linked from</span>
					<span><i>Cell membranes</i> <i>Kidneys</i></span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#lists">Lists of what’s due and what to review</a></p>
				<p class="when">A score after each class, a look each week</p>
				<div class="mock grid">
					<span class="muted">Due next</span><span class="muted">Date</span>
					<b>Lab report</b><span>January 22</span>
					<span class="muted">Review first</span><span class="muted">Understanding</span>
					<b>Photosynthesis</b><span class="due">1 of 3</span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#test">Test yourself</a></p>
				<p class="when">On most days before an exam</p>
				<div class="mock">
					<span class="muted">Question</span>
					<b>Where in the cell does photosynthesis happen?</b>
					<span class="muted">Answer, after you have tried</span>
					<span>In the chloroplasts</span>
				</div>
			</div>
		</div>
		<figcaption class="small">
			Four habits that work together. If you only do one, do the first.
		</figcaption>
	</figure>

	<div class="three four picks">
		<div>
			<h2 id="lectures">In class: a note for every lecture</h2>
			<p>
				Write in one note for each lecture, and link it to its course. Leave tags and every other link for after class. <a href={link.matebitte}>matebitte</a> skips both in class to save time, and the first thing on <a href={link.dragon}>ADragon</a>’s list of what to do is to get the information down.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				Even people with elaborate systems, such as <a href={link.yilmaz}>Yilmaz</a> and <a href={link.methemuppet}>methemuppet</a>, start from a plain note for each lecture.
				<a href={link.hardy}>Ryan Hardy</a> found that deciding on links and tags for every note made
				Obsidian feel like a chore.
			</p>
		</div>
		<div>
			<h2 id="ideas">After class: a note for ideas that come back</h2>
			<p>
				When an idea will matter beyond one lecture, give it a note of its own, named after the idea,
				and link to it. <a href={link.yilmaz}>Yilmaz</a>’s test is whether they expect to need the same idea again.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.methemuppet}>methemuppet</a> finds that writing these notes does most of the work
				of studying for an exam. It takes time, though. <a href={link.lorenzoStart}>_Lorenzo</a> gave
				up Obsidian for a while because an early system was too much work on top of university.
			</p>
		</div>
		<div>
			<h2 id="lists">Each week: what’s due and what to review</h2>
			<p>
				Score each lecture from 1 to 3 for how well you understood it, and a table made with <a href={link.bases}>Bases</a> can list the weakest first, beside your deadlines. The
				<a href="#setup">setup below</a> does this.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.dragon}>ADragon</a> notes their understanding of each lecture,
				<a href={link.amirghofran}>Amirghofran</a> keeps a score and a next study date, and
				<a href={link.gadkari}>Gadkari</a> ticks off conditions in a Bases table. The 1 to 3 scale is
				ours.
			</p>
		</div>
		<div>
			<h2 id="test">Before exams: test yourself</h2>
			<p>
				Close your notes, answer the questions you wrote under each lecture, and then check. For facts you must know by heart, make flashcards. Our
				<a href="/guides/flashcards">guide to flashcards</a> compares reviewing inside Obsidian with
				sending cards to Anki.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Flashcards may only help if you keep them up. In <a href={link.cork}>one study of 43 medical students</a>, those who used Anki improved no more than those who didn’t. Among those who did, the 11 who reviewed the most cards improved more than the 11 who reviewed the fewest.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />

	<h2 id="setup">Set it up without installing anything</h2>
	<p>
		We ran these steps in Obsidian 1.16.2. Bases and Templates come with Obsidian, so check that both are
		on in Settings, under Core plugins. Then make a folder called <code>Templates</code>, choose it as
		the <a href={link.templates}>template folder</a> in the Templates settings, and make a second
		folder called <code>School</code>. If you already have a template folder, keep it, and put its path in place of <code>Templates</code>, which appears twice in the block for your lists.
	</p>
	<p>
		Before you paste a block, open the menu at the top right of the note and check that <strong>Source</strong> is ticked. If it isn’t, click it. It shows the plain text exactly as typed, and it often stays on for the next note, so look before you click. When you have pasted all the blocks, open the School note and click Source to remove the tick. The lists appear, empty for now. If one shows as text, here or in a course, click somewhere outside it.
	</p>
	<div class="steps">
		<div>
			<h3>1. A template for courses</h3>
			<p>
				Make a note called <code>Course</code> in the Templates folder and paste this into it. Each
				course will list its own lectures and assignments.
			</p>
			<CopyBlock name="the template for courses" text={courseTemplate} />
		</div>
		<div>
			<h3>2. Your lists</h3>
			<p>
				Make a note called <code>School</code> in the School folder and paste this into it. It covers
				all your courses.
			</p>
			<CopyBlock name="the lists for school" text={schoolNote} />
		</div>
	</div>
	<div class="steps">
		<div>
			<h3>3. A template for lectures</h3>
			<p>Make a note called <code>Lecture</code> in the Templates folder and paste this into it.</p>
			<CopyBlock name="the template for lectures" text={lectureTemplate} />
		</div>
		<div>
			<h3>4. A template for assignments and exams</h3>
			<p>Make a note called <code>Assignment</code> in the Templates folder and paste this into it.</p>
			<CopyBlock name="the template for assignments" text={assignmentTemplate} />
		</div>
	</div>
	<h3 class="gap">Using it</h3>
	<p>
		For each course, make a note in the School folder with the course’s name. Open the command palette
		(Ctrl+P, or Cmd+P on a Mac), run <code>Templates: Insert template</code> and choose Course. Only insert a template into a new, empty note. In a note you have already filled in, it adds the headings again, resets the dates, score and status, and replaces any text you have selected.
	</p>
	<p>
		For each lecture, make a note in the School folder, named after the topic, and insert the Lecture template. The boxes at
		the top are the note’s properties. In <code>course</code>, type <code>[[</code> and choose the
		course. Today’s date is already there, so you can click under Notes and write. After class, change <code>understanding</code> to 1 if you
		were lost, 2 if you followed it, or 3 if you could explain it to someone. New lectures start at 1,
		so they stay under “Review first” until you give them a 3.
	</p>
	<p>
		For each assignment or exam, make a note there too, insert the Assignment template, choose the course and change
		<code>due</code> from today to the real date. When you hand it in, change <code>status</code> to
		<code>Done</code>, spelled exactly like that, and it drops off the list.
	</p>
	<p>
		Nothing here sends a reminder, so open the School note at a fixed time each week. If you want
		repeating to-dos or a calendar, see our
		<a href="/guides/task-management">guide to keeping track of tasks</a>.
	</p>

	<h2>If your subject needs more than typing</h2>
	<ul>
		<li>
			<strong>For equations,</strong> <a href="/plugins/obsidian-latex-suite">Latex Suite</a> turns short typed shortcuts into math. <a href={link.norton}>Norton</a> learned to type math nearly as fast
			as writing it, but still takes notes by hand and types them up afterward.
		</li>
		<li>
			<strong>For slides and PDFs,</strong> <a href="/plugins/pdf-plus">PDF++</a> links your notes to the passage they are about. If you mostly write on
			top of the slides, another app may suit you better. In 2021, <a href={link.lurker}>one biomedicine student</a> was annotating slides in OneNote alongside Obsidian, though things were hard to find there.
		</li>
		<li>
			<strong>For handwriting,</strong> photograph or scan the pages into your notes.
			<a href={link.gadkari}>Gadkari</a> does this with a paper notebook and searches the pages with
			<a href="/plugins/omnisearch">Omnisearch</a>. Our
			<a href="/guides/drawing-and-canvas">guide to drawing</a> covers writing with a pen in Obsidian.
		</li>
	</ul>

	<h2>Using an AI assistant to study</h2>
	<p>
		Have the assistant ask the questions, and answer them yourself. <a href={link.koziorz}>Koziorz</a> takes tests
		that Claude writes from their notes, and warns against letting it do the thinking. It can be wrong,
		so check it against your course: <a href={link.texas}>the student in Texas</a> says it makes mistakes
		in calculations with full confidence. Your school may have rules on AI and on recording lectures, and
		what the assistant reads goes to the company that runs it. Our
		<a href="/guides/ai-plugins">guide to AI plugins</a> helps you choose one. Replace <code>[course]</code> in this prompt, and either paste in your notes or use a plugin that lets the assistant read them. We haven’t tested the prompt.
	</p>
	<div class="narrow">
		<CopyBlock name="the prompt" text={prompt} wrap />
	</div>

	<h2>If you teach</h2>
	<p>
		The same setup can help with teaching. <a href={link.atiz}>atiz</a> keeps material by course and not by semester, and reuses what fits each time. <a href={link.haley}>Haley</a> can see
		in which term each case was taught. For collecting work, <a href={link.burke}>Mike Burke</a>, after a dozen years with a paperless classroom, suggests looking at the school’s own system. Notes about students may fall under privacy rules, so ask your school first.
	</p>

	<h2>What 19 students and teachers do</h2>
	<p>
		Each name links to what that person wrote. Several do more than one of these, and are listed under the one
		they describe most.
	</p>
	<People {people} />
	<p class="small mt-3">
		Obsidian_to_Anki has left Obsidian’s plugin list since Gadkari wrote about it. Amirghofran makes a quiz
		app, and promotes it in the same post.
	</p>

	<h2>When Obsidian is the wrong tool</h2>
	<p>
		If your school doesn’t allow computers in class, paper works, and you can type up what matters later. If
		you need to hand in Word files, write the final version in Word. For group work, a shared document is
		quicker to start with. If your group all use Obsidian, our
		<a href="/guides/working-together">guide to working together</a> compares the ways to share notes.
	</p>
	<p>
		The most common regret is spending study time on the system. <a href={link.yilmaz}>Yilmaz</a> warns
		against installing every plugin at once, and <a href={link.lorenzoStart}>_Lorenzo</a> suggests
		forgetting about plugins and settings at the beginning.
	</p>

	<h2>What would change this advice</h2>
	<p>
		Many of the students here study science, engineering, medicine or computing at university. If more high school and arts students wrote about how they use Obsidian, the advice for them could be different.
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
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 20px 44px;
		margin: 20px 0;
	}
	h3.gap {
		margin-top: 26px;
	}
	.narrow {
		max-width: 640px;
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
