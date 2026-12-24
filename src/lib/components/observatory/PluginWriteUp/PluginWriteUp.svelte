<script lang="ts">
	import type { WriteUp } from '$lib/plugin-profile';
	import Pieces from './Pieces.svelte';
	import Voices from './Voices.svelte';

	export let name: string;
	export let writeUp: WriteUp;
	export let repo: string | undefined;

	$: ({ about, uses, suits, needs, notes, changes, related, voices } = writeUp);

	$: ours = repo?.toLowerCase().startsWith('no-instructions/');

	const part = 'grid gap-x-10 gap-y-2 py-6 lg:grid-cols-[13rem_minmax(0,42rem)]';
	const heading = 'font-semibold';
</script>

<section aria-labelledby="write-up" data-testid="write-up">
	<h2 id="write-up" class="text-xl font-semibold">What to know about {name}</h2>
	<div class="mt-2 divide-y break-words leading-relaxed">
		{#if about || uses.length}
			<div class={part}>
				<h3 class={heading}>What it does</h3>
				<div class="space-y-3">
					{#if about}<p>{about}</p>{/if}
					{#if uses.length}
						<p>You could use it to:</p>
						<ul class="list-disc space-y-1 pl-5 marker:text-muted-foreground">
							{#each uses as use}<li>{use}</li>{/each}
						</ul>
					{/if}
				</div>
			</div>
		{/if}
		{#if suits.length}
			<div class={part}>
				<h3 class={heading}>Who it suits</h3>
				<p>{suits.join(' ')}</p>
			</div>
		{/if}
		{#if needs.length}
			<div class={part}>
				<h3 class={heading}>What you need</h3>
				<p><Pieces pieces={needs} /></p>
			</div>
		{/if}
		{#if notes.length}
			<div class={part}>
				<h3 class={heading}>Where your notes go</h3>
				<p><Pieces pieces={notes} /></p>
			</div>
		{/if}
		{#if voices}
			<div class={part}>
				<h3 class={heading}>What people say</h3>
				<div class="space-y-4">
					<p>
						{voices.intro}
						{#if ours}{name} is made by System 3, which also makes this site.{/if}
					</p>
					<Voices groups={voices.groups} />
					{#if voices.more.length}
						<details>
							<summary class="cursor-pointer font-medium">More of what people say</summary>
							<div class="mt-4 space-y-4"><Voices groups={voices.more} /></div>
						</details>
					{/if}
				</div>
			</div>
		{/if}
		{#if changes}
			<div class={part}>
				<h3 class={heading}>How it’s been changing</h3>
				<div class="space-y-3">
					<p>{changes.headline}</p>
					{#if changes.workingOn}<p>{changes.workingOn}</p>{/if}
					<details>
						<summary class="cursor-pointer font-medium">What changed, and in which versions</summary>
						<div class="mt-3 space-y-3">
							{#each changes.themes as { title, text, versions }}
								<p>
									<strong class="font-semibold">{title}.</strong>
									{text}
									{#if versions.length}
										<span class="text-sm text-muted-foreground"
											>({#each versions as version, i}{i ? ', ' : ''}<a
													href={version.href}
													rel="nofollow"
													class="text-link">{version.text}</a
												>{/each})</span
										>
									{/if}
								</p>
							{/each}
						</div>
					</details>
				</div>
			</div>
		{/if}
		{#if related.length}
			<div class={part}>
				<h3 class={heading}>What to use with it or instead</h3>
				<p><Pieces pieces={related} /></p>
			</div>
		{/if}
	</div>
	{#if repo}
		<p class="mt-2 text-sm text-muted-foreground">
			We wrote this from {name}’s
			<a href="https://github.com/{repo}" rel="nofollow" class="text-link">own page on GitHub</a>{#if changes}{' '}and its
				<a href="https://github.com/{repo}/releases" rel="nofollow" class="text-link">release notes</a
				>{/if}{voices
				? ', as well as from what people wrote about it. We haven’t tested it ourselves.'
				: ', and we haven’t tested it.'}
		</p>
	{/if}
</section>
