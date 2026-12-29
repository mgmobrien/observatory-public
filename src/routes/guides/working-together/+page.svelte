<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Obsidian Sync', 'Relay', 'Peerdraft', 'Git and GitHub'];
	const rows = [
		[
			'What you share',
			'A whole vault',
			'Folders you choose',
			'Notes or folders you choose',
			'A whole vault or a separate folder'
		],
		[
			'Typing in one note together',
			'No, changes appear after a sync and are merged',
			'Yes, with live cursors',
			'Yes, with live cursors',
			'No, changes appear after each person syncs'
		],
		[
			'Different access for different people',
			'No, everyone can see and edit everything',
			'Yes, you choose who sees each folder and who can only read it, from $6 a month each',
			'You share each folder separately, but we found no read-only option',
			'Yes, for each repository in an organization, including a free one'
		],
		['Working offline', 'Yes', 'Yes', 'Yes, for lasting shares', 'Yes'],
		[
			'People without Obsidian',
			'Can’t join',
			'Can’t join',
			'Can edit in a web browser, without an account',
			'Can read and edit on GitHub, with an account'
		],
		[
			'Who pays',
			'Everyone, from $4 a month each',
			'Free for up to 3 people, $5 a month in total for up to 6, then from $6 a month each',
			'Only the person sharing, free for 10 notes and then from $5 a month',
			'Free, including private vaults'
		],
		[
			'Can you keep notes private from the company?',
			'Yes, with end-to-end encryption',
			'Yes, by running the server on your own private network, on any plan',
			'Yes in temporary sessions, but not in lasting shares',
			'Not on GitHub, but you can run your own Git server'
		],
		[
			'Most people who can share',
			'20',
			'3 free, 6 for $5 a month, and no limit from $6 a month each',
			'No limit',
			'No limit'
		]
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Working on a shared vault', 'https://obsidian.md/help/sync/collaborate'],
				['Syncing for teams', 'https://obsidian.md/help/teams/sync'],
				['Other ways to sync', 'https://obsidian.md/help/sync-notes'],
				['Prices', 'https://obsidian.md/pricing'],
				['Roadmap', 'https://obsidian.md/roadmap/'],
				['Survey of 2026, with its plan for 2027', 'https://obsidian.md/2026/']
			]
		},
		{
			name: 'Relay',
			links: [
				['Plans', 'https://relay.md/'],
				['Plugin page', 'https://community.obsidian.md/plugins/system3-relay'],
				['What Relay can see', 'https://docs.relay.md/how-relay-works/what-relay-can-see/'],
				['Hosting it yourself', 'https://docs.relay.md/guides/choose-how-to-host-relay/'],
				['Relay Server', 'https://github.com/No-Instructions/relay-server'],
				['Relay MCP, for AI assistants', 'https://docs.relay.md/mcp/'],
				['Private folders and Readers', 'https://docs.relay.md/guides/private-shared-folders/'],
				[
					'Relay’s folder settings, in its code',
					'https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRemoteFolder.svelte'
				]
			]
		},
		{
			name: 'Other plugins',
			links: [
				['Peerdraft plans', 'https://www.peerdraft.app/'],
				['Peerdraft plugin page', 'https://community.obsidian.md/plugins/peerdraft'],
				['Nectenda plugin page', 'https://community.obsidian.md/plugins/nectenda']
			]
		},
		{
			name: 'People who use them',
			links: [
				[
					'Joe Rice-Jones on Relay, March 2026',
					'https://www.xda-developers.com/obsidian-can-be-a-co-working-platform/'
				],
				['Komine Tomoyuki on Relay, June 2026', 'https://note.com/csfive/n/nfc1132a7e01d?hl=en'],
				[
					'Dan Holloran on Obsidian Sync, November 2026',
					'https://danholloran.me/posts/sharing-an-obsidian-vault-with-obsidian-sync-what-actually-works'
				],
				[
					'Stowe Boyd on Peerdraft, January 2024',
					'https://medium.com/workings/first-look-peerdraft-real-time-shared-editing-in-obsidian-3fc0b79558e7'
				],
				[
					'Nicole van der Hoeven on several, January 2024',
					'https://notes.nicolevanderhoeven.com/obsidian-playbook/Using+Obsidian/05+Saving+syncing+and+sharing+your+notes/Collaborating+with+others+on+notes'
				],

				[
					'Fleece on Obsidian for teams, 2026',
					'https://fleeceai.company/blog/obsidian-for-teams-2026'
				],
				[
					'Discussion of documents kept in Git, November 2022',
					'https://news.ycombinator.com/item?id=33710868'
				],
				[
					'One folder in a personal and a work vault with Relay, January 2026',
					'https://news.ycombinator.com/item?id=46636338'
				],
				[
					'Forum: sharing a vault with Git, October 2023',
					'https://forum.obsidian.md/t/team-colaboration/69608'
				],
				[
					'Forum: Peerdraft, September 2024',
					'https://forum.obsidian.md/t/obsidian-sync-live-team-collaborative-editing/6058/34'
				]
			]
		},
		{
			name: 'Git and GitHub',
			links: [
				['Git plugin page', 'https://community.obsidian.md/plugins/obsidian-git'],
				[
					'GitHub plans',
					'https://docs.github.com/en/get-started/learning-about-github/githubs-plans'
				],
				[
					'GitHub’s read-only role',
					'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization'
				],
				[
					'How conflicts happen',
					'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/about-merge-conflicts'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Relay releases and downloads', '/plugins/system3-relay'],
				['Peerdraft releases and downloads', '/plugins/peerdraft'],
				['Nectenda releases and downloads', '/plugins/nectenda']
			]
		}
	];
</script>

<GuideLayout slug="working-together" {sources}>
	<svelte:fragment slot="lead"
		>To share a whole vault with people you trust, use Obsidian Sync. To type in the same note at
		the same time, use Relay if everyone has Obsidian, or Peerdraft if some people don’t. Relay’s
		paid plans also let you choose who sees each folder and who can only read it. If your group
		already works in GitHub, keep the vault there.</svelte:fragment
	>

	<figure>
		<div class="picture">
			<div class="panel">
				<p class="heading">Sharing a vault with Obsidian Sync</p>
				<div class="vaults">
					<div class="vault all">
						<b>Ana</b><span>Trip plans</span><span>Budget</span><span>Recipes</span>
					</div>
					<div class="vault all">
						<b>Ben</b><span>Trip plans</span><span>Budget</span><span>Recipes</span>
					</div>
				</div>
				<p>Both have every note, and see each other’s changes after the next sync.</p>
			</div>
			<div class="panel">
				<p class="heading">Sharing a folder with a live plugin</p>
				<div class="vaults">
					<div class="vault">
						<b>Ana</b><span class="on">Trip plans</span><span>Ana’s diary</span><span>Work</span>
					</div>
					<div class="vault">
						<b>Ben</b><span class="on">Trip plans</span><span>Recipes</span><span>Reading list</span
						>
					</div>
				</div>
				<div class="typing">
					Book the ferry for Friday<i class="ana"><em>Ana</em></i> and ask about bikes<i class="ben"
						><em>Ben</em></i
					>
				</div>
				<p>Only one folder is shared, and both can type in the same note.</p>
			</div>
		</div>
		<figcaption class="small">
			The difference between sharing a whole vault and sharing one folder.
		</figcaption>
	</figure>

	<div class="three four picks">
		<div>
			<h2>Obsidian Sync, for a whole vault</h2>
			<p>
				This is Obsidian’s own paid service. <a href="https://obsidian.md/help/sync/collaborate"
					>Up to 20 people</a
				> can share a vault, and by default it is end-to-end encrypted, which means Obsidian can’t read
				your notes. Everyone can edit everything, and everyone needs a subscription.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Obsidian <a href="https://obsidian.md/help/teams/sync">offers it for small teams</a>.
				<a
					href="https://danholloran.me/posts/sharing-an-obsidian-vault-with-obsidian-sync-what-actually-works"
					>Holloran</a
				>, a developer who reviewed how it works, says it suits small teams who mostly write in
				separate notes, and
				<a href="https://fleeceai.company/blog/obsidian-for-teams-2026">Fleece</a>, which sells a
				rival tool, has seen shared vaults hold up. We are less sure because
				<a
					href="https://notes.nicolevanderhoeven.com/obsidian-playbook/Using+Obsidian/05+Saving+syncing+and+sharing+your+notes/Collaborating+with+others+on+notes"
					>van der Hoeven</a
				> found in 2024 that its delay could lose changes when two people edited the same note.
			</p>
		</div>
		<div>
			<h2>Relay, when everyone uses Obsidian</h2>
			<p>
				Each person keeps their own vault and shares the folders they choose. You see each other’s
				cursors as you type, and edits made offline <a
					href="https://community.obsidian.md/plugins/system3-relay">merge when you reconnect</a
				>. AI agents can work in the same notes, and if you run the server on your own private
				network, your notes
				<a href="https://docs.relay.md/how-relay-works/what-relay-can-see/">never reach Relay</a>.
				It is <a href="https://relay.md/">free for up to three people</a>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://note.com/csfive/n/nfc1132a7e01d?hl=en">Komine</a>
				wrote this year that they and a friend, who are writing a book together, were impressed by it,
				and
				<a href="https://www.xda-developers.com/obsidian-can-be-a-co-working-platform/"
					>Rice-Jones</a
				>
				set it up and planned to keep it. It is also the most downloaded of the live plugins on this page.
			</p>
		</div>
		<div>
			<h2>Peerdraft, when some people don’t</h2>
			<p>
				You send a link, and the other person can <a href="https://www.peerdraft.app/"
					>edit in a web browser</a
				>
				without an account. Only the person sharing pays, and for a quick session its servers
				<a href="https://community.obsidian.md/plugins/peerdraft">can’t see your notes</a>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a
					href="https://medium.com/workings/first-look-peerdraft-real-time-shared-editing-in-obsidian-3fc0b79558e7"
					>Boyd</a
				>
				edited a note from a browser with it, and
				<a
					href="https://notes.nicolevanderhoeven.com/obsidian-playbook/Using+Obsidian/05+Saving+syncing+and+sharing+your+notes/Collaborating+with+others+on+notes"
					>van der Hoeven</a
				>
				and
				<a href="https://forum.obsidian.md/t/obsidian-sync-live-team-collaborative-editing/6058/34"
					>a forum member</a
				>
				praised it too, though that member had asked its developer for some of the features. Those accounts
				are from 2024. We found no detailed account from someone using it this year.
			</p>
		</div>
		<div>
			<h2>Git and GitHub, for people who write code</h2>
			<p>
				The vault becomes a GitHub project, and the <a href="/plugins/obsidian-git">Git</a> plugin
				<a href="https://community.obsidian.md/plugins/obsidian-git"
					>saves and shares changes on a schedule</a
				>. You get a full history of who changed what, and people can propose changes on GitHub for
				someone else to review first. It is
				<a href="https://docs.github.com/en/get-started/learning-about-github/githubs-plans"
					>free with any number of people</a
				>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href="https://fleeceai.company/blog/obsidian-for-teams-2026">Fleece</a> says engineering
				teams tend to choose this, and
				<a
					href="https://notes.nicolevanderhoeven.com/obsidian-playbook/Using+Obsidian/05+Saving+syncing+and+sharing+your+notes/Collaborating+with+others+on+notes"
					>van der Hoeven</a
				>
				finds it useful for people who already know GitHub but daunting for everyone else. The technical
				head of <a href="https://news.ycombinator.com/item?id=33710868">a team of eight</a> said in
				2022 that everyone liked keeping documents this way, though without Obsidian. The catch is
				<a
					href="https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/about-merge-conflicts"
					>sorting out edits to the same line</a
				>, which <a href="https://forum.obsidian.md/t/team-colaboration/69608">one student</a>
				sharing with friends hit constantly. The plugin’s developer also warns that it is
				<a href="https://community.obsidian.md/plugins/obsidian-git">highly unstable on phones</a>.
			</p>
		</div>
	</div>

	<h2>Four questions that settle it</h2>
	<ul>
		<li>
			<strong>Will two of you be in the same note at once?</strong> If so, choose a live plugin. If you
			mostly work on different notes, Sync’s short delay matters much less.
		</li>
		<li>
			<strong>Do you want to share everything, or one folder?</strong> Sync shares a whole vault, so
			you would need a separate one for shared work. The live plugins put a shared folder inside the
			vault you already use. That is useful even alone, because one folder can be in both your
			personal vault and the one on your work laptop.
			<a href="https://news.ycombinator.com/item?id=46636338">One Relay user</a> says this solved a long-standing
			problem for them.
		</li>
		<li>
			<strong>Should everyone see the same notes?</strong> With Relay you can
			<a href="https://docs.relay.md/guides/private-shared-folders/">make a folder private</a> and choose
			who gets it, so each client, class or project has its own. Peerdraft also shares folders separately,
			but we found no way to manage who has access. With Sync you would need a shared vault for each group,
			and with GitHub a repository for each.
		</li>
		<li>
			<strong>Should some people read but not edit?</strong> In a private Relay folder you can make
			someone
			<a href="https://docs.relay.md/guides/private-shared-folders/">a Reader</a>, who sees changes
			as they happen but can’t make any. Sync
			<a href="https://obsidian.md/help/sync/collaborate">gives everyone the same permissions</a>.
			GitHub has
			<a
				href="https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization"
				>a read-only role</a
			> for repositories that belong to an organization, which can be a free one.
		</li>
	</ul>
	<p>
		You can share folders on any Relay plan, but private folders and Readers need the <a
			href="https://relay.md/">Starter plan</a
		>, from $6 a month each, or a higher one. Until you make a folder private,
		<a
			href="https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRemoteFolder.svelte"
			>everyone on your Relay Server can open it</a
		>, so do that before you invite people. Our guide to
		<a href="/guides/team-vault">a shared team vault</a> has more on who can read what.
	</p>

	<h2>Should you wait for Obsidian’s own?</h2>
	<p>
		Not if you need it now. Obsidian says that it
		<a href="https://obsidian.md/2026/">plans to bring collaboration in 2027</a>. Its
		<a href="https://obsidian.md/roadmap/">roadmap</a> says only that you will be able to share notes and
		edit them together, without a month, a price or who can see what. Your notes stay ordinary files with
		every option here, so you can switch later.
	</p>
	<p>
		In the same survey, few people work on notes with others today, but about half do or would like to, most
		often with family or a partner.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s pages on <a href="https://obsidian.md/help/sync/collaborate">shared vaults</a>
		and <a href="https://obsidian.md/pricing">prices</a>, Relay’s
		<a href="https://relay.md/">plans</a> and
		<a href="https://docs.relay.md/how-relay-works/what-relay-can-see/">what it can see</a> and
		<a href="https://docs.relay.md/guides/private-shared-folders/">private folders</a>, and
		Peerdraft’s <a href="https://www.peerdraft.app/">plans</a> and
		<a href="https://community.obsidian.md/plugins/peerdraft">plugin page</a>. The GitHub column is
		from its pages on
		<a href="https://docs.github.com/en/get-started/learning-about-github/githubs-plans">plans</a>
		and
		<a
			href="https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization"
			>roles</a
		>, and the <a href="https://community.obsidian.md/plugins/obsidian-git">Git plugin page</a>.
		Prices are in US dollars, and the lowest ones for Sync and Peerdraft are for paying yearly.
	</p>

	<h2>Two ways to keep your notes private</h2>
	<p>
		There are two good ways to keep notes private from the company that runs a service. One is
		end-to-end encryption, which Obsidian Sync uses, where the company’s server stores notes it
		can’t read. The other is to run the server yourself, which Relay lets you do
		<a href="https://docs.relay.md/guides/choose-how-to-host-relay/"
			>at no extra charge on any plan</a
		>. Keep that server on your own private network and Relay
		<a href="https://docs.relay.md/how-relay-works/what-relay-can-see/">can’t see your notes</a>,
		because they never reach it. Relay handles logins and permissions, so it sees details such as
		who is a member and what your shared folders are called, but not what is in them.
	</p>
	<p>
		For syncing your own devices, encryption is a simple answer. In a team, everyone has to be
		<a href="https://obsidian.md/help/sync/collaborate">given the encryption password</a>, which you
		don’t need when the server is yours. Running your own server suits teams that work with AI
		agents, because the server can do more than store the notes. You can set it up to
		<a href="https://docs.relay.md/how-relay-works/what-relay-can-see/"
			>tell your other tools when a note changes</a
		>, for example, which gives an agent something to act on. Agents on your computer can also edit
		the notes as ordinary files, and Relay
		<a href="https://community.obsidian.md/plugins/system3-relay">passes their changes on</a> to everyone
		else.
	</p>
	<p>
		Neither way is perfect. A company you rent a server from could read what is on it, and a
		computer of your own can be stolen. Encrypted notes are still readable on every device that
		opens them, and to anyone who gets hold of the password.
	</p>
	<p>
		If you would rather not look after a server, use Relay’s cloud, where AI assistants can open and
		edit the folders you choose <a href="https://docs.relay.md/mcp/">through Relay MCP</a>. That
		doesn’t work with your own server yet. The cloud works like most online services, with notes
		encrypted
		<a href="https://relay.md/">on the way and in storage</a>, but not end to end.
	</p>

	<h2>Only syncing your own devices?</h2>
	<p>
		That is a different job, and none of the live plugins is needed for it, unless you want the same
		folder inside two different vaults. Obsidian Sync does it for one vault, and the <a
			href="/categories/backup-sync">Backup & Sync</a
		>
		category lists the plugins that do. Don’t run two sync services on the same vault, because Obsidian
		<a href="https://obsidian.md/help/sync-notes">warns</a> that they can conflict or damage your notes.
	</p>

	<h2>How to try it safely</h2>
	<p>
		Back up your vault, then share a test folder or a new vault with one other person. Spend ten
		minutes typing in the same note, close Obsidian on one computer and make changes on both, and
		check that nothing is missing when you reconnect. Do that before you move anything important.
	</p>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you need live editing with end-to-end encryption,</strong>
			<a href="/plugins/nectenda">Nectenda</a> says it
			<a href="https://community.obsidian.md/plugins/nectenda">encrypts notes on your device</a>,
			and is free for three people. It only appeared in September 2026, and we found nobody outside
			the company writing about using it.
		</li>
		<li>
			<strong>If you already share a Dropbox folder,</strong> a vault can live there.
			<a
				href="https://notes.nicolevanderhoeven.com/obsidian-playbook/Using+Obsidian/05+Saving+syncing+and+sharing+your+notes/Collaborating+with+others+on+notes"
				>Van der Hoeven</a
			> does this with a group of players, but can’t easily see who changed what.
		</li>
		<li>
			<strong>If you only want people to read a note,</strong>
			<a href="/plugins/share-note">Share Note</a> puts it on a web page.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Once Obsidian’s own collaboration arrives, many people may need no plugin. More recent accounts from people using Peerdraft or Nectenda could also change
		the order here.
	</p>
	<p class="small">
		Reported downloads over the last 30 days were about 7,800 for <a href="/plugins/system3-relay"
			>Relay</a
		>, 3,200 for <a href="/plugins/nectenda">Nectenda</a> and 400 for
		<a href="/plugins/peerdraft">Peerdraft</a>. Nectenda’s had fallen to about 20 in the last week
		of that. Downloads count updates and automated requests, so they are not a number of people.
		Obsidian Sync is part of the app and has no public count.
	</p>
</GuideLayout>

<style lang="postcss">
	@media (min-width: 861px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
		}
	}
	.panel p {
		margin-top: 14px;
	}
	.vaults {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
		margin-top: 12px;
	}
	.vault {
		display: grid;
		gap: 6px;
		align-content: start;
	}
	.vault span {
		padding: 6px 10px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
	}
	.vault.all span,
	.vault .on {
		@apply border-emerald-600 bg-emerald-100 dark:bg-emerald-950;
	}
	.typing {
		margin-top: 18px;
		padding: 20px 12px 6px;
		line-height: 2.4;
		border-radius: 8px;
		background: hsl(var(--muted));
	}
	.typing i {
		position: relative;
		display: inline-block;
		width: 2px;
		height: 18px;
		margin: 0 1px;
		vertical-align: text-bottom;
	}
	.typing em {
		position: absolute;
		bottom: 100%;
		left: 0;
		padding: 0 5px;
		border-radius: 4px 4px 4px 0;
		color: white;
		font-size: 11px;
		font-style: normal;
		line-height: 16px;
	}
	.ana,
	.ana em {
		background: #047857;
	}
	.ben,
	.ben em {
		background: #b4430c;
	}
</style>
