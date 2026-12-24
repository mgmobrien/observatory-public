<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const columns = ['Linked note', 'Embedded note', 'Unused photo', 'On GitHub'];
	type State = 'safe' | 'name' | 'leak';
	const routes: { name: string; note: string; cells: [State, string][] }[] = [
		{
			name: 'Publish',
			note: 'Obsidian’s own',
			cells: [
				['name', 'Name only'],
				['name', 'Name only'],
				['safe', 'No'],
				['safe', 'Nothing']
			]
		},
		{
			name: 'Digital Garden',
			note: 'plugin',
			cells: [
				['name', 'Name only'],
				['leak', 'Its text'],
				['safe', 'No'],
				['name', 'Published pages']
			]
		},
		{
			name: 'Quartz',
			note: 'whole vault, as it comes',
			cells: [
				['leak', 'All of it'],
				['leak', 'All of it'],
				['leak', 'Yes'],
				['leak', 'All of it']
			]
		},
		{
			name: 'Quartz',
			note: 'set up as below',
			cells: [
				['name', 'Name only'],
				['name', 'Name only'],
				['safe', 'No'],
				['name', 'That folder']
			]
		}
	];

	const options = ['Obsidian Publish', 'Digital Garden', 'Quartz'];
	const rows = [
		[
			'What you pay',
			'$8 a month for each site billed yearly, or $10 month to month (December 2026)',
			'Free plugin, and its readme sets you up with free hosting',
			'Free software, with free hosting available'
		],
		[
			'What goes online',
			'Notes you tick, or that a property or an included folder selects for you',
			'Notes with dg-publish, plus whatever they embed',
			'Everything in its content folder, until you say otherwise'
		],
		[
			'Attachments',
			'Those linked from chosen notes are selected for you',
			'Those your published pages use',
			'All of them, until you change a setting'
		],
		[
			'Where your files sit',
			'On Obsidian’s service, with no repository',
			'In a GitHub repository, which you can keep private',
			'In a GitHub repository, including notes the site leaves out'
		],
		[
			'Password',
			'One or more for the whole site',
			'We found none in its readmes',
			'Per page, with the password written in the note'
		],
		[
			'See it before it is public',
			'Set a site password before the first upload',
			'Export to a folder and run the site on your computer',
			'Run the site on your computer with one command'
		],
		[
			'Dataview queries',
			'Do not work by default',
			'Worked out from your vault when you publish',
			'We did not check'
		],
		[
			'Publishing from',
			'Inside Obsidian, including on a phone',
			'Inside Obsidian',
			'A terminal on a computer, or the Quartz Syncer plugin'
		],
		['Latest release', 'Updated by Obsidian', 'December 2026', 'December 2026']
	];

	/** Releases per month in 2026, to December 22, from our daily records. */
	const releases = [
		{
			name: 'Digital Garden',
			id: 'digitalgarden',
			months: [4, 7, 3, 12, 0, 2, 5, 12, 10, 15, 0, 7]
		},
		{
			name: 'Quartz Syncer',
			id: 'quartz-syncer',
			months: [3, 0, 5, 8, 11, 5, 0, 4, 12, 1, 1, 0]
		},
		{
			name: 'Share Note',
			id: 'share-note',
			months: [1, 0, 0, 0, 3, 6, 0, 0, 2, 1, 0, 0]
		},
		{
			name: 'Webpage HTML Export',
			id: 'webpage-html-export',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
			empty: 'None since July 2025'
		}
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian Publish',
			links: [
				['Price', 'https://obsidian.md/publish'],
				['Set up Publish', 'https://obsidian.md/help/publish/setup'],
				['Publish and unpublish notes', 'https://obsidian.md/help/publish/publish'],
				['Security and privacy', 'https://obsidian.md/help/publish/security'],
				['Limitations', 'https://obsidian.md/help/publish/limitations'],
				[
					'Forum: hidden text is still in the source, staff reply, August 2024',
					'https://forum.obsidian.md/t/comment-out-for-publish-only/23855/5'
				]
			]
		},
		{
			name: 'Digital Garden and Share Note',
			links: [
				['Digital Garden plugin readme', 'https://github.com/oleeskild/obsidian-digital-garden'],
				['Digital Garden site template', 'https://github.com/oleeskild/digitalgarden'],
				[
					'Digital Garden code that copies embedded notes',
					'https://github.com/oleeskild/obsidian-digital-garden/blob/2.103.7/src/compiler/GardenPageCompiler.ts'
				],
				['Share Note readme', 'https://github.com/alangrainger/share-note'],
				['Share Note questions', 'https://github.com/alangrainger/share-note/blob/main/docs/faq.md']
			]
		},
		{
			name: 'Quartz and GitHub',
			links: [
				[
					'Private pages',
					'https://github.com/jackyzha0/quartz/blob/v5/docs/features/private%20pages.md'
				],
				[
					'Installation',
					'https://github.com/jackyzha0/quartz/blob/v5/docs/getting-started/installation.md'
				],
				[
					'What the sync command does',
					'https://github.com/jackyzha0/quartz/blob/v5/docs/cli/sync.md'
				],
				['Hosting', 'https://github.com/jackyzha0/quartz/blob/v5/docs/hosting.md'],
				[
					'Publishing only marked notes',
					'https://github.com/jackyzha0/quartz/blob/v5/docs/plugins/ExplicitPublish.md'
				],
				[
					'What is new in Quartz 5',
					'https://github.com/jackyzha0/quartz/blob/v5/docs/getting-started/whats-new.md'
				],
				['Quartz Syncer readme', 'https://github.com/saberzero1/quartz-syncer'],
				[
					'GitHub Pages availability and visibility',
					'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages'
				]
			]
		},
		{
			name: 'People who publish',
			links: [
				['iammjm on Hacker News, December 2026', 'https://news.ycombinator.com/item?id=50836015'],
				['dSebastien on Hacker News, 2024', 'https://news.ycombinator.com/item?id=41326111'],
				['bayindirh on Hacker News, 2025', 'https://news.ycombinator.com/item?id=45753320'],
				['microtonal on Hacker News, 2025', 'https://news.ycombinator.com/item?id=43772509'],
				['tombert on Hacker News, 2026', 'https://news.ycombinator.com/item?id=47757801'],
				['eamag on Hacker News, 2025', 'https://news.ycombinator.com/item?id=43265005'],
				[
					'Forum: Digital Garden user, January 2025',
					'https://forum.obsidian.md/t/centering-and-scaling-svgs-with-the-obsidian-digital-garden-plugin/94899'
				],
				[
					'Forum: Quartz or Digital Garden, August 2026',
					'https://forum.obsidian.md/t/quartz-vs-digital-garden-plugin/116884/2'
				],
				[
					'Forum: a separate folder for published notes, 2023',
					'https://forum.obsidian.md/t/ability-to-see-within-desktop-read-edit-view-whether-or-not-a-note-is-currently-public-via-obsidian-publish/48637/4'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Digital Garden releases and downloads', '/plugins/digitalgarden'],
				['Quartz Syncer releases and downloads', '/plugins/quartz-syncer'],
				['Share Note releases and downloads', '/plugins/share-note'],
				['Webpage HTML Export releases and downloads', '/plugins/webpage-html-export']
			]
		}
	];
</script>

<GuideLayout slug="publish-notes" {sources}>
	<svelte:fragment slot="lead"
		>Pay for Obsidian Publish if you want to tick some notes in Obsidian and have them online with
		the least setup. To do it for free, use the Digital Garden plugin if you want to publish from
		inside Obsidian, or Quartz if you are happy working in a terminal. Whichever you choose, keep the notes meant for the web in their own folder, and
		never let them embed a private note.</svelte:fragment
	>

	<figure>
		<div class="vault">
			<p><b>You share <code>Garden plan.md</code>.</b> It says:</p>
			<p>
				<code>See [[Money worries]]</code> and <code>![[Diary]]</code>
			</p>
			<p class="small">
				Your vault also holds a photo, <code>passport.jpg</code>, that the note never mentions. What
				can a stranger get?
			</p>
		</div>
		<div class="scroller">
			<table class="grid-table">
				<thead>
					<tr
						><td></td>{#each columns as c}<th scope="col">{c}</th>{/each}</tr
					>
				</thead>
				<tbody>
					{#each routes as { name, note, cells }}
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
			“Linked note” is Money worries, “Embedded note” is Diary and “Unused photo” is the passport.
			“Name only” means the words of the link show, but not the note itself. The last column is what reaches a GitHub
			repository, where anyone can read it if the repository is public: the published pages, their files and their properties for Digital Garden, and the whole content folder for Quartz. The invented example is
			worked out from each tool’s documentation and code, and we have not run it. Obsidian’s help does not say what Publish shows in place of Diary, so that cell is our best guess.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Pay for Obsidian Publish</h2>
			<p>
				You tick notes in a list and press Publish, and Obsidian hosts them, with no repository or
				build to look after. It costs
				<a href="https://obsidian.md/publish"
					>$8 a month for each site billed yearly, or $10 month to month</a
				>, as of December 2026. Obsidian’s help says
				<a href="https://obsidian.md/help/publish/security"
					>only the notes you choose are sent to its servers</a
				>. Dataview and other plugins that draw from code blocks
				<a href="https://obsidian.md/help/publish/limitations">do not work there by default</a>.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://news.ycombinator.com/item?id=50836015">iammjm</a> moved to it from Quartz
				because it is one button and works from any device, and
				<a href="https://news.ycombinator.com/item?id=41326111">dSebastien</a> and
				<a href="https://news.ycombinator.com/item?id=45753320">bayindirh</a> use it too. On the
				other side, <a href="https://news.ycombinator.com/item?id=43772509">microtonal</a> passed it over
				because some pages loaded far too slowly.
			</p>
		</div>
		<div>
			<h2>Free from inside Obsidian: Digital Garden</h2>
			<p>
				<a href="/plugins/digitalgarden">Digital Garden</a> sends notes marked
				<code>dg-publish: true</code> to your own GitHub repository, and a host such as Vercel
				<a href="https://github.com/oleeskild/obsidian-digital-garden">turns it into a site</a>.
				Linked notes are never published for you, but
				<a
					href="https://github.com/oleeskild/obsidian-digital-garden/blob/2.103.7/src/compiler/GardenPageCompiler.ts"
					>by our reading of the code an embedded note is copied onto the page</a
				>, marked or not, along with the pictures and PDFs inside it, so search each note for <code>![[</code> before you publish it.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It needs a GitHub account and an access token, which is more setup than Publish. We found
				few recent accounts, among them a forum member who said it had been
				<a
					href="https://forum.obsidian.md/t/centering-and-scaling-svgs-with-the-obsidian-digital-garden-plugin/94899"
					>working great</a
				>
				and another who
				<a href="https://forum.obsidian.md/t/quartz-vs-digital-garden-plugin/116884/2"
					>guessed it would be easier to start with than Quartz</a
				>, without having used Quartz. The same person called it “maintained-ish”, with changes every few months, and had frozen their own customised copy. It has had many releases since.
			</p>
		</div>
		<div>
			<h2>Free if you’re happy in a terminal: Quartz</h2>
			<p>
				Quartz is a separate program that builds a website from a folder of notes, and you can
				<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/getting-started/installation.md"
					>look at the result on your own computer</a
				>
				before anything goes online. As it comes it publishes your notes unless they are marked as drafts
				or sit in folders it skips, along with
				<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/features/private%20pages.md"
					>every image, recording and PDF in the folder</a
				>, so it needs the settings below.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				<a href="https://news.ycombinator.com/item?id=47757801">tombert</a> found it great for a
				blog on Cloudflare, and
				<a href="https://news.ycombinator.com/item?id=43265005">eamag</a> publishes with it the same way.
				It asks more of you, and iammjm, above, found that it took several steps and only worked on one
				device. An AI assistant can walk you through the commands.
			</p>
		</div>
	</div>

	<h2>Four ways private things get out</h2>
	<ul>
		<li>
			<strong>A public repository.</strong> Leaving a note off a Quartz site does not keep it off
			GitHub, and
			<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/features/private%20pages.md"
				>Quartz’s own documentation warns about this</a
			>. Make the repository private. On a free GitHub account,
			<a
				href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages"
				>GitHub Pages works only from a public repository</a
			>, so use another host. The website itself is public either way.
		</li>
		<li>
			<strong>A whole vault handed to Quartz.</strong> If you link its content folder to your vault,
			the <code>sync</code> command copies what is there into the repository. Give it a folder that holds
			only public notes and their images.
		</li>
		<li>
			<strong>Embeds and queries.</strong> Digital Garden copies embedded notes and the files inside them, and it
			<a href="https://github.com/oleeskild/obsidian-digital-garden">runs Dataview queries</a> when you
			publish, so a query can list titles or properties of private notes. It also sends a published note’s
			properties to the repository.
		</li>
		<li>
			<strong>Text you thought was hidden.</strong> Obsidian’s staff have said that text hidden on a
			Publish page with a style rule
			<a href="https://forum.obsidian.md/t/comment-out-for-publish-only/23855/5"
				>can still be read in the page’s source</a
			>. We could not confirm what Publish does with <code>%%</code> comments, so delete anything sensitive
			instead of hiding it.
		</li>
	</ul>
	<p>
		A link to a private note also shows that note’s name, on all three, and an embed of one can show it
		on Publish and Quartz. If the name alone would give
		something away, remove the link.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From Obsidian’s pages on
		<a href="https://obsidian.md/help/publish/publish">publishing</a>,
		<a href="https://obsidian.md/help/publish/security">security</a> and
		<a href="https://obsidian.md/help/publish/limitations">limits</a>, the Digital Garden
		<a href="https://github.com/oleeskild/obsidian-digital-garden">plugin</a> and
		<a href="https://github.com/oleeskild/digitalgarden">template</a> readmes, Quartz’s pages on
		<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/features/private%20pages.md"
			>private pages</a
		>
		and <a href="https://github.com/jackyzha0/quartz/blob/v5/docs/hosting.md">hosting</a>, and the
		<a href="https://github.com/saberzero1/quartz-syncer">Quartz Syncer readme</a>.
	</p>

	<h2>Digital Garden and Quartz Syncer release most often</h2>
	<MonthlyReleases rows={releases} start={2026} />
	<p class="small mt-3">
		Releases per month in 2026, to December 22, from our daily records.
		<a href="/plugins/webpage-html-export">Webpage HTML Export</a>, which saves notes as web pages,
		has had no release since July 2025. Quartz itself is not an Obsidian plugin, so it is not shown.
		It
		<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/getting-started/whats-new.md"
			>moved to a rebuilt version 5</a
		> in 2026, and guides written for version 4 will not match what you see.
	</p>

	<h2>What people did</h2>
	<ul>
		<li>
			One Publish user
			<a
				href="https://forum.obsidian.md/t/ability-to-see-within-desktop-read-edit-view-whether-or-not-a-note-is-currently-public-via-obsidian-publish/48637/4"
				>moved published notes into their own folder</a
			>
			and excluded the other folders, which made it harder to publish private ones by accident.
		</li>
		<li>
			iammjm <a href="https://news.ycombinator.com/item?id=50836015">left Quartz for Publish</a>,
			guessing that doing it yourself might not even be much cheaper once your effort is counted.
		</li>
		<li>
			tombert, who uses Obsidian mostly for a blog built with Quartz,
			<a href="https://news.ycombinator.com/item?id=47757801"
				>finds it easy to keep links and attachments right</a
			>.
		</li>
	</ul>

	<h2>How to try each one</h2>
	<p>
		For any of them, start by making a folder called <code>Public</code> in your vault. Copy into it only
		what you want strangers to read, including the images, and try it first with one harmless note.
	</p>
	<div class="three">
		<div>
			<h3>Obsidian Publish</h3>
			<p>
				Log in under Settings, General, turn on Publish under Settings, Core plugins, and buy a subscription. Run <code
					>Publish: Publish changes...</code
				>
				and
				<a href="https://obsidian.md/help/publish/setup">create a site</a>. Before uploading, open
				the site options and
				<a href="https://obsidian.md/help/publish/security">add a password</a>. Then tick your notes
				under New and publish.
			</p>
			<p>
				Read the list before you confirm. <b>Add linked</b> pulls in linked notes, private ones too unless you have excluded them, included folders are selected for you, and a note with <code>publish: true</code>
				<a href="https://obsidian.md/help/publish/publish"
					>is selected even from an excluded folder</a
				>. Open the site in a private window, and remove the password only when you are happy, since
				that makes the whole site public. To take a note down, select it under Unchanged and press
				Publish.
			</p>
		</div>
		<div>
			<h3>Digital Garden</h3>
			<p>
				Follow the <a href="https://github.com/oleeskild/obsidian-digital-garden">plugin readme</a>:
				use the template’s Deploy to Vercel button, then check on GitHub that the new repository is
				private. Create a fine-grained token limited to that one repository, with read and write
				access to Contents and Pull requests. Put it, your GitHub username and the repository name
				into the plugin’s settings, and paste the token nowhere else.
			</p>
			<p>
				Give one note these properties:
			</p>
			<pre class="wrap">---
dg-home: true
dg-publish: true
---</pre>
			<p>
				The site is public as soon as it builds, so look first if you can. On a computer with Node 22,
				clone your repository, run <code>npm install</code> in it, set its path under Local Export in
				the plugin, run <code>Export Garden to Local Folder</code> and then <code>npm run dev</code>.
				When it looks right, or straight away if you skip the preview, run <code>Digital Garden: Publish Active Note</code>. To
				take a note down, use <code>Digital Garden: Open Publication Center</code>, since removing
				the property does not by itself delete the page.
			</p>
		</div>
		<div>
			<h3>Quartz</h3>
			<p>
				You need Git and Node 22.22 or later. On the Quartz repository, choose Use this template,
				<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/getting-started/installation.md"
					>make the new repository private</a
				>, clone it and run these inside it, with your own folder’s path:
			</p>
			<pre class="wrap">npm i
npx quartz create --template obsidian --strategy symlink --source ~/Documents/MyVault/Public</pre>
			<p>
				It will ask for the address the site will have. Then, in <code>quartz.config.yaml</code>,
				make these two changes:
			</p>
			<pre class="wrap">configuration:
  publishAssets: referenced   # add this line

plugins:
  - source: "@quartz-community/explicit-publish"
    enabled: true             # change false to true</pre>
			<p>
				Now only notes with <code>publish: true</code> are built, plus <strong>any canvas or base that one of them links to or embeds</strong>. Those <a href="https://github.com/jackyzha0/quartz/blob/v5/docs/plugins/ExplicitPublish.md">cannot be marked</a>, and the text on a canvas’s cards goes online, so keep them out of the folder. Give the folder an
				<code>index.md</code> with that property as its front page, then run
				<code>npx quartz build --serve</code> and open <code>http://localhost:8080</code>. The
				<code>public</code> folder holds everything the site will serve, so ask your AI assistant to
				search it for a phrase that appears only in a private note. Look through
				<code>content</code> too, since all of it goes to GitHub.
			</p>
			<p>
				When it is right, run <code>npx quartz sync --no-pull</code> the first time and
				<code>npx quartz sync</code> after that, which
				<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/cli/sync.md"
					>commits the project and force-pushes it</a
				>. Then connect the repository to a host by following
				<a href="https://github.com/jackyzha0/quartz/blob/v5/docs/hosting.md">the hosting steps</a>.
				Deleting a note later does not remove it from the repository’s history.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>To send someone a single note,</strong>
			<a href="/plugins/share-note">Share Note</a>
			<a href="https://github.com/alangrainger/share-note">gives it a web link</a> and encrypts the
			text by default, with the key in the link, so anyone who gets the link can read it.
			<strong>Images and other attachments are not encrypted</strong>. Look at the shared page,
			because it shows the note as Obsidian renders it, embeds and query results included. Remove it
			with <code>Delete this shared note</code>. We have the maker’s documentation and few accounts
			of use.
		</li>
		<li>
			<strong>To use Quartz without typing sync commands,</strong>
			<a href="/plugins/quartz-syncer">Quartz Syncer</a>
			<a href="https://github.com/saberzero1/quartz-syncer">publishes marked notes from Obsidian</a>
			to a Quartz repository. You still set up the repository and host, and we have not checked what it
			uploads for embedded notes.
		</li>
		<li>
			<strong>If you want Digital Garden without GitHub,</strong> its maker runs a hosted service,
			Forestry.md, which the
			<a href="https://github.com/oleeskild/obsidian-digital-garden">readme calls an open beta</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		We would rank Digital Garden higher among the free choices if it stopped copying unmarked notes
		that are embedded, and Quartz higher if a new site published only the notes you marked, and only the files they use. A lower price or a preview before upload would strengthen the case for Publish,
		and more accounts from people who have run any of these for a few months would make us surer.
	</p>
</GuideLayout>

<style lang="postcss">
	.vault {
		margin-bottom: 12px;
	}
	.vault p {
		margin-bottom: 6px;
	}
	.scroller {
		overflow-x: auto;
		padding: clamp(10px, 2.5vw, 28px);
		border-radius: 14px;
		background: hsl(var(--muted));
	}
	.vault code {
		overflow-wrap: anywhere;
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
	.safe {
		@apply bg-emerald-200 text-emerald-950 dark:bg-emerald-900 dark:text-emerald-100;
	}
	.leak {
		@apply bg-orange-300 text-orange-950 dark:bg-orange-900 dark:text-orange-100;
	}
	.name {
		@apply bg-yellow-100 text-yellow-950 dark:bg-yellow-900 dark:text-yellow-100;
	}
	@media (max-width: 600px) {
		.scroller {
			padding: 10px 6px;
		}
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
		.grid-table small {
			font-size: 11px;
		}
	}
</style>
