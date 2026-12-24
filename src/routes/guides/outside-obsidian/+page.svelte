<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const forum = 'https://forum.obsidian.md/t';
	const sn = 'https://github.com/alangrainger/share-note/blob/main';
	const pd = 'https://github.com/peerdraft/obsidian-plugin';
	const gd = 'https://github.com/kwanum/obsidian-docs-sync';
	const help = 'https://github.com/obsidianmd/obsidian-help/blob/master/en';

	const link = {
		snFirst: `${sn}/docs/sharing-your-first-note.md`,
		snFaq: `${sn}/docs/faq.md`,
		snEncrypt: `${sn}/docs/notes/encryption.md`,
		snServer: 'https://github.com/note-sx/server/blob/main/app/src/v1/File.ts',
		snCapture: `${sn}/src/pipeline/share-service.ts`,
		snDelete: `${sn}/src/main.ts`,
		snFree:  `${forum}/share-my-note-with-link/67384/4`,
		davidrsim: `${forum}/share-note-plugin-share-individual-notes-with-full-support-for-themes-images-dataview-callouts-and-more/42788/86`,
		storm: `${forum}/share-note-plugin-share-individual-notes-with-full-support-for-themes-images-dataview-callouts-and-more/42788/169`,
		files: `${forum}/share-note-plugin-share-individual-notes-with-full-support-for-themes-images-dataview-callouts-and-more/42788/158`,
		device: `${forum}/share-note-plugin-share-individual-notes-with-full-support-for-themes-images-dataview-callouts-and-more/42788/179`,
		pdReadme: pd,
		pdShare: `${pd}/blob/main/src/sharedEntities/sharedDocument.ts`,
		pdMenu: `${pd}/blob/main/src/ui/createMenu.ts`,
		pdPrice: 'https://www.peerdraft.app/',
		pdPrivacy: 'https://www.peerdraft.app/privacy',
		pdBrowser: 'https://www.peerdraft.app/documentation/how-to-guides/collaborating-in-your-browser',
		hashem: `${forum}/allowing-collaborators-to-collapse-drag-and-drop-on-the-web/112379`,
		gdocsMd: 'https://support.google.com/docs/answer/12014036',
		gdocsSuggest: 'https://support.google.com/docs/answer/6033474',
		gdocsShare: 'https://support.google.com/docs/answer/2494822',
		pandoc: 'https://github.com/jgm/pandoc/blob/main/MANUAL.txt',
		aydm: `${forum}/easy-way-to-share-obsidian-notes-with-people-via-google-docs/33221`,
		craig: `${forum}/easy-way-to-share-obsidian-notes-with-people-via-google-docs/33221/6`,
		gdReadme: gd,
		gdCode: `${gd}/blob/main/src/sync.ts`,
		syncShare: `${help}/Obsidian%20Sync/Collaborate%20on%20a%20shared%20vault.md`,
		comments: `${help}/Editing%20and%20formatting/Basic%20formatting%20syntax.md`,
		notecolab: 'https://github.com/felixleopold/notecolab',
		notecolabPrice: 'https://notecolab.com/pricing',
		jotbird: 'https://github.com/jotbirdhq/obsidian-jotbird',
		jotbirdPrice: 'https://www.jotbird.com/pro',
		hedgesync: 'https://github.com/tionis/obsidian-hedgesync',
		screen: 'https://community.obsidian.md/plugins/screengarden-obsidian'
	};

	const options = ['Share Note', 'Peerdraft', 'Upload a copy yourself', 'Google Docs Sync'];
	const rows = [
		[
			'What the other person can do',
			'Read',
			'Read and edit in a browser',
			'Comment, suggest or edit in Google Docs or Word',
			'Comment or edit in Google Docs'
		],
		[
			'Their account',
			'None',
			'None',
			'Whatever Google or Word asks of them',
			'Whatever Google asks of them'
		],
		[
			'Changes back in your note',
			'Nothing to bring back',
			'By themselves, into the copy you share',
			'You copy them in',
			'Edits by themselves, while Obsidian is open; comments and suggestions stay in the Doc'
		],
		[
			'Where the text is stored',
			'note.sx or your own server',
			'Peerdraft’s servers, where Peerdraft can read it',
			'With Google, or wherever you send the file',
			'With Google'
		],
		[
			'What you should expect to lose',
			'Links to notes you haven’t shared, embedded PDFs and files over 5 MB',
			'Your theme and images; other notes are out of their reach',
			'Note links, embeds, callouts and Word comments',
			'Note links, embeds, callouts and images'
		],
		[
			'How you stop',
			'Delete the shared page; images stay online',
			'Stop syncing for everyone',
			'Remove their access; a sent file stays with them',
			'Remove their access in Google'
		],
		[
			'Price',
			'Free',
			'Free for 10 notes, then $5 a month billed yearly',
			'No plugin needed, and Pandoc is free',
			'Free plugin'
		],
		['Your side on a phone', 'Yes', 'Yes', 'Google Docs not checked, Pandoc no', 'No'],
		['Latest release', 'October 2026', 'November 2026', 'No plugin', 'July 2026']
	];

	// Versions that were new when they appeared, per month from January 2025
	const releases = [
		{
			name: 'Share Note',
			id: 'share-note',
			months: [0, 2, 5, 0, 0, 0, 0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 3, 6, 0, 0, 2, 1, 0, 0]
		},
		{
			name: 'Peerdraft',
			id: 'peerdraft',
			months: [0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 3, 1, 1, 4, 0, 4, 1, 0]
		},
		{
			name: 'Note Colab',
			id: 'notecolab',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 4, 3, 0, 0]
		},
		{
			name: 'Google Docs Sync',
			id: 'google-docs-sync',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0]
		}
	];

	const back =
		'pandoc "Their file.docx" -t gfm --wrap=none --extract-media="From them media" -o "From them.md"';

	const sources: SourceGroup[] = [
		{
			name: 'Share Note',
			links: [
				['Sharing your first note', link.snFirst],
				['Questions and answers', link.snFaq],
				['Encryption', link.snEncrypt],
				['Server code that deletes a share', link.snServer],
				['Code that captures the page', link.snCapture],
				['Code that handles deleting, in the plugin', link.snDelete],
				['The developer on the free server, 2023', link.snFree],
				['davidrsim, 2023', link.davidrsim],
				['Storm on embedded notes, 2025', link.storm],
				['A question about images left behind, 2025', link.files],
				['jpcasey on deleting from another device, 2026', link.device]
			]
		},
		{
			name: 'Peerdraft',
			links: [
				['README', link.pdReadme],
				['Code that creates a share', link.pdShare],
				['The file menu, in code', link.pdMenu],
				['Plans', link.pdPrice],
				['Privacy policy, 2022', link.pdPrivacy],
				['Working in the browser', link.pdBrowser],
				
				['HashemPicnic on the web editor, 2026', link.hashem]
			]
		},
		{
			name: 'Google Docs and Word',
			links: [
				['Markdown in Google Docs', link.gdocsMd],
				['Suggesting in Google Docs', link.gdocsSuggest],
				['Sharing in Google Drive', link.gdocsShare],
				['Pandoc manual', link.pandoc],
				['aydm’s question, 2022', link.aydm],
				['Craig’s route through PDF, 2022', link.craig],
				['Google Docs Sync README', link.gdReadme],
				['Google Docs Sync: how it syncs, in code', link.gdCode]
			]
		},
		{
			name: 'Other options',
			links: [
				['Obsidian: working on a shared vault', link.syncShare],
				['Obsidian: comments', link.comments],
				['Note Colab README', link.notecolab],
				['Note Colab prices', link.notecolabPrice],
				['JotBird README', link.jotbird],
				['JotBird prices', link.jotbirdPrice],
				['Hedgesync README', link.hedgesync],
				['screen.garden plugin page', link.screen]
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Share Note releases and downloads', '/plugins/share-note'],
				['Peerdraft releases and downloads', '/plugins/peerdraft'],
				['Note Colab releases and downloads', '/plugins/notecolab'],
				['Google Docs Sync releases and downloads', '/plugins/google-docs-sync'],
				['Publishing notes as a website', '/guides/publish-notes'],
				['Exporting to PDF or Word', '/guides/export'],
				['Comments and review', '/guides/comments'],
				['Working together in Obsidian', '/guides/working-together']
			]
		}
	];
</script>

<GuideLayout slug="outside-obsidian" {sources}>
	<svelte:fragment slot="lead"
		>It depends on what the other person has to do. To have them read a note, send a link with Share
		Note; to have them edit it in a browser, share a copy of it through Peerdraft; and if they insist on Google Docs or
		Word, give them a copy and bring their changes back yourself. A co-author who is willing to
		install Obsidian opens up better options.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span><i class="green"></i>Their edits arrive in your vault by themselves</span>
			<span><i class="orange"></i>You bring their changes back</span>
			<span><i class="plain"></i>Nothing comes back</span>
		</p>
		<div class="picture">
			<div class="panel">
				<p class="heading">They only read it</p>
				<div class="plain">
					<strong>Share Note</strong>
					<p>They open a link. A copy of the page sits on the note.sx server.</p>
				</div>
			</div>
			<div class="panel">
				<p class="heading">They type in a browser</p>
				<div class="green">
					<strong>Peerdraft</strong>
					<p>They open a link and edit a copy of your note, without its images. Peerdraft stores it.</p>
				</div>
			</div>
			<div class="panel">
				<p class="heading">They insist on Google Docs or Word</p>
				<div class="orange">
					<strong>A copy of the note</strong>
					<p>They work in their own tool, and you copy what changed into your note.</p>
				</div>
			</div>
			<div class="panel">
				<p class="heading">They will install Obsidian</p>
				<div class="green">
					<strong>Obsidian Sync or a live plugin</strong>
					<p>You both work on the same notes in Obsidian.</p>
				</div>
			</div>
		</div>
		<figcaption class="small">
			The question that decides it is what the other person has to do with the note.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>To be read: Share Note</h2>
			<p>
				<a href="/plugins/share-note">Share Note</a> turns one note into a web page that looks as it
				does in your vault, and <a href={link.snFaq}>the reader needs no Obsidian or account</a>.
				Sharing again updates the same link. It uploads to a third party, the free note.sx server,
				where you can choose to <a href={link.snEncrypt}>encrypt the text but not attached images</a
				>. If nothing may go online, <a href="/guides/export">send a PDF</a> instead.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.davidrsim}>davidrsim</a> wrote in 2023 that it made notes quick to hand to people and
				to update later. Stopping a share needs care, because deleting it
				<a href={link.snServer}>removes the page but not its attachments</a>, which a user
				<a href={link.files}>noticed</a> with an image. <a href={link.device}>jpcasey</a> also found
				that deleting from a second device left the page online. From the code, a server that does
				not see you as the owner <a href={link.snServer}>deletes nothing and still reports success</a>,
				after which the plugin <a href={link.snDelete}>removes the link from your note</a>.
			</p>
		</div>
		<div>
			<h2>To edit in a browser: Peerdraft</h2>
			<p>
				With <a href="/plugins/peerdraft">Peerdraft</a> you send a link, and
				<a href={link.pdReadme}>the other person edits without signing up</a>, while you need an
				account. Share a copy of your note, because their edits and deletions go straight into the
				file you share, with no suggestions for you to accept. A “Persistent Share” keeps working when
				you are away and is stored on Peerdraft’s servers, where
				<a href={link.pdReadme}>Peerdraft can read it</a>. For comments, they can
				<a href={link.pdBrowser}>write between <code>%%</code> marks</a>, which Obsidian
				<a href={link.comments}>hides outside editing view</a>.
			</p>
			<p>
				One shared note <a href={link.pdShare}>carries no images</a>, and nobody has confirmed whether
				a guest sees it formatted or as raw Markdown, so open the link in a private browser window
				before you send it.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				We found no account of someone editing in the browser view apart from
				<a href={link.hashem}>HashemPicnic’s complaint</a> in 2026 that collaborators could not
				collapse or drag sections as they could in Obsidian, and that is why we are only leaning. We
				also found nothing that says whether your text is deleted when you stop sharing. The
				<a href={link.pdShare}>stop message</a> only says that it can no longer be synced or opened in
				the browser, and the <a href={link.pdPrivacy}>privacy policy</a> from 2022 gives no period.
			</p>
		</div>
		<div>
			<h2>Google Docs or Word: hand over a copy</h2>
			<p>
				Google Docs can <a href={link.gdocsMd}>open a <code>.md</code> file and download it as
				Markdown</a> again, with no plugin, and your reviewer can
				<a href={link.gdocsSuggest}>suggest changes for you to accept</a>. For Word, see
				<a href="/guides/export">how to export a note</a>. Upload a copy with its properties and <code>%%</code> comments removed, since
				<a href={link.comments}>only Obsidian is sure to hide those comments</a>. Keep your own note as
				it is and copy the changes into it, because links and callouts may not survive the trip.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on Google’s help and our own run of Pandoc, not on accounts from people doing
				the round trip. In 2022 <a href={link.aydm}>aydm</a> found that pasting into Google Docs either lost the
				formatting or left the Markdown showing, and <a href={link.craig}>Craig</a> suggested importing an exported PDF instead, which kept most of the formatting but not all.
			</p>
		</div>
	</div>

	<h2>If your co-author will install Obsidian</h2>
	<p>
		Then you can both work on real notes, and our
		<a href="/guides/working-together">guide to working together in Obsidian</a> picks between
		Obsidian’s own Sync, live editing plugins and Git, while the
		<a href="/guides/comments">guide to comments and review</a> covers suggested edits. With Sync,
		<a href={link.syncShare}>each of you needs a subscription</a>. The live plugins compared there
		include Peerdraft, <a href="/plugins/system3-relay">Relay</a> and
		<a href="/plugins/nectenda">Nectenda</a>.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the documentation and code of <a href={link.snFaq}>Share Note</a>,
		<a href={link.pdReadme}>Peerdraft</a> and <a href={link.gdReadme}>Google Docs Sync</a>,
		<a href={link.pdPrice}>Peerdraft’s plans</a> and Google’s help on
		<a href={link.gdocsShare}>sharing</a>, as of December 2026. Share Note <a href={link.snCapture}>captures the note as reading view shows it</a>, so notes you
		embed will probably be published with it, which we infer from the code and have not tried. If they
		show only as titles, one user <a href={link.storm}>fixed that</a> by scrolling through the whole
		note in reading view and then running <code>Force re-upload of all data for this note</code>.
		Share Note’s developer
		<a href={link.snFree}>offers its server free</a>. We have not tested any plugin, and
		what gets lost is partly what we expect from how each one handles your note.
	</p>

	<h2>How often each plugin has been released</h2>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		New versions per month from our daily records, to December 22, 2026, counting what already
		existed on the first day we saw a plugin as one. Share Note has about 128,000 reported
		downloads, Peerdraft 21,000, and Google Docs Sync and Note Colab under 600 each, and downloads are not a count of people.
	</p>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>Share Note</h3>
			<ol>
				<li>Install and enable Share Note from the community plugins.</li>
				<li>
					Open the note, check what it embeds, and run <code>Share Note: Share current note</code>.
				</li>
				<li>
					The first time, choose “Encrypted link” and then
					<a href={link.snFirst}>pass the “are you human” check</a> in your browser.
				</li>
				<li>Send the link that is now on your clipboard.</li>
				<li>
					To stop, copy the link first, run <code>Share Note: Delete this shared note</code> on the device
					that made the share, then open the link to check that it is gone.
				</li>
			</ol>
		</div>
		<div>
			<h3>Peerdraft</h3>
			<ol>
				<li>Install and enable Peerdraft.</li>
				<li>
					Make a copy of the note, and remove its properties and any private <code>%%</code> comments
					from the copy, because <a href={link.pdShare}>the whole file is shared</a>.
				</li>
				<li>
					Right-click the copy and choose <a href={link.pdMenu}>Peerdraft, then “Share File”</a> (on a
					phone, “Peerdraft: Share File”).
				</li>
				<li>Choose “Persistent Share” and sign in if asked.</li>
				<li>Open the copied link in a private browser window to see what a guest sees.</li>
				<li>Send the link to someone you trust with editing it.</li>
				<li>Bring the changes you want from the copy into your note by hand.</li>
				<li>
					To stop, choose Peerdraft, then “Stop syncing for everyone”, and type <code>YES</code>. Do not
					pick <a href={link.pdMenu}>“Stop syncing with this vault”</a>, which leaves the link live.
				</li>
			</ol>
		</div>
		<div>
			<h3>Google Docs or Word</h3>
			<ol>
				<li>
					Make a copy of the note and remove its properties and <code>%%</code> comments from the copy.
				</li>
				<li>
					In Google Docs, choose <a href={link.gdocsMd}>File, Open, Upload</a> and pick the copy’s
					<code>.md</code> file, then add any images by hand. Google’s help also describes an
					<a href={link.gdocsMd}>“Enable Markdown” setting</a> under Tools, Preferences without saying
					whether uploading needs it, so turn it on if Markdown does not work.
				</li>
				<li>Share it with them as a <a href={link.gdocsShare}>Commenter or Editor</a>.</li>
				<li>Settle their comments and suggestions in the document.</li>
				<li>
					Choose File, Download, Markdown, save it in your vault under a new name, and copy the
					changes into your note.
				</li>
			</ol>
			<p>
				A Word file that comes back can be turned into a note with
				<a href={link.pandoc}>Pandoc</a>. <a href={link.pandoc}>Comments don’t come across</a>, so read
				and act on them in Word first, and settle tracked changes there too. Run this in a vault folder,
				after changing the note name and the image folder name to ones that are both unused, because
				Pandoc can overwrite pictures from an earlier import without asking:
			</p>
			<pre class="wrap">{back}</pre>
			<p class="small">
				In our run, <code>[[links]]</code> typed as text came back with backslashes in front of the
				brackets and images as HTML tags. When we converted a note to Word and back, callouts were
				flattened, properties were dropped and an <code>![[image]]</code> embed did not make it into
				the Word file, so compare the result with your note before you copy anything across.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you will go back and forth with Google Docs often,</strong>
			<a href="/plugins/google-docs-sync">Google Docs Sync</a> keeps a note and a Doc matched. Try it
			on a copy of your note with its <code>%%</code> comments removed, because publishing sends them to the Doc and
			<a href={link.gdCode}>rewrites the note in Google’s version of Markdown</a> at once. It runs on
			computers only, <a href={link.gdReadme}>doesn’t carry images, comments or suggestions</a>, and is new. If both sides change the same lines, it
			<a href={link.gdReadme}>writes <code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code> markers into the note</a> for you to
			sort out. Run <code>Google Docs Sync: Connect Google account</code>, then
			<code>Publish to Google Docs</code> on the copy, and share the Doc from Google. We found no
			unlink command, and while deleting the copy <a href={link.gdCode}>stops the plugin tracking it</a>,
			the Doc stays in your Drive and stays shared until you remove access there.
		</li>
		<li>
			<strong>For a link that can be view-only or editable and can expire,</strong>
			<a href="/plugins/notecolab">Note Colab</a> works in a browser
			<a href={link.notecolab}>without an email address</a>, with a
			<a href={link.notecolabPrice}>free plan</a>. It only appeared in August 2026, and its server can read text while people edit it unless you turn on an extra setting. All links
			to a note <a href={link.notecolab}>share one key</a>, and anyone with any of them can find and use
			the original link, so revoking another link does not cut them off; its remedy is “Replace original link”. Properties are left out of a share, but <code>%%</code> comments may not be.
		</li>
		<li>
			<strong>For a quick page with a password,</strong>
			<a href="/plugins/jotbird">JotBird</a> <a href={link.jotbird}>needs no account</a> for links
			that last 30 days, while passwords and permanent links are
			<a href={link.jotbirdPrice}>$29 a year</a>. Your note goes to its servers.
		</li>
		<li>
			<strong>If you run a HedgeDoc server,</strong>
			<a href="/plugins/hedgesync">Hedgesync</a> gives
			<a href={link.hedgesync}>live editing in the browser</a> on your own server, when you use Obsidian on a computer.
		</li>
		<li>
			<strong>For many notes as a website,</strong> see
			<a href="/guides/publish-notes">publishing your notes</a>.
		</li>
		<li>
			<strong>Skip screen.garden,</strong> which you may see recommended for web editing, because its
			<a href={link.screen}>plugin has been archived</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Recent accounts from people who edit in Peerdraft’s browser view with a client or teacher could
		raise or lower that pick. A record of real use for Google Docs Sync and support for images could make it the pick
		for Google Docs. Comments and suggested edits built into a browser editor
		that writes back to your note would matter more than either.
	</p>
</GuideLayout>

<style>
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		max-width: none;
		margin-bottom: 10px;
		font-size: 14px;
	}
	.key span {
		display: flex;
		align-items: center;
		gap: 7px;
	}
	.key i {
		width: 14px;
		height: 14px;
		padding: 0;
		border: 1px solid hsl(var(--muted-foreground));
		border-radius: 4px;
	}
	.panel p:not(.heading) {
		margin: 6px 0 0;
	}
	.panel .plain,
	.key .plain {
		background: hsl(var(--muted));
	}
	.panel .plain {
		padding: 10px 12px;
		border-radius: 8px;
	}
	ol {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
</style>
