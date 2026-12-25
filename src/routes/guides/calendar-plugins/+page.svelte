<script lang="ts">
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';
	import FourCalendars from './FourCalendars.svelte';

	const forum = 'https://forum.obsidian.md/t';
	const remastered = 'https://obsidian-full-calendar-remastered.github.io/plugin-full-calendar';
	const link = {
		calendar: 'https://github.com/liamcain/obsidian-calendar-plugin',
		bases: 'https://github.com/edrickleong/obsidian-calendar-bases',
		planner: 'https://github.com/ivan-lednev/obsidian-day-planner',
		remastered: 'https://github.com/obsidian-full-calendar-remastered/plugin-full-calendar',
		google: `${remastered}/user/calendars/gcal/`,
		outlook: `${remastered}/user/calendars/outlook/`,
		caldav: `${remastered}/user/calendars/caldav/`,
		privacy: `${remastered}/user/legal/privacy-policy/`,
		full: 'https://github.com/community-archive/obsidian-full-calendar',
		stale: 'https://github.com/YukiGasai/obsidian-google-calendar',
		ics: 'https://github.com/open-horizon-labs/obsidian-ics',
		ical: 'https://github.com/andrewbrereton/obsidian-to-ical-plugin',
		tasknotes: 'https://github.com/callumalpass/tasknotes/blob/main/docs/calendar-setup.md',
		prisma: 'https://github.com/Real1tyy/Prisma-Calendar',
		roadmap: 'https://obsidian.md/roadmap/',
		googleHelp: 'https://support.google.com/calendar/answer/37648?hl=en',
		microsoftHelp:
			'https://support.microsoft.com/en-us/office/introduction-to-publishing-internet-calendars-a25e68d6-695a-41c6-a701-103d44ba151d',
		endDate: `${forum}/calendar-bases-v0-2-8-by-edrick-leong-not-displaying-multi-day-events/122444/2`,
		kailsko: `${forum}/114322/8`,
		icloudFixed: `${forum}/114322/16`,
		icloudDrag: `${forum}/114322/13`,
		phone: `${forum}/114322/3`
	};

	const fence = '```';
	const article = `---
type: article
date: 2026-12-29
end: 2026-12-31
---`;
	const base = `## Article calendar

${fence}base
filters:
  and:
    - type == "article"
    - '!file.inFolder("Templates")'
views:
  - type: calendar
    name: Calendar
    startDate: note.date
    endDate: note.end
${fence}`;
	const plan = `# Day planner

- [ ] 09:00 - 10:30 Write the article
- [ ] 11:00 - 11:45 Call the printer
- [ ] 14:00 - 15:00 Walk`;

	const online: Array<{ want: string; name: string; id: string; how: string; changes: string }> = [
		{ want: 'See events beside today’s plan', name: 'Day Planner', id: 'obsidian-day-planner', how: 'A link to the calendar', changes: 'No, it only shows them' },
		{ want: 'Write today’s meetings into your daily note', name: 'ICS Calendar', id: 'ics', how: 'A link to the calendar', changes: 'No, it copies them as text' },
		{ want: 'See and change events', name: 'Full Calendar Remastered', id: 'full-calendar-remastered', how: 'Signing in to Google or a personal Outlook account, a password for iCloud, or a link', changes: 'Yes, except through a link' },
		{ want: 'See events beside tasks that are notes', name: 'TaskNotes', id: 'tasknotes', how: 'Signing in to Google through its maker’s service, or a link. Outlook needs an app you register with Microsoft', changes: 'Yes, except through a link' },
		{ want: 'See your Obsidian tasks in another calendar app', name: 'iCal', id: 'ical', how: 'A calendar file it makes from tasks with a date', changes: 'It goes the other way' }
	];

	const sources: SourceGroup[] = [
		{
			name: 'The plugins',
			links: [
				['Calendar', link.calendar],
				['Calendar Bases', link.bases],
				['Day Planner', link.planner],
				['Full Calendar Remastered', link.remastered],
				['Its Google calendar page', link.google],
				['Its Outlook page', link.outlook],
				['Its iCloud and CalDAV page', link.caldav],
				['Its privacy policy', link.privacy],
				['ICS Calendar', link.ics],
				['iCal', link.ical],
				['TaskNotes: calendar setup', link.tasknotes],
				['Prisma Calendar', link.prisma],
				['Full Calendar, the original', link.full],
				['Google Calendar, the plugin', link.stale]
			]
		},
		{
			name: 'People who use them',
			links: [
				['dimagious on events of several days, December 2026', link.endDate],
				['kailsko on Full Calendar Remastered, May 2026', link.kailsko],
				['robzer0 on connecting iCloud, November 2026', link.icloudFixed],
				['1188888 on dragging iCloud events, October 2026', link.icloudDrag],
				['JohannSnyman on iPhones, May 2026', link.phone]
			]
		},
		{
			name: 'Obsidian, Google and Microsoft',
			links: [
				['Obsidian’s roadmap', link.roadmap],
				['Google: the secret address of a calendar', link.googleHelp],
				['Microsoft: publishing a calendar', link.microsoftHelp]
			]
		}
	];
</script>

<GuideLayout slug="calendar-plugins" {sources}>
	<svelte:fragment slot="lead"
		>Choose by what you want to see on it, because the plugin called Calendar only shows your daily notes. We tried
		these four in Obsidian 1.16.2 with made-up notes and a made-up online calendar, without signing in to any account.</svelte:fragment
	>

	<FourCalendars />

	<div class="steps">
		<div>
			<h2 id="daily">Calendar, for daily notes</h2>
			<p>
				Install <a href="/plugins/calendar">Calendar</a> if you write daily notes and want a month to click on. Dots under a day
				show roughly how much you wrote. It doesn’t show events, or the dates in other notes.
			</p>
			<p>
				Its last release was in April 2021. It still worked when we tried it, but nobody seems to be fixing its faults. It opens in the right
				sidebar, where it may sit behind a small icon among the tabs at the top. Our
				<a href="/guides/daily-notes">guide to daily notes</a> covers weekly notes and newer plugins with a calendar.
			</p>
			<Confidence level="Fairly confident" />
		</div>
		<div>
			<h2 id="planner">Day Planner, for the hours of today</h2>
			<p>
				Turn on Daily notes under Settings, Core plugins, install
				<a href="/plugins/obsidian-day-planner">Day Planner</a>, and paste this into today’s note. Then run
				<code>Day Planner: Show timeline</code> from the command palette.
			</p>
			<CopyBlock name="a plan for one day" text={plan} />
			<p>
				When we dragged the first block down by half an hour, its line in the note changed to 09:30 - 11:00. A
				task in any other note shows up too if it has a time and a <a href={link.planner}>scheduled date</a>, such as
				<code>16:00 - 17:00 Pay the invoices ⏳ 2026-12-29</code>.
			</p>
			<Confidence level="Fairly confident" />
		</div>
		<div>
			<h2 id="notes">Calendar Bases, for notes with a date</h2>
			<p>
				This suits articles to publish, trips, birthdays or anything else that has a note of its own. Put a date at
				the very top of each note, and an end date if it lasts longer than a day. Use dates in this month at first, because the calendar opens on today.
			</p>
			<CopyBlock name="the properties of an article" text={article} />
			<p>
				Then install <a href="/plugins/calendar-bases">Calendar Bases</a>, tick <strong>Source</strong> in the menu at the
				top right of another note, paste this in, and remove the tick. It needs Obsidian 1.10 or later.
			</p>
			<CopyBlock name="the calendar of articles" text={base} />
		</div>
		<div>
			<h3 class="mt-1">What to know about Calendar Bases</h3>
			<ul>
				<li>Dragging a note to another day changes its date. A trip of three days kept its length, and both dates changed.</li>
				<li>
					The <strong>+</strong> button makes a note without a date, so it isn’t on the calendar until you give it one.
				</li>
				<li>
					It only shows months. For weeks, days and hours, look at <a href="/plugins/prisma-calendar">Prisma Calendar</a>, which we
					haven’t tried. It is free, and <a href={link.prisma}>some features are paid</a>.
				</li>
				<li>
					Obsidian <a href={link.roadmap}>plans a calendar of its own</a> for Bases, without a date. Your notes would stay
					as they are, so little is lost if you switch later.
				</li>
			</ul>
			<p>Our <a href="/guides/bases">guide to Bases</a> explains the block, and what else you can show with it.</p>
			<Confidence level="Fairly confident" />
		</div>
	</div>

	<h2 id="online">Bring in Google, Outlook or iCloud</h2>
	<p>
		A link to your calendar is the simplest way in, and it can only be read. To change events from Obsidian as
		well, a plugin has to sign in to your account. We tried the links with the first three plugins, and take the rest from their documentation.
	</p>
	<div class="grid-table overflow-x-auto">
		<table class="w-full text-left">
			<thead><tr><th>What you want</th><th>Plugin</th><th>How it connects</th><th>Can you change events?</th></tr></thead>
			<tbody>
				{#each online as { want, name, id, how, changes } (id)}
					<tr>
						<td>{want}</td>
						<td><a href="/plugins/{id}">{name}</a></td>
						<td>{how}</td>
						<td>{changes}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<div class="steps">
		<div>
			<h3>With a link</h3>
			<p>
				In Google Calendar on a computer, open Settings, choose your calendar on the left, click “Integrate calendar”, and copy the
				<a href={link.googleHelp}>secret address in iCal format</a>. In Outlook on the web, open Settings, Calendar, Shared calendars, and
				<a href={link.microsoftHelp}>publish the calendar</a>, then copy its ICS link. With a work or school account, an administrator may have switched
				this off.
			</p>
			<p>
				In Day Planner’s settings, press the plus under “Remote calendars” and paste the link into “Remote calendar URL”. In ICS Calendar’s settings,
				add a calendar with the type “Remote URL”, save it, and then run
				<code>ICS Calendar: Import events</code> in a daily note. An event that lasts all day came in as “00:00 - 00:00” when we tried it.
			</p>
			<p>
				<strong>Treat the link like a password,</strong> because anyone who has it can read your calendar. All three plugins that
				we gave one saved it as plain text in the vault’s <code>.obsidian</code> folder, so it goes wherever you sync, share or
				back up that folder. Google can <a href={link.googleHelp}>reset the address</a> if it gets out.
			</p>
		</div>
		<div>
			<h3 id="remastered">By signing in: Full Calendar Remastered</h3>
			<p>
				In the settings of <a href="/plugins/full-calendar-remastered">Full Calendar Remastered</a>, open Calendars, choose the kind of calendar and press the plus button. Its documentation says that you can change events in <a href={link.google}>Google</a>, <a href={link.caldav}>iCloud</a> and
				<a href={link.outlook}>personal Outlook accounts</a>, but that work and school accounts for Outlook usually can’t be added, so use a link for those. iCloud
				needs an app-specific password, which you make in your Apple account.
			</p>
			<p>
				A “Full note” source keeps your own events as notes in a folder. Dragging across some empty hours made us a
				note with the title, date and times.
			</p>
			<p>
				Its <a href={link.privacy}>privacy policy</a> says that events go straight between you and Google or Microsoft, and that a server of
				its own helps only with signing in. It also comes with an AI agent, which is optional and has paid plans. In its usual setting, the agent sends
				event details through the maker’s server, which the policy says doesn’t keep them.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.kailsko}>One person</a> called it an excellent calendar app in its maker’s forum topic, and <a href={link.icloudFixed}>another</a> found iCloud easy to
				connect since an update this fall. We are not surer because we didn’t sign in ourselves,
				<a href={link.icloudDrag}>a third</a> had trouble dragging iCloud events in October, and <a href={link.phone}>a fourth</a> couldn’t
				use its month view on an iPhone in May.
			</p>
		</div>
	</div>

	<h2 id="gone">If you use Full Calendar or Google Calendar</h2>
	<p>
		You may still see two plugins recommended that we would no longer start with.
		<a href="/plugins/obsidian-full-calendar">Full Calendar</a> had its last release in April 2023 and left Obsidian’s list in
		December 2026. The maker of <a href="/plugins/google-calendar">Google Calendar</a> writes that it
		<a href={link.stale}>could stop working at any time</a>.
	</p>
	<p>
		Full Calendar Remastered continues the first one. We made two events with the old plugin, and the new one showed both. Your
		settings don’t come along, so turn the old plugin off, add your events folder to the new one as a “Full note” source, and add your online calendars again. Make a
		<a href="/guides/back-up-and-undo">copy of your vault</a> first.
	</p>

	<h2 id="other">Other kinds of calendars</h2>
	<ul>
		<li><a href="/plugins/calendarium">Calendarium</a> builds calendars for invented worlds, with their own months and moons.</li>
		<li>
			<a href="/plugins/chinese-calendar">Chinese Calendar</a> and <a href="/plugins/persian-calendar">Persian Calendar</a> show those
			dates and holidays beside your daily notes.
		</li>
		<li><a href="/plugins/heatmap-calendar">Heatmap Calendar</a> colors a whole year by what you log each day, such as exercise, with a bit of Dataview code.</li>
		<li>There are <a href="/categories/task-management/calendars-planning">more calendar plugins</a> to compare.</li>
	</ul>

	<h2 id="problems">When something doesn’t show up</h2>
	<ul>
		<li>
			<strong>A note is missing from Calendar Bases.</strong> Click the icon beside the date in that note, choose “Property type” and then
			“Date”, and check that the filter fits the note.
		</li>
		<li>
			<strong>A trip only shows on its first day.</strong> Click the view’s name above the calendar, open “Configure view”, and
			<a href={link.endDate}>choose the end date</a> under “Date properties”.
		</li>
		<li>
			<strong>Day Planner’s timeline is empty.</strong> It reads the note that Obsidian’s Daily notes opens for that day, so check the folder
			and the date format there.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		A calendar in Obsidian itself would replace Calendar Bases for most people. We would be surer about Full Calendar Remastered after
		more people have written about signing in to Google with it.
	</p>
</GuideLayout>

<style lang="postcss">
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
		margin: 44px 0 20px;
	}
	.steps h2 {
		margin-top: 0;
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
	.grid-table td {
		min-width: 9rem;
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
