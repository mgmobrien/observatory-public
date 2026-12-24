<script lang="ts">
	import { tick } from 'svelte';
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const tools = ['File recovery', 'Local Backup', 'Git', 'Obsidian Sync'];
	type Answer = 'Yes' | 'Partly' | 'No';
	interface Trouble {
		name: string;
		cells: [Answer, string][];
		first: string;
		next: [string, string][];
	}
	const troubles: Trouble[] = [
		{
			name: 'I wiped or deleted a note today',
			first:
				'Press undo first, and look in your trash if the note was deleted. Then open Settings, File recovery, and choose View beside Snapshots.',
			next: [['How to restore from a backup', '#restore']],
			cells: [
				[
					'Partly',
					'If you had edited the note in the past week, because older snapshots are deleted.'
				],
				['Yes', 'If a backup ran while the note was whole, and hasn’t been cleared out since.'],
				['Yes', 'If the note was in an earlier commit, which is Git’s word for a saved version.'],
				['Yes', 'From the note’s version history, or the list of deleted files.']
			]
		},
		{
			name: 'I noticed two months later',
			first:
				'Look in the oldest history you have. In Git, open the history view and find a day when the note was still right.',
			next: [['How to restore one note', '#restore']],
			cells: [
				['No', 'Its snapshots are deleted after seven days unless you change that.'],
				['Partly', 'Only if you told it to keep backups that long. It starts at three days.'],
				['Yes', 'Every commit stays until you remove it.'],
				['Partly', 'The Plus plan keeps 12 months of versions of a note, and Standard keeps one.']
			]
		},
		{
			name: 'My computer was lost or stolen',
			first:
				'Get the copy that lived somewhere else onto a new computer, open it as a vault, and check it before you sync anything to it.',
			next: [['How to open a backup safely', '#restore']],
			cells: [
				['No', 'The snapshots were on that computer.'],
				['Partly', 'Only if the backups were also copied online or to another drive.'],
				['Yes', 'If it was sending commits to an online repository.'],
				['Yes', 'Everything that had synced is still in your account.']
			]
		},
		{
			name: 'Sync emptied notes on every device',
			first:
				'Pause syncing on every device before you repair anything, so that the empty notes stop spreading.',
			next: [['How to restore the notes', '#restore']],
			cells: [
				['Partly', 'One note at a time, on a device that saw the note before.'],
				['Yes', 'From a backup made before it happened.'],
				['Yes', 'Go back to the last good commit.'],
				['Partly', 'Its version history can restore the notes one by one.']
			]
		},
		{
			name: 'An AI agent damaged 200 notes',
			first:
				'Stop the agent, pause syncing, and copy the whole vault as it is now. Then take your time over the repair. If you had no backup, File recovery may still hold the notes you edited this week.',
			next: [
				['If Git was already running', '#undo-agent'],
				['If you have a backup', '#restore'],
				['Before the next time', '#before-agent']
			],
			cells: [
				['Partly', 'One note at a time, if it had made a snapshot.'],
				[
					'Partly',
					'Copy the damaged notes out of the backup. You lose only later edits to those notes.'
				],
				[
					'Yes',
					'If it was running before the damage. It can undo one set of changes across every note.'
				],
				['Partly', 'Deleted files can be restored together, but changed notes go one by one.']
			]
		},
		{
			name: 'A teammate ruined a shared note',
			first:
				'Tell the others, so nobody edits the note while you restore it. Then copy the good version back into the same note.',
			next: [['How to be ready for this in a group', '#teammate']],
			cells: [
				['Partly', 'If your own device made a snapshot in the past week.'],
				['Partly', 'You can copy the note back from the last backup.'],
				['Yes', 'You can see exactly what changed and undo only that.'],
				['Yes', 'In a shared vault, the version history covers everyone’s changes.']
			]
		}
	];
	let picked = 4;
	// On a phone the explanation opens under the row, so keep that row where the finger is.
	async function pick(i: number, row: HTMLElement) {
		const before = row.getBoundingClientRect().top;
		picked = i;
		await tick();
		window.scrollBy({
			top: row.getBoundingClientRect().top - before,
			behavior: 'instant'
		});
	}

	const options = ['File recovery', 'Local Backup', 'Git'];
	const rows = [
		[
			'Setting it up',
			'Nothing to do. It is part of Obsidian',
			'Install a plugin and choose a folder',
			'Install Git and a plugin, and make a private repository'
		],
		[
			'Where the copies go',
			'On the same device, outside the vault',
			'Any folder on your computer',
			'In the vault, and online if you connect a repository'
		],
		[
			'What it covers',
			'Notes and canvases',
			'The whole vault, as a ZIP file',
			'The whole vault, except what you leave out'
		],
		[
			'How far back',
			'7 days, which you can change',
			'3 days and 3 a day, which you can change',
			'No limit'
		],
		[
			'Undoing many notes at once',
			'No',
			'By copying them out of the ZIP file',
			'Yes, and later work is kept'
		],
		['On a phone', 'Yes', 'No', 'Its developer calls it highly unstable']
	];

	const gitDocs = 'https://github.com/Vinzent03/obsidian-git/blob/master';
	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Back up your files', 'https://obsidian.md/help/backup'],
				['File recovery', 'https://obsidian.md/help/plugins/file-recovery'],
				['Sync version history', 'https://obsidian.md/help/sync/version-history'],
				['Sharing a vault', 'https://obsidian.md/help/sync/collaborate']
			]
		},
		{
			name: 'Git',
			links: [
				['Git plugin README', 'https://github.com/Vinzent03/obsidian-git'],
				['Installing it', `${gitDocs}/docs/Installation.md`],
				['Getting started', `${gitDocs}/docs/Getting%20Started.md`],
				['Signing in', `${gitDocs}/docs/Authentication.md`],
				['Tips, with Obsidian Sync', `${gitDocs}/docs/Tips-and-Tricks.md`],
				['Its commands', `${gitDocs}/src/commands.ts`],
				['Git’s revert command', 'https://git-scm.com/docs/git-revert']
			]
		},
		{
			name: 'Other plugins',
			links: [
				['Local Backup README', 'https://github.com/velviagris/obsidian-local-backup'],
				[
					'Local Backup’s starting settings',
					'https://github.com/velviagris/obsidian-local-backup/blob/master/src/main.ts'
				],
				['Drift README', 'https://github.com/ryanbbrown/obsidian-drift'],
				['Differential ZIP Backup README', 'https://github.com/vrtmrz/diffzip'],
				['Vault Time Machine README', 'https://github.com/encomjp/obsidian-time-machine'],
				['Relay on backups', 'https://docs.relay.md/guides/backing-up-your-obsidian-vault/'],
				['Relay’s read-only access', 'https://docs.relay.md/guides/private-shared-folders/']
			]
		},
		{
			name: 'What happened to people',
			links: [
				[
					'A professor’s notes deleted, November 2026',
					'https://www.dexerto.com/entertainment/professor-returns-from-lunch-to-find-ai-deleted-years-worth-of-lecture-notes-3425652/'
				],
				[
					'Advice to use Git with an agent, January 2026',
					'https://news.ycombinator.com/item?id=46736257'
				],
				['Git set up in 30 minutes, July 2024', 'https://news.ycombinator.com/item?id=41093369'],
				[
					'Backup for beginners, February 2021',
					'https://forum.obsidian.md/t/backup-obsidian-for-beginners/12267'
				],
				[
					'A phone overwrote a repository, May 2023',
					'https://forum.obsidian.md/t/git-backup-restore-overwrite-help/59517'
				],
				[
					'Local Backup and a cloud service, November 2025',
					'https://forum.obsidian.md/t/sync-conflicts-with-google-drive-obsidian-sync/108275/2'
				],
				[
					'Local Backup, October 2026',
					'https://forum.obsidian.md/t/new-to-obsidian-what-features-are-best-for-journaling/118940/2'
				],
				[
					'Local Backup and Mega, December 2024',
					'https://forum.obsidian.md/t/recommendations-for-a-backup-solution/93714/4'
				],
				[
					'File recovery brings back a note, April 2024',
					'https://forum.obsidian.md/t/i-accidentally-ctrl-a-and-backspaced-a-whole-note-is-there-any-way-i-can-undo-this-and-find-my-notes/79914/3'
				],
				[
					'An empty Time Machine backup, September 2026',
					'https://forum.obsidian.md/t/no-backup-in-time-machine/118783'
				]
			]
		}
	];
</script>

<GuideLayout slug="back-up-and-undo" {sources}>
	<svelte:fragment slot="lead"
		>Use Git if you can spare about an hour for setup, because it can undo an AI agent’s or a
		teammate’s changes across the whole vault. If Git isn’t for you, use Local Backup and keep its
		copies online. Obsidian’s own File recovery often covers a note you broke this week.</svelte:fragment
	>

	<figure>
		<p class="heading">Choose what went wrong to see what gets your notes back</p>
		<div class="board">
			<div class="grid" role="group" aria-label="What went wrong">
				<div class="row head" aria-hidden="true">
					<span></span>
					{#each tools as tool}<span>{tool}</span>{/each}
				</div>
				{#each troubles as trouble, i}
					<button
						class="row"
						aria-pressed={picked === i}
						style="order: {i * 2}"
						on:click={(event) => pick(i, event.currentTarget)}
					>
						<span class="name">{trouble.name}</span>
						{#each trouble.cells as [answer], t}
							<span class="cell {answer.toLowerCase()}"
								><span class="sr-only">{tools[t]}: </span>{answer}</span
							>
						{/each}
					</button>
				{/each}
			</div>
			<div class="detail" aria-live="polite" style="order: {picked * 2 + 1}">
				<h3>{troubles[picked].name}</h3>
				<p>{troubles[picked].first}</p>
				<dl>
					{#each troubles[picked].cells as [answer, why], t}
						<div>
							<dt>{tools[t]}: {answer.toLowerCase()}</dt>
							<dd>{why}</dd>
						</div>
					{/each}
				</dl>
				<ul class="next">
					{#each troubles[picked].next as [label, to]}<li>
							<a href={to}>{label}</a>
						</li>{/each}
				</ul>
			</div>
		</div>
		<figcaption class="small">
			From Obsidian’s pages on <a href="https://obsidian.md/help/plugins/file-recovery"
				>File recovery</a
			>
			and
			<a href="https://obsidian.md/help/sync/version-history">Sync’s version history</a>, and what
			<a href="https://github.com/velviagris/obsidian-local-backup">Local Backup</a>
			and
			<a href="https://github.com/Vinzent03/obsidian-git">Git</a> do once they are set up as below.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Git, to undo anything</h2>
			<p>
				The <a href="/plugins/obsidian-git">Git</a> plugin saves a version of the whole vault every few
				minutes and can send each one to a private online repository. You can bring back one note, or
				undo one set of changes and keep everything written since.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Obsidian <a href="https://obsidian.md/help/backup">names it</a> as a popular way to back up.
				<a href="https://news.ycombinator.com/item?id=46736257">One developer</a>
				who shares AI workflows for Obsidian strongly recommends Git for undoing what an agent did, and
				<a href="https://news.ycombinator.com/item?id=41093369">another user</a>
				had the plugin working on a laptop and phone within 30 minutes in 2024. It isn’t for everyone:
				<a href="https://forum.obsidian.md/t/backup-obsidian-for-beginners/12267">a beginner</a>
				who had lost hours of work found directions for GitHub over their head in 2021, and
				<a href="https://forum.obsidian.md/t/git-backup-restore-overwrite-help/59517"
					>someone else</a
				>
				had a phone overwrite their repository.
			</p>
		</div>
		<div>
			<h2>Local Backup, without Git</h2>
			<p>
				<a href="/plugins/local-backup">Local Backup</a> puts a dated ZIP file of your vault in a folder
				you choose. Make that a folder that Dropbox or a similar service uploads, and you also have a
				copy if the computer is stolen.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Obsidian <a href="https://obsidian.md/help/backup">names this one too</a>, and suggests the
				same trick with a syncing folder. A regular on the forum pairs it with
				<a
					href="https://forum.obsidian.md/t/sync-conflicts-with-google-drive-obsidian-sync/108275/2"
					>a cloud service and an external drive</a
				>
				and called it
				<a
					href="https://forum.obsidian.md/t/new-to-obsidian-what-features-are-best-for-journaling/118940/2"
					>reliable and easy to use</a
				>
				this October.
				<a href="https://forum.obsidian.md/t/recommendations-for-a-backup-solution/93714/4"
					>Another person</a
				> makes a weekly copy with it. We found only these two describing how they use it, and nobody
				describing a restore.
			</p>
		</div>
		<div>
			<h2>File recovery, for one note</h2>
			<p>
				Obsidian <a href="https://obsidian.md/help/plugins/file-recovery">takes a snapshot</a> of a note
				you are changing at most every five minutes and keeps it for seven days. The snapshots stay on
				that device, so they don’t help if you lose it.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				It is built in, and it worked for
				<a
					href="https://forum.obsidian.md/t/i-accidentally-ctrl-a-and-backspaced-a-whole-note-is-there-any-way-i-can-undo-this-and-find-my-notes/79914/3"
					>someone who erased a whole note</a
				>
				by accident. Obsidian itself says it
				<a href="https://obsidian.md/help/plugins/file-recovery">isn’t a complete backup</a>.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s page on <a href="https://obsidian.md/help/plugins/file-recovery"
			>File recovery</a
		>, Local Backup’s
		<a href="https://github.com/velviagris/obsidian-local-backup">README</a>
		and
		<a href="https://github.com/velviagris/obsidian-local-backup/blob/master/src/main.ts"
			>starting settings</a
		>, and the Git plugin’s
		<a href="https://github.com/Vinzent03/obsidian-git">README</a>.
	</p>

	<h2>Why syncing isn’t enough</h2>
	<p>
		Syncing makes every device match, so a deleted or emptied note is soon gone from all of them.
		Obsidian says that Sync, iCloud, OneDrive and Dropbox
		<a href="https://obsidian.md/help/backup">are not designed for backups</a>, even though some of
		them keep old versions. Those versions can still save you. The professor whose AI assistant
		deleted a year of lecture notes while updating page numbers this November
		<a
			href="https://www.dexerto.com/entertainment/professor-returns-from-lunch-to-find-ai-deleted-years-worth-of-lecture-notes-3425652/"
			>got them all back from Dropbox</a
		>.
	</p>

	<h2>Set up Local Backup</h2>
	<ol>
		<li>
			Install <a href="/plugins/local-backup">Local Backup</a> on the computer you use most, and open
			its settings.
		</li>
		<li>
			Under <strong>Windows output path</strong> or
			<strong>Linux / macOS output path</strong>, enter an existing folder outside the vault,
			ideally one that a cloud service uploads. Give each vault its own folder, because two vaults
			sharing one can delete each other’s backups.
		</li>
		<li>
			Turn on <strong>Backup once on startup</strong> and
			<strong>Interval backups</strong>. Both are
			<a href="https://github.com/velviagris/obsidian-local-backup/blob/master/src/main.ts"
				>off at first</a
			>. Set <strong>Backup frequency (minutes)</strong> to 60.
		</li>
		<li>
			Raise <strong>Backup history length (days)</strong> from 3 to 30 or more. Raise
			<strong>Backups per day</strong> from 3 to 24 as well. Otherwise hourly backups keep only the last
			three hours of today.
		</li>
		<li>
			Press <strong>Apply &amp; Reload</strong>, run the command
			<strong>Run local backup</strong>, and check that a ZIP file appears.
		</li>
	</ol>

	<p>
		The ZIP file isn’t encrypted and includes your settings folder, where some plugins keep
		passwords or keys. If that worries you, add <code>.obsidian</code>
		under <strong>Excluded directories</strong>. You would then have to set up your plugins again.
	</p>

	<h2>Set up Git</h2>
	<ol>
		<li>
			<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Installation.md"
				>Install Git itself</a
			>, then the <a href="/plugins/obsidian-git">Git</a> plugin. Do this on one computer, not on your
			phone.
		</li>
		<li>
			Run the command <strong>Initialize a new repo</strong>. Then open the plugin’s settings, and
			under
			<strong>Identity</strong> fill in <strong>Repository author name</strong>
			and
			<strong>Repository author email</strong>. Git needs both, and stores them in every version.
		</li>
		<li>
			Run <strong>Edit .gitignore</strong>, add the two lines below, and save. Do this before the
			first commit, because it doesn’t remove what is already saved. The first line leaves out your
			settings folder, because some plugins
			<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Tips-and-Tricks.md"
				>keep passwords or keys</a
			>
			there.
			<pre>.obsidian/
.trash/</pre>
		</li>
		<li>
			Run <strong>Commit all changes with specific message</strong> and call it “First version”.
			Then run <strong>Raw command</strong> and enter
			<code>branch -M main</code>, so that your computer and the online copy use the same name.
			Without this, later uploads can stop without a warning.
		</li>
		<li>
			Create an empty <em>private</em> repository on GitHub or another Git service,
			<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Authentication.md"
				>set up signing in</a
			>, and run <strong>Push</strong>. When it asks, enter <code>origin</code>
			as the name and paste the repository’s address. When it asks for a branch, type
			<code>main</code> and select it.
		</li>
		<li>
			In the plugin’s settings, under <strong>Automatic</strong>, set
			<strong>Auto commit-and-sync interval (minutes)</strong> to 10. It starts at 0, which means never.
			After the next automatic save, check that a “vault backup” version has reached the website.
		</li>
	</ol>
	<p>
		If something else already syncs your vault, also turn off <strong
			>Pull on commit-and-sync</strong
		>
		under Sync, so that Git only sends copies out and never changes your notes. If your plugins sync between
		computers, turn on
		<a href="https://github.com/Vinzent03/obsidian-git/blob/master/docs/Tips-and-Tricks.md"
			><strong>Disable on this device</strong></a
		> on the others. A repository on GitHub isn’t encrypted end to end, so think about what you put there.
		GitHub also refuses files over about 100 MB, and the plugin stops saving when it meets one, so move
		those out of the vault before you start.
	</p>

	<h2 id="before-agent">Before you let an AI agent edit your notes</h2>
	<p>
		Automatic saves mix the agent’s changes with yours. These steps keep them apart, so that one
		command can undo everything the agent did to your notes and attachments.
	</p>
	<ol>
		<li>
			Run <strong>Commit all changes with specific message</strong> and call it “Before the agent”.
		</li>
		<li>
			Run <strong>Pause/Resume automatic routines</strong>. Tell the agent not to commit, and don’t
			edit notes yourself while it works.
		</li>
		<li>
			When it finishes, commit again as “What the agent did”. Open the history view and click a note
			to see what changed in it.
		</li>
		<li>Decide whether to keep the result, and undo it now if you don’t want it.</li>
		<li>
			Run <strong>Pause/Resume automatic routines</strong> again, so your backups carry on.
		</li>
	</ol>

	<h2 id="undo-agent">Undo what an agent did</h2>
	<p>
		If you followed those steps, check that “What the agent did” is at the top of the history view.
		Then run <strong>Raw command</strong> and enter the line below. Git adds a new version that
		<a href="https://git-scm.com/docs/git-revert">reverses the last one</a>, so you can undo that
		too.
	</p>
	<pre>revert --no-edit HEAD</pre>
	<p>
		We tried the command on a folder of 200 test notes that had been changed, deleted and added to,
		and every one came back. If Git says your local changes would be overwritten, it has changed
		nothing, and the request below is the safer way.
	</p>
	<p>
		If anything newer is at the top, including an automatic “vault backup”, that line would undo the
		newer work, so don’t use it. Give an AI assistant that can run commands a copy of the whole
		vault folder, including the hidden <code>.git</code> folder, and this request. Then copy the repaired
		notes back.
	</p>
	<pre
		class="wrap">Some notes in this Obsidian vault were damaged around [time and date]. It is a Git repository. Don't change anything yet. List the commits from that time, tell me which notes each one changed or deleted, and show me a few examples. Then suggest how to undo only the damage and keep my later edits. Use git revert or restore single files. Never push, and never use reset --hard or clean. Wait for my yes.</pre>

	<h2 id="teammate">When a teammate makes the mistake</h2>
	<p>
		In a shared vault or folder, a deletion usually reaches everyone, and the person who made it may
		not know. Agree on one computer that keeps the history for the group. It can run Git with
		pulling turned off, or Local Backup, alongside whatever you share the notes with.
		<a href="https://docs.relay.md/guides/backing-up-your-obsidian-vault/"
			>Relay’s guide to backups</a
		> also recommends Git with pulling turned off, because syncing shared folders isn’t a backup.
	</p>
	<p>
		The history will show that one computer as the author of every change, not the person who made
		it. If you need names, each person has to commit their own work, or you can share a vault
		through Obsidian Sync, which
		<a href="https://obsidian.md/help/sync/version-history">shows who last edited a file</a>.
	</p>

	<p>
		You can also prevent many of these mistakes by not letting everyone edit. In Relay, you can add
		someone to a private folder
		<a href="https://docs.relay.md/guides/private-shared-folders/">as a Reader</a>, who sees changes
		as they happen but can’t make any. That needs Relay’s Starter plan, from $6 a month each, or a
		higher one. A vault shared through Obsidian Sync
		<a href="https://obsidian.md/help/sync/collaborate">gives everyone the same access</a>.
	</p>

	<h2 id="restore">Restore one note today</h2>
	<p>
		You only know a backup works once you have restored something from it. One person turned to Time
		Machine this September after their notes disappeared, and found
		<a href="https://forum.obsidian.md/t/no-backup-in-time-machine/118783"
			>an empty folder in every backup</a
		>. Try it now, and again every few months.
	</p>
	<ul>
		<li>
			<strong>Local Backup:</strong> unzip the newest file somewhere outside your vault, open that folder
			in Obsidian as a separate vault, and leave community plugins turned off so that nothing starts syncing.
			Find a note you changed recently, and copy its text back.
		</li>
		<li>
			<strong>Git:</strong> open the history view. Each version lists only the notes that changed in
			it, so find the last one that lists your note from before the damage. Choose
			<strong>Open file at this commit</strong> beside the note, and copy the text back. Check on the
			website that your latest version arrived there too.
		</li>
	</ul>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>To approve an agent’s edits one by one,</strong>
			<a href="/plugins/drift">Drift</a> shows
			<a href="https://github.com/ryanbbrown/obsidian-drift">the old and new text side by side</a> and
			lets you undo each change. It works on computers only, has to be installed before the agent runs,
			and doesn’t cover deleted notes, so you still need a backup.
		</li>
		<li>
			<strong>If you only use a phone,</strong>
			<a href="/plugins/diffzip">Differential ZIP Backup</a> can send copies to
			<a href="https://github.com/vrtmrz/diffzip">online storage you set up yourself</a>.
		</li>
		<li>
			<strong>To go back in time with a slider,</strong>
			<a href="/plugins/vault-time-machine">Vault Time Machine</a> shows what changed since any
			earlier moment, and can
			<a href="https://github.com/encomjp/obsidian-time-machine">restore all of it at once</a>. It
			covers notes from the day you install it, and its history stays inside the vault. It has had
			only a few hundred reported downloads.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		If many people relied on a plugin such as Vault Time Machine for a year, it could replace Git
		for undoing mistakes. Accounts from people who restored a vault from Local Backup would make us
		surer of that choice.
	</p>
</GuideLayout>

<style lang="postcss">
	.heading {
		margin: 0 0 12px;
		font-weight: 600;
	}
	.board {
		display: grid;
		grid-template-columns: minmax(0, 1.75fr) minmax(0, 1fr);
		gap: 28px;
		padding: clamp(12px, 2vw, 24px);
		border-radius: 14px;
		@apply bg-zinc-100 dark:bg-zinc-900;
	}
	.grid {
		display: grid;
		gap: 6px;
		align-content: start;
	}
	.row {
		display: grid;
		grid-template-columns: minmax(0, 1.9fr) repeat(4, minmax(0, 1fr));
		gap: 6px;
		align-items: center;
		width: 100%;
		padding: 6px 6px 6px 14px;
		border: 1px solid transparent;
		border-radius: 10px;
		font-size: 15px;
		line-height: 1.3;
		text-align: left;
	}
	.head {
		align-items: end;
		padding-block: 0;
		font-size: 13px;
		text-align: center;
	}
	button.row {
		background: hsl(var(--card));
		cursor: pointer;
	}
	button.row:hover {
		@apply border-emerald-600;
	}
	button.row[aria-pressed='true'] {
		@apply border-emerald-700 dark:border-emerald-400;
		box-shadow: 0 0 0 1px currentColor;
		font-weight: 600;
	}
	.cell {
		padding: 9px 2px;
		border-radius: 6px;
		font-size: 14px;
		font-weight: 600;
		text-align: center;
	}
	.yes {
		@apply bg-emerald-700 text-white dark:bg-emerald-400 dark:text-emerald-950;
	}
	.partly {
		@apply bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200;
	}
	.no {
		border: 1px solid hsl(var(--border));
		color: hsl(var(--muted-foreground));
		font-weight: 400;
	}
	.detail {
		padding: 4px 6px;
		font-size: 16px;
	}
	.detail dl {
		margin-top: 14px;
		font-size: 15px;
	}
	.detail dl div {
		margin-top: 10px;
	}
	.detail dt {
		font-weight: 600;
	}
	.next {
		margin-top: 14px;
		padding: 0;
		list-style: none;
		font-size: 15px;
	}
	h2[id] {
		scroll-margin-top: 80px;
	}
	ol {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 22px;
		list-style: decimal;
	}
	li pre {
		margin-top: 8px;
	}
	@media (max-width: 860px) {
		.board {
			display: flex;
			flex-direction: column;
			gap: 6px;
		}
		.grid {
			display: contents;
		}
		.head {
			order: -1;
		}
		.detail {
			padding: 10px 12px 18px;
		}
	}
	@media (max-width: 600px) {
		.row {
			grid-template-columns: repeat(4, minmax(0, 1fr));
			padding: 10px;
		}
		.head {
			padding-block: 0;
			font-size: 12px;
		}
		.head span:first-child {
			display: none;
		}
		.name {
			grid-column: 1 / -1;
		}
	}
</style>
