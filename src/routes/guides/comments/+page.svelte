<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const gh = 'https://github.com';
	const relayDocs = 'https://docs.relay.md';
	const help = 'https://github.com/obsidianmd/obsidian-help/blob/master/en';

	const link = {
		dc: `${gh}/kylemcd/obsidian-document-comments#readme`,
		tc: `${gh}/philphilphil/obsidian-track-changes#readme`,
		tcCode: `${gh}/philphilphil/obsidian-track-changes/blob/main/src/parser.ts`,
		tcSettings: `${gh}/philphilphil/obsidian-track-changes/blob/main/src/settings.ts`,
		tcMarks: `${gh}/philphilphil/obsidian-track-changes/blob/main/src/operations.ts`,
		rc: `${gh}/No-Instructions/relay-comments#readme`,
		rcCode: `${gh}/No-Instructions/relay-comments/blob/main/src/critic/parse.ts`,
		rcName: `${relayDocs}/comments/set-your-comment-identity/`,
		rcTeam: `${relayDocs}/comments/use-with-collaborators/`,
		rcSuggest: `${relayDocs}/comments/suggest-edits/`,
		rcWrites: `${gh}/No-Instructions/relay-comments/blob/main/src/identity/markup.ts`,
		rv: `${gh}/ShotaShirai1719/obsidian-review-comments#readme`,
		relayFiles: `${relayDocs}/guides/sync-non-markdown-files/`,
		sm: `${gh}/coddingtonbear/obsidian-sidemark#readme`,
		smCode: `${gh}/coddingtonbear/obsidian-sidemark/blob/main/src/main.ts`,
		inkling: `${gh}/AndrewBroz/obsidian-inkling#readme`,
		diachronic: `${gh}/johannes-kaindl/diachronic#readme`,
		tandem: `${gh}/leonpawelzik/obsidian-tandem-comments#readme`,
		obelisk: `${gh}/zachhannum/obelisk#readme`,
		redline: `${gh}/nicolasassi/redline#readme`,
		margin: `${gh}/jonaas-dev/obsidian-margin-comments#readme`,
		collaborate: 'https://obsidian.md/help/sync/collaborate',
		conflicts: `${help}/Obsidian%20Sync/Troubleshoot%20Obsidian%20Sync.md`,
		selective: `${help}/Obsidian%20Sync/Sync%20settings%20and%20selective%20syncing.md`,
		publish: `${help}/Obsidian%20Publish/Publish%20limitations.md`,
		syntax: `${help}/Editing%20and%20formatting/Basic%20formatting%20syntax.md`,
		docsMd: 'https://support.google.com/docs/answer/12014036',
		docsSuggest: 'https://support.google.com/docs/answer/6033474',
		docsNative: 'https://support.google.com/docs/answer/18289341',
		docsNews:
			'https://workspaceupdates.googleblog.com/2026/10/preview-edit-and-collaborate-on-Markdown-files-natively-across-Drive-and-Docs.html',
		docsDevNews:
			'https://developers.googleblog.com/en/preview-edit-and-collaborate-on-markdown-md-files-natively-in-google-docs-and-drive/',
		pandoc: 'https://github.com/jgm/pandoc/blob/main/MANUAL.txt',
		github:
			'https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/commenting-on-a-pull-request',
		valentina:
			'https://forum.obsidian.md/t/comments-and-reactions-feature-like-google-docs/122698/1',
		valentinaMore:
			'https://forum.obsidian.md/t/comments-and-reactions-feature-like-google-docs/122698/2',
		maja: 'https://forum.obsidian.md/t/beta-plugin-commentator-suggestions-and-comments-with-criticmarkup/66013/26'
	};

	const options = ['Document Comments', 'Track Changes', 'Sidemark'];
	const rows = [
		[
			'Where comments are written',
			'Hidden HTML comments in the note',
			'CriticMarkup in the note',
			'A .review.yaml file beside the note'
		],
		['Suggested edits to accept or reject', 'No', 'Yes', 'Yes'],
		['Replies in threads', 'Yes', 'Yes', 'Yes'],
		[
			'Name on a comment',
			'Your “Author” setting, or “me”',
			'Your “Your name” setting, or “You”',
			'Your “Your name” setting, or your computer’s user name (“Me” on a phone)'
		],
		[
			'Someone without the plugin sees',
			'A normal note in Reading view, and the tags in the source',
			'The marks and comments as raw text, partly styled',
			'An untouched note, plus a data file'
		],
		[
			'Resolved or finished comments',
			'Stay in the file',
			'Stay until you delete them, finalize, or settle the suggestion they are on',
			'Kept in the data file or removed, as you choose'
		],
		[
			'On a phone',
			'Highlights, with comments in a sidebar',
			'Not marked as desktop only',
			'Not marked as desktop only'
		],
		[
			'If you uninstall',
			'Hidden tags stay in the note',
			'Raw marks stay in the note',
			'Note stays clean, comment file stays'
		],
		['First release', 'June 2026', 'May 2026', 'September 2026'],
		['Reported downloads', 'About 10,500', 'About 4,900', 'About 2,000']
	];

	const alternatives = ['Tandem Comments', 'Review Comments', 'Relay Comments'];
	const alternativeRows = [
		[
			'Where comments are written',
			'A code block at the end of the note',
			'CriticMarkup in the note',
			'CriticMarkup in the note'
		],
		['Suggested edits to accept or reject', 'Yes', 'None described', 'Yes'],
		['Replies in threads', 'Yes', 'Yes', 'Yes'],
		[
			'Name on a comment',
			'Your computer’s account name, which you can override',
			'Your “Author name” setting, or “you”',
			'From Relay or Obsidian Sync, or a “Your name” setting'
		],
		['First release', 'June 2026', 'May 2026', 'August 2026'],
		['Reported downloads', 'About 5,400', 'About 3,600', 'About 1,800']
	];

	/** Versions per month, January to December 22, 2026, from our daily records. */
	const releases = [
		{
			name: 'Document Comments',
			id: 'document-comments',
			months: [0, 0, 0, 0, 0, 3, 7, 4, 0, 3, 1, 0]
		},
		{ name: 'Track Changes', id: 'track-changes', months: [0, 0, 0, 0, 5, 3, 0, 1, 3, 1, 1, 0] },
		{ name: 'Sidemark', id: 'sidemark', months: [0, 0, 0, 0, 0, 0, 0, 0, 6, 2, 0, 0] },
		{
			name: 'Tandem Comments',
			id: 'tandem-comments',
			months: [0, 0, 0, 0, 0, 2, 2, 3, 1, 1, 0, 2]
		},
		{
			name: 'Review Comments',
			id: 'review-comments',
			months: [0, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 1]
		},
		{ name: 'Relay Comments', id: 'relay-comments', months: [0, 0, 0, 0, 0, 0, 0, 2, 4, 2, 2, 0] }
	];

	const documentSample = `We ship <!--c:k3f9-->on Friday<!--/c:k3f9-->.
<!--co:k3f9 by:Ben …
Ben (…): QA needs a day.
-->`;
	const criticSample = `We ship {author="Ben"~~on Friday~>on Monday~~}.
{author="Ben">>QA needs a day.<<}`;
	const sidecarSample = `comments:
  - author: Ben
    text: QA needs a day.
    selected_text: on Friday`;

	const sources: SourceGroup[] = [
		{
			name: 'Comment plugins',
			links: [
				['Document Comments README', link.dc],
				['Track Changes README', link.tc],
				['Track Changes: how it reads marks, in code', link.tcCode],
				['Track Changes settings, in code', link.tcSettings],
				['Track Changes: how it writes and finalizes marks, in code', link.tcMarks],
				['Relay Comments README', link.rc],
				['Relay Comments: how it reads marks, in code', link.rcCode],
				['Relay Comments: names', link.rcName],
				['Relay Comments: with collaborators', link.rcTeam],
				['Relay Comments: suggesting edits', link.rcSuggest],
				['Relay Comments: how it signs comments, in code', link.rcWrites],
				['Review Comments README', link.rv],
				['Sidemark README', link.sm],
				['Sidemark: author names, in code', link.smCode],
				['Inkling Markup README', link.inkling],
				['Diachronic README', link.diachronic],
				['Tandem Comments README', link.tandem],
				['Obelisk README', link.obelisk],
				['Redline README', link.redline],
				['Margin Comments README', link.margin]
			]
		},
		{
			name: 'Sharing and exporting',
			links: [
				['Obsidian: working on a shared vault', link.collaborate],
				['Obsidian: Sync conflicts', link.conflicts],
				['Obsidian: what Sync carries', link.selective],
				['Obsidian: Publish and plugins', link.publish],
				['Obsidian: built-in comments', link.syntax],
				['Relay: files other than notes', link.relayFiles],
				['Google Docs: Markdown', link.docsMd],
				['Google Docs: suggesting edits', link.docsSuggest],
				['Google Docs: editing .md files', link.docsNative],
				['Google Workspace announcement on .md files, October 2026', link.docsNews],
				['Google developers announcement on .md files, October 2026', link.docsDevNews],
				['Pandoc manual', link.pandoc],
				['GitHub: commenting on a pull request', link.github]
			]
		},
		{
			name: 'People who use them',
			links: [
				['valentina on Document Comments, December 2026', link.valentina],
				['valentina on tags and links in comments, December 2026', link.valentinaMore],
				['Maja on Commentator, 2025', link.maja]
			]
		},
		{
			name: 'Our own data and guides',
			links: [
				['Document Comments releases and downloads', '/plugins/document-comments'],
				['Track Changes releases and downloads', '/plugins/track-changes'],
				['Sidemark releases and downloads', '/plugins/sidemark'],
				['Tandem Comments releases and downloads', '/plugins/tandem-comments'],
				['Review Comments releases and downloads', '/plugins/review-comments'],
				['Relay Comments releases and downloads', '/plugins/relay-comments'],
				['Working together in Obsidian', '/guides/working-together']
			]
		}
	];
</script>

<GuideLayout slug="comments" {sources}>
	<svelte:fragment slot="lead"
		>If the other person doesn’t use Obsidian, put a copy in Google Docs for the review and copy the
		changes back afterwards. If they do, agree on one plugin and both install it: Track Changes for
		suggested edits, Document Comments for comments alone, or Sidemark if the note itself must stay
		untouched. All of these plugins are less than a year old.</svelte:fragment
	>

	<p>
		We have not tested any of these, and we found no account of two people reviewing together with
		any of them, so treat every pick as tentative. Sidemark’s rests on its README alone.
	</p>

	<figure>
		<p class="key">
			<span><i class="green"></i>They need Obsidian and the same plugin</span>
			<span><i class="orange"></i>They don’t need Obsidian</span>
		</p>
		<div class="picture">
			<div class="panel">
				<p class="heading">Document Comments: comments only</p>
				<pre class="green">{documentSample}</pre>
				<p>Inside the note, as HTML that Markdown readers hide, without suggested edits.</p>
			</div>
			<div class="panel">
				<p class="heading">Track Changes: suggestions</p>
				<pre class="green">{criticSample}</pre>
				<p>Readable marks inside the note that you accept or reject.</p>
			</div>
			<div class="panel">
				<p class="heading">Sidemark: comments beside the note</p>
				<div class="green">
					<strong>Plan.md</strong>
					<p class="file">We ship on Friday.</p>
					<strong>Plan.md.review.yaml</strong>
					<pre>{sidecarSample}</pre>
				</div>
				<p>Comments and suggestions, but two files have to travel together. A VS Code extension also reads them.</p>
			</div>
			<div class="panel">
				<p class="heading">Google Docs: a converted copy</p>
				<div class="orange">
					<p class="file">We ship <s>on Friday</s> <u>on Monday</u>.</p>
					<p class="file">Ben: QA needs a day.</p>
				</div>
				<p>They work in a browser, and you copy the changes back by hand.</p>
			</div>
		</div>
		<figcaption class="small">
			The same remark four ways. The file samples are shortened, with dates and IDs left out.
		</figcaption>
	</figure>

	<div class="three four picks">
		<div>
			<h2>Track Changes, for suggested edits</h2>
			<p>
				<a href="/plugins/track-changes">Track Changes</a> writes comments, additions, deletions and
				replacements into the note as <a href={link.tc}>CriticMarkup</a>, a plain-text notation. You
				get a side panel with threads, buttons to accept or reject, and a list of every note that
				still has something open. It does not record your typing as suggestions: you select text and
				mark it.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on its documentation and on having the most reported downloads of the
				CriticMarkup plugins we compared. <a href="/plugins/tandem-comments">Tandem Comments</a>
				and <a href="/plugins/relay-comments">Relay Comments</a> are reasonable alternatives,
				<a href="#alternatives">compared below</a>. We make Relay and Relay Comments.
			</p>
		</div>
		<div>
			<h2>Document Comments, for margin notes</h2>
			<p>
				<a href="/plugins/document-comments">Document Comments</a> shows cards beside the text on a
				computer, with replies, reactions and resolving. It stores them as
				<a href={link.dc}>HTML comments</a>, so someone without the plugin reads a clean note unless
				they look at the source. It cannot propose a change for you to accept.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It has the most reported downloads of the plugins compared here.
				<a href={link.valentina}>valentina</a>, who uses it for editing and publishing work, called
				it very useful in December 2026, and also reported that commenting on highlighted text
				sometimes leaves stray <code>====</code> behind. They
				<a href={link.valentinaMore}>added later</a> that links and tags inside comments are not picked
				up by the rest of the vault.
			</p>
		</div>
		<div>
			<h2>Sidemark, to leave the note alone</h2>
			<p>
				<a href="/plugins/sidemark">Sidemark</a> keeps threads and suggested edits in a
				<a href={link.sm}>separate file next to the note</a>. Your Markdown changes only when you
				accept a suggestion, which suits a note that will be published or read by other software.
				The reviewer can also use a VS Code extension that reads the same format.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on its README alone. We found no account from anyone using it, and its last
				release we recorded was in October 2026. With Obsidian Sync, read the warning below before
				two people comment on the same note.
			</p>
		</div>
		<div>
			<h2>Google Docs, for everyone else</h2>
			<p>
				Upload a copy of the note, choose File and then
				<a href={link.docsNative}>Save as Google Docs</a> on a computer, and share it with your
				reviewer as a commenter so that they can <a href={link.docsSuggest}>suggest edits</a>.
				Accept or reject them, then copy the changes into your note by hand, and stop editing the
				note while the copy is out.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on Google’s documentation. Google announced in October 2026 that Docs can also
				<a href={link.docsNews}>edit a .md file without converting it</a>, comments included, and
				<a href={link.docsDevNews}>a second announcement</a> mentions tracking suggestions. We could not
				confirm that suggesting works on a .md file or what happens to comments when you download one,
				so don’t count on comments coming back in the file.
			</p>
		</div>
	</div>

	<h2>Use the same plugin on both ends</h2>
	<p>
		<strong>Don’t mix Track Changes and Relay Comments in one note.</strong> Going by their code,
		Track Changes <a href={link.tcMarks}>puts a date, and your name if you set one</a>, inside every
		comment and suggestion it writes, and
		<a href={link.rcCode}>Relay Comments reads none of those</a>, although it may still show the
		highlight around the words commented on. Track Changes does
		<a href={link.tcCode}>read Relay Comments’ marks</a>, but its
		<a href={link.rcWrites}>signed comments</a>, such as
		<code>{'{{author="Ana">>…<<}}'}</code>, come out damaged.
	</p>
	<p>
		Replying or finalizing with the other plugin can corrupt the note or leave comments in it. A
		Track Changes reply lands inside the braces of a signed Relay comment, and finalizing that
		comment with Track Changes leaves <code>{'{}'}</code> behind. Relay Comments’ finalize command leaves Track Changes’ comments and suggestions in the text you are about to publish.
	</p>
	<p>
		The other plugins record names and threads in their own ways, so we would not mix any two. Set
		your name before your first comment, or two people can both end up as “me” or “You”. Track
		Changes, Document Comments, Review Comments and Relay Comments keep that name in the plugin’s
		settings, so if you share a vault, don’t sync those settings between two people, or one name can
		replace the other.
	</p>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the READMEs of <a href={link.dc}>Document Comments</a>, <a href={link.tc}>Track Changes</a>
		and <a href={link.sm}>Sidemark</a>, settings in the
		<a href={link.tcSettings}>Track Changes</a> and <a href={link.smCode}>Sidemark</a> code, and our daily
		records to December 22, 2026. Downloads include updates and automated requests, so they are not people.
	</p>

	<h2 id="alternatives">Other plugins instead of Track Changes</h2>
	<p>
		Tandem Comments and Relay Comments can stand in for Track Changes if both of you prefer one, and
		Review Comments can if comments and replies are enough. We found no account of two people using any of the three, so we cannot rank them.
	</p>
	<ul>
		<li>
			<a href="/plugins/tandem-comments">Tandem Comments</a> has more reported downloads than Track
			Changes. It keeps comments and suggestions in
			<a href={link.tandem}>one block at the end of the note</a>, so the sentences stay untouched
			until you accept something, but without the plugin the block shows as code. We lean to Track
			Changes only because its marks sit beside the words they change.
		</li>
		<li>
			<a href="/plugins/review-comments">Review Comments</a>
			<a href={link.rv}>adds comments and replies as CriticMarkup</a>, and resolving a thread moves
			it to a separate file in your vault. Its README describes no way to propose a replacement for
			you to accept, although in a note with comments, it can show changes made outside Obsidian, including by sync, and let
			you accept or reject those.
		</li>
		<li>
			<a href="/plugins/relay-comments">Relay Comments</a> writes
			<a href={link.rc}>comments and suggestions as CriticMarkup</a>, can comment on a Canvas and
			works without Relay. It takes your name <a href={link.rcName}>from Obsidian Sync or Relay</a>
			if you use either, and resolving a thread removes it from the note. It has the fewest reported downloads of the three, and its finalize command accepts every suggestion without asking.
		</li>
	</ul>
	<Compare options={alternatives} rows={alternativeRows} />
	<p class="small mt-3">
		From the READMEs of <a href={link.tandem}>Tandem Comments</a>,
		<a href={link.rv}>Review Comments</a> and <a href={link.rc}>Relay Comments</a>, and our daily
		records to December 22, 2026.
	</p>

	<h2>How the note reaches them</h2>
	<p>The plugin decides what a comment looks like. Whatever is in the file goes with it, including <code>%%</code> remarks and resolved Document Comments threads, so check a copy before you send it.</p>
	<ul>
		<li>
			<strong>A shared vault with Obsidian Sync.</strong> Everyone
			<a href={link.collaborate}>needs a Sync subscription</a>, and changes are merged when each
			person syncs. That merge can <a href={link.conflicts}>duplicate text or break formatting</a>,
			and any comments kept inside a note are at risk: Relay Comments’ documentation says that if
			one of you resolves a thread while the other replies, the
			<a href={link.rcTeam}>reply can be lost</a>, and we would expect the same with the others. Let a sync finish before you answer. You can also set Sync’s conflict resolution to “Create conflict file” on each device. Sidemark’s file needs
			<a href={link.selective}>“Sync all other types”</a>, and for files other than Markdown
			<a href={link.conflicts}>the last one saved wins</a>, so one person’s comments can be
			replaced.
		</li>
		<li>
			<strong>A live shared folder</strong> such as Relay or Peerdraft is meant to carry changes
			while you are both there, though we have not tested comments in one. Our guide to
			<a href="/guides/working-together">working together</a> helps you choose. Relay carries
			Sidemark’s file only after you <a href={link.relayFiles}>turn on “Other files”</a>, which needs server storage.
		</li>
		<li>
			<strong>Git and a pull request.</strong> Your reviewer needs a GitHub account and no Obsidian.
			They can <a href={link.github}>comment on lines and suggest changes</a> that you apply. Those comments
			stay on GitHub, not in your note, and a long paragraph is a single line.
		</li>
		<li>
			<strong>Sending the file.</strong> A reviewer can type <code>{'{>>a comment<<}'}</code> or
			<code>{'{~~old~>new~~}'}</code> in any text editor, and you resolve those with Track Changes
			or Relay Comments. Send the <code>.review.yaml</code> file too if you use Sidemark. Keep your own
			copy until you have merged theirs.
		</li>
		<li>
			<strong>Word.</strong> <a href={link.pandoc}>Pandoc</a> converts both ways, with
			<code>pandoc Plan.md -o Plan.docx</code> and then
			<code>pandoc Reviewed.docx --track-changes=all -o Reviewed.md</code>. Without that flag it
			accepts every change and drops the comments.
			<strong>Never replace your note with the converted file.</strong> In a run of these commands
			on a sample note, properties, wikilinks, embeds and callouts broke, a hidden <code>%%</code>
			remark became visible text and the Document Comments thread was lost. Read the returned file beside
			your note and copy changes across by hand. Delete private remarks first, because the Word file shows <code>%%</code> remarks and CriticMarkup comments to your reviewer.
		</li>
	</ul>

	<h2>Before you export or publish</h2>
	<p>
		<strong>Review remarks can end up in front of readers.</strong> CriticMarkup is ordinary text,
		so without the plugin your reader sees it, comments included, and Tandem’s block shows as code.
		Obsidian Publish has <a href={link.publish}>only minimal support for plugins</a>, so expect the
		same there. Before sharing, delete the comments. Resolving a Document Comments thread leaves its
		text in the file, and Review Comments moves resolved threads to a folder in your vault, <code>Review Comments/resolved</code> by default, so don’t share or publish that folder.
	</p>
	<p>
		Track Changes and Relay Comments each have a command called <code>Finalize for publish</code>,
		and you should decide on every suggestion before running either one.
		<a href={link.rcSuggest}>Relay Comments’ command</a> accepts them all without asking. Track
		Changes’ command asks first, and
		<a href={link.tcMarks}>by default keeps additions but rejects deletions and replacements</a>.
	</p>
	<p>
		HTML comments from Document Comments are hidden on screen but stay in the file, where anyone you
		send it to can read them. Sidemark’s note carries no comments, but check that you aren’t sharing
		the <code>.review.yaml</code> file along with it.
	</p>

	<h2>How new these are</h2>
	<MonthlyReleases rows={releases} start={2026} />
	<p class="small mt-3">
		Versions per month from our daily records, to December 22, 2026, all on the same scale. Versions
		that already existed on the first day we saw a plugin count as one. Frequent releases are not a
		sign of quality, and a short history means problems may not have surfaced yet.
	</p>

	<h2>How to try one safely</h2>
	<p>
		Copy the note you care about, or back up your vault, and practise on the copy. Have both people
		add a comment, reply and close it before using the plugin on real work. Track Changes and
		Sidemark need Obsidian 1.13 or newer.
	</p>
	<div class="three">
		<div>
			<h3>Track Changes</h3>
			<ol>
				<li>Both install and enable Track Changes.</li>
				<li>In its settings, fill in “Your name”.</li>
				<li>
					Select a phrase and run <code>Track Changes: Mark selection for substitution</code>, then
					type the new wording where the cursor lands. For a remark, run
					<code>Track Changes: Insert comment</code>.
				</li>
				<li>Sync or send the note to the other person.</li>
				<li>
					They run <code>Track Changes: Open review panel</code> and reply, accept or reject.
				</li>
			</ol>
		</div>
		<div>
			<h3>Document Comments</h3>
			<ol>
				<li>Both install and enable Document Comments.</li>
				<li>In its settings, set “Author”.</li>
				<li>Select text and run <code>Document Comments: Add comment</code>.</li>
				<li>
					Type, press Enter, sync or send the note, and have the other person reply on the card.
				</li>
			</ol>
		</div>
		<div>
			<h3>Sidemark</h3>
			<ol>
				<li>Both install and enable Sidemark, and set “Your name”.</li>
				<li>With Obsidian Sync, turn on “Sync all other types” on every device.</li>
				<li>
					Select text, run <code>Sidemark: Suggest edit</code>, change the wording in the sidebar and
					submit it.
				</li>
				<li>
					Check that the <code>.review.yaml</code> file reached the other computer. They accept or
					decline the edit there.
				</li>
			</ol>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>No plugin.</strong> Write <code>%%Ana: is this right?%%</code> in the note. Obsidian
			<a href={link.syntax}>hides it in Reading view</a>, though other apps may show it, and there
			are no threads or buttons.
		</li>
		<li>
			<strong>Typing that turns into suggestions.</strong>
			<a href="/plugins/inkling-markup">Inkling Markup</a> has a
			<a href={link.inkling}>Suggesting mode</a> and a comment-only mode. It grew out of
			Commentator, which <a href={link.maja}>Maja</a> found helpful for editing texts in 2025. Its developer
			calls it a beta and advises a test vault or a backed-up one.
		</li>
		<li>
			<strong>Sending drafts back and forth.</strong>
			<a href="/plugins/diachronic">Diachronic</a> says it
			<a href={link.diachronic}>compares a returned file with what you sent</a> and turns the differences
			into suggestions. It first appeared in October 2026.
		</li>
		<li>
			<strong>Other places to put comments.</strong>
			<a href="/plugins/obelisk">Obelisk</a> keeps them in the note’s
			<a href={link.obelisk}>properties</a>, while <a href="/plugins/redline">Redline</a> uses a
			<a href={link.redline}>second Markdown file</a> and describes no replies.
		</li>
		<li>
			<strong>Check where comments are kept.</strong>
			<a href="/plugins/margin-comments">Margin Comments</a> uses a hidden folder by default, which
			<a href={link.margin}>Obsidian Sync skips</a>, so choose a visible folder on every device and
			turn on “Sync all other types”.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Accounts from people who have reviewed a long document together with any of these would count
		for more than their READMEs, and could reorder the picks. Comments built into Obsidian would
		settle much of this, and there is <a href={link.valentina}>a new request for them</a> on the forum.
		A shared way of signing CriticMarkup would let two people use different plugins.
	</p>
</GuideLayout>

<style lang="postcss">
	@media (min-width: 861px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
		}
	}
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin: 0 0 12px;
		font-size: 14px;
	}
	.key i {
		display: inline-block;
		width: 16px;
		height: 16px;
		margin-right: 8px;
		padding: 0;
		border: 1px solid hsl(var(--border));
		border-radius: 4px;
		vertical-align: -3px;
	}
	.picture pre {
		margin: 8px 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		font-size: 13px;
	}
	.picture .green pre {
		padding: 0;
		background: none;
	}
	.panel .file {
		margin: 4px 0 10px;
	}
	.panel > p:last-child {
		margin-top: 10px;
	}
	ol {
		padding-left: 20px;
		list-style: decimal;
	}
	li {
		margin: 6px 0;
	}
</style>
