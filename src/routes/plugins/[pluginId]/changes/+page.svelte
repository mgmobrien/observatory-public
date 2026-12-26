<script lang="ts">
	import MakerName from '$lib/components/observatory/shared/MakerName.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import ReleaseNotes from '$lib/components/observatory/PluginChanges/ReleaseNotes.svelte';
	import VersionDots from '$lib/components/observatory/PluginChanges/VersionDots.svelte';
	import type { VersionChanges } from '$lib/changes';
	import { formatDate, longDate } from '$lib/downloads/axis';
	import { releaseNotes } from '$lib/release-notes';
	import { describePace, versionAnchor } from '$lib/versions';

	export let data;

	$: ({ id, name, author, maker, repo, dataDate, versions, summary } = data);
	$: pace = describePace(name, versions.map(({ date }) => date), dataDate);
	$: onPage = new Set(versions.map(({ version }) => version));
	$: months = groupByMonth(versions);
	$: newer = summary ? versions.findIndex(({ version }) => version === summary?.through) : 0;

	function groupByMonth(versions: VersionChanges[]): Array<[string, VersionChanges[]]> {
		const months = new Map<string, VersionChanges[]>();
		for (const version of versions) {
			const month = version.date.slice(0, 7);
			months.set(month, [...(months.get(month) ?? []), version]);
		}
		return [...months];
	}
	const monthName = (month: string) => formatDate(`${month}-01`, { month: 'long', year: 'numeric' });

	$: title = `What changed in ${name}: every version and its notes | Observatory`;
	$: description = `${summary ? `${summary.headline} ` : ''}${pace}. Read the release notes of ${versions.length === 1 ? 'its version' : `all ${versions.length.toLocaleString('en-US')} versions`} of this Obsidian plugin in one place.`;
</script>

<PageMeta {title} preview="What changed in {name}" {description} path="/plugins/{id}/changes" />
<svelte:head>
	<link rel="alternate" type="text/markdown" href="/plugins/{id}/changes.md" />
</svelte:head>

<div class="container pb-12 pt-8">
	<p class="text-sm">
		<a class="text-link" href="/plugins/{id}">{name}</a>{#if author}{' '}<span class="text-muted-foreground">by <MakerName name={author} {maker} /></span>{/if}
	</p>
	<h1 class="mt-1 text-lg font-semibold">What changed in each version</h1>

	<p class="mt-6 max-w-4xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl" data-testid="changes-headline">
		{summary ? summary.headline : `${pace}.`}
	</p>
	{#if summary}
		<p class="mt-3 max-w-3xl text-muted-foreground">{summary.workingOn ? `${summary.workingOn} ` : ''}{pace}.</p>
	{/if}

	<!-- With fewer versions than this, the list below says it all and the chart is an empty box. -->
	{#if versions.length >= 5}
		<section class="mt-8" aria-label="Versions over time">
			{#key id}<VersionDots {versions} {dataDate} />{/key}
		</section>
	{/if}

	{#if summary}
		<section class="page-part" aria-labelledby="themes">
			<h2 id="themes" class="text-2xl font-semibold tracking-tight">What the work has been about</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{summary.basis === 'code'
					? "The release notes say little, so this is based on changes in the plugin's code up to"
					: 'Based on the release notes up to'} {summary.through}{newer > 0
					? `. ${newer} newer ${newer === 1 ? 'version is' : 'versions are'} in the list below`
					: ''}.
			</p>
			<ul class="mt-5 grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
				{#each summary.themes as theme}
					<li class="border-t py-5">
						<h3 class="font-semibold">{theme.title}</h3>
						<p class="mt-2 text-sm">{theme.text}</p>
						<p class="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
							{#each theme.versions.filter((version) => onPage.has(version)) as version}
								<a class="text-link" href="#{versionAnchor(version)}">{version}</a>
							{/each}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="page-part" aria-labelledby="versions">
		<h2 id="versions" class="text-2xl font-semibold tracking-tight">Every version</h2>
		<p class="mt-1 max-w-3xl text-sm text-muted-foreground">
			The notes are the maker's own words, from <a
				class="text-link"
				href="https://github.com/{repo}/releases"
				rel="nofollow">the releases on GitHub</a
			>.
		</p>
		{#each months as [month, list] (month)}
			<h3 class="mb-3 mt-10 text-lg font-semibold">{monthName(month)}</h3>
			<div class="divide-y border-t">
			{#each list as version (version.version)}
				<article
					id={version.version}
					class="version scroll-mt-24 grid gap-x-8 gap-y-2 py-5 md:grid-cols-[11rem_minmax(0,1fr)]"
				>
					<div>
						<h4 class="break-words font-semibold tabular-nums">
							<a class="text-link" href="#{versionAnchor(version.version)}">{version.version}</a>
						</h4>
						<p class="text-sm text-muted-foreground">
							<time datetime={version.date}>{longDate(version.date)}</time>{version.prerelease
								? ', early release'
								: ''}
						</p>
					</div>
					<div class="max-w-3xl text-sm leading-relaxed">
						{#if version.notes}<ReleaseNotes notes={version.notes} />{/if}
						{#if version.cut}
							<p class="mt-2">
								<a class="text-link" href={releaseNotes(repo, version.version)} rel="nofollow"
									>Read {version.notes ? 'the rest' : 'the notes'} on GitHub</a
								>
							</p>
						{:else if !version.notes}
							<p class="text-muted-foreground">
								{#if version.onGitHub}The maker wrote no notes for this version{:else}Seen in
									Obsidian's counts, but not among the releases on GitHub{/if}.
							</p>
						{/if}
					</div>
				</article>
			{/each}
			</div>
		{/each}
	</section>
</div>

<style>
	/* The browser skips what is off screen, because a page can hold hundreds of versions */
	.version {
		content-visibility: auto;
		contain-intrinsic-size: auto 8rem;
	}
	.version:target {
		background: rgb(16 185 129 / 0.1);
	}
</style>
