<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const link = {
		srReadme: 'https://github.com/st3v3nmw/obsidian-spaced-repetition#readme',
		srData:
			'https://github.com/st3v3nmw/obsidian-spaced-repetition/blob/master/docs/docs/en/data-storage.md',
		srCode:
			'https://github.com/st3v3nmw/obsidian-spaced-repetition/blob/1.15.4/src/scheduling/algorithms/fsrs/rep-item-schedule-info-fsrs.ts',
		srSettings:
			'https://github.com/st3v3nmw/obsidian-spaced-repetition/blob/1.15.4/src/data/settings.ts',
		srWarning:
			'https://github.com/st3v3nmw/obsidian-spaced-repetition/blob/1.15.4/src/lang/locale/en.ts',
		srNotes:
			'https://github.com/st3v3nmw/obsidian-spaced-repetition/blob/1.15.4/src/scheduling/algorithms/fsrs/sr-algorithm-fsrs.ts',
		yankiCode:
			'https://github.com/kitschpatrol/yanki/blob/main/src/lib/actions/sync-notes.ts',
		yanki: 'https://github.com/kitschpatrol/yanki-obsidian#readme',
		flashcards: 'https://github.com/reuseman/flashcards-obsidian#readme',
		o2a: 'https://community.obsidian.md/plugins/obsidian-to-anki-plugin',
		list: 'https://github.com/obsidianmd/obsidian-releases/blob/master/community-plugins.json',
		rudonium: 'https://github.com/dashiwak/rudonium-anki-toolkit',
		anki: 'https://apps.ankiweb.net/',
		mobile: 'https://apps.apple.com/us/app/ankimobile-flashcards/id373493387',
		backups: 'https://docs.ankiweb.net/backups.html',
		syncing: 'https://docs.ankiweb.net/syncing.html',
		fsrs: 'https://docs.ankiweb.net/deck-options.html#fsrs',
		algorithms: 'https://docs.ankiweb.net/faqs/what-spaced-repetition-algorithm',
		obsidianSync: 'https://obsidian.md/help/sync/settings',
		conflicts: 'https://obsidian.md/help/sync/troubleshoot',
		vaultBackup: 'https://obsidian.md/help/backup',
		decks: 'https://github.com/dscherdi/decks#readme',
		decksSync: 'https://decksmd.app/docs/sync/',
		studio: 'https://github.com/Almalkiid/flashcard-studio#readme',
		studioData: 'https://github.com/Almalkiid/flashcard-studio/blob/main/docs/docs/data-storage.md',
		studioAnki: 'https://github.com/Almalkiid/flashcard-studio/blob/main/docs/docs/anki-sync.md',
		learnkit: 'https://github.com/ctrlaltwill/LearnKit#readme',
		weave: 'https://github.com/zhuzhige123/obsidian---Weave#readme',
		trueRecall: 'https://github.com/pieralukasz/true-recall#readme',
		samPatt: 'https://news.ycombinator.com/item?id=43811324',
		leonid: 'https://news.ycombinator.com/item?id=31302626',
		bridged: 'https://news.ycombinator.com/item?id=45198880',
		escirFirst:
			'https://forum.obsidian.md/t/myriad-anki-plugins-seeking-advice/113776/1',
		escirLater:
			'https://forum.obsidian.md/t/myriad-anki-plugins-seeking-advice/113776/6',
		escir: 'https://forum.obsidian.md/t/myriad-anki-plugins-seeking-advice/113776/2',
		dmantisk: 'https://forum.obsidian.md/t/myriad-anki-plugins-seeking-advice/113776/3',
		samb: 'https://forum.obsidian.md/t/native-flashcard-feature-enhancing-knowledge-acquisition-and-retention-spaced-repetition/62768/15',
		request:
			'https://forum.obsidian.md/t/native-flashcard-feature-enhancing-knowledge-acquisition-and-retention-spaced-repetition/62768'
	};

	const options = ['Spaced Repetition', 'Send cards to Anki', 'Anki alone'];
	const rows = [
		['Where you write cards', 'In your notes', 'In your notes', 'In Anki'],
		[
			'Where the schedule is kept',
			'In a hidden comment in the note, beside the card',
			'In your Anki collection, with an ID left in the note',
			'In your Anki collection'
		],
		[
			'Record of past reviews',
			'None that we found, only the current state of each card',
			'Kept by Anki',
			'Kept by Anki'
		],
		[
			'Scheduling',
			'A version of SM-2 by default, or FSRS',
			'FSRS or SM-2, set in Anki',
			'FSRS or SM-2'
		],
		[
			'On a phone',
			'Runs in Obsidian’s phone app',
			'Review in Anki’s apps; Yanki and Flashcards send cards from a computer only',
			'AnkiMobile on iPhone and iPad, AnkiDroid on Android'
		],
		['Cost', 'Free', 'Free, apart from AnkiMobile', 'Free, apart from AnkiMobile']
	];

	const newerOptions = ['Decks', 'Flashcard Studio'];
	const newerRows = [
		['How you write cards', 'A heading and the text below it', 'The same lines as Spaced Repetition'],
		[
			'Where the schedule is kept',
			'A database in the plugin’s folder',
			'In a hidden comment in the note'
		],
		[
			'Record of past reviews',
			'In that database, with a 60-day log for syncing',
			'Plain Markdown files in your vault, one per device each month'
		],
		['Scheduling', 'FSRS-7', 'FSRS-7 or FSRS-6'],
		['On a phone', 'Yes', 'Yes, though its Anki sync runs on a computer only'],
		['In Obsidian’s plugin list since', 'February 2026', 'October 2026']
	];

	// Versions that were new when they appeared, per month from January 2025
	const releases = [
		{
			name: 'Spaced Repetition',
			id: 'obsidian-spaced-repetition',
			months: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 2, 3, 2, 4, 3, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Yanki',
			id: 'yanki',
			months: [1, 2, 5, 2, 1, 2, 1, 3, 3, 4, 2, 1, 1, 1, 2, 1, 2, 0, 7, 2, 1, 3, 3, 1]
		},
		{
			name: 'Flashcards',
			id: 'flashcards-obsidian',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0]
		},
		{
			name: 'Decks',
			id: 'decks',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 10, 4, 16, 29, 8, 26, 4, 4, 13, 10, 16]
		},
		{
			name: 'Flashcard Studio',
			id: 'flashcard-studio',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 17, 14]
		}
	];

	const srCard = `#flashcards

What is the capital of France?::Paris`;
	const yankiCard = `What is the capital of France?

---

Paris`;
	const flashcardsCard = `What is the capital of France?::Paris`;

	const sources: SourceGroup[] = [
		{
			name: 'Spaced Repetition',
			links: [
				['Instructions', link.srReadme],
				['Where scheduling is stored', link.srData],
				['What an FSRS schedule holds, in the code', link.srCode],
				['Default settings, in the code', link.srSettings],
				['Its warning about switching to FSRS, in the code', link.srWarning],
				['How whole notes are scheduled under FSRS, in the code', link.srNotes]
			]
		},
		{
			name: 'Sending cards to Anki',
			links: [
				['Yanki', link.yanki],
				['What Yanki deletes when it syncs, in the code', link.yankiCode],
				['Flashcards', link.flashcards],
				['Obsidian_to_Anki', link.o2a],
				['Obsidian’s list of community plugins', link.list],
				['Rudonium Anki Toolkit', link.rudonium]
			]
		},
		{
			name: 'Anki',
			links: [
				['Downloads and apps', link.anki],
				['AnkiMobile in the App Store', link.mobile],
				['Backups', link.backups],
				['Syncing with AnkiWeb', link.syncing],
				['FSRS settings', link.fsrs],
				['Which algorithm Anki uses', link.algorithms]
			]
		},
		{
			name: 'Newer plugins',
			links: [
				['Decks', link.decks],
				['How Decks syncs', link.decksSync],
				['Flashcard Studio', link.studio],
				['Flashcard Studio data storage', link.studioData],
				['Flashcard Studio and Anki', link.studioAnki],
				['LearnKit', link.learnkit],
				['True Recall', link.trueRecall],
				['Weave Review', link.weave]
			]
		},
		{
			name: 'Obsidian',
			links: [
				['Sync settings', link.obsidianSync],
				['Sync conflicts', link.conflicts],
				['Backing up your files', link.vaultBackup],
				['Forum: the request for built-in flashcards', link.request]
			]
		},
		{
			name: 'People who use them',
			links: [
				['SamPatt, April 2025', link.samPatt],
				['LeonidBugaev, May 2022', link.leonid],
				['Bridged7756, September 2025', link.bridged],
				['Escir on leaving Spaced Repetition, April 2026', link.escirFirst],
				['Escir on trying Yanki, April 2026', link.escir],
				['Escir, May 2026', link.escirLater],
				['dmantisk, April 2026', link.dmantisk],
				['samb, February 2025', link.samb]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Spaced Repetition releases and downloads', '/plugins/obsidian-spaced-repetition'],
				['Yanki releases and downloads', '/plugins/yanki'],
				['Flashcards releases and downloads', '/plugins/flashcards-obsidian'],
				['Decks releases and downloads', '/plugins/decks'],
				['Flashcard Studio releases and downloads', '/plugins/flashcard-studio']
			]
		}
	];
</script>

<GuideLayout slug="flashcards" {sources}>
	<svelte:fragment slot="lead"
		>If you want your cards to live in your notes, start with the Spaced Repetition plugin. If you
		are studying for months for something that matters, such as an exam or a language, review in
		Anki, because it keeps a record of your reviews, and you can still write the cards in Obsidian
		and send them over.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span><i class="green"></i>The text of a card</span>
			<span><i class="orange"></i>What the software remembers about your reviews</span>
		</p>
		<div class="picture routes">
			<div class="panel">
				<p class="heading">Spaced Repetition</p>
				<p class="where">Your note</p>
				<div class="green">Capital of France?::Paris</div>
				<div class="orange"><code>&lt;!--SR:!2026-12-27,3,250--&gt;</code></div>
				<small>The schedule is written into the note</small>
			</div>
			<div class="panel">
				<p class="heading">Send cards to Anki</p>
				<p class="where">Your note</p>
				<div class="green">Capital of France?::Paris</div>
				<p class="arrow">↓ a plugin copies the card</p>
				<p class="where">Anki</p>
				<div class="green">Capital of France?</div>
				<div class="orange">Due Sunday, and every past answer</div>
				<small>Anki keeps the schedule</small>
			</div>
			<div class="panel">
				<p class="heading">Anki alone</p>
				<p class="where">Anki</p>
				<div class="green">Capital of France?</div>
				<div class="orange">Due Sunday, and every past answer</div>
				<small>Your notes stay as they are</small>
			</div>
		</div>
		
	</figure>

	<div class="three picks">
		<div>
			<h2>Cards in your notes: Spaced Repetition</h2>
			<p>
				You write <a href={link.srReadme}>a question and an answer on one line</a> in any note with a
				flashcards tag, and review inside Obsidian.
				<a href="/plugins/obsidian-spaced-repetition">Spaced Repetition</a> can also bring whole notes
				back for another read.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				It is by far the most downloaded plugin of this kind we track, with about 656,000 reported
				downloads. <a href={link.samPatt}>SamPatt</a> moved to it from Anki, though they sometimes miss Anki’s
				ready-made decks, and <a href={link.leonid}>LeonidBugaev</a> wrote in 2022 that it saved converting notes
				into cards. We are only leaning, because two other people we found
				<a href={link.escirFirst}>moved from it</a> to <a href={link.dmantisk}>Anki</a>.
			</p>
		</div>
		<div>
			<h2>Long-term study: Anki</h2>
			<p>
				Anki is a separate flashcard program. It is <a href={link.anki}>free on computers, Android and
					the web</a
				>, and the iPhone and iPad app
				<a href={link.mobile}>cost $24.99 once in the US App Store</a> on December 20, 2026.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				When you review the same card on two devices before they sync,
				<a href={link.syncing}>Anki keeps both reviews in its history</a>, and it
				<a href={link.backups}>makes its own backups</a> of cards and schedules. Escir <a href={link.escirFirst}>moved to it</a> from
				Spaced Repetition, and so did <a href={link.dmantisk}>dmantisk</a>, who pastes a link to the
				Obsidian note into a “Source” field on each card instead of using a connecting plugin.
				<a href={link.bridged}>Bridged7756</a> keeps reference material in Obsidian and facts to
				memorise in Anki.
			</p>
		</div>
		<div>
			<h2>Write in Obsidian, review in Anki</h2>
			<p>
				<a href="/plugins/flashcards-obsidian">Flashcards</a> suits several cards inside your study
				notes, and <a href="/plugins/yanki">Yanki</a> suits a folder where
				<a href={link.yanki}>each note becomes one Anki note</a>. Both copy in one direction, so Obsidian is
				where you edit.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Flashcards <a href={link.flashcards}>asks before it deletes a card from Anki</a> by default,
				but its current version is a rewrite from September 2026. With Yanki,
				<a href={link.yanki}>deleting a note deletes its card and history</a> at the next sync. Escir
				<a href={link.escir}>picked Yanki</a> and was
				<a href={link.escirLater}>happy enough with it</a> four days later, in May 2026.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the documentation of <a href={link.srReadme}>Spaced Repetition</a>,
		<a href={link.yanki}>Yanki</a>, <a href={link.flashcards}>Flashcards</a> and Anki (<a
			href={link.algorithms}>algorithms</a
		>, <a href={link.anki}>apps</a>), and the plugin’s own code for
		<a href={link.srSettings}>its default</a>.
	</p>

	<h2>What you can lose when you move or sync</h2>
	<h3>Spaced Repetition</h3>
	<p>
		The schedule <a href={link.srData}>sits in your Markdown</a>, so it moves with the note when you
		rename, copy or sync it. A card’s comment holds its next date and
		<a href={link.srCode}>a few numbers about how well you know it</a>, and a note reviewed as a whole gets <code>sr-due</code>, <code>sr-interval</code>
		and <code>sr-ease</code> properties. We found no log of past answers in the plugin’s code. Since
		every review edits the note, reviewing on two devices before they sync can cause a conflict, and
		Obsidian Sync <a href={link.conflicts}>merges the two versions</a>, which its help says can
		leave duplicate text.
	</p>
	<p>
		It schedules with <a href={link.srSettings}>a version of SM-2 unless you change it</a>. When you choose FSRS, the plugin itself
		<a href={link.srWarning}>warns that switching may lose data</a> because it is not yet well tested,
		so copy your vault first. Whole notes
		<a href={link.srNotes}>are still scheduled the old way</a> after the switch.
	</p>
	<h3>Yanki and Flashcards</h3>
	<p>
		Your notes keep the text of the cards and an ID, and Anki keeps everything about your reviews, so
		a copy of the vault does not back up your progress. Do not remove the <code>noteId</code>
		property that Yanki adds, or the <code>^q-</code> markers and <code>flashcards</code> property
		that Flashcards adds. With Yanki,
		<a href={link.yanki}>taking a folder out of its settings, or moving a note out of it</a>, also
		deletes those cards and their history from Anki, and moving cards to another vault needs a
		setting changed first. Each Yanki sync removes from Anki
		<a href={link.yankiCode}>every card it made whose note it cannot find</a>, so on a second computer let the
		vault finish syncing before you run Yanki. We found nothing in either plugin’s instructions about bringing Spaced
		Repetition schedules across, so expect those cards to start as new.
	</p>
	<h3>Anki</h3>
	<p>
		Everything is in <a href={link.backups}>your Anki collection</a>, which syncs through the free
		AnkiWeb service. The first sync between two devices that both have cards
		<a href={link.syncing}>can only keep one side</a>, so read that page before you press Upload or
		Download. AnkiWeb may also
		<a href={link.syncing}>delete its copy after six months without use</a>, although the cards on
		your own devices stay.
	</p>

	<h2>Newer plugins worth a look</h2>
	<p>
		Two newer plugins use FSRS inside Obsidian and can bring Spaced Repetition schedules with them.
		<a href="/plugins/decks">Decks</a>
		<a href={link.decks}>imports them, and Anki decks with their history</a>, while
		<a href="/plugins/flashcard-studio">Flashcard Studio</a>
		<a href={link.studio}>reads your existing cards and schedules as they are</a> and can
		<a href={link.studioAnki}>sync both ways with Anki on a computer</a>. Make your backup first, and
		follow <a href={link.studio}>Flashcard Studio’s advice</a> to turn Spaced Repetition off before
		switching over.
	</p>
	<Compare options={newerOptions} rows={newerRows} />
	<p class="small mt-3">
		From <a href={link.decks}>Decks’ instructions</a> and
		<a href={link.decksSync}>sync page</a>, and Flashcard Studio’s pages on
		<a href={link.studioData}>stored data</a> and <a href={link.studioAnki}>Anki sync</a>. We have
		not tested either, and neither has a long record yet.
	</p>
	<p>
		If you sync Decks with Obsidian Sync, note that its
		<a href={link.decksSync}>review log is a separate file type</a>, and Obsidian Sync
		<a href={link.obsidianSync}>only carries extra types</a> when “Sync all other types” is on.
	</p>

	<h2>How often each has been released</h2>
	<MonthlyReleases rows={releases} start={2025} />
	<p class="small mt-3">
		New versions per month from our daily records, to December 22, 2026, all on the same scale.
		Versions that already existed on the first day we saw a plugin count as one. More releases do not mean better software, and a plugin that has
		been quiet since June, as Spaced Repetition has, may simply be working.
	</p>

	<h2>How to try each one</h2>
	<p>
		Back up first. For your notes, <a href={link.vaultBackup}>copy the vault folder somewhere else</a
		>, since syncing is not a backup. If you already use Anki, choose File, then Export, pick “Anki
		collection package (.colpkg)”, turn on “include media”, and
		<a href={link.backups}>save that file somewhere safe</a>. Anki’s automatic backups leave out
		pictures and sounds.
	</p>
	<div class="three">
		<div>
			<h3>Spaced Repetition</h3>
			<p>
				Install Spaced Repetition from Obsidian’s community plugins and keep its default scheduling to
				begin with. Paste this into a new note, then run “Review flashcards from all notes” from the
				command palette.
			</p>
			<pre class="wrap">{srCard}</pre>
		</div>
		<div>
			<h3>Send cards to Anki</h3>
			<p>
				After the backups, open Anki, choose Tools, Add-ons, Get Add-ons, enter
				<code>2055492159</code> to <a href={link.flashcards}>install AnkiConnect</a>, and restart
				Anki. Then install one of the two plugins in Obsidian and keep Anki open.
			</p>
			<p>
				For Flashcards, which needs Obsidian 1.13 or later, write this in a note and run
				<a href={link.flashcards}>“Flashcards: Update Anki from current note”</a>:
			</p>
			<pre class="wrap">{flashcardsCard}</pre>
			<p class="small">
				If you use Dataview, stay with that command rather than updating from the whole vault, because
				Dataview fields use <code>::</code> too and could become cards.
			</p>
			<p>
				For Yanki, choose a new folder in its settings, save this as a note in it, and run
				<a href={link.yanki}>“Yanki: Sync flashcard notes to Anki”</a>:
			</p>
			<pre>{yankiCard}</pre>
		</div>
		<div>
			<h3>Anki alone</h3>
			<p>
				Get it from <a href={link.anki}>apps.ankiweb.net</a>, make a deck and add a few cards. To
				use a phone as well, make a free AnkiWeb account and
				<a href={link.syncing}>sync from the computer first</a>, then choose Download on the empty
				phone app.
			</p>
			<p>
				To use FSRS, <a href={link.fsrs}>turn it on at the bottom of the deck options</a>, after
				checking that all your apps are recent enough for it.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you found Obsidian_to_Anki in an old tutorial,</strong> it was
			<a href={link.list}>not in Obsidian’s plugin list</a> when we checked on December 24, 2026. Its
			<a href={link.o2a}>plugin page</a> shows a last update three years ago, and a forum member
			<a href={link.samb}>called it abandoned</a> in February 2025.
			<a href={link.rudonium}>Rudonium Anki Toolkit</a> is built on it, but it is new and little used.
		</li>
		<li>
			<strong>More plugins that review inside Obsidian</strong> include
			<a href="/plugins/learnkit">LearnKit</a>, which
			<a href={link.learnkit}>is free and uses FSRS</a>,
			<a href="/plugins/true-recall">True Recall</a>, which
			<a href={link.trueRecall}>keeps cards in a database in your vault</a>, and
			<a href="/plugins/weave">Weave Review</a>, which
			<a href={link.weave}>charges for some features</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		We would lean harder towards reviewing in Obsidian if Spaced Repetition kept a history of
		reviews, or once Decks or Flashcard Studio have a longer record and more people writing about
		months of use. Flashcards built into Obsidian are
		<a href={link.request}>a long-running request on the forum</a>, and they would change the
		question altogether.
	</p>
</GuideLayout>

<style>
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
	.picture.routes {
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 18px;
	}
	.routes .panel {
		display: flex;
		flex-direction: column;
		gap: 8px;
		overflow-wrap: anywhere;
	}
	.where,
	.arrow {
		margin: 0;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	.routes code {
		padding: 0;
		background: none;
		font-size: 13px;
	}
	.routes small {
		margin-top: auto;
	}
	h3 {
		margin-top: 18px;
	}
	@media (max-width: 860px) {
		.picture.routes {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
