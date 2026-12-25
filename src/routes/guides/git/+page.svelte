<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const columns = ['PC and Mac', 'Linux', 'iPhone', 'Android', 'Saves by itself'];
	type State = 'yes' | 'part' | 'no';
	const ways: { name: string; note: string; cells: [State, string][] }[] = [
		{
			name: 'Git plugin',
			note: 'Our pick',
			cells: [
				['yes', 'Works'],
				['yes', 'Works'],
				['part', 'Unstable'],
				['part', 'Unstable'],
				['yes', 'Yes']
			]
		},
		{
			name: 'GitHub Desktop',
			note: 'By hand',
			cells: [
				['yes', 'Works'],
				['no', 'No'],
				['no', 'No'],
				['no', 'No'],
				['no', 'No']
			]
		},
		{
			name: 'Git in a terminal',
			note: 'By command',
			cells: [
				['yes', 'Works'],
				['yes', 'Works'],
				['no', 'No'],
				['part', 'Fiddly'],
				['no', 'No']
			]
		},
		{
			name: 'A phone app',
			note: 'GitSync or Working Copy',
			cells: [
				['no', 'No'],
				['no', 'No'],
				['part', 'Part paid'],
				['part', 'GitSync'],
				['part', 'GitSync']
			]
		}
	];

	const options = ['Git plugin', 'GitHub Desktop', 'Terminal', 'Phone apps'];
	const rows = [
		[
			'What you install',
			'Git, then the plugin',
			'GitHub Desktop, which brings its own Git',
			'Git, plus the GitHub CLI for signing in on a Mac or Linux',
			'GitSync, or Working Copy on an iPhone'
		],
		[
			'Saving a version',
			'On a timer while Obsidian is open, or by command',
			'You commit and push',
			'You type the commands',
			'GitSync can do it on a schedule'
		],
		[
			'Reading an old note',
			'Open the note as it was, inside Obsidian',
			'Shows the lines each commit changed',
			'Writes any old version to a new file',
			'Depends on the app'
		],
		[
			'Cost of the software',
			'Free',
			'Free',
			'Free',
			'GitSync has paid extras, and Working Copy charges to push'
		]
	];

	const releases = [
		{
			name: 'Git',
			id: 'obsidian-git',
			months: [1, 0, 2, 1, 0, 1, 0, 1, 1, 0, 1, 0, 2, 2, 1, 2, 1, 2, 1, 1, 1, 3, 2, 1]
		},
		{
			name: 'Fit',
			id: 'fit',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 0, 1, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'GitHub Gitless Sync',
			id: 'github-gitless-sync',
			months: [0, 0, 1, 4, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Git Sync',
			id: 'git-obsi-sync',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 4, 1]
		}
	];

	const ignore = `# Obsidian's settings and plugins, where keys and tokens can be saved
.obsidian/
# Notes you have deleted to Obsidian's trash
.trash/
# The index that Smart Connections builds
.smart-env/
# A file that macOS adds to folders
.DS_Store`;

	const desktopMac = `cd "/path/to/your/vault"
printf '\\n.obsidian/\\n.trash/\\n.smart-env/\\n.DS_Store\\n' >> .gitignore`;

	const oldVersion = `git log --date=short --format="%h %ad %s" -- "Folder/Note.md"
git show abc1234:"Folder/Note.md" > "Note as it was.md"`;

	const untrack = `git rm -r --cached .obsidian
git add .gitignore
git commit -m "Stop saving Obsidian settings"
git push`;

	const plugin = 'https://github.com/Vinzent03/obsidian-git';
	const docs = `${plugin}/blob/master/docs`;
	const gh = 'https://docs.github.com/en';
	const sources: SourceGroup[] = [
		{
			name: 'The Git plugin',
			links: [
				['README', plugin],
				['Installing it', `${docs}/Installation.md`],
				['Getting started', `${docs}/Getting%20Started.md`],
				['Signing in', `${docs}/Authentication.md`],
				['Conflicts', `${docs}/Conflict%20resolution.md`],
				['Git LFS with the plugin', `${docs}/Integration%20with%20other%20tools.md`],
				['Tips, with Obsidian Sync', `${docs}/Tips-and-Tricks.md`],
				['Common problems', `${docs}/Common%20issues.md`],
				['Its commands', `${plugin}/blob/master/src/commands.ts`],
				['Its settings', `${plugin}/blob/master/src/setting/settings.ts`],
				['Its check for large files', `${plugin}/blob/master/src/tools.ts`]
			]
		},
		{
			name: 'Git and GitHub',
			links: [
				[
					'Git’s FAQ: cloud syncing',
					'https://git-scm.com/docs/gitfaq#Documentation/gitfaq.txt-HowdoIsyncaworkingtreeacrosssystems'
				],
				[
					'Creating a repository',
					`${gh}/repositories/creating-and-managing-repositories/creating-a-new-repository`
				],
				[
					'Saving your sign-in',
					`${gh}/get-started/git-basics/caching-your-github-credentials-in-git`
				],
				['GitHub CLI', 'https://github.com/cli/cli#installation'],
				[
					'Access tokens',
					`${gh}/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens`
				],
				[
					'Removing sensitive data',
					`${gh}/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository`
				],
				['Ignoring files', `${gh}/get-started/git-basics/ignoring-files`],
				[
					'Large files',
					`${gh}/repositories/working-with-files/managing-large-files/about-large-files-on-github`
				],
				[
					'Git LFS allowance',
					`${gh}/billing/concepts/product-billing/git-lfs`
				],
				[
					'Installing GitHub Desktop',
					`${gh}/desktop/installing-and-authenticating-to-github-desktop/installing-github-desktop`
				],
				[
					'GitHub Desktop’s code for new repositories',
					'https://github.com/desktop/desktop/blob/development/app/src/ui/add-repository/create-repository.tsx'
				]
			]
		},
		{
			name: 'Obsidian and other tools',
			links: [
				['Back up your files', 'https://obsidian.md/help/backup'],
				['What Obsidian Sync leaves out', 'https://obsidian.md/help/sync/settings'],
				['GitSync', 'https://github.com/ViscousPot/GitSync'],
				[
					'GitSync’s paid features',
					'https://github.com/ViscousPot/GitSync/blob/main/lib/l10n/app_en.arb'
				],
				['Working Copy', 'https://apps.apple.com/us/app/working-copy-git-client/id896694807'],
				['Smart Connections README', 'https://github.com/brianpetro/obsidian-smart-connections'],
				['Fit README', 'https://github.com/joshuakto/fit'],
				['GitHub Gitless Sync README', 'https://github.com/silvanocerza/github-gitless-sync'],
				['Git Sync README', 'https://github.com/livan116/github-valut-sync']
			]
		},
		{
			name: 'People who use it',
			links: [
				['creamyhorror, 2025', 'https://news.ycombinator.com/item?id=42985623'],
				['desireco42, 2026', 'https://news.ycombinator.com/item?id=48186056'],
				['lordievader, 2025', 'https://news.ycombinator.com/item?id=45873339'],
				['echelon, 2025', 'https://news.ycombinator.com/item?id=44945808'],
				['Capricorn2481, 2025', 'https://news.ycombinator.com/item?id=43117335'],
				['Cpoll, 2026', 'https://news.ycombinator.com/item?id=47210163'],
				[
					'A phone crash after cloning, 2025',
					'https://forum.obsidian.md/t/mobile-sync-issue-obsidian-crashes-after-git-clone/98949'
				],
				[
					'An iPhone and a 400 MB repository, 2024',
					'https://forum.obsidian.md/t/how-can-i-use-git-extension-at-iphone-ipad-clone-error-occur/90605'
				]
			]
		}
	];
</script>

<GuideLayout slug="git" {sources}>
	<svelte:fragment slot="lead"
		>Use Git with Obsidian if you want to keep old versions of your notes and you mostly write on a
		computer. Install the Obsidian Git plugin, now listed simply as <a href="/plugins/obsidian-git"
			>Git</a
		>, and have it send your vault to a private GitHub repository. If what you really want is notes
		on your phone, <a href="/guides/sync">sync them another way</a>.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span class="yes">Works</span> <span class="part">With limits</span>
			<span class="no">No</span> Decide first whether your phone has to be part of it.
		</p>
		<div class="scroller">
			<table class="grid-table">
				<thead>
					<tr
						><td></td>{#each columns as c}<th scope="col">{c}</th>{/each}</tr
					>
				</thead>
				<tbody>
					{#each ways as { name, note, cells }}
						<tr>
							<th scope="row">{name}<small>{note}</small></th>
							{#each cells as [state, text]}
								<td><span class={state}>{text}</span></td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<figcaption class="small">
			From the <a href={plugin}>plugin’s README</a>, GitHub’s
			<a
				href="{gh}/desktop/installing-and-authenticating-to-github-desktop/installing-github-desktop"
				>installation page</a
			>
			and <a href="https://github.com/ViscousPot/GitSync">GitSync’s README</a>. We have not tested
			any of them ourselves.
		</figcaption>
	</figure>

	<h2>Is Git right for your vault?</h2>
	<p>
		Git keeps a history of a folder. Each saved version is called a <em>commit</em>, the folder with
		its history is a <em>repository</em>, and <em>pushing</em> sends your new commits to an online
		copy, here on GitHub. That gives you every old version of every note you committed, a copy that
		survives a lost computer, and a free way to move notes between computers.
	</p>
	<p>
		It is a poor fit if you write mostly on a phone, keep lots of video, or want devices to stay in
		step without thinking about it. For copies with no Git at all, see our
		<a href="/guides/back-up-and-undo">guide to backups and undo</a>.
	</p>

	<div class="three picks">
		<div>
			<h2>The plugin, for history that keeps itself</h2>
			<p>
				It commits and pushes on a timer, shows old versions inside Obsidian and helps you settle
				conflicts. You still have to install Git on the computer.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				Obsidian’s help <a href="https://obsidian.md/help/backup">names it</a> as a way to back up.
				On Hacker News, <a href="https://news.ycombinator.com/item?id=42985623">creamyhorror</a>
				relies on its timed commits and
				<a href="https://news.ycombinator.com/item?id=48186056">desireco42</a> says it works well.
				Others were less happy:
				<a href="https://news.ycombinator.com/item?id=44945808">echelon</a> warns that a wrong setup
				can destroy history and notes and says it happened to them,
				<a href="https://news.ycombinator.com/item?id=43117335">Capricorn2481</a> got frequent
				conflicts from automatic pulls and moved to Obsidian Sync, and
				<a href="https://news.ycombinator.com/item?id=47210163">Cpoll</a> paid for Sync after failing
				to get a Git sync plugin working on a phone.
			</p>
		</div>
		<div>
			<h2>GitHub Desktop, to save when you choose</h2>
			<p>
				It is a free app for Windows and Mac with buttons for everything, and nothing runs inside
				Obsidian. The catch is that a version exists only when you remember to make one.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on what the app does, because we found no one describing how it went with a
				vault over time.
			</p>
		</div>
		<div>
			<h2>On a phone, don’t count on the plugin</h2>
			<p>
				Its developer calls the phone version <a href={plugin}>very unstable</a> and recommends other
				ways to sync. Phones get a JavaScript rewrite of Git, which can run out of
				memory.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				One person’s app
				<a
					href="https://forum.obsidian.md/t/mobile-sync-issue-obsidian-crashes-after-git-clone/98949"
					>crashed at every start after cloning</a
				>
				in 2025, and another saw
				<a
					href="https://forum.obsidian.md/t/how-can-i-use-git-extension-at-iphone-ipad-clone-error-occur/90605"
					>their iPhone close Obsidian</a
				>
				partway through setting up a 400 MB repository. desireco42, above, does use it on a phone and
				finds it good enough.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the plugin’s <a href={plugin}>README</a>,
		<a href="https://github.com/ViscousPot/GitSync/blob/main/lib/l10n/app_en.arb"
			>GitSync’s list of paid features</a
		>, which includes automatic background sync on iPhone, and
		<a href="https://apps.apple.com/us/app/working-copy-git-client/id896694807"
			>Working Copy’s listing</a
		>, which showed $35.99 to unlock pushing when we read a stored copy in December 2026.
	</p>

	<h2 id="setup">Set up the Git plugin</h2>
	<p>
		Do this on one computer. First copy your whole vault somewhere safe, and move any file of 100 MB or
		more out of it, because the plugin only checks for these once it is connected to GitHub, and GitHub
		will refuse the first push. If the vault sits in iCloud
		Drive, Dropbox or OneDrive, including a Desktop or Documents folder that syncs, move it to an
		ordinary folder, for the reason <a href="#other-sync">explained below</a>.
	</p>
	<ol>
		<li>
			<a href="{docs}/Installation.md">Install Git</a>. On Windows, use the installer from Git’s
			website with its default settings. On a Mac,
			<a href="{docs}/Common%20issues.md"><code>xcode-select --install</code></a> in Terminal gets it,
			and Linux has it in its package manager. On Linux, don’t use the Snap version of Obsidian, and
			preferably not the Flatpak one.
		</li>
		<li>
			On GitHub, <a
				href="{gh}/repositories/creating-and-managing-repositories/creating-a-new-repository"
				>create a new repository</a
			>. Choose <strong>Private</strong>, and leave the README, .gitignore and license off, because
			it has to start empty. Copy its address, which looks like
			<code>https://github.com/you/notes.git</code>.
		</li>
		<li>
			<a href="{gh}/get-started/git-basics/caching-your-github-credentials-in-git"
				>Arrange signing in</a
			>. Git for Windows comes with a credential manager that opens your browser the first time you
			push. On a Mac or Linux, install the
			<a href="https://github.com/cli/cli#installation">GitHub CLI</a>, run
			<code>gh auth login</code>, choose HTTPS and answer yes when it offers to sign Git in. Either
			way, your sign-in is stored outside the vault.
		</li>
		<li>
			In Obsidian, open Settings, Community plugins, Browse, then search for
			<strong>Git</strong> by Vinzent, install it and enable it.
		</li>
		<li>
			Run the command <strong>Initialize a new repo</strong>. Then, in the plugin’s settings under
			<strong>Identity</strong>, fill in <strong>Repository author name</strong> and
			<strong>Repository author email</strong>, which are written into every commit.
		</li>
		<li>
			Run <strong>Edit .gitignore</strong>, paste the lines below and press Save. Do it now, because
			ignoring a file later
			<a href="{gh}/get-started/git-basics/ignoring-files">does not remove it</a> from what Git has
			already saved.
		</li>
		<li>
			Run <strong>Commit all changes with specific message</strong> and call it “First version”. Run
			<strong>Open history view</strong>, open that commit and check that no file in it starts with
			<code>.obsidian</code>.
		</li>
		<li>
			Run <strong>Raw command</strong> and enter <code>branch -M main</code>, which names your branch
			the way GitHub does.
		</li>
		<li>
			Run <strong>Push</strong>. When it asks for a remote, type <code>origin</code> and select it,
			paste your repository’s address, and then type <code>main</code> and select it as the branch.
		</li>
		<li>
			Check that your notes appear on GitHub and that the repository is marked Private. Then, under
			<strong>Automatic</strong> in the plugin’s settings, set
			<strong>Auto commit-and-sync interval (minutes)</strong> to 10. It starts at 0, which means
			never.
		</li>
	</ol>
	<p>
		Stay away from the commands marked CAUTION, because they can throw away uncommitted work or the
		whole history.
	</p>
	<p>
		For a <strong>second computer</strong>, install Git and
		arrange signing in there, run <code>git clone</code> with your repository’s address, and choose “Open folder as vault” on the
		folder it makes. Install the Git plugin again, since settings were left out, fill in the two Identity fields again, then turn on
		<strong>Pull on startup</strong> under <strong>Sync</strong> and set the same interval.
	</p>

	<h3>The .gitignore to paste</h3>
	<CopyBlock name="the .gitignore file" text={ignore} />
	<ul>
		<li>
			<code>.obsidian/</code> holds your settings and plugins. Some plugins save keys or tokens
			there; <a href="/plugins/fit">Fit</a>, for one, warns that its
			<a href="https://github.com/joshuakto/fit">settings file contains your GitHub token</a>. The
			price of leaving it out is that hotkeys and plugin settings are not backed up. If you renamed
			this folder, write its new name instead.
		</li>
		<li>
			<code>.trash/</code> keeps notes you meant to get rid of from being sent online from now on.
		</li>
		<li>
			<code>.smart-env/</code> is where
			<a href="/plugins/smart-connections">Smart Connections</a> builds its index, which it can
			build again, and its
			<a href="https://github.com/brianpetro/obsidian-smart-connections">README</a> asks sync tools
			to skip it.
		</li>
		<li><code>.DS_Store</code> is clutter that macOS adds and isn’t a note.</li>
	</ul>

	<h2 id="private">Keep private things private</h2>
	<p>
		A private repository is hidden from other people, but it is not end-to-end encrypted, so GitHub
		holds your notes in a readable form. Keep passwords and keys out of notes, because a commit
		remembers them after you delete the line, and never switch this repository to public. Don’t paste
		a token into the repository’s address either, since Git writes that address into a file inside
		your vault folder.
	</p>
	<p>
		If a key or token has already been pushed,
		<a
			href="{gh}/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository"
			>revoke it first</a
		>, because that is what makes it harmless. Then add the ignore line and run these commands in the
		vault folder, which stop Git saving the settings folder while leaving your files where they are.
		Old commits still contain it.
	</p>
	<CopyBlock name="the commands that stop saving the settings folder" text={untrack} />
	<p>
		On another computer that has this repository, pulling that change would delete its
		<code>.obsidian</code> folder. Before you pull there, turn off the plugin’s automatic saving
		and <strong>Pull on startup</strong>, copy <code>.obsidian</code> somewhere safe, and run
		<code>git rm -r --cached .obsidian</code> and
		<code>git commit -m "Stop saving Obsidian settings"</code>, which keeps the folder in place. Then
		run the plugin’s <strong>Pull</strong> command, or <code>git pull --no-rebase</code> in a terminal,
		and turn both settings back on.
	</p>

	<h2 id="restore">Get an old version of a note back</h2>
	<p>
		In the plugin, run <strong>Open history view</strong> and find the newest commit from before the
		damage that lists your note. Press <strong>Open file at this commit</strong> beside it, copy what you
		need and paste it into the note. For a deleted note, pick the newest earlier commit that added or changed it, then paste into a new note. Nothing else in the vault is touched.
	</p>
	<p>
		In GitHub Desktop, the History tab shows the lines each commit changed, which is enough to copy
		back a lost passage. To recover a whole file without the plugin, run these in the vault folder, in
		Terminal on a Mac or Linux or in Git Bash on Windows. In the second command, use the code of the
		newest commit in which the note was still right. If the note was deleted, the
		top line is the deletion itself, so use the code from a line below it.
	</p>
	<CopyBlock name="the commands that recover an old version" text={oldVersion} />
	<p>
		Git can only return what was committed. For undoing many notes at once, such as after an AI agent, follow
		<a href="/guides/back-up-and-undo">the steps in our undo guide</a>.
	</p>

	<h2 id="conflicts">When two devices change the same note</h2>
	<p>
		The second device to sync has to combine the two. Git does that by itself when the changes are in
		different parts of the note. When they touch the same lines you get a
		<a href="{docs}/Conflict%20resolution.md">conflict</a>: both versions are written into the note
		between marker lines, and automatic commits stop until you sort it out.
	</p>
	<ol>
		<li>
			Run <strong>Open source control view</strong> and open each file listed under
			<strong>Conflicts</strong>.
		</li>
		<li>
			Choose <strong>Keep ours</strong> for this device’s text, <strong>Keep theirs</strong> for the
			text coming in, or <strong>Keep both</strong>, and read the result.
		</li>
		<li>
			Press <strong>Mark resolved</strong> beside the file, then commit and push.
		</li>
	</ol>
	<p>
		Leave <strong>Merge strategy on conflicts</strong> at “None (Git default)”, because picking one
		side automatically can drop the other side’s text without asking. Conflicts are rarer if each
		device pulls before you start typing.
	</p>

	<h2 id="phone">iPhone and Android</h2>
	<p>
		If you want to try the plugin anyway, keep a small vault and leave the copy on your computer as
		the one you trust. It
		<a href="{docs}/Getting%20Started.md">cannot use SSH, rebase or submodules</a> on a phone, and
		large repositories may crash it.
	</p>
	<ol>
		<li>
			Push everything from your computer. On GitHub, make a
			<a
				href="{gh}/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens"
				>fine-grained token</a
			>
			limited to this one repository, with Contents set to read and write.
		</li>
		<li>
			Create a new, empty vault on the phone, without iCloud, and install and enable the plugin.
		</li>
		<li>
			Under <strong>Identity</strong>, enter your GitHub username and save the token as a secret. It
			goes into Obsidian’s secret storage, so don’t write it in a note.
		</li>
		<li>
			Run <strong>Clone an existing remote repo</strong>, give the address ending in
			<code>.git</code>, tick
			<strong>Clone into the vault root</strong>, and answer No when asked whether the repository
			contains <code>.obsidian</code>, because Yes deletes the phone’s settings and plugins. Restart
			Obsidian when told.
		</li>
		<li>
			Go back to <strong>Identity</strong> and fill in <strong>Repository author name</strong> and
			<strong>Repository author email</strong>, or the phone cannot commit.
		</li>
	</ol>
	<p>
		The <a href="{docs}/Getting%20Started.md">plugin’s docs</a> point phone users to
		<a href="https://github.com/ViscousPot/GitSync">GitSync</a>, a separate app for both systems,
		or to Working Copy on an iPhone, and on Android one person
		<a href="https://news.ycombinator.com/item?id=45873339">runs Git in the Termux terminal</a>. If
		free sync is the whole point, compare them with Syncthing and the other routes in
		<a href="/guides/sync#iphone-and-pc">our sync guide</a> first.
	</p>

	<h2 id="other-sync">Don’t let two syncs fight over the vault</h2>
	<p>
		Git’s own FAQ says not to let a cloud syncing service
		<a
			href="https://git-scm.com/docs/gitfaq#Documentation/gitfaq.txt-HowdoIsyncaworkingtreeacrosssystems"
			>copy any part of a repository</a
		>, because it can corrupt the history and lose data. That covers iCloud Drive, Dropbox, OneDrive
		and similar tools whenever they can see the hidden <code>.git</code> folder. Syncthing copies it
		too, so if you use Syncthing on a vault with Git, add <code>.git</code> to its ignore list on every
		device.
	</p>
	<p>
		Obsidian Sync is different, because it
		<a href="https://obsidian.md/help/sync/settings">skips hidden folders</a> other than
		<code>.obsidian</code>, so your notes can travel by Sync while one computer keeps history with
		Git. On that computer, turn off <strong>Pull on commit-and-sync</strong> so that Git only sends
		copies out. If your settings sync too, turn on <strong>Disable on this device</strong> under
		<strong>Advanced</strong> on the other computers.
	</p>

	<h2 id="large">Large attachments</h2>
	<p>
		GitHub warns about files over 50 MiB,
		<a
			href="{gh}/repositories/working-with-files/managing-large-files/about-large-files-on-github"
			>blocks files over 100 MiB</a
		>
		and recommends keeping a repository under 1 GB. The plugin
		<a href="{plugin}/blob/master/src/tools.ts">stops the whole commit</a> when a GitHub-bound file
		reaches 100 MB, so one long recording can halt your backups. Git also keeps every version of a
		picture or PDF, and deleting the file later does not shrink the history.
	</p>
	<p>
		It is simplest to keep big files out of the vault. You can also add a line such as
		<code>*.mp4</code> to .gitignore, but then Git is no backup for those files. On computers,
		<a href="{docs}/Integration%20with%20other%20tools.md">Git LFS</a> can store them separately,
		with <a href="{gh}/billing/concepts/product-billing/git-lfs">10 GiB free</a> of storage and of
		monthly downloads on a free GitHub account; set it up before their first commit.
	</p>

	<h2>Using GitHub Desktop instead</h2>
	<p>
		GitHub Desktop’s first commit
		<a
			href="https://github.com/desktop/desktop/blob/development/app/src/ui/add-repository/create-repository.tsx"
			>takes every file in the folder</a
		>
		that isn’t ignored, so write the <code>.gitignore</code> before you add your vault. On Windows,
		paste the lines above into Notepad and save into the vault as <code>.gitignore</code>, with “Save
		as type” set to all files. On a Mac, run this in Terminal with your vault’s path.
	</p>
	<CopyBlock name="the commands that write the ignore file on a Mac" text={desktopMac} />
	<ol>
		<li>Sign in to GitHub in the app, which happens in your browser.</li>
		<li>
			Choose File, <strong>Add local repository</strong>, pick the vault, follow the
			<strong>create a repository</strong> link, leave the README unticked and
			<strong>Git ignore</strong> set to None, because a template there replaces your file, and create it.
		</li>
		<li>Look in the History tab and check that nothing from <code>.obsidian</code> is listed.</li>
		<li>
			Press <strong>Publish repository</strong> and leave
			<strong>Keep this code private</strong> ticked.
		</li>
		<li>Afterwards, commit your changes and press <strong>Push origin</strong> when you want a version.</li>
	</ol>

	<h2>Other options</h2>
	<p>
		Some plugins sync through GitHub without installing Git, on computers and phones.
		<a href="/plugins/fit">Fit</a> calls itself
		<a href="https://github.com/joshuakto/fit">beta</a> and asks you to back up first.
		<a href="/plugins/github-gitless-sync">GitHub Gitless Sync</a> needs either the vault or the
		repository to be
		<a href="https://github.com/silvanocerza/github-gitless-sync">empty on the first sync</a>.
		<a href="/plugins/git-obsi-sync">Git Sync</a>, new in 2026, makes the
		<a href="https://github.com/livan116/github-valut-sync">private repository for you</a>. We would
		not use any of them alongside another sync on the same vault.
	</p>

	<h2>Is the Obsidian Git plugin still maintained?</h2>
	<p>
		It is, with version 2.45.0 out on December 18, 2026 and, in our records, a release in most months of the last two years.
	</p>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		Versions per month from our daily records, to December 23, 2026, all on the same scale. Versions
		that already existed on the first day we saw a plugin count as one. More releases do not mean
		better software.
	</p>

	<h2>What would change this advice</h2>
	<p>
		A phone version that its developer no longer calls unstable, or a year of good reports about a
		GitHub-based plugin on phones and computers, would change what we say about phones.
	</p>
</GuideLayout>

<style lang="postcss">
	.key span {
		display: inline-block;
		margin-right: 6px;
		padding: 2px 10px;
		border-radius: 6px;
		font-size: 14px;
	}
	.scroller {
		overflow-x: auto;
		padding: clamp(8px, 2.5vw, 28px);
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
		display: block;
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
	h2[id] {
		scroll-margin-top: 80px;
	}
	ol {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 22px;
		list-style: decimal;
	}
	@media (max-width: 600px) {
		.grid-table {
			border-spacing: 2px;
			font-size: 11px;
		}
		.grid-table span {
			padding: 7px 0;
			font-size: 11px;
			letter-spacing: -0.02em;
		}
		.grid-table thead td {
			width: 23%;
		}
		.grid-table th {
			font-size: 11px;
			overflow-wrap: anywhere;
		}
		.grid-table small {
			font-size: 11px;
		}
	}
</style>
