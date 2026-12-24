<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import People, { type PeopleGroup } from '$lib/guides/People.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const help = 'https://obsidian.md/help';
	const store = 'https://community.obsidian.md/plugins';

	const link = {
		newman: 'https://www.fastcompany.com/91532384/my-secret-to-remembering-people',
		joy: 'https://tech.yahoo.com/apps/articles/obsidian-turned-chaotic-network-something-133610904.html',
		wong: 'https://jermspeaks.github.io/blog/2024-03-11-personal-crm',
		zylstra: 'https://www.zylstra.org/blog/2021/02/personal-crm-as-a-not-linkedin/',
		stone:
			'https://medium.com/@noteapps/keeping-track-of-people-and-connections-in-obsidian-cfd6339b50c',
		dryice: `${forum}/relationship-and-contact-management-with-dataview-when-was-the-last-time-i-called-thought-about-my-friend/27413`,
		yates:
			'https://www.oneforthecode.com/posts/2025-01-03-building-a-personal-crm-with-obsidian-and-dataview/',
		cls: 'https://github.com/CLSherrod/crm-markdown',
		nikioth: `${forum}/every-meeting-with-a-person-in-that-persons-note-a-meeting-template-and-one-base-core-plugins-only/122079`,
		max: `${forum}/a-lightweight-build-it-yourself-crm-for-solopreneurs/116326`,
		schlesinger:
			'https://dev.to/rlschlesinger/i-stopped-using-notion-linear-and-airtable-now-everything-lives-in-obsidian-2f7c',
		spati: 'https://www.ssp.sh/brain/managing-my-business-with-obsidian/',
		shah: 'https://www.xda-developers.com/use-obsidian-to-manage-my-entire-business-and-barely-need-other-apps/',
		gnopps: `${forum}/dashboard-and-workflow-for-obsidian-at-work-sales/34794`,
		larson: 'https://www.scottrlarson.com/blog/article-crm-obsidian/',
		jens: 'https://mareikejens.substack.com/p/my-brainforest-and-ai-powered-personal',
		syed: 'https://www.mandalivia.com/obsidian/meeting-prep-that-actually-knows-who-you-re-talking-to/',
		misic: 'https://ivanmisic.net/blog/ai-tools/claude-obsidian-second-brain',
		misicVault: 'https://github.com/imisic/claude-obsidian-vault',
		mcfly: 'https://nikmcfly.com/blog/my-cofounder-is-my-girlfriend',
		mcflyVault: 'https://github.com/nikmcfly/shared-vault-template',
		sampaio: 'https://github.com/JorgeMouraSampaio/personal-assistant-template',
		zottmann: 'https://github.com/czottmann/obsidian-people',
		bases: `${help}/bases`,
		kanban: `${help}/bases/views/kanban`,
		syntax: `${help}/bases/syntax`,
		templates: `${help}/plugins/templates`,
		share: `${help}/sync/collaborate`,
		syncNotes: `${help}/sync-notes`,
		personalCrm: 'https://github.com/xuvi7/obsidian-personal-crm',
		cadence: 'https://github.com/wesswart77/obsidian-cadence',
		google: 'https://github.com/aleksejs1/obsidian-contact-sync-plugin',
		relay: 'https://github.com/No-Instructions/Relay',
		relaySees: 'https://docs.relay.md/how-relay-works/what-relay-can-see/',
		peerdraft: `${store}/peerdraft`,
		livesync: 'https://github.com/vrtmrz/obsidian-livesync'
	};

	const people: PeopleGroup[] = [
		{
			way: 'Remember people',
			list: [
				{ who: 'Jared Newman', url: link.newman, when: '2026', what: 'One note called People, with a heading for each place and a line for each person', plugins: [] },
				{ who: 'Anu Joy', url: link.joy, when: 'undated', what: 'A note for each person, made from a template and linked from project notes', plugins: [] },
				{ who: 'Jeremy Wong', url: link.wong, when: '2024', what: 'A Rolodex folder, with index notes for coworkers, close friends and other groups', plugins: [] },
				{ who: 'Ton Zylstra', url: link.zylstra, when: '2021', what: 'Notes on new contacts and how they met, linked from meeting and project notes', plugins: [] },
				{ who: 'Stone', url: link.stone, when: '2022', what: '356 people, on a template with places for positions, interests and dated messages', plugins: [] }
			]
		},
		{
			way: 'Keep in touch',
			list: [
				{ who: 'CLSherrod', url: link.cls, when: 'undated', what: 'A vault to copy, with lists of who to contact today, this week and overdue', plugins: [['QuickAdd', 'quickadd']], note: 'optional' },
				{ who: 'nikioth', url: link.nikioth, when: '2026', what: 'Every meeting shows up in the notes of the people who were there, without follow-up dates', plugins: [] },
				{ who: 'David Yates', url: link.yates, when: '2026', what: 'A note for each interaction, and a Sunday review of who is going cold', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian']] },
				{ who: 'dryice', url: link.dryice, when: '2021', what: 'Works out the last contact from links in daily notes', plugins: [['Dataview', 'dataview']] }
			]
		},
		{
			way: 'Win and serve clients',
			list: [
				{ who: 'MaxOnAMission', url: link.max, when: '2026', what: 'A recipe for consultants, with people, organizations, deals and a weekly review', plugins: [['Templater', 'templater-obsidian']], note: 'and a board for Bases' },
				{ who: 'Robby Schlesinger', url: link.schlesinger, when: '2026', what: 'Customers with a stage, tier, revenue and next action, in a list and on a board', plugins: [] },
				{ who: 'Parth Shah', url: link.shah, when: '2026', what: 'A note for each client, in a directory filtered by status, priority or deadline', plugins: [['AutoMover', 'auto-mover']] },
				{ who: 'Simon Späti', url: link.spati, when: '2024, updated 2026', what: 'A note for each company, seen as a table or a sales funnel', plugins: [['Projects', 'obsidian-projects']] },
				{ who: 'Scott Larson', url: link.larson, when: '2026', what: 'Is moving a customer database from Zoho into notes, and makes invoices there', plugins: [['Dataview', 'dataview'], ['Meta Bind', 'obsidian-meta-bind-plugin']] },
				{ who: 'Gnopps', url: link.gnopps, when: '2022', what: 'A salesperson’s dashboard, with customer pages that collect tasks and meetings', plugins: [['Dataview', 'dataview'], ['QuickAdd', 'quickadd'], ['Tasks', 'obsidian-tasks-plugin']], note: 'and 22 more' }
			]
		},
		{
			way: 'Have an AI assistant keep it',
			list: [
				{ who: 'Mareike Jens', url: link.jens, when: '2026', what: 'Claude files meeting transcripts each night and turns spoken notes into contacts', plugins: [['Templater', 'templater-obsidian']] },
				{ who: 'Tabrez Syed', url: link.syed, when: '2026', what: 'Claude Code reads a person’s note and recent email, then writes a brief before a meeting', plugins: [] },
				{ who: 'Ivan Mišić', url: link.misic, when: '2026', what: 'Claude Code sorts emails and transcripts into notes on people and projects once a day', plugins: [['Dataview', 'dataview'], ['Templater', 'templater-obsidian'], ['Tasks', 'obsidian-tasks-plugin']], note: 'and 8 more, in the vault they published' }
			]
		}
	];

	const options = ['Remember people', 'Keep in touch', 'Win and serve clients', 'Have an AI assistant keep it'];
	const rows = [
		['Best for', 'Friends, neighbors and new colleagues', 'A network you want to keep warm', 'Freelancers, consultants and one-person sales', 'Many meetings, and little time to write them up'],
		['What you make', 'A note for each person', 'The same, plus a next contact date and meeting notes', 'The same, plus a note for each deal', 'Any of the others, plus written rules for the assistant'],
		['What you do each time', 'Link the person’s name', 'Write the meeting note and change two dates', 'Move the card and write the next step', 'Check what it wrote'],
		['Community plugins needed', 'None', 'None', 'None', 'None, but you need an assistant that can edit files'],
		['Where it falls short', 'Won’t tell you who you have neglected', 'You have to open the list', 'No sending email or logging calls', 'Costs money, and the assistant’s company sees the notes']
	];

	const personTemplate = `---
type: person
company:
circle:
last_contact:
next_contact:
---
## How we met

## Notes

## Meetings

\`\`\`base
filters:
  and:
    - type == "meeting"
    - people.contains(this)
views:
  - type: table
    name: Meetings
    order:
      - file.name
      - date
    sort:
      - property: date
        direction: DESC
\`\`\``;
	const meetingTemplate = `---
type: meeting
date: "{{date:YYYY-MM-DD}}"
people: []
---
## Notes

## Follow up
- [ ]`;
	const crmNote = `## Get in touch

\`\`\`base
filters:
  and:
    - type == "person"
    - next_contact <= today()
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Get in touch
    order:
      - file.name
      - company
      - last_contact
      - next_contact
    sort:
      - property: next_contact
        direction: ASC
\`\`\`

## Everyone

\`\`\`base
filters:
  and:
    - type == "person"
    - '!file.inFolder("Templates")'
views:
  - type: table
    name: Everyone
    order:
      - file.name
      - company
      - circle
      - last_contact
      - next_contact
\`\`\``;
	const dealTemplate = `---
type: deal
contact:
stage: Lead
value:
next_step:
---`;
	const dealsNote = `## Deals

\`\`\`base
filters:
  and:
    - type == "deal"
    - '!file.inFolder("Templates")'
views:
  - type: kanban
    name: Deals
    groupBy:
      property: note.stage
      direction: ASC
    groupOrder:
      - Lead
      - Talking
      - Proposal
      - Won
      - Lost
    order:
      - file.name
      - contact
      - value
      - next_step
\`\`\``;

	const sources: SourceGroup[] = [
		{
			name: 'People who remember people',
			links: [
				['Jared Newman, April 2026', link.newman],
				['Anu Joy, undated', link.joy],
				['Jeremy Wong, March 2024', link.wong],
				['Ton Zylstra, February 2021', link.zylstra],
				['Stone, October 2022', link.stone]
			]
		},
		{
			name: 'People who keep in touch',
			links: [
				['CLSherrod’s vault to copy', link.cls],
				['nikioth, November 2026', link.nikioth],
				['David Yates, April 2026', link.yates],
				['dryice, November 2021', link.dryice],
				['Carlo Zottmann’s vault for Apple Contacts', link.zottmann]
			]
		},
		{
			name: 'People who track clients',
			links: [
				['MaxOnAMission, July 2026', link.max],
				['Robby Schlesinger, May 2026', link.schlesinger],
				['Parth Shah, November 2026', link.shah],
				['Simon Späti, updated November 2026', link.spati],
				['Scott Larson, July 2026', link.larson],
				['Gnopps, March 2022', link.gnopps]
			]
		},
		{
			name: 'People who use an AI assistant',
			links: [
				['Mareike Jens, November 2026', link.jens],
				['Tabrez Syed, April 2026', link.syed],
				['Ivan Mišić, June 2026', link.misic],
				['Ivan Mišić’s vault to copy, with the list of plugins', link.misicVault],
				['Jorge Sampaio’s vault to copy', link.sampaio]
			]
		},
		{
			name: 'Obsidian',
			links: [
				['Bases', link.bases],
				['Kanban view', link.kanban],
				['Bases syntax', link.syntax],
				['Templates', link.templates],
				['Working on a shared vault', link.share],
				['Other ways to sync', link.syncNotes]
			]
		},
		{
			name: 'Plugins',
			links: [
				['Personal CRM README', link.personalCrm],
				['Cadence README', link.cadence],
				['Google Contacts README', link.google],
				['Relay README', link.relay],
				['What Relay can see', link.relaySees],
				['Peerdraft plugin page', link.peerdraft],
				['Self-hosted LiveSync README', link.livesync]
			]
		},
		{
			name: 'Sharing',
			links: [
				['Nik McFly on sharing a vault, updated August 2026', link.mcfly],
				['Nik McFly’s vault to copy', link.mcflyVault]
			]
		}
	];
</script>

<GuideLayout slug="crm" {sources}>
	<svelte:fragment slot="lead"
		>Make a note for each person, and let Obsidian’s own Bases list who to contact next and which
		deals are open. You don’t need a CRM plugin for that. We read how 18 people do it, and none of
		them uses one.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#remember">Remember people</a></p>
				<p class="when">You forget names and what you talked about</p>
				<div class="mock">
					<b>Ana Ruiz</b>
					<span>Met at the Lisbon meetup. Two kids, climbs.</span>
					<span class="muted">Linked from</span>
					<span><i>Lisbon trip</i> <i>Website ideas</i></span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#touch">Keep in touch</a></p>
				<p class="when">You want to know who you have neglected</p>
				<div class="mock grid">
					<span class="muted">Person</span><span class="muted">Next contact</span>
					<b>Ana Ruiz</b><span class="due">3 weeks late</span>
					<b>Ben Okafor</b><span class="due">Today</span>
					<b>Chloe Tan</b><span>In March</span>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#clients">Win and serve clients</a></p>
				<p class="when">You have several deals open at once</p>
				<div class="mock board">
					<div><span class="muted">Lead</span><span class="card">Acme audit</span></div>
					<div><span class="muted">Talking</span><span class="card">Lind logo</span></div>
					<div><span class="muted">Proposal</span><span class="card">Ruiz website</span></div>
				</div>
			</div>
			<div class="panel link-card">
				<p class="heading"><a class="cover-link" href="#assistant">Have an AI assistant keep it</a></p>
				<p class="when">You have more meetings than time to write them up</p>
				<div class="mock">
					<span class="said">“Coffee with Ana. She starts a new job in March.”</span>
					<span class="muted">The assistant adds to Ana Ruiz</span>
					<span>New job in March</span>
					<span>Last contact: today</span>
				</div>
			</div>
		</div>
		<figcaption class="small">
			Four ways to set it up. Each of the first three adds something to the one before, and the
			fourth is another way to fill in any of them.
		</figcaption>
	</figure>

	<div class="three four picks">
		<div>
			<h2 id="remember">Remember people: notes and links</h2>
			<p>
				Give each person a note with how you met and what matters to them, and link their name
				whenever you mention them. Their note then shows every place they come up. If even that is
				too much, <a href={link.newman}>Newman</a> keeps everyone in one note, a line each, and
				reads it before social events.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.joy}>Joy</a>, <a href={link.wong}>Wong</a> and <a href={link.stone}>Stone</a>
				give each person a note, and <a href={link.zylstra}>Zylstra</a> does so mainly for new
				contacts. Wong logs only some conversations, because writing down every one would be
				tedious.
			</p>
		</div>
		<div>
			<h2 id="touch">Keep in touch: add a date and a list</h2>
			<p>
				Add the date you next want to speak to each person, and a
				<a href={link.bases}>Base</a> lists everyone who is due. The
				<a href="#setup">setup below</a> does this with what is built into Obsidian.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.cls}>CLSherrod</a> and <a href={link.syed}>Syed</a> both use Bases to see who
				is overdue. <a href={link.yates}>Yates</a> and <a href={link.dryice}>dryice</a> do it with
				<a href="/plugins/dataview">Dataview</a>, which can also work out the last contact from
				links in your daily notes. We built the Bases version in Obsidian 1.16.2 and it worked.
			</p>
		</div>
		<div>
			<h2 id="clients">Win and serve clients: add deals</h2>
			<p>
				Give each deal its own note with a stage, a value and a next step, and show them on a board.
				Bases has had a <a href={link.kanban}>Kanban view</a> since Obsidian 1.14, and dragging a card changes the stage in the note. The <a href="#deals">steps for the board</a> are below.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.schlesinger}>Schlesinger</a>, who sells a vault built this way, and
				<a href={link.spati}>Späti</a> both follow sales on a board, and
				<a href={link.max}>MaxOnAMission</a> published a full recipe. We are less sure because the
				six people here built quite different things, from <a href={link.shah}>Shah’s</a> simple list
				of clients to <a href={link.gnopps}>Gnopps’s</a> work vault with 25 plugins.
			</p>
		</div>
		<div>
			<h2 id="assistant">Have an AI assistant keep it</h2>
			<p>
				The notes are plain files, so an assistant that can edit files can write up meetings and
				update contacts. <a href={link.jens}>Jens</a> dictates a few sentences after meeting
				someone, then approves the note before it is saved.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.syed}>Syed</a> gets a brief from it before each meeting,
				and <a href={link.misic}>Mišić</a> has it file a day’s email and transcripts. All three built
				their own instructions, which takes work. <a href={link.sampaio}>Sampaio’s vault</a> comes with some for Claude Code, and expects <a href="/plugins/templater-obsidian">Templater</a> and <a href="/plugins/tasknotes">TaskNotes</a>. We haven’t tested this way.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />

	<h2 id="setup">Set it up with no plugins</h2>
	<p>
		We ran these steps in Obsidian 1.16.2. The board needs version 1.14 or later. In Settings, Core
		plugins, check that Bases and Templates are on. Then make a folder called
		<code>Templates</code>, choose it as the <a href={link.templates}>template folder</a> in the Templates settings, and make a second folder called <code>CRM</code>. If you already have a template folder, keep it, and put its name in place of <code>Templates</code> in the lists below. Before you paste a block, open the menu at the top right of the note and check
		that <strong>Source</strong> is ticked. If it isn’t, click it. It shows the plain text exactly as
		typed, and it often stays on for the next note, so look before you click. When all the blocks are
		in, open the Contacts note and click Source to remove the tick. If a list still shows as text, click somewhere outside it.
	</p>
	<div class="steps">
		<div>
			<h3>1. A template for people</h3>
			<p>Save this as <code>Person</code> in the Templates folder. It lists your meetings with them.</p>
			<CopyBlock name="the template for people" text={personTemplate} />
			<h3 class="gap">2. A template for meetings</h3>
			<p>Save this as <code>Meeting</code> in the Templates folder.</p>
			<CopyBlock name="the template for meetings" text={meetingTemplate} />
		</div>
		<div>
			<h3>3. Your list</h3>
			<p>Save this as <code>Contacts</code> in the CRM folder.</p>
			<CopyBlock name="the list of contacts" text={crmNote} />
		</div>
	</div>
	<p>
		To add someone, make a note in the CRM folder with their name, run
		<code>Templates: Insert template</code> from the command palette and choose Person. The first
		time, click the icon beside <code>next_contact</code>, then “Property type” and “Date”, and do the same for <code>last_contact</code>. Fill in the next date, and they appear under
		“Get in touch” from that day. Without a date they only show under “Everyone”. If you already have
		notes on people, insert the same template into each one, once and with no text selected, and what you wrote stays.
	</p>
	<p>
		After a conversation, make another note in the CRM folder, named with the date and the person,
		and insert the Meeting template. In the properties at the top, click beside <code>people</code>, type <code>[[</code> and choose their name. Then update the two dates in their own note.
	</p>

	<h3 class="gap" id="deals">For clients, add deals</h3>
	<div class="steps">
		<div>
			<p>Save this as <code>Deal</code> in the Templates folder.</p>
			<CopyBlock name="the template for deals" text={dealTemplate} />
		</div>
		<div>
			<p>Save this as <code>Deals board</code> in the CRM folder.</p>
			<CopyBlock name="the board of deals" text={dealsNote} />
		</div>
	</div>
	<p>
		For each deal, make a note in the CRM folder, insert the Deal template, click beside <code>contact</code>, type <code>[[</code> and choose the person. If you rename the stages, do it both in the board and in the template.
	</p>
	<p>
		Nothing here will remind you while Obsidian is closed, so pick a time each week to open
		Contacts. <a href={link.max}>MaxOnAMission</a> says a weekly review is the engine of the system,
		and <a href={link.yates}>Yates</a> does it on Sundays.
	</p>

	<h2>What 18 people do</h2>
	<p>
		Each name links to their own account. Eight of them use no community plugin at all, and
		Dataview and Templater are the ones that come up most.
	</p>
	<People {people} />
	<p class="small mt-3">
		Some of them sell something related: Schlesinger sells vaults, and nikioth makes an app for
		meeting notes. Projects, which Späti uses, has left Obsidian’s plugin list.
	</p>

	<h2>When a plugin helps</h2>
	<ul>
		<li>
			<strong>If you already link people in daily notes,</strong>
			<a href="/plugins/personal-crm">Personal CRM</a>
			<a href={link.personalCrm}>reads those links</a> to work out when you last saw someone, so you
			don’t have to update dates.
		</li>
		<li>
			<strong>If you want forms, reports and reminders ready made,</strong>
			<a href="/plugins/cadence-planner">Cadence</a> has
			<a href={link.cadence}>contacts, companies, a deal board and import from a spreadsheet</a>,
			and keeps it all in notes.
		</li>
		<li>
			<strong>If your contacts are already in Google,</strong>
			<a href="/plugins/google-contacts">Google Contacts</a>
			<a href={link.google}>makes a note for each one</a> and leaves what you write below it alone, once you have set up your own access key at Google.
			For Apple Contacts, <a href={link.zottmann}>Zottmann’s vault</a> copies people from Obsidian into your address book.
		</li>
	</ul>
	<p>
		We haven’t tested these plugins, and found no detailed account from anyone using them. The first
		two arrived in 2026, and each has fewer than 6,000 reported downloads.
	</p>

	<h2>Optional: share it with a team</h2>
	<p>
		If teammates will use the CRM too, everyone needs the same notes, so you need some kind of sync.
		Ordinary sync passes changes along after they are saved. A live plugin shows what
		each person types as they type it, which matters if two people might update the same client at
		once.
	</p>
	<ul>
		<li>
			<strong>If everyone has Obsidian and you want to share only the CRM, we would start with
			<a href="/plugins/system3-relay">Relay</a>, which we make.</strong> The rest of each person’s vault stays their own. It
			<a href={link.relay}>keeps notes in step live</a>, and because the setup above keeps its lists
			inside notes, those are shared live too. A separate <code>.base</code> file is
			<a href={link.relay}>sent as an attachment</a> instead. It is free for up to three people, and
			each teammate needs their own copy of the templates.
		</li>
		<li>
			<strong>If some teammates don’t use Obsidian, look at
			<a href="/plugins/peerdraft">Peerdraft</a>,</strong> because they can <a href={link.peerdraft}>edit in a web browser</a>. It is free for 10 notes, then from $5 a month, and only the person who shares pays. We don’t know whether the lists and the
			board show up there.
		</li>
		<li>
			<strong>If you mostly work on your own clients, Obsidian Sync is enough.</strong> Put the CRM in a separate vault, because Sync shares everything in it. Everyone pays from $4 a month and <a href={link.share}>has the same rights in it</a>, and changes appear
			after a sync.
		</li>
		<li>
			<strong>If you can run a server, <a href="/plugins/obsidian-livesync">Self-hosted LiveSync</a>
			costs nothing beyond the server.</strong> It can pass changes along
			<a href={link.livesync}>continuously</a>. <a href={link.mcfly}>McFly</a> shares a whole vault
			this way with a cofounder, and <a href={link.mcflyVault}>their template</a> has a place for
			clients.
		</li>
	</ul>
	<p>
		This part is less proven than the rest. We found no detailed account of a team running its CRM in
		Obsidian with any of these. <a href={link.spati}>Späti</a> and
		<a href={link.schlesinger}>Schlesinger</a> say theirs is for one person, and
		<a href={link.max}>MaxOnAMission</a> advises a real shared CRM once two people need the same
		client data at the same time. Try it with one colleague and a few clients first, and use only one
		sync service on the vault, because <a href={link.syncNotes}>two can conflict</a>. Our
		<a href="/guides/working-together">guide to working together</a> compares prices and privacy.
	</p>

	<h2>Where the notes go</h2>
	<p>
		A CRM holds other people’s details, so know who else gets a copy. On its own, Obsidian keeps the
		notes as files on your computer. A sync service puts a copy on a server, and everyone you share with gets one too. An AI assistant sends what it reads to the company that runs it. <a href={link.syed}>Syed</a> has the assistant skip web searches for
		friends and family. Leave out what a person wouldn’t expect you to keep, and if you track
		clients, check which privacy laws apply to you.
	</p>

	<h2>When to use a real CRM instead</h2>
	<p>
		Choose one if you need it to send email, log calls by itself, give people different rights to different clients, or serve a whole sales team. <a href={link.spati}>Späti</a> also keeps to-dos with reminders in Basecamp,
		and shares work with customers there.
	</p>

	<h2>What would change this advice</h2>
	<p>
		Detailed accounts from people who have used one of the CRM plugins for a year would make us
		readier to suggest one, and so would a team describing how it shares a CRM in Obsidian.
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
	.mock.board {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 10px;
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
	.card {
		display: block;
		margin-top: 6px;
		padding: 10px 8px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
		background: hsl(var(--card));
		line-height: 1.25;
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
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
