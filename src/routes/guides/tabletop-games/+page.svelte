<script lang="ts">
	import type { Cell } from '$lib/guides/Compare.svelte';
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	/** Where the work ends up, which decides what you keep if a plugin stops */
	type Kept = 'note' | 'file' | 'plugin';
	const needs: { when: string; add: [string, string?][]; kept: [Kept, string][] }[] = [
		{
			when: 'Every campaign: sessions, people, places',
			add: [['No plugin']],
			kept: [['note', 'Notes and templates']]
		},
		{
			when: 'Rolling dice and random tables',
			add: [['Dice Roller', 'obsidian-dice-roller']],
			kept: [['note', 'Formulas and tables']]
		},
		{
			when: 'Monsters and statblocks',
			add: [['Fantasy Statblocks', 'obsidian-5e-statblocks']],
			kept: [
				['note', 'Monsters you write in notes'],
				['plugin', 'Monsters you import or save']
			]
		},
		{
			when: 'Running a fight',
			add: [['Initiative Tracker', 'initiative-tracker']],
			kept: [
				['note', 'Encounter blocks'],
				['plugin', 'Parties and saved fights']
			]
		},
		{
			when: 'A world or region map with pins',
			add: [['TTRPG Tools: Maps', 'zoom-map']],
			kept: [
				['note', 'The map block'],
				['file', 'Pins']
			]
		},
		{
			when: 'A battle map with fog',
			add: [['Atlas VTT', 'atlas-vtt']],
			kept: [['file', 'Scenes and tokens']]
		},
		{
			when: 'An invented calendar',
			add: [['Calendarium', 'calendarium']],
			kept: [
				['note', 'Dates in note properties'],
				['plugin', 'The calendar itself']
			]
		},
		{
			when: 'A timeline of your history',
			add: [['Chronos Timeline', 'chronos']],
			kept: [['note', 'The timeline, as text']]
		},
		{
			when: 'Handouts on a second screen',
			add: [['TTRPG Tools: Player Screen', 'ttrpg-tools-screen']],
			kept: [['note', 'Your handouts']]
		}
	];

	const makers = {
		community: { link: 'Obsidian TTRPG Community', href: '/makers/obsidian-ttrpg-community' },
		jareika: { link: 'Jareika', href: '/makers/jareika' },
		urbanek: { link: 'Fabian Urbanek', href: '/makers/atlas-vtt' },
		valentine: { link: 'Jeremy Valentine', href: '/makers/javalent' },
		froelich: { link: 'Claire Froelich', href: '/makers/clairefro' }
	};
	const upkeep: Cell[][] = [
		[
			'Initiative Tracker',
			makers.community,
			'13.2.1, December 2026',
			'Computer and phone; the player view needs a computer'
		],
		[
			'Fantasy Statblocks',
			makers.community,
			'4.10.3, January 2026',
			'Computer and phone'
		],
		['Dice Roller', makers.community, '11.4.2, March 2025', 'Computer and phone'],
		['TTRPG Tools: Maps', makers.jareika, '2.5.2, December 2026', 'Computer and phone'],
		['TTRPG Tools: Player Screen', makers.jareika, '2.2.3, August 2026', 'Computer only'],
		['Atlas VTT', makers.urbanek, '0.24.0, December 2026', 'Computer only'],
		['Calendarium', makers.valentine, '2.1.0, September 2025', 'Computer and phone'],
		['Chronos Timeline', makers.froelich, '5.3.0, December 2026', 'Computer and phone'],
		['Leaflet', { ...makers.valentine, after: ', in maintenance mode' }, '6.0.5, March 2024', 'Computer and phone']
	];

	/** Releases per month in 2026, to December 22, from our daily records. */
	const releases = [
		{ name: 'Atlas VTT', id: 'atlas-vtt', months: [0, 0, 0, 0, 0, 0, 0, 0, 12, 11, 15, 4] },
		{ name: 'TTRPG Tools: Maps', id: 'zoom-map', months: [0, 0, 0, 0, 7, 7, 0, 8, 0, 1, 0, 4] },
		{
			name: 'TTRPG Tools: Player Screen',
			id: 'ttrpg-tools-screen',
			months: [0, 0, 0, 0, 5, 2, 0, 2, 0, 0, 0, 0]
		},
		{
			name: 'Initiative Tracker',
			id: 'initiative-tracker',
			months: [0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 4]
		},
		{
			name: 'Fantasy Statblocks',
			id: 'obsidian-5e-statblocks',
			months: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Dice Roller',
			id: 'obsidian-dice-roller',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
			empty: 'None since March 2025'
		},
		{
			name: 'Calendarium',
			id: 'calendarium',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
			empty: 'None since September 2025'
		},
		{ name: 'Chronos Timeline', id: 'chronos', months: [4, 5, 3, 0, 6, 0, 0, 0, 0, 9, 9, 1] },
		{
			name: 'Leaflet',
			id: 'obsidian-leaflet-plugin',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
			empty: 'None since March 2024'
		}
	];

	const exposure = [
		[
			'Initiative Tracker’s player view',
			'The turn order in its own window',
			'Every enemy that is not hidden or disabled, by name, with its conditions and whether it is hurt'
		],
		[
			'Atlas VTT’s player view',
			'The map you put there',
			'Whatever is on that window, so check it before you turn the screen around'
		],
		[
			'Player Screen',
			'The note, image or PDF you send',
			'Everything a sent note shows, including embedded notes, statblocks and encounter lists, and anything you add to it while it is up'
		],
		[
			'A PDF of one note',
			'A copy of that note',
			'Anything the note shows when you read it, including embedded notes; some export tools, such as Pandoc, also print %% comments'
		],
		[
			'A web page',
			'The notes you publish, to anyone who can open the site',
			'Embedded notes, names in links (even links inside comments), text you only hid and, with some tools, unused files'
		],
		[
			'A shared folder or vault',
			'The files themselves',
			'Every file in it, including text you hid in comments'
		]
	];

	const help = 'https://obsidian.md/help';
	const community = 'https://github.com/Obsidian-TTRPG-Community';

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Templates', `${help}/plugins/templates`],
				['Bases syntax', `${help}/bases/syntax`],
				['Comments in notes', `${help}/syntax`],
				['What Obsidian Sync carries', `${help}/sync/settings`],
				['Sharing a vault with Sync', `${help}/sync/collaborate`]
			]
		},
		{
			name: 'Plugin documentation and code',
			links: [
				['Initiative Tracker readme', `${community}/initiative-tracker`],
				['Initiative Tracker guide', `${community}/initiative-tracker/blob/main/GUIDE.md`],
				['Fantasy Statblocks code', `${community}/fantasy-statblocks/blob/main/src/main.ts`],
				[
					'Fantasy Statblocks settings code',
					`${community}/fantasy-statblocks/blob/main/src/settings/settings.ts`
				],
				['Dice Roller readme', `${community}/dice-roller`],
				['TTRPG Tools: Maps readme', 'https://github.com/jareika/zoom-map'],
				['TTRPG Tools: Player Screen readme', 'https://github.com/jareika/ttrpg-tools-screen'],
				['Atlas VTT readme', 'https://github.com/atlas-vtt/atlas-vtt'],
				[
					'Obsidian’s community plugin list',
					'https://raw.githubusercontent.com/obsidianmd/obsidian-releases/master/community-plugins.json'
				],
				['Leaflet readme', 'https://github.com/javalent/obsidian-leaflet'],
				[
					'Leaflet code that saves pins',
					'https://github.com/javalent/obsidian-leaflet/blob/main/src/main.ts'
				],
				['Calendarium readme', 'https://github.com/javalent/calendarium'],
				['Chronos Timeline readme', 'https://github.com/clairefro/obsidian-plugin-chronos']
			]
		},
		{
			name: 'Game masters',
			links: [
				[
					'arttano on plugins for a game master’s vault, 2021',
					'https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/9'
				],
				[
					'arttano on hiding secrets on Publish, 2021',
					'https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/7'
				],
				[
					'An Obsidian team member on hidden text on Publish, 2024',
					'https://forum.obsidian.md/t/comment-out-for-publish-only/23855/5'
				],
				[
					'Jeremy Valentine on tinkering, 2021',
					'https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/6'
				],
				[
					'apolaine’s startup timings, 2024',
					'https://forum.obsidian.md/t/slow-loading-times-on-large-vault-on-mac/89217/1'
				],
				[
					'Dylanrfitz on sync and plugin data, 2023',
					'https://forum.obsidian.md/t/obsidian-sync-merging-files-between-devices-deleting-data/65534/1'
				],
				[
					'A reply on where properties go, 2026',
					'https://forum.obsidian.md/t/initiative-tracker-player-configuration/115148/6'
				],
				['daplunk on maps and Publish, 2025', 'https://forum.obsidian.md/t/map-support/101344/1'],
				[
					'jessikwa on secrets and Publish, 2025',
					'https://forum.obsidian.md/t/selectively-hide-show-sections-of-note-in-publish/95662/1'
				],
				[
					'freelancenumbers’ starter vault, 2026',
					'https://forum.obsidian.md/t/free-gm-campaign-vault-sessions-npcs-locations-and-quests-linked-with-bases-core-plugins-only/119552/1'
				]
			]
		},
		{
			name: 'Rules',
			links: [
				[
					'SRD 5.1 and 5.2 licence statement, Foundry dnd5e readme',
					'https://github.com/foundryvtt/dnd5e'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Initiative Tracker releases', '/plugins/initiative-tracker'],
				['Fantasy Statblocks releases', '/plugins/obsidian-5e-statblocks'],
				['Dice Roller releases', '/plugins/obsidian-dice-roller'],
				['TTRPG Tools: Maps releases', '/plugins/zoom-map'],
				['Atlas VTT releases', '/plugins/atlas-vtt'],
				['TTRPG Tools: Player Screen releases', '/plugins/ttrpg-tools-screen'],
				['Calendarium releases', '/plugins/calendarium'],
				['Chronos Timeline releases', '/plugins/chronos'],
				['Leaflet releases', '/plugins/obsidian-leaflet-plugin']
			]
		}
	];
</script>

<GuideLayout slug="tabletop-games" {sources}>
	<svelte:fragment slot="lead"
		>Start with ordinary notes and Obsidian’s own templates, with no plugins at all. When you want
		dice and fights in the same place, add Dice Roller, Fantasy Statblocks and Initiative Tracker.
		Add a map, calendar or player screen only when your next session needs one.</svelte:fragment
	>

	<figure>
		<p class="key small">
			<b>If the plugin stops working, your work is:</b>
			<span class="note">in your notes</span>
			<span class="file">in other files in your vault</span>
			<span class="plugin">in the plugin’s own folder</span>
		</p>
		<ul class="needs">
			{#each needs as { when, add, kept }}
				<li>
					<b>{when}</b>
					<span>
						{#each add as [name, id]}
							{#if id}<a href="/plugins/{id}">{name}</a>{:else}{name}{/if}
						{/each}
					</span>
					<span class="chips">
						{#each kept as [where, what]}<span class={where}>{what}</span>{/each}
					</span>
				</li>
			{/each}
		</ul>
		<figcaption class="small">
			“In your notes” means plain text you can still read, though the dice, buttons and drawings
			stop. The plugin’s folder is inside <code>.obsidian</code>, so back that up too. Worked out
			from each plugin’s documentation and code; we have not tested them.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Keep the campaign in plain notes</h2>
			<p>
				Make folders for sessions, people and places, link names as you write, and use the built-in
				<a href="{help}/plugins/templates">Templates</a> for anything you write twice. A
				<a href="{help}/bases/syntax">Base</a> can list every NPC without a plugin. If your
				templates later need to work things out, see our
				<a href="/guides/templates">templates guide</a>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href="https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/9"
					>arttano</a
				>, a game master, wrote in 2021 that their plugins were mostly for easier writing and
				editing, and that they used none that add content to a note. In the same thread
				<a href="https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/6"
					>Jeremy Valentine</a
				>, who wrote several of the plugins below, hoped to stop tinkering soon and work on the
				campaign.
			</p>
		</div>
		<div>
			<h2>For fights: three that work together</h2>
			<p>
				<a href="/plugins/obsidian-5e-statblocks">Fantasy Statblocks</a> draws monsters and
				<a href="{community}/fantasy-statblocks/blob/main/src/main.ts">looks them up by name</a>,
				<a href="/plugins/initiative-tracker">Initiative Tracker</a>
				<a href="{community}/initiative-tracker">runs the turn order</a>, and
				<a href="/plugins/obsidian-dice-roller">Dice Roller</a>
				<a href="{community}/dice-roller">rolls inside a note</a>, including from your own tables.
				All three now sit with the Obsidian TTRPG Community. Each is optional, so a
				theatre-of-the-mind game may need only the dice.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				They need not make Obsidian slow. One game master with a very large vault and 38 community
				plugins, these three among them,
				<a href="https://forum.obsidian.md/t/slow-loading-times-on-large-vault-on-mac/89217/1"
					>posted startup timings</a
				> in which all community plugins took about 2 seconds and Obsidian’s own took most of a minute.
			</p>
		</div>
		<div>
			<h2>Maps, only when you need them</h2>
			<p>
				For a world map with pins that open notes, use
				<a href="/plugins/zoom-map">TTRPG Tools: Maps</a>. For tokens, fog of war and a player
				window, use <a href="/plugins/atlas-vtt">Atlas VTT</a>, which is
				<a href="https://github.com/atlas-vtt/atlas-vtt">free at your own table</a>, with payment
				for full use of its online play.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Both are young, having reached our records in 2026. Older guides use
				<a href="/plugins/obsidian-leaflet-plugin">Leaflet</a>, whose readme says it is
				<a href="https://github.com/javalent/obsidian-leaflet">in maintenance mode</a>. If your maps
				work there, there is no need to move today, but note that pins you click onto a Leaflet map
				are
				<a href="https://github.com/javalent/obsidian-leaflet/blob/main/src/main.ts"
					>saved in the plugin’s folder</a
				>.
			</p>
		</div>
	</div>

	<h2>Who looks after each plugin</h2>
	<Compare options={['Maintained by', 'Latest release', 'Where it runs']} rows={upkeep} />
	<p class="small mt-3">
		As of December 22, 2026. <a href="/makers/javalent">Jeremy Valentine</a> (Javalent) wrote many of the older tabletop plugins.
		Initiative Tracker’s readme says the
		<a href="{community}/initiative-tracker">community now maintains it</a>, and if you installed
		its “Community Edition” fork, its features are in the main plugin from version 13.1.0, but your
		saved game does not move by itself, so follow the readme’s steps.
		<a
			href="https://raw.githubusercontent.com/obsidianmd/obsidian-releases/master/community-plugins.json"
			>Obsidian’s plugin list</a
		> says its staff have not manually reviewed Atlas VTT, TTRPG Tools: Maps or Player Screen.
	</p>
	<MonthlyReleases rows={releases} start={2026} />
	<p class="small mt-3">
		Releases per month in 2026, to December 22, from our daily records. A quiet plugin can still
		work well, but it is less likely to be fixed quickly when something breaks.
	</p>

	<h2>Set it up</h2>
	<h3>Session notes</h3>
	<p>
		Make a folder called <code>Templates</code>, set it as the template folder under Settings, Core
		plugins, Templates, and save this in it as <code>Session</code>. In a new session note, run
		<code>Templates: Insert template</code>.
	</p>
	<pre class="wrap">---
type: session
date: {'{{date}}'}
---
## Opening scene
## Secrets and clues
## What happened</pre>

	<h3>Dice and a random table</h3>
	<p>
		With Dice Roller enabled, put this in a note called <code>Road encounters</code>. The last line
		rolls on the table, and you can read it in Reading view.
	</p>
	<pre class="wrap">Attack: `dice: 1d20+5`

| dice: 1d6 | On the road |
| --- | --- |
| 1-3 | Nothing |
| 4-5 | Wolves |
| 6 | A toll collector |

^road

Roll: `dice: [[Road encounters^road]]`</pre>

	<h3>A monster and a fight</h3>
	<p>
		Two switches are off when you start. In Fantasy Statblocks’ settings, turn on
		<b>Automatically Parse Frontmatter for Creatures</b>. In Initiative Tracker’s settings, under
		Plugin Integrations, turn on <b>Sync Monsters from Fantasy Statblocks</b>. Then make a note with
		these
		<a href="https://forum.obsidian.md/t/initiative-tracker-player-configuration/115148/6"
			>properties at the very top of the file</a
		>:
	</p>
	<pre class="wrap">---
statblock: true
name: Bog goblin
ac: 15
hp: 12
stats: [8, 14, 10, 10, 8, 8]
---</pre>
	<p>In your session note, paste this and switch to Reading view:</p>
	<pre class="wrap">```statblock
monster: Bog goblin
```

```encounter
name: Bridge ambush
creatures:
  - 3: Bog goblin
```</pre>
	<p>
		Select <b>Start Encounter</b>, the crossed swords, then add your players in the tracker and
		choose
		<b>Start combat</b>. The
		<a href="{community}/initiative-tracker/blob/main/GUIDE.md">tracker’s guide</a> covers saved parties.
	</p>

	<h3>A map</h3>
	<p>
		For TTRPG Tools: Maps, save your map image as <code>Maps/region.jpg</code>, paste the block
		below, switch to Reading view and
		<a href="https://github.com/jareika/zoom-map">Shift-click to add a pin</a>. Pins are saved
		beside the image in <code>region.jpg.markers.json</code>. For Atlas VTT, run
		<code>Atlas VTT: Open dashboard</code>, import a map with the + button, create a scene, line up
		the grid and <a href="https://github.com/atlas-vtt/atlas-vtt">open the player view</a> on your second
		screen.
	</p>
	<pre class="wrap">```zoommap
image: Maps/region.jpg
```</pre>

	<h3>Before your second device</h3>
	<p>
		Obsidian Sync
		<a href="{help}/sync/settings">does not carry community plugins until you turn them on</a>, and
		needs “Sync all other types” for map pins and Atlas files. Plugin data can also clash between
		devices: in 2023 one game master reported that
		<a
			href="https://forum.obsidian.md/t/obsidian-sync-merging-files-between-devices-deleting-data/65534/1"
			>sync kept replacing new data with old</a
		>
		for Fantasy Statblocks, Initiative Tracker and Leaflet. Finish syncing on one device before you
		edit on another, and keep a backup. On Sync’s Standard plan, Atlas VTT’s own program file is
		<a href="https://github.com/atlas-vtt/atlas-vtt">too large to sync</a>, so after each Atlas update, copy its <code>main.js</code> to your other computer by hand.
	</p>

	<h2>Bringing in rules and monsters</h2>
	<p>
		Fantasy Statblocks comes with monsters from the 2014 System Reference Document (SRD 5.1), under
		<b>Enable 5e SRD</b>, and its settings can
		<a href="{community}/fantasy-statblocks/blob/main/src/settings/settings.ts"
			>import creature files</a
		>
		from several other tools. Imported creatures are kept in the plugin’s folder, so write the ones
		you have changed or invented as notes. Wizards of the Coast has released
		<a href="https://github.com/foundryvtt/dnd5e">SRD 5.1 and 5.2 under CC BY 4.0</a>, which lets
		you share them with credit. That statement covers only those two documents, so don’t assume that
		anything else you typed or imported from the books is free to publish.
	</p>

	<h2>Showing players without showing secrets</h2>
	<p>
		The safest rule is to send players only notes written for them, and never a note that also holds
		secrets, whether you send it to a screen, a PDF, a website or a shared folder. Text between <code
			>%%</code
		>
		marks is only
		<a href="{help}/syntax">hidden while you read</a>; anyone who has the file can see it by
		editing. Exporting also differs from one tool to another, which our
		<a href="/guides/export">export guide</a> explains.
	</p>
	<Compare options={['What players get', 'What it can expose']} rows={exposure} />
	<ul>
		<li>
			<b>At the table.</b> In the encounter block, a line under <code>creatures:</code> such as
			<code>{'- 1: {creature: Bog goblin, hidden: true}'}</code> adds an ambusher that the player
			view leaves out, and <code>{'- 1: {creature: Bog goblin, name: Hooded figure}'}</code> shows
			players a different
			<a href="{community}/initiative-tracker/blob/main/GUIDE.md">display name</a>. The encounter
			card in your own note still prints “Hooded figure (Bog goblin)”.
			<a href="/plugins/ttrpg-tools-screen">Player Screen</a>
			<a href="https://github.com/jareika/ttrpg-tools-screen">sends a note, image or PDF</a> to a separate
			window on a computer. A sent note shows its embedded notes and statblocks, the window refreshes
			when the note changes, and clicking a link there can send the linked note too.
		</li>
		<li>
			<b>By web link.</b> Our <a href="/guides/publish-notes">publishing guide</a> compares the ways
			and what each gives away. One game master has asked for a way to
			<a
				href="https://forum.obsidian.md/t/selectively-hide-show-sections-of-note-in-publish/95662/1"
				>hide parts of a published note</a
			>, and another reported that
			<a href="https://forum.obsidian.md/t/map-support/101344/1"
				>Publish cannot show a pinned Leaflet map</a
			>. Hiding something is not the same as removing it, because an Obsidian team member has said
			that text hidden with styling
			<a href="https://forum.obsidian.md/t/comment-out-for-publish-only/23855/5"
				>can still be read in the page’s source</a
			>, and arttano found in 2021 that
			<a href="https://forum.obsidian.md/t/dungeons-dragons-d-d-or-any-ttrpg-question/15625/7"
				>links inside comments still showed</a
			> in the Publish graph.
		</li>
		<li>
			<b>As shared files.</b> Give players their own folder or vault. You can share a whole vault
			with
			<a href="{help}/sync/collaborate">Obsidian Sync</a>, where each person needs a subscription
			and has the same permissions, or share one folder with Syncthing or the Relay plugin. A new,
			empty vault is better than your own with the secrets deleted, since
			<a href="{help}/sync/collaborate">earlier versions can be restored</a>.
		</li>
	</ul>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>Calendars and timelines.</strong>
			<a href="/plugins/calendarium">Calendarium</a> is for invented months and moons.
			<a href="/plugins/chronos">Chronos Timeline</a>
			<a href="https://github.com/clairefro/obsidian-plugin-chronos"
				>draws a timeline from a few lines of text</a
			> and released as recently as December 2026.
		</li>
		<li>
			<strong>A ready-made vault.</strong> A forum member shares their own
			<a
				href="https://forum.obsidian.md/t/free-gm-campaign-vault-sessions-npcs-locations-and-quests-linked-with-bases-core-plugins-only/119552/1"
				>free starter vault</a
			> for sessions, NPCs, locations and quests, which uses only core plugins.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		A new release of Dice Roller, or a public word about its future, or more game masters’ accounts,
		would make us surer of the fight trio, and a long silence or a break after an Obsidian update
		would move us the other way. Atlas VTT and TTRPG Tools: Maps need more time and more accounts
		from game masters before we could recommend either strongly. We also found few recent stories
		from people who simplified their setup or gave it up, and more of those could change which
		plugins we tell you to skip.
	</p>
</GuideLayout>

<style lang="postcss">
	.key {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 10px;
	}
	.key span,
	.chips span {
		padding: 4px 8px;
		border-radius: 6px;
		line-height: 1.25;
	}
	.needs {
		margin: 0 0 10px;
		list-style: none;
	}
	.needs li {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.4fr);
		align-items: center;
		gap: 10px;
		margin: 0;
		padding: 9px 0;
		border-bottom: 1px solid hsl(var(--border));
		font-size: 14px;
	}
	.needs li:last-child {
		border-bottom: 0;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		font-size: 13px;
	}
	.note {
		@apply bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100;
	}
	.file {
		@apply bg-yellow-100 text-yellow-950 dark:bg-yellow-900 dark:text-yellow-100;
	}
	.plugin {
		@apply bg-orange-300 text-orange-950 dark:bg-orange-900 dark:text-orange-100;
	}
	@media (max-width: 600px) {
		.needs li {
			grid-template-columns: minmax(0, 1fr);
			gap: 4px;
		}
		.chips {
			font-size: 12px;
		}
	}
</style>
