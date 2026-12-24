<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Obsidian Sync, shared vault', 'Git repository', 'Relay, shared folders'];
	const rows = [
		[
			'Personal settings',
			'Each person chooses on each device which settings to sync',
			'You list what to leave out in .gitignore',
			'Stay in each person’s own vault'
		],
		[
			'Same plugins and templates',
			'Turn on the two community plugin settings in Sync, which also share plugin settings, so leave the second off if a plugin holds a key',
			'Commit the .obsidian folder, minus personal files',
			'Templates can sit in the shared folder, but plugins are set up by each person'
		],
		[
			'Read but not edit',
			'No',
			'Yes on GitHub with an organization’s Read role, not on a personal account',
			'Yes, a Reader role on private folders (Business Starter, from $6 a month each)'
		],
		[
			'Removing someone',
			'Remove them from the vault',
			'Remove their access to the repository',
			'Kick them, then change the share key'
		],
		[
			'A teammate deletes a folder',
			'Restore from Deleted files',
			'Restore it from an earlier commit',
			'Get it from the deleter’s trash, or pick the loose files out of a teammate’s .trash folder'
		],
		[
			'Two people in one note',
			'Merged at the next sync, or saved as a conflict file',
			'Changes to the same lines must be sorted out by hand',
			'Both type live'
		],
		[
			'Who changed it',
			'Version history, and the editor’s name on desktop',
			'Full commit history',
			'Its readme describes no record of who changed what'
		]
	];

	const help = 'https://github.com/obsidianmd/obsidian-help/blob/master/en/';

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Working on a shared vault', 'https://obsidian.md/help/sync/collaborate'],
				['Syncing for teams', 'https://obsidian.md/help/teams/sync'],
				['Deploying Obsidian to a team', help + 'Teams/Deploy%20Obsidian%20across%20your%20team.md'],
				['Security for teams', help + 'Teams/Security%20considerations%20for%20teams.md'],
				['Sync settings', help + 'Obsidian%20Sync/Sync%20settings%20and%20selective%20syncing.md'],
				['Setting up Sync', help + 'Obsidian%20Sync/Set%20up%20Obsidian%20Sync.md'],
				['Sync conflicts', help + 'Obsidian%20Sync/Troubleshoot%20Obsidian%20Sync.md'],
				['Version history', help + 'Obsidian%20Sync/Version%20history.md'],
				['How Obsidian stores data', help + 'Files%20and%20folders/How%20Obsidian%20stores%20data.md'],
				['Configuration folders', help + 'Files%20and%20folders/Configuration%20folder.md'],
				['Plugin security', help + 'Extending%20Obsidian/Plugin%20security.md'],
				['Community plugins', help + 'Extending%20Obsidian/Community%20plugins.md'],
				['Templates', help + 'Plugins/Templates.md'],
				['Bases functions', help + 'Bases/Functions.md'],
				['Publish passwords', help + 'Obsidian%20Publish/Security%20and%20privacy.md'],
				['Publish collaborators', help + 'Obsidian%20Publish/Collaborate%20on%20a%20Publish%20site.md'],
				['Plugin settings files', 'https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts']
			]
		},
		{
			name: 'Git and GitHub',
			links: [
				['Git plugin page', 'https://community.obsidian.md/plugins/obsidian-git'],
				[
					'Git plugin settings, in its code',
					'https://github.com/Vinzent03/obsidian-git/blob/master/src/setting/settings.ts'
				],
				[
					'How conflicts happen',
					'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/about-merge-conflicts'
				],
				[
					'Personal account repositories',
					'https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository'
				],
				[
					'Organization repository roles',
					'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization'
				],
				[
					'Organization base permissions',
					'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization'
				],
				[
					'Removing an outside collaborator',
					'https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-outside-collaborators/removing-an-outside-collaborator-from-an-organization-repository'
				]
			]
		},
		{
			name: 'Relay',
			links: [
				['Plans', 'https://relay.md/'],
				['Readme, with plans and self-hosting', 'https://github.com/No-Instructions/Relay#readme'],
				[
					'Server settings, in the code',
					'https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRelay.svelte'
				],
				[
					'Folder settings, in the code',
					'https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRemoteFolder.svelte'
				],
				[
					'Sharing a folder, in the code',
					'https://github.com/No-Instructions/Relay/blob/main/src/components/ShareFolderModalContent.svelte'
				],
				[
					'Joining with a share key, in the code',
					'https://github.com/No-Instructions/Relay/blob/main/src/components/Relays.svelte'
				],
				[
					'How deletions arrive, in the code',
					'https://github.com/No-Instructions/Relay/blob/main/src/SharedFolder.ts'
				],
				['Git sync server', 'https://github.com/No-Instructions/relay-git-sync#readme']
			]
		},
		{
			name: 'People and teams',
			links: [
				['A 12-person studio, August 2025', 'https://news.ycombinator.com/item?id=44958526'],
				['A work team on Git, April 2026', 'https://news.ycombinator.com/item?id=47761920'],
				['A team’s docs in a synced vault, December 2026', 'https://news.ycombinator.com/item?id=51027672'],
				[
					'Obsidian’s own team vault, February 2026',
					'https://news.ycombinator.com/item?id=47202863'
				],
				['Three people on OneDrive, May 2021', 'https://forum.obsidian.md/t/18504/9'],
				['Why one team moved to Git, May 2021', 'https://forum.obsidian.md/t/18504/12'],
				['Settings following teammates, November 2023', 'https://forum.obsidian.md/t/72057'],
				['.obsidian on OneDrive, May 2026', 'https://forum.obsidian.md/t/114262'],
				['Sharing some folders, March 2023', 'https://forum.obsidian.md/t/56306'],
				['Folders for student groups, May 2026', 'https://forum.obsidian.md/t/114452'],
				['Sharing notes without edits, May 2021', 'https://forum.obsidian.md/t/18504/14'],
				['A warning about the Git plugin, April 2026', 'https://news.ycombinator.com/item?id=47757569'],
				['A manager who held back, March 2023', 'https://forum.obsidian.md/t/55994'],
				['Moving team documents to Notion, March 2022', 'https://news.ycombinator.com/item?id=30522258'],
				['Teammates who didn’t use Obsidian, May 2021', 'https://forum.obsidian.md/t/18504/13'],
				['Plugin friction, August 2025', 'https://news.ycombinator.com/item?id=44956158']
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Git releases and downloads', '/plugins/obsidian-git'],
				['Relay releases and downloads', '/plugins/system3-relay'],
				['How can you work together in Obsidian?', '/guides/working-together'],
				['How should you publish your notes?', '/guides/publish-notes'],
				['Undo and back up', '/guides/back-up-and-undo']
			]
		}
	];
</script>

<GuideLayout slug="team-vault" {sources}>
	<svelte:fragment slot="lead"
		>Give the team’s notes a vault or folder of their own, apart from anyone’s private notes, and
		settle early whether everyone may see and change all of it. If they may, start with one team
		vault, and if not, share folders, so that access can differ from one folder to the next. We make Relay, so weigh what we say about it
		with that in mind.</svelte:fragment
	>

	<figure>
		<p class="key small">
			<span class="green">Whole team</span> <span class="some">Some of the team</span>
			<span class="orange">One person only</span>
		</p>
		<p class="question">May everyone see and change everything the team writes?</p>
		<div class="picture">
			<div class="panel">
				<p class="heading">Yes: one team vault (Obsidian Sync or Git)</p>
				<div class="people">
					<div><b>Ana</b><span class="green">Team vault: all notes</span><span class="orange">Ana’s own vault</span></div>
					<div><b>Ben</b><span class="green">Team vault: all notes</span><span class="orange">Ben’s own vault</span></div>
				</div>
				<p>Two vaults each, and links don’t cross from one to the other.</p>
			</div>
			<div class="panel">
				<p class="heading">No: a vault per group, or shared folders (Relay shown)</p>
				<div class="people">
					<div><b>Ana</b><span class="green">Handbook</span><span class="some">Hiring (private)</span><span class="orange">Ana’s notes</span></div>
					<div><b>Ben</b><span class="green">Handbook</span><span class="orange">Ben’s notes</span></div>
				</div>
				<p>One vault each, with private notes beside the team’s shared folders. A folder is open to everyone in the team unless it is made private.</p>
			</div>
		</div>
		<figcaption class="small">Without Relay, separate Git or Sync vaults per group, or a shared drive with folder permissions, also work.</figcaption>
	</figure>

	<div class="picks two">
		<div>
			<h2>One team vault, when everyone may edit everything</h2>
			<p>
				There is one set of plugins and templates to look after, and every link works for everyone.
				Keep it separate from personal vaults, and not nested inside one, because
				<a href={help + 'Files%20and%20folders/How%20Obsidian%20stores%20data.md'}
					>Obsidian advises against vaults within vaults</a
				>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://obsidian.md/help/teams/sync">Obsidian Sync takes up to 20 people</a>.
				<a href="https://news.ycombinator.com/item?id=44958526">A member of a studio of about 12</a>
				said it was working really well without live editing,
				<a href="https://news.ycombinator.com/item?id=47761920">a developer’s team</a> commits notes
				to shared Git repositories, and
				<a href="https://news.ycombinator.com/item?id=51027672">another person moved their team’s docs</a>
				to a synced vault and much preferred it to Jira and Confluence. Someone at Obsidian,
				which sells Sync, says
				<a href="https://news.ycombinator.com/item?id=47202863">their own team uses a shared vault</a>.
				In 2021 <a href="https://forum.obsidian.md/t/18504/9">one of three people sharing through OneDrive</a>
				called it essential, but would not have used it for a larger group, for want of versions and
				permissions.
			</p>
		</div>
		<div>
			<h2>Shared folders, when access differs</h2>
			<p>
				Each person keeps one vault, and the team’s folders sit beside their private notes. With
				<a href="/plugins/system3-relay">Relay</a> you
				<a href="https://github.com/No-Instructions/Relay#readme">choose which folders to share</a>,
				each private folder has its own list of people, and typing is live. It is
				<a href="https://github.com/No-Instructions/Relay#readme">free for up to three people and $5 a month in total for up to six</a>,
				but larger teams, and the role controls, need its Business Starter plan, which
				<a href="https://relay.md/">has no limit on users</a> and costs from $6 a month each.
				<a href="/guides/working-together">Obsidian Sync starts at $4 a month each</a>, paying yearly.
				The notes stay
				<a href="https://github.com/No-Instructions/Relay#readme">ordinary Markdown files on each computer</a>.
			</p>
			<p>
				Without Relay, you can make a separate Sync vault or Git repository for each group, or use a
				<a href="https://obsidian.md/help/teams/sync">shared drive</a> with folder permissions, which
				<a href="https://news.ycombinator.com/item?id=47202863">someone at Obsidian suggests</a> for
				complete control. A drive has no live typing and can leave duplicate copies, one
				<a href="https://forum.obsidian.md/t/18504/12">reason a team gave for moving from Dropbox to Git</a>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				A <a href="https://forum.obsidian.md/t/56306">team leader</a>, a
				<a href="https://forum.obsidian.md/t/114452">researcher with groups of students</a> and
				<a href="https://forum.obsidian.md/t/18504/14">someone sharing with colleagues</a> have asked for
				something like this. We only lean this way. Relay’s readme and code show it is built for this,
				but we haven’t tested it, and we have no account we could check from a team using it.
			</p>
		</div>
	</div>

	<h2>Which way for your team?</h2>
	<p><a href="/guides/working-together">How can you work together in Obsidian?</a> compares the tools.</p>
	<ul>
		<li>
			<strong>A non-technical team</strong> that may all edit everything should use a shared
			Obsidian Sync vault. If people need to type in one note together, or to have different access,
			use Relay. A shared vault
			<a href="https://obsidian.md/help/sync/collaborate">doesn’t count against anyone’s vault limit</a>.
		</li>
		<li>
			<strong>Developers who already use Git</strong> can put the vault in a repository with the
			<a href="/plugins/obsidian-git">Git</a> plugin, as long as they work on computers, since its
			developer calls it
			<a href="https://community.obsidian.md/plugins/obsidian-git">highly unstable on phones</a>.
		</li>
		<li>
			<strong>A company that needs its own server</strong> can use Git on that server, or Relay with
			a self-hosted server on its private network, where notes stay but
			<a href="https://github.com/No-Instructions/Relay#readme">sign-in and permissions still go through Relay</a>.
			Obsidian Sync <a href="https://obsidian.md/help/teams/sync">has no on-premises version</a>.
		</li>
		<li>
			<strong>Many readers and few editors</strong> are best served by a website if the readers only
			need a browser. Obsidian Publish can
			<a href={help + 'Obsidian%20Publish/Security%20and%20privacy.md'}>put a password on a site</a>,
			and <a href={help + 'Obsidian%20Publish/Collaborate%20on%20a%20Publish%20site.md'}>only the owner pays</a>
			while collaborators publish to it (see <a href="/guides/publish-notes">publishing</a>). If
			readers use Obsidian, you can give them Relay’s Reader role on private folders, on the paid
			Business Starter plan, or GitHub’s Read role.
		</li>
	</ul>

	<h2>What happens afterwards</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		The table comes from documentation and code, not from testing by us.
	</p>

	<h2>Keep personal settings from clashing</h2>
	<p>
		A vault keeps its settings, hotkeys, themes and plugins in a hidden folder called
		<a href={help + 'Files%20and%20folders/How%20Obsidian%20stores%20data.md'}><code>.obsidian</code></a>,
		and if the whole folder is synced, one person’s theme
		<a href="https://forum.obsidian.md/t/72057">becomes everyone’s</a>.
	</p>
	<figure>
		<p class="key small">
			<span class="green">Whole team</span> <span class="orange">One person only</span>
		</p>
		<div class="tree">
			<span class="green">Community plugins, and which are on</span>
			<span class="green">Core plugin settings, such as the templates folder</span>
			<span class="orange">Theme, appearance, hotkeys and, for some people, editor preferences</span>
			<span class="orange">Open tabs and layout (<code>workspace.json</code>, <code>workspaces.json</code>)</span>
			<span class="orange">A plugin’s <code>data.json</code>, if it holds a key or password</span>
		</div>
		<figcaption class="small">A sensible split of <code>.obsidian</code>.</figcaption>
	</figure>
	<p>
		<strong>With Git,</strong> save this as <code>.gitignore</code> in the vault before your first commit. Obsidian itself
		<a href={help + 'Files%20and%20folders/How%20Obsidian%20stores%20data.md'}>suggests leaving out the workspace files</a>.
	</p>
	<pre>.obsidian/workspace*.json
.obsidian/appearance.json
.obsidian/hotkeys.json
.obsidian/plugins/*/data.json
.trash/</pre>
	<p>
		Files Git already tracks stay tracked, so remove them once with
		<code>git rm --cached</code> followed by the file’s path. Anyone who already has the vault will
		lose their copy of that file when they next pull, so ask them to copy it first. Plugins keep
		their settings in
		<a href="https://github.com/obsidianmd/obsidian-api/blob/master/obsidian.d.ts"><code>data.json</code></a>,
		which can include a password or key, so the list above leaves them all out. To share one that holds
		no key, add a line such as <code>!.obsidian/plugins/PLUGIN-ID/data.json</code>. A password or key that was
		ever committed stays in the history, so change it. If people want their own editor preferences,
		such as readable line length, leave out <code>.obsidian/app.json</code> as well, although it
		holds other main settings too.
	</p>
	<p>
		<strong>With Obsidian Sync,</strong>
		<a href={help + 'Obsidian%20Sync/Sync%20settings%20and%20selective%20syncing.md'}>these choices are made on each device</a>,
		so ask everyone to open Settings, then Sync, and turn off appearance, themes and hotkeys under
		vault configuration sync, and main settings too if they want their own editor preferences.
	</p>
	<p>
		<strong>With OneDrive, Dropbox or a file server,</strong> each person can instead name their own
		configuration folder, such as <code>.obsidian-ana</code>, under
		<a href={help + 'Files%20and%20folders/Configuration%20folder.md'}>Settings, Files and links, Override config folder</a>.
		A <a href="https://forum.obsidian.md/t/114262">person trying this for a team in 2026</a> found no way
		to set it with a script, and you then look after several sets of plugins. Everyone can still open every one of these folders,
		including any keys in them.
	</p>

	<h2>Give everyone the same plugins and templates</h2>
	<p>
		Choose few plugins and name one person to look after them. Obsidian
		<a href={help + 'Teams/Deploy%20Obsidian%20across%20your%20team.md'}>recommends a standard copy of the configuration folder</a>
		for teams, so set up one vault properly and give newcomers a copy of its <code>.obsidian</code>
		folder, after taking out the workspace files and any plugin <code>data.json</code> that holds a
		password or key. In Sync, you can turn on
		<a href={help + 'Obsidian%20Sync/Sync%20settings%20and%20selective%20syncing.md'}>Active community plugin list and Installed community plugins</a>,
		which are off by default, and restart. The second one also copies each plugin’s settings to
		everyone, including any password or key saved in them, so leave it off and install plugins by
		hand if a plugin holds one. Each person still has to
		<a href={help + 'Extending%20Obsidian/Community%20plugins.md'}>turn on community plugins</a>, and
		plugins don’t update themselves, so pick a day for it.
	</p>
	<p>
		Plugins <a href={help + 'Extending%20Obsidian/Plugin%20security.md'}>can read files and use the internet</a>,
		so anyone who can change a shared <code>.obsidian</code> folder can put code on everyone’s
		computer. For templates, keep a folder of them in the team vault or shared folder, and have each
		person point <a href={help + 'Plugins/Templates.md'}>the Templates folder setting</a> at it.
	</p>

	<h2>Decide who can read and change what</h2>
	<p>
		In a shared Sync vault
		<a href="https://obsidian.md/help/sync/collaborate">everyone has the owner’s permissions</a>,
		except that only the owner can invite people. On GitHub, anyone you add to a repository on a
		personal account
		<a href="https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/permission-levels-for-a-personal-account-repository">can write to it</a>,
		so read-only access needs an organization and its
		<a href="https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/repository-roles-for-an-organization">Read role</a>.
		Access there covers a whole repository, so a restricted folder needs its own. Members of the
		organization also get its
		<a href="https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-repository-roles/setting-base-permissions-for-an-organization">base permissions</a>
		on every repository, so set those to none, or add readers as outside collaborators, if they
		shouldn’t see or change everything.
	</p>
	<p>
		In Relay, a shared folder
		<a href="https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRemoteFolder.svelte">is open to everyone</a>
		who has joined with your share key until you make it private. Switch on
		<a href="https://github.com/No-Instructions/Relay/blob/main/src/components/ShareFolderModalContent.svelte">Private</a> when you share
		a restricted folder, or open its settings and choose Make private before inviting anyone else,
		then add people and pick Member or Reader for each. Someone who is a Reader in one private folder
		can still edit the folders that aren’t private. Private folders and Readers need the
		<a href="https://github.com/No-Instructions/Relay#readme">Business Starter plan</a> or higher.
	</p>
	<p>
		None of the three restricts single notes. Put anything sensitive in a private folder in Relay, in
		a separate repository with Git, or in a separate vault with Sync, because a folder inside a
		shared Sync vault or repository is open to everyone who has it.
	</p>

	<h2>Stop people overwriting each other</h2>
	<p>With any tool, give each meeting and project its own note.</p>
	<ul>
		<li>
			<strong>Sync</strong> merges clashing edits by default, which
			<a href={help + 'Obsidian%20Sync/Troubleshoot%20Obsidian%20Sync.md'}>can duplicate text</a>. You
			can choose “Create conflict file” instead, on every device. Avoid settings that create the same
			note whenever Obsidian starts, since Sync may then keep the downloaded copy without merging
			yours, which you can get back from File recovery.
		</li>
		<li>
			<strong>Git:</strong> in the Git plugin, set
			<a href="https://github.com/Vinzent03/obsidian-git/blob/master/src/setting/settings.ts">Auto commit-and-sync interval and Pull on startup</a>.
			Edits to the same lines
			<a href="https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/addressing-merge-conflicts/about-merge-conflicts">have to be sorted out by hand</a>.
			One person warns that the plugin
			<a href="https://news.ycombinator.com/item?id=47757569">overwrote changes from other devices</a>.
		</li>
		<li>
			<strong>Relay</strong>
			<a href="https://github.com/No-Instructions/Relay#readme">merges edits as you type</a>, and
			offline edits when you reconnect.
		</li>
	</ul>
	

	<h2>Bring someone in</h2>
	<ul>
		<li>
			<strong>Sync:</strong> the owner opens Settings, Sync, manages the remote vault’s sharing and
			<a href="https://obsidian.md/help/sync/collaborate">invites their email</a>. The newcomer needs
			their own Sync subscription and the encryption password if the vault has one. They connect,
			<a href={help + 'Obsidian%20Sync/Set%20up%20Obsidian%20Sync.md'}>choose their sync settings before starting to sync</a>,
			restart, and only then start.
		</li>
		<li>
			<strong>Git:</strong> add them to the repository, have them clone it, open the folder as a
			vault and turn on community plugins.
		</li>
		<li>
			<strong>Relay:</strong> they install the plugin, sign in, enter your share key under
			<a href="https://github.com/No-Instructions/Relay/blob/main/src/components/Relays.svelte">Join a Relay Server</a> and add the shared folder to their vault. Send the key privately, and turn key sharing off once
			everyone has joined.
		</li>
	</ul>
	<p>
		Before using the real vault, rehearse with two people and a test folder by editing offline, deleting and restoring, and removing one of you.
	</p>

	<h2>Remove someone</h2>
	<p>
		No tool here can take back what is already on someone’s computer, so treat removal as stopping
		future access, and change any passwords written in the notes.
	</p>
	<ul>
		<li>
			<strong>Sync:</strong> in the same sharing screen,
			<a href="https://obsidian.md/help/sync/collaborate">remove the user</a>.
		</li>
		<li>
			<strong>GitHub:</strong> remove their access to the repository, and if they are a member of your
			organization, check that a team or the base permissions don’t still let them in. Their private
			forks are deleted, but
			<a href="https://docs.github.com/en/organizations/managing-user-access-to-your-organizations-repositories/managing-outside-collaborators/removing-an-outside-collaborator-from-an-organization-repository">their local clone stays</a>.
		</li>
		<li>
			<strong>Relay:</strong> in the server’s settings, edit Users and
			<a href="https://github.com/No-Instructions/Relay/blob/main/src/components/ManageRelay.svelte">Kick</a>
			them. Then, under Sharing, rotate the share key or turn key sharing off, because
			<a href="https://github.com/No-Instructions/Relay#readme">the old key would let them rejoin</a>. To take away one private folder only,
			open its settings, edit its users and remove them there.
		</li>
	</ul>

	<h2>Get back a deleted folder</h2>
	<p>
		<strong>With Sync,</strong> open Settings, Sync, view Deleted files, tick the notes (shift-click
		selects a range) and
		<a href={help + 'Obsidian%20Sync/Version%20history.md'}>restore them</a>. Deleted notes are kept
		for a month on the Standard plan and a year on Plus, but attachments only get two weeks of old
		versions, so restore a deleted one quickly.
	</p>
	<p>
		<strong>With Git,</strong> stop before you change anything else. Pull the latest changes so that the
		deletion is on your computer. If the pull reports a conflict, sort that out first. Then turn off the
		Git plugin so that it doesn’t commit or sync while you work, and copy the whole vault folder
		somewhere safe. Then open a terminal or PowerShell in
		the vault folder and run these commands, with your folder in place of
		<code>Team/Old project</code>. They commit the vault as it is now and list the commits that
		removed notes from that folder, newest first.
	</p>
	<pre class="wrap">git add -A
git commit -m "Before restoring"
git log --diff-filter=D --no-renames --name-only --oneline -- "Team/Old project"</pre>
	<p>
		If Git says there is nothing to commit, carry on. Each commit in the list starts with a short code, and a long list closes when you press q. For
		each commit that belongs to this accident, starting with the newest, put its code in both places
		where <code>1a2b3c4</code> stands and run the next command. It brings back only the notes that are
		missing, as they were just before that commit, and leaves the notes you still have alone.
	</p>
	<pre class="wrap">git diff --name-only --no-renames --diff-filter=D 1a2b3c4~1 -- "Team/Old project" | git restore --source=1a2b3c4~1 --staged --worktree --pathspec-from-file=-</pre>
	<p>
		Before you commit, read through the folder, bearing in mind that a note someone had moved
		elsewhere may now exist twice. When it looks right, turn the plugin back on, then commit and sync. We
		tried these commands in a throwaway repository on Linux, but not on Windows or a Mac.
	</p>
	<p>
		<strong>With Relay,</strong> when a teammate’s deletion reaches your computer, the plugin
		<a href="https://github.com/No-Instructions/Relay/blob/main/src/SharedFolder.ts">moves the files to the hidden <code>.trash</code> folder</a>
		in your vault. Ask whoever
		deleted it to look in their computer’s trash first, because that may still hold the folder whole.
		In a teammate’s <code>.trash</code>, the notes can turn up loose, without their folders and with
		numbers added to repeated names, so putting them back can take a while. We haven’t tested whether
		moving them back shares them again. If you run your own Relay Server, you can also set up
		<a href="https://github.com/No-Instructions/relay-git-sync#readme">Relay’s Git sync</a>
		beforehand, which keeps a history of shared folders in Git.
	</p>
	<p>
		Backups are covered in
		<a href="/guides/back-up-and-undo">how to undo changes and back up your vault</a>.
	</p>

	<h2>Keep notes findable and current</h2>
	<p>
		Make one home note that links to the main areas, and ask that each note that can go stale has an
		<code>owner</code> and a <code>reviewed</code> date in its properties. Then save this as
		<code>Needs a check.base</code> to list notes in the <code>Team</code> folder that nobody has
		reviewed for 90 days.
	</p>
	<pre>filters:
  and:
    - file.inFolder("Team")
    - file.ext == "md"
views:
  - type: table
    name: Needs a check
    filters:
      or:
        - '!reviewed.isTruthy()'
        - 'reviewed &lt; today() - "90d"'
    order:
      - file.name
      - owner
      - reviewed</pre>
	<p>
		Bases is built in, and its
		<a href={help + 'Bases/Functions.md'}>functions are listed in Obsidian’s help</a>. Go through the
		list once a month and update, archive or delete what is on it. Give <code>reviewed</code> the Date type (click its icon, then Property type) and fill in the date
		field in the order it shows. In Source mode, write <code>reviewed: 2026-12-24</code>. A date saved as
		other text may never show up. If your folder isn’t called
		<code>Team</code>, change that line.
	</p>

	<h2>When to choose something else</h2>
	<p>Obsidian is a poor fit when any of these is true.</p>
	<ul>
		<li>
			People must work in a browser or can’t install software, because Obsidian
			<a href={help + 'Teams/Deploy%20Obsidian%20across%20your%20team.md'}>is not a web app</a>. A wiki
			or an online editor suits them better.
		</li>
		<li>
			Security rules demand single sign-on or certifications for the app. Obsidian says it
			<a href={help + 'Teams/Security%20considerations%20for%20teams.md'}>does not support SSO or hold ISO 27001</a>.
		</li>
		<li>You need permissions on single notes, or nobody will look after plugins and removals.</li>
	</ul>
	<p>
		Some people have decided against it, though several of these accounts are old. A manager of a
		large engineering team
		<a href="https://forum.obsidian.md/t/55994">was unlikely to go on after a 2023 trial</a>, one
		person began <a href="https://news.ycombinator.com/item?id=30522258">moving team documents to Notion</a>,
		another <a href="https://forum.obsidian.md/t/18504/13">stopped using Obsidian for some work</a>
		because teammates didn’t use it, and a solo user
		<a href="https://news.ycombinator.com/item?id=44956158">couldn’t imagine agreeing on plugins with a team</a>.
	</p>

	<h2>What would change this advice</h2>
	<p>
		Folder permissions or live editing in Sync would widen what one vault can do, and accounts from teams that use shared folders would change our confidence in them.
	</p>
</GuideLayout>

<style lang="postcss">
	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
	}
	.question {
		margin-bottom: 10px;
		font-weight: 600;
	}
	.key span {
		display: inline-block;
		margin-right: 6px;
		padding: 2px 10px;
		border-radius: 6px;
		color: hsl(var(--foreground));
	}
	.some {
		@apply bg-sky-100 dark:bg-sky-950;
	}
	.people {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 14px;
		margin: 12px 0 14px;
	}
	.people div,
	.tree {
		display: grid;
		gap: 6px;
		align-content: start;
	}
	.people span,
	.tree span {
		padding: 6px 10px;
		border-radius: 6px;
	}
	.tree {
		max-width: 680px;
		font-size: 15px;
	}
	@media (max-width: 860px) {
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
