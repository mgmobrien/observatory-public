<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	type State = 'out' | 'part' | 'in';
	const tools = ['Device lock and disk encryption', 'Vera\u00adCrypt or Crypto\u00admator', 'Meld Encrypt', 'Password screen'];
	const threats: { name: string; cells: [State, string][] }[] = [
		{
			name: 'Someone picks up your unlocked computer',
			cells: [
				['in', 'Can read'],
				['in', 'Can read while open'],
				['out', 'Shut, once you have locked it and if no password is remembered'],
				['part', 'At most slows them inside Obsidian']
			]
		},
		{
			name: 'Someone takes your switched-off computer',
			cells: [
				['out', 'Kept out'],
				['out', 'Kept out if closed'],
				['out', 'Locked text kept out'],
				['in', 'Can read the files']
			]
		},
		{
			name: 'Someone gets your synced files',
			cells: [
				['part', 'Depends on the sync'],
				['out', 'Kept out if you sync the locked container'],
				['out', 'Locked text kept out'],
				['in', 'Can read']
			]
		},
		{
			name: 'A plugin or AI assistant reads the vault',
			cells: [
				['in', 'Can read'],
				['in', 'Can read while open'],
				['out', 'Sees scrambled text while locked'],
				['in', 'Can read']
			]
		}
	];

	const options = ['Disk encryption', 'VeraCrypt', 'Cryptomator', 'Meld Encrypt'];
	const rows = [
		['What it scrambles', 'The drive', 'A whole container', 'Files in a folder', 'A note’s text, or a passage'],
		[
			'What can still be read',
			'Everything, once you have signed in',
			'Everything, while it is open',
			'Everything while open, and when closed the number, size and dates of files',
			'File and folder names, hints, attachments, the rest of a note, and plain copies made earlier or saved from the screen'
		],
		[
			'If you forget the password',
			'Depends on your system, so keep its recovery key',
			'The files are not recoverable',
			'Only a recovery key, if you saved one, resets it',
			'The text is not recoverable'
		],
		[
			'If the tool disappears',
			'It is part of your system, or an app you installed',
			'You need a copy of the app',
			'You need a copy of the app',
			'A web page and a script in its repository decrypt without Obsidian'
		],
		[
			'On a phone',
			'Set a passcode',
			'We found no way to use it with Obsidian',
			'It has phone apps, but we found no way to open its vault in Obsidian',
			'Its developer says it works'
		]
	];

	/** Versions per month, January 2024 to December 22, 2026, from our daily records. */
	const zeros = Array(36).fill(0);
	const releases = [
		{
			name: 'Meld Encrypt',
			id: 'meld-encrypt',
			months: [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 4, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0]
		},
		{
			name: 'Inline Encrypter',
			id: 'inline-encrypter',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1, 0, 0, 0, 3, 0, 1, 1, 0, 5, 3, 3, 4, 3, 0, 0, 2, 1, 0, 0, 0]
		},
		{
			name: 'gpgCrypt',
			id: 'gpg-crypt',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
		},
		{
			name: 'Enclave',
			id: 'enclave',
			months: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0]
		},
		{
			name: 'Password Protection',
			id: 'password-protection',
			months: [0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 3, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]
		},
		{
			name: 'Lock Screen',
			id: 'obsidian-lock-screen-plugin',
			months: zeros,
			empty: 'None since March 2022'
		}
	];

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian help',
			links: [
				['File recovery', 'https://obsidian.md/help/plugins/file-recovery'],
				['How Obsidian stores data', 'https://obsidian.md/help/data-storage'],
				['Sync security and privacy', 'https://obsidian.md/help/sync/security'],
				['Sync settings', 'https://obsidian.md/help/sync/settings'],
				['Sync version history', 'https://obsidian.md/help/sync/version-history'],
				['Plugin security', 'https://obsidian.md/help/plugin-security']
			]
		},
		{
			name: 'Containers and passwords',
			links: [
				[
					'VeraCrypt: what it does and does not protect',
					'https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/Security%20Model.html'
				],
				[
					'VeraCrypt: questions and answers',
					'https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/FAQ.html'
				],
				[
					'VeraCrypt: introduction',
					'https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/Introduction.html'
				],
				[
					'Cryptomator: what it encrypts',
					'https://github.com/cryptomator/docs/blob/HEAD/docs/security/security-target.mdx'
				],
				[
					'Cryptomator: making a vault',
					'https://github.com/cryptomator/docs/blob/HEAD/docs/desktop/adding-vaults.mdx'
				],
				[
					'Cryptomator: vault settings',
					'https://github.com/cryptomator/docs/blob/HEAD/docs/desktop/vault-management.mdx'
				],
				[
					'Cryptomator on Android',
					'https://github.com/cryptomator/docs/blob/HEAD/docs/android/setup.mdx'
				],
				[
					'Cryptomator on iOS',
					'https://github.com/cryptomator/docs/blob/HEAD/docs/ios/setup.mdx'
				],
				['KeePassXC', 'https://github.com/keepassxreboot/keepassxc/blob/develop/README.md']
			]
		},
		{
			name: 'Plugins: documentation and code',
			links: [
				[
					'Meld Encrypt: encryption and security',
					'https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/encryption-and-security.md'
				],
				[
					'Meld Encrypt: settings',
					'https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/settings.md'
				],
				[
					'Meld Encrypt: recovery without Obsidian',
					'https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/troubleshooting-and-recovery.md'
				],
				[
					'Inline Encrypter: encryption code',
					'https://github.com/solargate/obsidian-inline-encrypter/blob/HEAD/src/CryptoFactory.ts'
				],
				['gpgCrypt', 'https://github.com/tejado/obsidian-gpgCrypt/blob/HEAD/README.md'],
				['Enclave', 'https://github.com/flo-wolf/obsidian-enclave/blob/HEAD/README.md'],
				['Password Protection', 'https://github.com/qing3962/password-protection#readme'],
				['Lock Screen', 'https://github.com/ericbiewener/obsidian-lock-screen-plugin'],
				[
					'Password Protect',
					'https://github.com/aspharmyx/obsidian-password-protect/blob/HEAD/README.md'
				],
				['Protected Note', 'https://github.com/mmiksaa/obsidian-protected-note#readme']
			]
		},
		{
			name: 'People on the Obsidian forum',
			links: [
				['Text found outside an encrypted container, 2024', 'https://forum.obsidian.md/t/1754/162'],
				['A staff answer about it', 'https://forum.obsidian.md/t/1754/163'],
				['Staff on disk encryption', 'https://forum.obsidian.md/t/81339/5'],
				['A forum moderator on passwords and a health log', 'https://forum.obsidian.md/t/116103/2'],
				['Using Meld Encrypt for sensitive notes', 'https://forum.obsidian.md/t/1754/160'],
				['A note that would not decrypt, 2022', 'https://forum.obsidian.md/t/44756'],
				['Another, 2024', 'https://forum.obsidian.md/t/81129'],
				['An encrypted note missing after sync', 'https://forum.obsidian.md/t/109177'],
				['Looking for a container on Android', 'https://forum.obsidian.md/t/89457/2'],
				['Face ID for the app on iPhone', 'https://forum.obsidian.md/t/15854/21'],
				['A request for an app lock, 2026', 'https://forum.obsidian.md/t/15854/27']
			]
		},
		{
			name: 'Our own data',
			links: [
				['Meld Encrypt releases and downloads', '/plugins/meld-encrypt'],
				['Password Protection releases and downloads', '/plugins/password-protection']
			]
		}
	];
</script>

<GuideLayout slug="lock-notes" {sources}>
	<svelte:fragment slot="lead"
		>Start by locking your computer and phone and encrypting their disks, which is the simplest
		protection and covers a device that is lost or stolen while switched off. If a journal or health notes must also stay
		unreadable in synced files, or in the vault’s files while locked, encrypt those notes with Meld Encrypt, and keep
		passwords in a password manager rather than in notes. Encrypting a note does not remove the
		plain copies made before, so create a truly sensitive note encrypted from the start. We are not security auditors, and we have
		not audited any of the tools here.</svelte:fragment
	>

	<figure>
		<p class="key">
			<span class="out">Kept out</span><span class="part">Only partly, or it depends</span><span
				class="in">Can read your notes</span
			>
		</p>
		<div class="grid-wrap">
			<table class="threats">
				<thead>
					<tr>
						<td></td>
						{#each tools as tool}<th scope="col">{tool}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each threats as { name, cells }}
						<tr>
							<th scope="row">{name}</th>
							{#each cells as [state, text]}
								<td class={state}>{text}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
		<p class="passwords">
			<strong>Passwords go in none of these.</strong> Put them in a password manager.
		</p>
		<figcaption class="small">
			Each square depends on whether the text is still scrambled when someone gets to it. The squares for containers and Meld Encrypt leave out the plain copies described below,
			which only disk encryption covers on a switched-off computer. A
			plugin you have installed can still read a note while it is unlocked, and could capture your
			password. A password screen puts a box in front of Obsidian and does not encrypt anything.
		</figcaption>
	</figure>

	<div class="two picks">
		<div>
			<h2>Lock the device and encrypt its disk</h2>
			<p>
				Use a password or passcode, let the screen lock itself, and turn on your system’s disk
				encryption, such as FileVault or BitLocker. Save any recovery key it gives you somewhere
				other than that device.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				Obsidian <a href="https://obsidian.md/help/sync/security">does not encrypt your local vault</a
				>, so this has to come from your device. An Obsidian staff member
				<a href="https://forum.obsidian.md/t/81339/5">suggests what your system provides</a> for
				exactly this case. It does nothing once you are signed in or for copies that leave the disk.
			</p>
		</div>
		<div>
			<h2>Encrypt private notes with Meld Encrypt</h2>
			<p>
				<a href="/plugins/meld-encrypt">Meld Encrypt</a> turns a whole note, or a selected passage,
				into scrambled text that needs your password. It uses
				<a
					href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/encryption-and-security.md"
					>AES-256 with a key made from your password by PBKDF2</a
				> (220,000 rounds), and a whole note’s file in the vault stayed encrypted while we typed in it.
				If you forget the password the note is lost, because nothing can reset it, so keep an
				encrypted backup and save the password in a password manager.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				It has 210,995 reported downloads (which include updates and automated requests), has been
				developed since 2021, and can be
				<a
					href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/troubleshooting-and-recovery.md"
					>decrypted without Obsidian</a
				>, which worked in our test. One forum member
				<a href="https://forum.obsidian.md/t/1754/160">says it works very well</a> for sensitive
				notes. Two others could not open a note again, one
				<a href="https://forum.obsidian.md/t/44756">although sure of the password</a> (2022) and one
				<a href="https://forum.obsidian.md/t/81129">out of nowhere</a> (2024), and neither thread
				records an answer. File recovery does not cover encrypted notes
				(<code>.mdenc</code> files), so your own backups are the way back if one is damaged or
				overwritten.
			</p>
		</div>
		<div>
			<h2>Use a container for a whole private vault</h2>
			<p>
				You can keep a second vault inside
				<a
					href="https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/Introduction.html"
					>VeraCrypt</a
				>, which hides everything inside it, including file names, or
				<a
					href="https://github.com/cryptomator/docs/blob/HEAD/docs/security/security-target.mdx"
					>Cryptomator</a
				>, which is made for folders that sync to a cloud. Once you open either one,
				<a
					href="https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/Security%20Model.html"
					>software on your computer can read it</a
				>.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				A container does not cover the copies Obsidian keeps outside the vault. A forum member <a href="https://forum.obsidian.md/t/1754/162">found their note text there</a>, and a
				staff member <a href="https://forum.obsidian.md/t/1754/163">advised turning File recovery off</a
				>. Full disk encryption covers those copies when the computer is off.
			</p>
		</div>
		<div>
			<h2>Keep passwords in a password manager</h2>
			<p>
				Use
				<a href="https://github.com/keepassxreboot/keepassxc/blob/develop/README.md">KeePassXC</a>
				or the manager you already have, including for your Meld Encrypt password.
			</p>
			<Confidence level="Confident" />
			<p class="small">
				Vault files are plain text that
				<a href="https://obsidian.md/help/plugin-security">community plugins can read</a>, and an Obsidian forum moderator <a href="https://forum.obsidian.md/t/116103/2">would not store any passwords there</a>, though
				they keep a health log in Obsidian on encrypted devices.
			</p>
		</div>
	</div>

	<h2>Encrypting a note does not remove older copies</h2>
	<p>We checked these with made-up notes or in the help pages.</p>
	<ul>
		<li>
			<strong><a href="https://obsidian.md/help/plugins/file-recovery">File recovery</a></strong> keeps
			full copies of notes, outside the vault, for 7 days by default. After we encrypted a note, its old text was still there.
		</li>
		<li>
			<strong
				><a href="https://obsidian.md/help/data-storage">Obsidian’s metadata cache</a></strong
			> held the headings, links, tags and properties of our unencrypted test note, though not its body, and still held a property and a heading just
			after we encrypted it.
		</li>
		<li>
			<strong>Sync, Git and backups</strong> can hold the old version too. Obsidian Sync keeps note
			history for <a href="https://obsidian.md/help/sync/version-history">1 or 12 months</a>,
			depending on your plan (two weeks for attachments, and the help page does not say whether
			encrypted notes count as one), and Git keeps history until you rewrite it.
		</li>
		<li>
			<strong>Decrypting for good, or copying</strong>, puts
			<a
				href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/encryption-and-security.md"
				>plain text back</a
			> in the file or on the clipboard.
		</li>
	</ul>
	<p>
		For a truly sensitive note, do not convert an old one, but write it in a new encrypted note
		without first typing or pasting it anywhere else. Meld Encrypt’s code encrypts that file before
		saving it, and in our test a note made this way, and locked before we switched away or quit, left none of its text in plain words that we could find. Switching away while it is open does leave a copy, as the next section explains.
	</p>
	<p>
		Obsidian Sync uses
		<a href="https://obsidian.md/help/sync/security">end-to-end encryption by default</a>, so that
		not even Obsidian can read your synced notes. If you chose its “standard” option instead,
		Obsidian holds the key and can decrypt them.
	</p>

	<h2>Lock a note before you switch away</h2>
	<p>
		In our test of Obsidian 1.16.2 on Linux, Obsidian saved what was on its screen to a file
		outside the vault, a few seconds after we switched to another window and again when we closed
		it. With an encrypted note unlocked on screen, that file held its text in plain words, even
		though we had created the note encrypted. So lock your notes before you switch away or quit. If
		you have already switched away, lock them and then quit Obsidian, which replaced the file with
		a clean one in our test, although that is not a secure erase. We have not tested this on
		Windows, macOS or a phone.
	</p>
	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From
		<a
			href="https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/Security%20Model.html"
			>VeraCrypt’s security model</a
		>
		and
		<a href="https://github.com/veracrypt/VeraCrypt/blob/master/doc/html/en/FAQ.html">answers</a>,
		Cryptomator’s pages on
		<a href="https://github.com/cryptomator/docs/blob/HEAD/docs/security/security-target.mdx"
			>what it encrypts</a
		>
		and
		<a href="https://github.com/cryptomator/docs/blob/HEAD/docs/desktop/adding-vaults.mdx"
			>recovery keys</a
		>, and Meld Encrypt’s documentation. One forum member who looked for an Android container in 2024 <a href="https://forum.obsidian.md/t/89457/2">found none that worked</a>.
		Cryptomator has
		<a href="https://github.com/cryptomator/docs/blob/HEAD/docs/android/setup.mdx">Android</a> and
		<a href="https://github.com/cryptomator/docs/blob/HEAD/docs/ios/setup.mdx">iOS</a> apps.
	</p>

	<h2>Password screens are not encryption</h2>
	<p>
		At most the first three stop a casual tap on your notes, and anyone who opens the folder in another app can read what is in them. The fourth has its own warning.
	</p>
	<ul>
		<li>
			<a href="/plugins/password-protection">Password Protection</a> <a href="https://github.com/qing3962/password-protection#readme"
				>says it does “no encrypt, no decrypt”</a
			>. Your notes stay readable in any other app. Do not rely on it to keep anyone out.
		</li>
		<li>
			<a href="/plugins/obsidian-lock-screen-plugin">Lock Screen</a> calls itself
			<a href="https://github.com/ericbiewener/obsidian-lock-screen-plugin"
				>a screen-only feature that is no longer developed</a
			>, and saves your password as plain text in its settings.
		</li>
		<li>
			<a href="/plugins/password-protect">Password Protect</a> hides notes by renaming them, and says
			<a
				href="https://github.com/aspharmyx/obsidian-password-protect/blob/HEAD/README.md"
				>the files are not encrypted</a
			>.
		</li>
		<li>
			<strong
				>Do not rely on <a href="/plugins/protected-note">Protected Note</a> to protect your
				notes.</strong
			>
			After reading its code we would not trust it to do that. If you have used
			<a href="https://github.com/mmiksaa/obsidian-protected-note#readme">its file encryption</a>,
			back up first and decrypt your notes inside the plugin before removing it.
		</li>
	</ul>
	<p>
		On a phone, a lock around the whole app is the better tool for this. A forum member points out
		that <a href="https://forum.obsidian.md/t/15854/21">iOS can put any app behind Face ID</a>,
		while a forum member was
		<a href="https://forum.obsidian.md/t/15854/27">still asking Obsidian for an app lock</a> in
		October 2026.
	</p>

	<h2>Check that your plugin is still looked after</h2>
	<MonthlyReleases rows={releases} start={2024} />
	<p class="small mt-3">
		Releases seen in our daily records, January 2024 to December 22, 2026. Versions that share a
		plugin’s first recorded day count as one. Move away from an encryption plugin that stops being fixed while it still opens your notes.
	</p>

	<h2>Set up Meld Encrypt</h2>
	<p>
		We ran version 3.1.1 from the developer’s release files on Linux, not on a phone.
	</p>
	<ol>
		<li>Back up your vault, and practise on a made-up note.</li>
		<li>
			In <strong>Settings → Community plugins → Browse</strong>, install and enable
			<strong>Meld Encrypt</strong> on every device where you will open these notes. Keep it up to
			date on each of them, because version 3
			<a
				href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/encryption-and-security.md"
				>introduced a new format</a
			>.
		</li>
		<li>
			In its settings on each device, turn off <strong>Remember password?</strong>. By default it
			<a href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/settings.md"
				>reuses your last password across the vault</a
			>
			until 30 minutes pass without use. In our test, locking all notes did not forget it when only a
			passage inside an ordinary note was encrypted.
		</li>
		<li>
			If you use Obsidian Sync, turn on
			<a href="https://obsidian.md/help/sync/settings"><strong>Sync all other types</strong></a> on
			every device and restart Obsidian before you encrypt anything, or the
			<code>.mdenc</code> file will not arrive. One person
			<a href="https://forum.obsidian.md/t/109177">found that an encrypted note did not sync</a> for
			this reason.
		</li>
		<li>Save the password in your password manager before you encrypt anything.</li>
		<li>
			Run <code>Meld Encrypt: Create new encrypted note</code> from the command palette, type the
			password twice, choose <strong>Encrypt</strong> and write. Leave the hint empty and keep
			private words out of the file name, because both are stored readable.
		</li>
		<li>
			Run <code>Meld Encrypt: Lock and close all open encrypted notes</code> every time you finish, and before you switch away, walk away or quit, because an open note
			<a href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/settings.md"
				>does not lock itself</a
			>
			and anyone at your computer can read it. Then open the note again to check that your password works, and run the lock command again.
		</li>
		<li>
			Keep a backup of the encrypted <code>.mdenc</code> files, and save
			<a
				href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/troubleshooting-and-recovery.md"
				>the offline decryptor</a
			> (both of its files) beside it.
		</li>
	</ol>
	<p>
		To encrypt an existing note, right-click it and choose <strong>Encrypt note</strong>. Its earlier text stays in File recovery on every device that has edited or synced it, until
		the snapshots expire (7 days by default) or you go to
		<strong>Settings → File recovery → Clear history → Clear</strong> and confirm on each of those
		devices. This
		<a href="https://obsidian.md/help/plugins/file-recovery">permanently deletes the snapshots</a>
		of every note in the vault, so back up first. Clearing is not a secure erase, because in our test the old text could still be found in
		Obsidian’s own files on disk, which only disk encryption covers. Clearing does not touch Sync history, Git or backups, including the backup from step 1.
	</p>
	<p>
		To hide only a passage, select it and run <code>Meld Encrypt: Encrypt selection</code>. To read
		it, put the cursor inside the block and run <code>Meld Encrypt: Decrypt</code>, then choose
		<strong>Save</strong> to keep it encrypted. The rest of the note stays readable, and File recovery, Sync history and backups can still hold the passage as you first typed
		it.
	</p>

	<h2>Set up a private vault in a container</h2>
	<p>
		We have not tried these steps with Cryptomator itself.
	</p>
	<ol>
		<li>
			Choose <strong>Create New Vault</strong>, pick a folder and a strong password, and
			<a href="https://github.com/cryptomator/docs/blob/HEAD/docs/desktop/adding-vaults.mdx"
				>keep the recovery key</a
			> as safely as the password.
		</li>
		<li>
			Unlock it, then in Obsidian’s vault switcher choose <strong>Open folder as vault</strong> on a
			new folder inside the unlocked drive.
		</li>
		<li>
			Under <strong>Settings → Core plugins</strong>, turn off <strong>File recovery</strong> before
			writing anything. You lose that safety net, so back up the locked container. Obsidian still keeps note names,
			links, headings, tags and properties in its cache outside the container, and it can also save the text on screen there, so rely on disk encryption for those. If you move notes
			in from another vault, clear that vault’s snapshots after you have moved them, as above.
			Older copies in Sync history and backups remain.
		</li>
		<li>
			Leave Cryptomator’s
			<a
				href="https://github.com/cryptomator/docs/blob/HEAD/docs/desktop/vault-management.mdx"
				><strong>Lock when idle</strong></a
			>
			setting off. When you finish, close your private notes, quit Obsidian completely, and only
			then lock the Cryptomator vault.
		</li>
	</ol>

	<h2>Other options</h2>
	<ul>
		<li>
			<a href="/plugins/inline-encrypter">Inline Encrypter</a> encrypts selected text with
			<a
				href="https://github.com/solargate/obsidian-inline-encrypter/blob/HEAD/src/CryptoFactory.ts"
				>AES-256 and PBKDF2</a
			>, leaving the rest of the note readable.
		</li>
		<li>
			<a href="/plugins/gpg-crypt">gpgCrypt</a> suits people who already use GPG keys or a hardware
			key. Its own README
			<a href="https://github.com/tejado/obsidian-gpgCrypt/blob/HEAD/README.md"
				>warns that notes might end up unencrypted on disk</a
			>.
		</li>
		<li>
			<a href="/plugins/enclave">Enclave</a> locks notes and folders, but it is new, and it says
			<a href="https://github.com/flo-wolf/obsidian-enclave/blob/HEAD/README.md"
				>an unlocked note sits on disk unencrypted</a
			> where a sync service may upload it.
		</li>
		<li>
			If you remove Meld Encrypt, your encrypted notes stay encrypted. To read them, install it again or use the
			<a
				href="https://github.com/meld-cp/obsidian-encrypt/blob/HEAD/docs/troubleshooting-and-recovery.md"
				>offline decryptor</a
			>.
		</li>
		<li>
			<strong>To keep notes away from an AI assistant</strong>, give it a folder that does not contain
			the private vault. A program or plugin with
			<a href="https://obsidian.md/help/plugin-security">access to your computer</a> can still reach other folders, so encrypt what it must never read, keep it locked while that
			program runs, and do not rely on encryption against a program you do not trust.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		A built-in way to encrypt notes would likely replace much of this. An independent audit of an
		encryption plugin would raise our confidence, and a confirmed case of Meld Encrypt corrupting
		notes would lower it.
	</p>
</GuideLayout>

<style lang="postcss">
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-bottom: 10px;
		font-size: 13px;
	}
	.key span {
		padding: 3px 10px;
		border-radius: 6px;
	}
	.threats {
		width: 100%;
		table-layout: fixed;
		border-collapse: separate;
		border-spacing: 4px;
		font-size: 14px;
		line-height: 1.3;
	}
	.threats th {
		font-weight: 600;
		text-align: left;
		vertical-align: middle;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	.threats thead th {
		vertical-align: bottom;
		padding: 4px;
	}
	.threats td:not(:first-child),
	.threats tbody td {
		padding: 10px 8px;
		border-radius: 8px;
		vertical-align: middle;
		hyphens: auto;
		overflow-wrap: break-word;
	}
	.out {
		@apply bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100;
	}
	.in {
		@apply bg-orange-100 text-orange-950 dark:bg-orange-950 dark:text-orange-100;
	}
	.part {
		border: 1.5px dashed hsl(var(--muted-foreground));
	}
	.passwords {
		margin-top: 8px;
		padding: 10px 14px;
		border: 1px solid hsl(var(--border));
		border-radius: 8px;
		font-size: 15px;
	}
	.two {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 36px 44px;
	}
	ol {
		max-width: 680px;
		margin-bottom: 14px;
		padding-left: 22px;
		list-style: decimal;
	}
	ol li {
		margin: 6px 0;
	}
	@media (max-width: 760px) {
		.two {
			grid-template-columns: minmax(0, 1fr);
		}
		.threats {
			border-spacing: 2px;
			font-size: 11px;
		}
		.threats tbody td {
			padding: 6px 4px;
		}
	}
</style>
