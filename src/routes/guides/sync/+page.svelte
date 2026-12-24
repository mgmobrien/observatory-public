<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const devices = ['Windows', 'Mac', 'Linux', 'iPhone', 'Android'];
	type State = 'yes' | 'part' | 'no';
	const methods: { name: string; cost: string; cells: [State, string][] }[] = [
		{
			name: 'Obsidian Sync',
			cost: 'From $4 a month',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes']
			]
		},
		{
			name: 'iCloud Drive',
			cost: 'Free allowance',
			cells: [
				['part', 'Risky'],
				['yes', 'Yes'],
				['no', 'No'],
				['yes', 'Yes'],
				['no', 'No']
			]
		},
		{
			name: 'OneDrive folder',
			cost: 'Free allowance',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['no', 'Not listed'],
				['no', 'No'],
				['part', 'Extra app']
			]
		},
		{
			name: 'Google Drive folder',
			cost: 'Free allowance',
			cells: [
				['part', 'Unofficial'],
				['part', 'Unofficial'],
				['no', 'Not listed'],
				['no', 'No'],
				['part', 'Extra app']
			]
		},
		{
			name: 'Syncthing',
			cost: 'Free',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['part', 'Fiddly'],
				['yes', 'Fork app']
			]
		},
		{
			name: 'LiveSync plugin',
			cost: 'Free, you host',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['part', 'Needs setup'],
				['part', 'Needs setup']
			]
		},
		{
			name: 'Remotely Save',
			cost: 'Free, some paid',
			cells: [
				['part', 'No updates'],
				['part', 'No updates'],
				['part', 'No updates'],
				['part', 'No updates'],
				['part', 'No updates']
			]
		},
		{
			name: 'Git plugin',
			cost: 'Free',
			cells: [
				['yes', 'Yes'],
				['yes', 'Yes'],
				['yes', 'Yes'],
				['part', 'Unstable'],
				['part', 'Unstable']
			]
		}
	];

	const options = [
		'Obsidian Sync',
		'iCloud Drive',
		'Syncthing',
		'LiveSync',
		'Remotely Save',
		'Git plugin'
	];
	const rows = [
		[
			'What you pay',
			'From $4 a month, billed yearly',
			'Free up to your iCloud allowance',
			'Free, apart from a small charge in one iPhone app',
			'Free plugin, plus whatever your server or storage costs',
			'Free for many services, with some behind a paid tier',
			'Free plugin, though a Git host may charge'
		],
		[
			'Where the notes travel',
			'Through Obsidian’s servers, encrypted end to end by default',
			'Through Apple',
			'Between your own devices, encrypted',
			'Your database, your storage bucket, or device to device',
			'Your cloud storage, encrypted if you set a password',
			'A Git host such as GitHub, or your own'
		],
		[
			'When it syncs',
			'While Obsidian is open',
			'Handled by Apple, outside Obsidian',
			'When two devices are on at once',
			'Continuously with a database, periodically with a bucket',
			'When you press the button, or on a timer while Obsidian is open',
			'When you commit and sync, or on a timer'
		],
		[
			'Old versions',
			'1 month, or 12 on the Plus plan',
			'None, according to a user’s guide',
			'Off until you turn it on',
			'A revision history for merging, not a backup',
			'Whatever your cloud keeps',
			'Every commit'
		],
		[
			'Latest release',
			'Updated with Obsidian',
			'Updated with your device',
			'Android fork, December 2026',
			'December 2026',
			'October 2024',
			'December 2026'
		]
	];

	/** Versions per month, January 2025 to December 2026, from our daily records. */
	const releases = [
		{
			name: 'Git',
			note: 'Latest December 2026',
			color: 'bg-emerald-700 dark:bg-emerald-400',
			months: [1, 0, 2, 1, 0, 1, 0, 1, 1, 0, 1, 0, 2, 2, 1, 2, 1, 2, 1, 1, 1, 3, 2, 1]
		},
		{
			name: 'Self-hosted LiveSync',
			note: 'Latest December 2026',
			color: 'bg-orange-700 dark:bg-orange-400',
			months: [2, 9, 2, 5, 1, 3, 7, 7, 8, 3, 8, 5, 5, 6, 7, 4, 10, 11, 7, 18, 8, 10, 9, 5]
		},
		{
			name: 'Remotely Save',
			note: 'Latest October 2024',
			color: 'bg-zinc-500',
			months: Array(24).fill(0) as number[]
		}
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Sync your notes across devices', 'https://obsidian.md/help/sync-notes'],
				['Sync prices', 'https://obsidian.md/sync'],
				['Discounts', 'https://obsidian.md/pricing'],
				['Plans and storage limits', 'https://obsidian.md/help/sync/plans'],
				['Sync questions', 'https://obsidian.md/help/sync/faq'],
				['Set up Obsidian Sync', 'https://obsidian.md/help/sync/setup'],
				['Version history', 'https://obsidian.md/help/sync/version-history'],
				['Switch to Obsidian Sync', 'https://obsidian.md/help/sync/switch'],
				['Sync security', 'https://obsidian.md/help/sync/security'],
				['Back up your Obsidian files', 'https://obsidian.md/help/backup'],
				['File recovery', 'https://obsidian.md/help/plugins/file-recovery']
			]
		},
		{
			name: 'The tools themselves',
			links: [
				['Git plugin README', 'https://github.com/Vinzent03/obsidian-git'],
				['Self-hosted LiveSync README', 'https://github.com/vrtmrz/obsidian-livesync'],
				['Remotely Save README', 'https://github.com/remotely-save/remotely-save'],
				[
					'Remotely Save: offer to help maintain it, October 2026',
					'https://github.com/remotely-save/remotely-save/issues/1200'
				],
				[
					'Remotely Save: request to fork it, December 2026',
					'https://github.com/remotely-save/remotely-save/issues/1213'
				],
				['Sync Engine plugin page', 'https://community.obsidian.md/plugins/sync-engine'],

				['Syncthing: old versions', 'https://docs.syncthing.net/users/versioning.html'],
				['Syncthing: ignoring files', 'https://docs.syncthing.net/users/ignoring.html'],
				['Syncthing: relays', 'https://docs.syncthing.net/users/relaying.html'],
				['heise on Syncthing-Fork', 'https://heise.de/-11107337'],
				[
					'LiveSync setup',
					'https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/quick_setup.md'
				],
				[
					'Git plugin installation',
					'https://github.com/Vinzent03/obsidian-git/blob/master/docs/Installation.md'
				],
				[
					'Git plugin: getting started',
					'https://github.com/Vinzent03/obsidian-git/blob/master/docs/Getting%20Started.md'
				],
				[
					'Remotely Save settings text',
					'https://github.com/remotely-save/remotely-save/blob/master/src/langs/en.json'
				],
				[
					'Syncthing-Fork for Android',
					'https://f-droid.org/packages/com.github.catfriend1.syncthingfork/'
				],
				['Synctrain for iPhone', 'https://apps.apple.com/nl/app/synctrain/id6553985316'],
				['Möbius Sync for iPhone', 'https://apps.apple.com/app/id1539203216'],
				['GitSync', 'https://github.com/ViscousPot/GitSync'],
				['Google Drive Sync README', 'https://github.com/RichardX366/Obsidian-Google-Drive'],
				['OneDrive Sync README', 'https://github.com/JeffSteinbok/obsidian-onedrive'],
				['Fast Note Sync README', 'https://github.com/haierkeys/obsidian-fast-note-sync']
			]
		},
		{
			name: 'People who use them',
			links: [
				['iaresee on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47202520'],
				['typicalrunt on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47197820'],
				['Cpoll on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47210163'],
				['tibbon on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47203019'],
				['hombre_fatal on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47198841'],
				['agentic_lawyer on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47207001'],
				['BSTRhino on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47759319'],
				['mk12 on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47200008'],
				['wolvoleo on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47759415'],
				['etra0 on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47199426'],
				['rockooooo on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47757791'],
				[
					'V. Da Luz: iCloud to Syncthing, November 2026',
					'https://vdaluz.com/blog/obsidian-vault-icloud-to-syncthing-ios-sandbox'
				],
				[
					'Sean Susmilch: Syncthing, July 2025',
					'https://seansusmilch.github.io/posts/obsidian-syncthing-private-sync-guide'
				],
				[
					'Salah Adawi: iCloud, updated August 2026',
					'https://www.salahadawi.com/blog/syncing-obsidian-between-apple-devices-for-free/'
				],
				[
					'Stephan Miller: a mixed setup, July 2026',
					'https://www.stephanmiller.com/obsidian-icloud-sync-windows/'
				],

				[
					'Forum: years on Syncthing',
					'https://forum.obsidian.md/t/meta-post-syncing-between-devices/20983/59'
				],
				[
					'Forum: Syncthing with a home server, August 2026',
					'https://forum.obsidian.md/t/nextcloud-and-obsidian-on-mobile/69613/11'
				],
				[
					'Forum: Möbius Sync on iPhone',
					'https://forum.obsidian.md/t/sync-mac-pc-and-ios-using-syncthing-mobius-sync/72022'
				],
				[
					'Forum: notes gone from a Mac, October 2026',
					'https://forum.obsidian.md/t/more-than-half-notes-disappeared-after-automatic-update-to-version-1-14-4-installer-1-8-10/119200'
				],
				[
					'Forum: Sync overwriting newer text, 2024 to 2026',
					'https://forum.obsidian.md/t/obsidian-sync-on-iphone-overwrites-newer-data-causing-data-loss/85214'
				],
				[
					'Forum: Sync restoring deleted files, 2024 to 2026',
					'https://forum.obsidian.md/t/obsidian-sync-repeatedly-restoring-deleted-files/81711'
				],
				[
					'Forum: duplicates after Sync, November 2026',
					'https://forum.obsidian.md/t/recovered-from-major-sync-mishap-but-what-went-wrong/122392'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Git releases and downloads', '/plugins/obsidian-git'],
				['LiveSync releases and downloads', '/plugins/obsidian-livesync'],
				['Remotely Save releases and downloads', '/plugins/remotely-save']
			]
		}
	];
</script>

<GuideLayout slug="sync" {sources}>
	<svelte:fragment slot="lead"
		>Pay for Obsidian Sync if you want it to work on every device with the least effort. If you only
		have Apple devices, try iCloud first, and if you have no iPhone, Syncthing is a free and private
		choice. To <a href="#iphone-and-pc">sync an iPhone with a Windows or Linux computer for free</a
		>, try Syncthing with the Synctrain app first. Whichever you choose, keep a separate backup.</svelte:fragment
	>

	<figure>
		<div class="scroller">
			<table class="grid-table">
				<thead>
					<tr
						><td></td>{#each devices as d}<th scope="col">{d}</th>{/each}</tr
					>
				</thead>
				<tbody>
					{#each methods as { name, cost, cells }}
						<tr>
							<th scope="row">{name}<small>{cost}</small></th>
							{#each cells as [state, text]}
								<td><span class={state}>{text}</span></td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<figcaption class="small">
			What works on which device, from <a href="https://obsidian.md/help/sync-notes"
				>Obsidian’s help</a
			> and each tool’s own pages. “Yes” means the route is supported, not that it never goes wrong, and
			we have not tested any of them ourselves.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Pay for Obsidian Sync</h2>
			<p>
				It runs on all five systems and you set it up inside Obsidian. It costs <a
					href="https://obsidian.md/sync">$4 a month billed yearly, or $5 month to month</a
				>, for one vault, 1 GB and files up to 5 MB, and the $8 to $10 plan raises those limits. Its
				weak spot is an iPhone left out of date, which people report
				<a
					href="https://forum.obsidian.md/t/obsidian-sync-on-iphone-overwrites-newer-data-causing-data-loss/85214/56"
					>can overwrite newer text</a
				>, so open Obsidian there often and let it finish syncing. Students, faculty and nonprofit
				staff
				<a href="https://obsidian.md/pricing">get 40% off</a>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Obsidian, which sells it, calls it <a href="https://obsidian.md/help/sync-notes"
					>the most straightforward method</a
				>. In one 2026 discussion, four people said they pay for it after trouble with a free route
				(<a href="https://news.ycombinator.com/item?id=47202520">iaresee</a>,
				<a href="https://news.ycombinator.com/item?id=47197820">typicalrunt</a>,
				<a href="https://news.ycombinator.com/item?id=47210163">Cpoll</a> and
				<a href="https://news.ycombinator.com/item?id=47203019">tibbon</a>). Our confidence is about
				ease, because the reports of lost text run from 2024 to late 2026. One person
				<a
					href="https://forum.obsidian.md/t/obsidian-sync-on-iphone-overwrites-newer-data-causing-data-loss/85214/59"
					>published a test in July and said in August that the loss still happened</a
				>, and others describe
				<a href="https://forum.obsidian.md/t/obsidian-sync-repeatedly-restoring-deleted-files/81711"
					>deleted files coming back</a
				>, including
				<a
					href="https://forum.obsidian.md/t/recovered-from-major-sync-mishap-but-what-went-wrong/122392"
					>thousands after a long-unused laptop reconnected</a
				>.
			</p>
		</div>
		<div>
			<h2>All Apple: try iCloud</h2>
			<p>
				A vault kept in iCloud Drive moves between Mac, iPhone and iPad at no extra cost. Obsidian’s
				help warns that <a href="https://obsidian.md/help/sync-notes"
					>iCloud on Windows may duplicate or corrupt files</a
				>, and asks you to keep the folder downloaded so that Obsidian can always read it.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				The help page lists it for iPhone, and <a
					href="https://www.salahadawi.com/blog/syncing-obsidian-between-apple-devices-for-free/"
					>Salah Adawi</a
				>
				and <a href="https://news.ycombinator.com/item?id=47759319">BSTRhino</a> recommend it. We
				are less sure because others have been burned:
				<a href="https://news.ycombinator.com/item?id=47202520">iaresee</a>,
				<a href="https://news.ycombinator.com/item?id=47203019">tibbon</a> and
				<a href="https://news.ycombinator.com/item?id=47207001">agentic_lawyer</a>
				describe scattered files or lost edits, and
				<a href="https://vdaluz.com/blog/obsidian-vault-icloud-to-syncthing-ios-sandbox"
					>V. Da Luz</a
				>
				got duplicate notes when a script and two devices wrote to the same files.
			</p>
		</div>
		<div>
			<h2>No iPhone: Syncthing</h2>
			<p>
				Syncthing copies the folder between your computers and Android phone, directly where it can
				and otherwise <a href="https://docs.syncthing.net/users/relaying.html"
					>through a relay that cannot read it</a
				>. Devices only sync while both are on, so it
				<a href="https://obsidian.md/help/sync-notes">works best with one that is always on</a>. On
				Android use
				<a href="https://f-droid.org/packages/com.github.catfriend1.syncthingfork/"
					>Syncthing-Fork</a
				>, which was updated in December 2026, because the official app was discontinued. The fork
				<a href="https://heise.de/-11107337">changed hands in late 2025 without a clear handover</a
				>, although reviewers had found nothing obviously malicious in it.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				It is one of the methods in Obsidian’s help, and <a
					href="https://forum.obsidian.md/t/meta-post-syncing-between-devices/20983/59">Delbruck</a
				>,
				<a href="https://forum.obsidian.md/t/nextcloud-and-obsidian-on-mobile/69613/11"
					>seraphinkiai</a
				>
				and
				<a href="https://seansusmilch.github.io/posts/obsidian-syncthing-private-sync-guide"
					>Sean Susmilch</a
				>
				report that it works well. On the other side,
				<a href="https://news.ycombinator.com/item?id=47198841">hombre_fatal</a> gave it up because always
				wondering about conflict files was not worth saving $4 a month.
			</p>
		</div>
	</div>

	<h2 id="iphone-and-pc">Free with an iPhone and a PC: try Syncthing first</h2>
	<p>
		Start with Syncthing, because it needs no server, and choose LiveSync if you want syncing inside
		Obsidian and can set up the other end. If opening a second app to sync sounds annoying, that is
		what the $4 a month for Obsidian Sync avoids. Obsidian’s help says that syncing an iPhone
		through other services or plugins <a href="https://obsidian.md/help/sync-notes"
			>is not officially supported, so results may vary</a
		>.
	</p>
	<p>
		<strong>Syncthing</strong> reaches an iPhone through
		<a href="https://apps.apple.com/nl/app/synctrain/id6553985316">Synctrain</a>, a free app that
		needs no server. iOS limits what it can do in the background, so expect to open it to sync.
	</p>
	<p>
		<strong><a href="/plugins/obsidian-livesync">Self-hosted LiveSync</a></strong> does everything
		inside Obsidian, encrypts if you want, and merges simple conflicts. The catch is that
		<a href="https://github.com/vrtmrz/obsidian-livesync">you usually supply the other end</a>. That
		can be a CouchDB database, which a phone can only reach over a secure HTTPS address, or a
		storage bucket such as Cloudflare R2, which may stay inside the free allowance but syncs only
		periodically or on save. The project puts a hosted database at about $2.34 a month in one US
		region, plus data. It can also sync directly between devices with no storage server, but only while both
		are online.
	</p>
	<Confidence level="Leaning this way" />
	<p class="small">
		<a href="https://news.ycombinator.com/item?id=47200008">mk12</a> says Syncthing with Synctrain
		works great, and
		<a href="https://forum.obsidian.md/t/sync-mac-pc-and-ios-using-syncthing-mobius-sync/72022"
			>a forum guide</a
		>
		covers the paid Möbius Sync app instead. For LiveSync,
		<a href="https://news.ycombinator.com/item?id=47759415">wolvoleo</a> uses it and
		<a href="https://news.ycombinator.com/item?id=47207001">agentic_lawyer</a> found it confusing to
		set up but said it works extremely well. Two others gave up:
		<a href="https://news.ycombinator.com/item?id=47199426">etra0</a> found it painful most of the
		time, and
		<a href="https://news.ycombinator.com/item?id=47757791">rockooooo</a> found Obsidian Sync, iCloud
		and LiveSync all too unreliable to trust.
	</p>

	<h2>Is Remotely Save abandoned?</h2>
	<p>
		It looks unmaintained, and at least one reported bug has fixes waiting.
		<a href="/plugins/remotely-save">Remotely Save</a> has had no release since October 20, 2024.
		Its
		<a href="https://github.com/remotely-save/remotely-save">README</a> does not say it has ended,
		but someone
		<a href="https://github.com/remotely-save/remotely-save/issues/1200"
			>offered to help maintain it</a
		>
		in October 2026 and someone else
		<a href="https://github.com/remotely-save/remotely-save/issues/1213"
			>asked permission to fork it</a
		> in December, after writing fixes for a problem where files deleted elsewhere come back on an iPhone
		that has not synced for a long time. Neither had a reply in the copies we read, from October 24 and
		December 10, 2026.
	</p>
	<p>
		If it works for you, there is no need to rush away from it, as long as you have a backup. It
		still averaged about 2,100 reported downloads a day over the last month, and
		<a href="https://www.stephanmiller.com/obsidian-icloud-sync-windows/">Stephan Miller</a>
		described using it with Dropbox to reach an Android phone, in a post updated in July 2026. We
		would not start a new setup on it, but no successor has clearly taken over either. One new
		option,
		<a href="/plugins/sync-engine">Sync Engine</a>, which
		<a href="https://community.obsidian.md/plugins/sync-engine"
			>offers WebDAV, S3, Google Drive and Dropbox</a
		>, is only a few months old.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s pages on <a href="https://obsidian.md/help/sync-notes">sync methods</a>,
		<a href="https://obsidian.md/help/sync/plans">plans</a> and
		<a href="https://obsidian.md/help/sync/faq">limits</a>, the READMEs for
		<a href="https://github.com/vrtmrz/obsidian-livesync">LiveSync</a>,
		<a href="https://github.com/remotely-save/remotely-save">Remotely Save</a> and
		<a href="https://github.com/Vinzent03/obsidian-git">Git</a>, Syncthing’s page on
		<a href="https://docs.syncthing.net/users/versioning.html">old versions</a>, the listing for
		<a href="https://apps.apple.com/app/id1539203216">Möbius Sync</a>, and
		<a href="https://www.salahadawi.com/blog/syncing-obsidian-between-apple-devices-for-free/"
			>Salah Adawi’s guide</a
		> to iCloud.
	</p>

	<h2>Syncing is not a backup</h2>
	<p>
		Sync copies your changes everywhere, and that includes your mistakes. If a note is deleted or
		mangled on one device, the others can follow, which is why Obsidian’s help says that sync
		services <a href="https://obsidian.md/help/backup">are not designed for backups</a>. Keep a copy
		that only travels one way, for example with your computer’s own backup tool or the
		<a href="/plugins/local-backup">Local Backup</a> plugin. Our guide to
		<a href="/guides/back-up-and-undo">backing up and undoing mistakes</a> has the steps.
	</p>
	<p>
		The safety nets have limits. <a href="https://obsidian.md/help/plugins/file-recovery"
			>File recovery</a
		>
		keeps snapshots for 7 days by default, only on the device that made them. Obsidian Sync’s
		<a href="https://obsidian.md/help/sync/version-history">version history</a> lasts one or twelve
		months for notes and two weeks for attachments, and Syncthing
		<a href="https://docs.syncthing.net/users/versioning.html"
			>keeps no old versions until you ask</a
		>.
	</p>
	<p>
		Also use only one sync method for each vault. Obsidian’s help warns that
		<a href="https://obsidian.md/help/sync/faq"
			>running another service next to Obsidian Sync can duplicate or corrupt files</a
		>, and that “online-only” files in OneDrive or Dropbox can look deleted to it.
	</p>

	<h2>Two of these plugins are busy, and one has stopped</h2>
	<div
		class="chart"
		role="img"
		aria-label="Releases per month from January 2025 to December 2026. Git had between none and three a month, Self-hosted LiveSync between one and eighteen, and Remotely Save none at all."
	>
		{#each releases as { name, note, color, months }}
			<div class="chart-row">
				<div class="chart-name"><b>{name}</b><span>{note}</span></div>
				<div class="bars">
					{#if months.some(Boolean)}
						{#each months as n}
							<i class={color} style="height: {(n / 18) * 100}%" />
						{/each}
					{:else}
						<span class="none">No releases in these two years</span>
					{/if}
				</div>
			</div>
		{/each}
		<div class="years">
			<span>January 2025</span><span>January 2026</span><span>December 2026</span>
		</div>
	</div>
	<p class="small mt-3">
		Versions per month from our daily records, on one scale, where the tallest bar is 18. More
		releases do not mean better software, and LiveSync users will see frequent updates.
	</p>

	<h2>What people did</h2>
	<ul>
		<li>
			V. Da Luz <a href="https://vdaluz.com/blog/obsidian-vault-icloud-to-syncthing-ios-sandbox"
				>left iCloud for Syncthing</a
			> in November 2026, and got the iPhone working by making the vault in Obsidian first and then pointing
			the Möbius Sync app at that folder.
		</li>
		<li>
			A forum member woke to <a
				href="https://forum.obsidian.md/t/more-than-half-notes-disappeared-after-automatic-update-to-version-1-14-4-installer-1-8-10/119200"
				>more than half their notes missing from a Mac</a
			> and restored them from an iPhone that they only synced by hand through Syncthing. Staff asked
			whether iCloud had removed the local files, but this vault was in an ordinary folder and the cause
			was never found.
		</li>
		<li>
			Cpoll <a href="https://news.ycombinator.com/item?id=47210163">used the Git plugin</a> until it would
			not work on their phone, and then paid for Obsidian Sync.
		</li>
		<li>
			typicalrunt <a href="https://news.ycombinator.com/item?id=47197820"
				>went through Syncthing, Dropbox and iCloud</a
			> before paying for Sync.
		</li>
	</ul>

	<h2>How to try each one</h2>
	<p>
		Copy the whole vault somewhere safe before you start, and take it out of any other sync. If it
		sits in iCloud, OneDrive or Dropbox, or in the Desktop or Documents folder of a computer that
		syncs those, <a href="https://obsidian.md/help/sync/switch"
			>move it to an ordinary folder first</a
		>, unless iCloud is the method you are choosing. Begin with all your notes on one device, and
		nothing you need in the vault on the others.
	</p>
	<div class="three">
		<div>
			<h3>Obsidian Sync</h3>
			<p>
				Buy a plan, turn on the Sync core plugin in Settings, log in and create a remote vault, as
				in the <a href="https://obsidian.md/help/sync/setup">setup guide</a>. Save the encryption
				password somewhere safe, because Obsidian
				<a href="https://obsidian.md/help/sync/security">cannot recover your notes without it</a>.
				On each other device, create a new local vault from the remote one. Then leave Obsidian open
				to finish, because
				<a href="https://obsidian.md/help/sync/faq">nothing syncs while it is closed</a>.
			</p>
		</div>
		<div>
			<h3>iCloud</h3>
			<p>
				On the iPhone, create a new vault and switch on “Store in iCloud”. On the Mac, copy your
				notes into that vault’s folder, inside the Obsidian folder in iCloud Drive. Right-click the
				Obsidian folder and choose “Keep Downloaded”, or on macOS 14 and earlier turn off Optimize
				Mac Storage. Then use “Open folder as vault” on the vault’s own folder. These steps follow
				<a href="https://obsidian.md/help/sync-notes">Obsidian’s help</a>.
			</p>
		</div>
		<div>
			<h3>Syncthing</h3>
			<p>
				Install Syncthing on each computer, Syncthing-Fork on Android and Synctrain on an iPhone,
				and share the vault folder between them. On the iPhone, first create an empty vault in
				Obsidian with “Store in iCloud” switched off, then choose that vault’s folder when you add
				the shared folder in Synctrain. Neither of the next two settings is shared, so on every
				device
				<a href="https://docs.syncthing.net/users/versioning.html">turn on file versioning</a> and
				<a href="https://docs.syncthing.net/users/ignoring.html">ignore</a>
				<code>.obsidian/workspace*</code>. Keep Obsidian closed everywhere until the first sync
				finishes. Another iPhone app,
				<a href="https://apps.apple.com/app/id1539203216">Möbius Sync</a>, charges $4.99 once for
				reaching Obsidian’s folder.
			</p>
		</div>
		<div>
			<h3>LiveSync</h3>
			<p>Give your AI assistant a request like this one:</p>
			<pre
				class="wrap">Help me set up the Self-hosted LiveSync plugin for Obsidian. First have me back up the vault and take it out of any other sync. My devices are [list them]. Follow https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/quick_setup.md, and help me choose between CouchDB, object storage and peer-to-peer. Start every other device with an empty vault, and stop to explain before any step that overwrites or fetches. Never ask me to paste a password or setup link into this chat.</pre>
			<p>
				Each new device starts with automatic syncing off, so
				<a href="https://github.com/vrtmrz/obsidian-livesync/blob/main/docs/quick_setup.md"
					>choose a sync mode on it</a
				> and check that a test note arrives both ways.
			</p>
		</div>
		<div>
			<h3>Git</h3>
			<p>
				Git suits people who want every old version and mostly work on computers. Install Git
				itself, make an empty private repository and sign in. Follow the
				<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Installation.md"
					>installation steps</a
				>
				for the <a href="/plugins/obsidian-git">Git</a> plugin, then its
				<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Getting%20Started.md"
					>getting started page</a
				>
				to connect your vault and copy it to other computers. Its README calls the
				<a href="https://github.com/Vinzent03/obsidian-git">mobile version very unstable</a> and
				suggests other services, one being the
				<a href="https://github.com/ViscousPot/GitSync">GitSync</a> app.
			</p>
		</div>
		<div>
			<h3>Remotely Save</h3>
			<p>
				If you already use it without a password, don’t add one casually. The plugin’s
				<a href="https://github.com/remotely-save/remotely-save/blob/master/src/langs/en.json"
					>own settings text</a
				> says that you must then delete every file from the remote folder and sync again. Make a full
				backup before trying, and use the same password on every device.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>A OneDrive or Google Drive folder</strong> can work between desktop computers if you
			set the vault to stay on the device, although Obsidian’s help says Google Drive is not
			officially supported. On an iPhone it
			<a href="https://obsidian.md/help/sync-notes"
				>does not officially support OneDrive, Google Drive or Dropbox</a
			>, and it points Android users to extra apps or plugins.
		</li>
		<li>
			<strong>Plugins for one cloud.</strong>
			<a href="/plugins/google-drive-sync">Google Drive Sync</a>
			<a href="https://github.com/RichardX366/Obsidian-Google-Drive">works on iOS</a> but sends
			sign-in requests through its developer’s server, and
			<a href="/plugins/onedrive-sync">OneDrive Sync</a>, new in 2026, is by someone who
			<a href="https://github.com/JeffSteinbok/obsidian-onedrive">works on the OneDrive team</a>
			but says it is not a Microsoft product.
		</li>
		<li>
			<strong><a href="/plugins/fast-note-sync">Fast Note Sync</a></strong> syncs in real time
			through <a href="https://github.com/haierkeys/obsidian-fast-note-sync">a server you run</a>.
			It joined Obsidian’s plugin list in May 2026 and last had a release in July, and end-to-end
			encryption was still on its roadmap when we looked.
		</li>
		<li>
			<strong>If other people need to edit the same notes,</strong> that is a different choice,
			covered in <a href="/guides/working-together">how to work together in Obsidian</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		A new Remotely Save release, or a successor with a longer record, would bring back an easy free
		route to the iPhone through storage you already have. We would be more confident in LiveSync if
		we found more long-term accounts from people who are not running servers for fun, and in
		Obsidian Sync if its iPhone overwriting problem were fixed.
	</p>
</GuideLayout>

<style lang="postcss">
	.scroller {
		overflow-x: auto;
		padding: clamp(10px, 2.5vw, 28px);
		border-radius: 14px;
		background: hsl(var(--muted));
	}
	.grid-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 4px;
		table-layout: fixed;
		font-size: 14px;
	}
	.grid-table thead td {
		width: 24%;
	}
	.grid-table th {
		text-align: left;
		font-weight: 600;
		vertical-align: middle;
	}
	.grid-table small {
		margin: 0;
		color: hsl(var(--muted-foreground));
		font-weight: 400;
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
	.chart {
		margin-top: 18px;
	}
	.chart-row {
		display: flex;
		align-items: flex-end;
		gap: 14px;
		padding-top: 12px;
		border-bottom: 1px solid hsl(var(--border));
	}
	.chart-name {
		flex: 0 0 150px;
		padding-bottom: 6px;
		font-size: 15px;
		line-height: 1.3;
	}
	.chart-name b {
		display: block;
		font-weight: 600;
	}
	.chart-name span {
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.bars {
		display: flex;
		flex: 1;
		align-items: flex-end;
		gap: 3px;
		height: 72px;
	}
	.none {
		padding-bottom: 6px;
		color: hsl(var(--muted-foreground));
		font-size: 14px;
	}
	.bars i {
		display: block;
		flex: 1;
	}
	.years {
		display: flex;
		justify-content: space-between;
		margin-left: 164px;
		padding-top: 6px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	@media (max-width: 600px) {
		.grid-table {
			border-spacing: 2px;
			font-size: 11px;
		}
		.grid-table span {
			padding: 7px 0;
			font-size: 9.5px;
			letter-spacing: -0.02em;
		}
		.grid-table small {
			font-size: 11px;
		}
		.chart-name {
			flex-basis: 96px;
		}
		.years {
			margin-left: 110px;
		}
	}
</style>
