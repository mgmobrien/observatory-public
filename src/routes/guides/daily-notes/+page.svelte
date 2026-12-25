<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const tools = [
		['Daily notes (built in)', ''],
		['Calendar', '/plugins/calendar'],
		['Periodic Notes', '/plugins/periodic-notes'],
		['Journals', '/plugins/journals']
	];
	type State = 'yes' | 'part' | 'no';
	const y: [State, string] = ['yes', 'Yes'];
	const n: [State, string] = ['no', 'No'];
	const jobs: { name: string; cells: [State, string][] }[] = [
		{ name: 'Makes today’s note', cells: [y, y, y, y] },
		{ name: 'Weekly notes', cells: [['part', 'Instead of daily'], ['part', 'Old feature'], y, y] },
		{ name: 'Monthly notes', cells: [['part', 'Instead of daily'], n, y, y] },
		{ name: 'Quarterly and yearly', cells: [['part', 'Instead of daily'], n, y, y] },
		{ name: 'Month view to click on', cells: [n, y, n, y] },
		{ name: 'Sprints and other lengths', cells: [n, n, n, y] },
		{ name: 'Separate work and home journals', cells: [n, n, n, y] }
	];

	const options = ['Daily notes', 'Calendar', 'Periodic Notes', 'Journals'];
	const rows = [
		['What it is', 'Part of Obsidian', 'A month view in the sidebar', 'Daily notes and longer ones', 'A whole journaling system'],
		[
			'Where your settings live',
			'Its own date format, folder and template',
			'Follows Daily notes for days',
			'A format, folder and template for each period',
			'A name pattern, folder and templates for each journal'
		],
		[
			'How it knows which note is which',
			'By file name',
			'By file name',
			'By file name',
			'By two properties it adds to the note'
		],
		[
			'Week numbers',
			'Only if your date format asks for them',
			'Follow your language, with a choice of first day',
			'Follow your format, which starts as gggg-[W]ww',
			'A week setting of its own, including ISO'
		],
		['Latest release', 'Updated with Obsidian', 'April 2021', 'September 2021 in the store, April 2022 as a beta', 'November 2026']
	];

	const releases = [
		{ name: 'Calendar', id: 'calendar', months: [8,4,6,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
		{ name: 'Periodic Notes', id: 'periodic-notes', months: [0,7,4,2,1,0,0,0,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
		{ name: 'Journals', id: 'journals', months: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,2,0,0,0,1,0,0,3,0,0,0,0,7,2,2,2,0,1,0,0,0,0,0,0,0,0,0,0,0,3,4,0,3,0] }
	];

	/** Week names for days around New Year 2027. */
	const weeks: { day: string; cells: [State, string][] }[] = [
		{ day: 'December 24, 2026', cells: [['yes', '2026-W52'], ['yes', '2026-W52'], ['yes', '2026-W52']] },
		{ day: 'December 31, 2026', cells: [['yes', '2027-W01'], ['yes', '2026-W53'], ['part', '2026-W01, wrong year']] },
		{ day: 'January 4, 2027', cells: [['yes', '2027-W02'], ['yes', '2027-W01'], ['yes', '2027-W02']] }
	];

	const dailyTemplate = `---
date: "{{date:YYYY-MM-DD}}"
---
# {{title}}

## Today

- [ ]

## Notes`;

	const weeklyTemplate = `# {{title}}

## This week

![[{{monday:YYYY-MM-DD}}]]
![[{{tuesday:YYYY-MM-DD}}]]
![[{{wednesday:YYYY-MM-DD}}]]
![[{{thursday:YYYY-MM-DD}}]]
![[{{friday:YYYY-MM-DD}}]]`;

	const navBlock = '```journal-nav\n```';
	const usFormat = 'gggg-[W]ww';
	const isoFormat = 'GGGG-[W]WW';
	const badFormat = 'YYYY-[W]ww';

	const help = 'https://obsidian.md/help';
	const cal = 'https://github.com/liamcain/obsidian-calendar-plugin';
	const per = 'https://github.com/liamcain/obsidian-periodic-notes';
	const jou = 'https://srg-kostyrko.github.io/obsidian-journal';
	const forum = 'https://forum.obsidian.md/t';
	const hn = 'https://news.ycombinator.com/item?id=';

	const link = {
		daily: `${help}/plugins/daily-notes`,
		templates: `${help}/plugins/templates`,
		uri: `${help}/uri`,
		roadmap: 'https://obsidian.md/roadmap/',
		moment: 'https://momentjs.com/docs/#/displaying/format/',
		calReadme: cal,
		calStore: 'https://community.obsidian.md/plugins/calendar',
		calMissing: `${cal}/issues/389`,
		calYear: `${cal}/issues/333`,
		perReadme: per,
		perStore: 'https://community.obsidian.md/plugins/periodic-notes',
		perReleases: `${per}/releases`,
		perWeek: `${per}/blob/0.0.17/src/commands.ts`,
		perCode: `${per}/blob/0.0.17/src/settings/index.ts`,
		jouStore: 'https://community.obsidian.md/plugins/journals',
		jouImport: `${jou}/guides/from-periodic-notes`,
		jouCompat: `${jou}/compatibility`,
		jouNotes: `${jou}/notes`,
		jouPeriods: `${jou}/periods`,
		jouNav: `${jou}/navigation-blocks`,
		jouLog: 'https://github.com/srg-kostyrko/obsidian-journal/blob/main/CHANGELOG.md',
		navigator: 'https://github.com/johansan/notebook-navigator',
		borland: `${hn}47765111`,
		stared: `${hn}39028130`,
		hogan: `${hn}48111777`,
		cawlin: `${forum}/new-to-obsidian-what-features-are-best-for-journaling/118940/4`,
		oldjove: `${forum}/native-calendar-obsidian-team-needs-to-support-periodic-notes-and-calendar-as-core-plugins/101164/2`,
		schiesbn: `${forum}/plugin-journals/76946/45`,
		obsidianer: `${forum}/plugin-journals/76946/8`,
		yurcee: `${forum}/plugin-journals/76946/32`,
		settingsLost: `${forum}/calendar-plugin-settings-dissapearing-issue/93187`,
		weeklyTemplater: `${forum}/varialbles-wont-get-interpolated-using-templater-with-periodic-weekly-notes/102685`,
		hidden: `${forum}/calendar-plugin-in-by-liam-not-working/102478/2`
	};

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Daily notes', link.daily],
				['Templates', link.templates],
				['Obsidian URI', link.uri],
				['Roadmap', link.roadmap],
				['Date formats (Moment.js)', link.moment]
			]
		},
		{
			name: 'Calendar',
			links: [
				['README', link.calReadme],
				['Plugin page', link.calStore],
				['Issue: the view does not appear', link.calMissing],
				['Issue: a week opens in the wrong year', link.calYear]
			]
		},
		{
			name: 'Periodic Notes',
			links: [
				['README', link.perReadme],
				['Plugin page', link.perStore],
				['Releases', link.perReleases],
				['Settings in the store version', link.perCode],
				['How it names a weekly note, in the code', link.perWeek]
			]
		},
		{
			name: 'Journals',
			links: [
				['Plugin page', link.jouStore],
				['Coming from Periodic Notes', link.jouImport],
				['Compatibility', link.jouCompat],
				['Notes', link.jouNotes],
				['Periods and weeks', link.jouPeriods],
				['Navigation blocks', link.jouNav],
				['Changelog', link.jouLog]
			]
		},
		{
			name: 'Other',
			links: [['Notebook Navigator README', link.navigator]]
		},
		{
			name: 'People who use them',
			links: [
				['al_borland on Hacker News, 2026', link.borland],
				['stared on Hacker News, 2024', link.stared],
				['bryanhogan on Hacker News, 2026', link.hogan],
				['CawlinTeffid on the forum, 2026', link.cawlin],
				['CawlinTeffid on a hidden Calendar tab, 2025', link.hidden],
				['oldjove on the forum, 2025', link.oldjove],
				['schiesbn on the forum, 2025', link.schiesbn],
				['Obsidianer on the forum, 2024', link.obsidianer],
				['Yurcee on changed Journals commands, 2025', link.yurcee],
				['Forum: Calendar settings disappearing, 2024 to 2025', link.settingsLost],
				['Forum: Templater in a weekly note, 2025', link.weeklyTemplater]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Calendar releases and downloads', '/plugins/calendar'],
				['Periodic Notes releases and downloads', '/plugins/periodic-notes'],
				['Journals releases and downloads', '/plugins/journals']
			]
		}
	];
</script>

<GuideLayout slug="daily-notes" {sources}>
	<svelte:fragment slot="lead"
		>If you only write daily notes, Obsidian’s own Daily notes is all you need, and you can add
		Calendar if you want a month to click on. For weekly or monthly notes as well, we lean toward
		Journals if you are setting up now, while a Periodic Notes setup that works for you can stay as
		it is. You can also <a href="#try">copy a template</a> for a daily note.</svelte:fragment
	>

	<figure>
		<div class="scroller">
			<table class="grid-table">
				<thead>
					<tr
						><td></td>{#each tools as [tool, href]}<th scope="col"
								>{#if href}<a {href}>{tool}</a>{:else}{tool}{/if}</th
							>{/each}</tr
					>
				</thead>
				<tbody>
					{#each jobs as { name, cells }}
						<tr>
							<th scope="row">{name}</th>
							{#each cells as [state, text]}
								<td><span class={state}>{text}</span></td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<figcaption class="small">
			What each one does by itself, from its documentation and code. “Instead of daily” means you can
			point Daily notes at one longer period, but then it no longer makes a note for each day. We have
			not tested any of them.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Daily only: use what is built in</h2>
			<p>
				<a href={link.daily}>Daily notes</a> opens today’s note, or creates it with the date as its
				name, in the folder and from the template you choose. Add <a href="/plugins/calendar">Calendar</a>
				to <a href={link.calReadme}>see the month</a>, fill in a day you missed or write ahead, with
				dots showing how much each day holds.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.borland}>al_borland</a> keeps work notes this way and uses a calendar plugin to
				plan future days, and <a href={link.stared}>stared</a> wrote that Calendar makes daily notes
				easy. Calendar <a href={link.calStore}>has had no release since April 2021</a>, which is not
				by itself a reason to skip it, but it has <a href="#breaks">known faults</a> and they may
				stay.
			</p>
		</div>
		<div>
			<h2>Weekly and up, starting now: Journals</h2>
			<p>
				<a href="/plugins/journals">Journals</a> makes
				<a href={link.jouStore}>daily, weekly, monthly, quarterly and yearly notes</a>, or any
				length you like, and draws its own calendar, so it can stand in for all three of the others.
				It takes longer to set up, because you create each journal yourself.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It is still being released, and on the forum <a href={link.obsidianer}>one person moved to it</a>
				from Daily notes, Periodic Notes and Calendar, <a href={link.schiesbn}>another found it</a>
				after trouble with Periodic Notes, and <a href={link.oldjove}>a third suggests it</a> in place
				of both plugins. We are not surer because all three wrote before version 3, which was
				<a href={link.jouLog}>a complete rewrite</a> in August 2026.
			</p>
		</div>
		<div>
			<h2>Already on Periodic Notes: no rush</h2>
			<p>
				<a href="/plugins/periodic-notes">Periodic Notes</a> adds
				<a href={link.perCode}>weekly, monthly, quarterly and yearly notes</a> to daily ones, and
				Calendar’s week numbers <a href={link.perReadme}>open its weekly notes</a>. If yours works,
				keep it until something breaks or you want what Journals adds.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href={link.hogan}>bryanhogan</a> listed it in a small set of plugins in May 2026. It has
				<a href={link.perReleases}>had no release since April 2022</a>, and those last versions were a
				beta: installing from Obsidian still gives you
				<a href={link.perStore}>version 0.0.17 from September 2021</a>. That is why we would not
				start on it today.
			</p>
		</div>
	</div>

	<h2 id="weeks">Get the week number format right before New Year</h2>
	<p>
		Weekly notes are named with <a href={link.moment}>date format codes</a>, and the year and week
		codes have to match. <code>{usFormat}</code> counts weeks the way your language setting does,
		which in US English means weeks start on Sunday and week 1 contains January 1.
		<code>{isoFormat}</code> counts ISO weeks, which start on Monday. Ordinary
		<code>YYYY</code> is the calendar year, so pairing it with a week number goes wrong around New
		Year.
	</p>
	<figure>
		<div class="weeks-frame">
			<table class="weeks">
				<thead>
					<tr>
						<th scope="col">Day</th>
						<th scope="col"><code>{usFormat}</code><br />US weeks</th>
						<th scope="col"><code>{isoFormat}</code><br />ISO weeks</th>
						<th scope="col"><code>{badFormat}</code><br />mixed</th>
					</tr>
				</thead>
				<tbody>
					{#each weeks as { day, cells }}
						<tr>
							<th scope="row">{day}</th>
							{#each cells as [state, text]}
								<td><span class={state}>{text}</span></td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<figcaption class="small">
			The name each format gives a day’s week. The mixed format calls December 31, 2026 part of week 1
			of 2026, which is the name of a week a year earlier. The first and third columns assume US
			English.
		</figcaption>
	</figure>
	<p>
		In Calendar and Periodic Notes, ISO weeks also need your weeks to start on Monday. Calendar can set
		this under “Start week on”, but Periodic Notes only follows it
		<a href={link.settingsLost}>once Calendar’s month has been on screen</a>, so keep that tab showing.
		Without Calendar, your language setting decides the first day. Both plugins name a weekly note after the first day of your
		week, so with a Sunday start <code>{isoFormat}</code> gives every note
		<a href={link.perWeek}>the number of the week before</a>. If clicking a week opens last year’s
		note, check that the codes match, since changing the format to <code>{isoFormat}</code>
		<a href={link.calYear}>fixed it for one person</a>. Journals has its own
		<a href={link.jouPeriods}>week setting</a>, and its docs say to write <code>w</code> in names,
		not <code>W</code>.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s help on <a href={link.daily}>Daily notes</a>, the READMEs of
		<a href={link.calReadme}>Calendar</a> and <a href={link.perReadme}>Periodic Notes</a>, the
		Journals pages on <a href={link.jouNotes}>notes</a> and <a href={link.jouPeriods}>periods</a>, and
		the <a href={link.calStore}>Calendar</a>, <a href={link.perStore}>Periodic Notes</a> and
		<a href={link.jouStore}>Journals</a> plugin pages.
	</p>

	<h2>Journals is the one still being released</h2>
	<MonthlyReleases rows={releases} start={2021} />
	<p class="small mt-3">
		New version numbers per month from our daily records, January 2021 to December 22, 2026, all on
		the same scale. Calendar also had releases before 2021, and beta versions numbered below an
		earlier one are not counted. More releases do not mean better software.
	</p>

	<h2 id="breaks">What is known to break</h2>
	<ul>
		<li>
			<strong>The calendar seems to be missing.</strong> People have reported that
			<a href={link.calMissing}>Calendar’s view does not appear</a>. Some found it as a small icon
			among the right sidebar’s tabs, which a forum moderator says
			<a href={link.hidden}>may need scrolling or widening</a>, while others on that issue could not
			get it back at all.
		</li>
		<li>
			<strong>Weeks start on the wrong day.</strong> In a forum thread, people with Calendar and
			Periodic Notes found
			<a href={link.settingsLost}>their Calendar settings gone and weeks starting on Sunday</a>. One
			of them traced it to the Calendar tab being hidden behind other tabs.
		</li>
		<li>
			<strong>Templater in weekly notes.</strong> One person reported in 2025 that Templater commands
			ran in daily notes but
			<a href={link.weeklyTemplater}>not in weekly ones made by Periodic Notes</a>, and the thread
			closed without a fix.
		</li>
		<li>
			<strong>Journals updates.</strong> Version 2 changed command names, which
			<a href={link.yurcee}>broke one person’s toolbar button</a>. If you sync plugin settings, its
			<a href={link.jouLog}>changelog</a> says to update every device, because recent versions stop
			an older one from starting.
		</li>
	</ul>

	<h2>What happens to your notes if you switch</h2>
	<p>
		Your entries are ordinary Markdown files, and changing plugins does not require moving them.
		What can change is whether the new tool recognises them.
	</p>
	<ul>
		<li>
			<strong>Adding Calendar</strong> needs no conversion, since it
			<a href={link.calReadme}>reads your Daily notes settings</a> and finds notes by name.
		</li>
		<li>
			<strong>Changing the date format</strong> does not rename old notes, as far as we can tell, so
			they stop being found under the new one. Pick a format early, or rename the old notes when you
			change it.
		</li>
		<li>
			<strong>Moving to Journals</strong> takes one extra step, because it
			<a href={link.jouNotes}>does not adopt notes that are already there</a>. Its
			<a href={link.jouImport}>import</a> reads your old settings and then adds a
			<code>journal</code> and a <code>journal-date</code> property to the notes you choose to connect.
		</li>
		<li>
			<strong>Leaving Journals</strong> should leave the files and those properties behind. Daily notes
			or Periodic Notes can find them again if the folder and names match theirs, and any
			<a href={link.jouNav}><code>journal-nav</code> blocks</a> in them will show as unused code.
		</li>
		<li>
			<strong>Dropping Periodic Notes</strong> leaves weekly and monthly files where they are, though
			Daily notes will not create new ones alongside your daily notes. Check that Daily notes has the
			same folder, format and template as your Periodic Notes daily settings.
		</li>
	</ul>
	<p>Back up your vault before you connect or rename notes in bulk.</p>

	<h2 id="try">How to try each one</h2>
	<div class="three">
		<div>
			<h3>Daily notes and Calendar</h3>
			<p>
				Turn on Daily notes under Settings, Core plugins, and turn on Templates too. Save this as a
				note called Daily template, editing it in Source mode:
			</p>
			<pre class="wrap">{dailyTemplate}</pre>
			<p>
				In the Daily notes options, set “New file location” to your journal folder and choose the
				file under “Template file location”. Run <code>Open today’s daily note</code> from the command
				palette and give it a hotkey.
			</p>
			<p>
				For Calendar, install it from Community plugins and enable it. Look for its
				small calendar icon among the tabs of the right sidebar, and widen the sidebar if you can’t see
				it. The command <code>Calendar: Open view</code> appears only when the view has been closed.
			</p>
		</div>
		<div>
			<h3>Periodic Notes</h3>
			<p>
				Install and enable it, turn on weekly notes in its settings, and set the format, folder and template,
				with the <a href="#weeks">week number advice above</a> in mind. Save this as your weekly template in the same folder as your other templates, and
				choose it there:
			</p>
			<pre class="wrap">{weeklyTemplate}</pre>
			<p>
				Run <code>Periodic Notes: Open weekly note</code>. The links assume daily notes named like
				2026-12-24. The <a href={link.perReadme}>day variables</a> need a format after the colon, and
				<code>YYYY</code> is right here because each names a single day. Calendar’s README has a similar
				example with <code>gggg</code>, which can give the wrong year around New Year.
			</p>
		</div>
		<div>
			<h3>Journals</h3>
			<p>
				Install and enable it. To bring notes over, keep your old plugins enabled, open Journals’
				settings and choose <a href={link.jouImport}>Import…</a>, then check the preview before you
				connect anything.
			</p>
			<p>
				Starting fresh, press the + button for a new journal in its settings, name it, pick the length under “I’ll be writing” and
				press Create. Set its folder and template, and put this in the template for
				<a href={link.jouNav}>links to the periods around it</a>:
			</p>
			<pre>{navBlock}</pre>
			<p>
				Afterwards, turn off the plugins it replaces, or
				<a href={link.jouCompat}>keep their folders apart</a>. If Templater is installed, also read that
				page before you put Templater commands in a journal template.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you only want weekly notes,</strong> set the Daily notes date format to
			<code>{usFormat}</code> or <code>{isoFormat}</code>. A forum moderator
			<a href={link.cawlin}>uses it for weekly notes</a> this way. Skip Calendar’s month view if you
			do, because it follows the same setting.
		</li>
		<li>
			<strong>If you also want a different file browser,</strong>
			<a href="/plugins/notebook-navigator">Notebook Navigator</a> includes a calendar that
			<a href={link.navigator}>opens daily to yearly notes</a>.
		</li>
		<li>
			<strong>To see events, or notes with a date,</strong> compare the
			<a href="/guides/calendar-plugins">calendar plugins</a>.
		</li>
		<li>
			<strong>To open today’s note from a shortcut or script,</strong> Obsidian has an
			<a href={link.uri}><code>obsidian://daily</code> link</a>, which needs Daily notes turned on.
		</li>
		<li>
			<strong>For templates that work out dates or ask you questions,</strong> see our
			<a href="/guides/templates">guide to templates</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Obsidian’s <a href={link.roadmap}>roadmap</a> lists a calendar view for Bases as planned, with no
		date, and we saw nothing there about weekly or monthly notes. A built-in calendar could make
		Calendar unnecessary for many people. A new release of Periodic Notes would make us less keen to
		steer new users away from it, and long accounts of using Journals version 3 would make us surer
		about it.
	</p>
</GuideLayout>

<style lang="postcss">
	.scroller {
		overflow-x: auto;
	}
	.grid-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 4px;
		table-layout: fixed;
		font-size: 14px;
	}
	.grid-table thead td {
		width: 28%;
	}
	.grid-table th {
		text-align: left;
		font-weight: 600;
		vertical-align: middle;
	}
	.grid-table thead th {
		text-align: center;
		vertical-align: bottom;
	}
	.grid-table span {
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
	@media (max-width: 600px) {
		.grid-table {
			border-spacing: 2px;
			font-size: 12px;
		}
		.grid-table thead td {
			width: 25%;
		}
		.grid-table span {
			padding: 7px 1px;
			font-size: 11px;
		}
		.grid-table thead th {
			font-size: 11px;
			letter-spacing: -0.03em;
		}
	}
	figure + p {
		margin-top: 18px;
	}
	.weeks-frame {
		overflow-x: auto;
	}
	.weeks {
		width: 100%;
		border-collapse: collapse;
		font-size: 15px;
		font-variant-numeric: tabular-nums;
	}
	.weeks th,
	.weeks td {
		padding: 9px 12px 9px 0;
		border-bottom: 1px solid hsl(var(--border));
		text-align: left;
		vertical-align: top;
		font-weight: 400;
	}
	.weeks thead th {
		font-weight: 600;
	}
	.weeks span {
		display: inline-block;
		white-space: nowrap;
		padding: 2px 6px;
		border-radius: 6px;
	}
	@media (max-width: 600px) {
		.weeks {
			font-size: 12px;
		}
		.weeks th,
		.weeks td {
			padding-right: 5px;
		}
		.weeks span {
			padding: 2px 3px;
		}
		.weeks code {
			font-size: 11px;
			overflow-wrap: anywhere;
		}
	}
</style>
