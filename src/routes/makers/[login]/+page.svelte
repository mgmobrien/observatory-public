<script lang="ts">
	import HelpTip from '$lib/components/site/HelpTip.svelte';
	import type { ShareChoice } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import PluginAwards from '$lib/components/observatory/Awards/PluginAwards.svelte';
	import MakerPeople from '$lib/components/observatory/MakerPeople/MakerPeople.svelte';
	import ComparePlugins from '$lib/components/observatory/NextPlugins/ComparePlugins.svelte';
	import MakerTimeline from '$lib/components/observatory/MakerTimeline/MakerTimeline.svelte';
	import { formatCount, formatDate, longDate, shortDate } from '$lib/downloads/axis';
	import { writePicks } from '$lib/following';
	import { loadoutPath } from '$lib/visitor-loadouts';
	import { makerPath, ownershipPath, type UnlistedRepo } from '$lib/makers';

	export let data;

	let timelineChoice: ShareChoice = {};
	$: ({ maker, opening, headline, note, place } = data);
	$: ({ name, login, plugins, departed, otherRepos, people, shared, helpers, helped, groups, unlisted, profile } = maker);
	$: isGroup = maker.type === 'Organization';
	$: peopleTitle = [
		helpers && `${helpers} other ${helpers === 1 ? 'maker has' : 'makers have'} worked on ${name}'s ${plugins.length + departed.length === 1 ? 'plugin' : 'plugins'}`,
		helped &&
			`${name} worked on ${helped === 1 ? `${shared.find(({ owner }) => owner)?.name} by someone else` : `${helped} plugins by others`}`
	]
		.filter(Boolean)
		.join(', and ');

	$: url = `https://observatory.md${makerPath(login)}`;
	$: github = `https://github.com/${login}`;
	$: title = `${name}: Obsidian plugins and projects | Observatory`;
	$: description = `${headline}. ${
		plugins.length
			? `See downloads, versions and GitHub activity for ${plugins
					.slice(0, 3)
					.map((plugin) => plugin.name)
					.join(', ')}${plugins.length > 3 ? ' and more' : ''}.`
			: 'See the plugins that were listed before.'
	}`;

	// A plugin that came from someone else is older than this maker's own
	$: first = plugins.filter(({ earlierAuthor }) => !earlierAuthor).map(({ since }) => since ?? '').filter(Boolean).sort()[0];
	$: newest = plugins
		.flatMap(({ id, name, latest }) => (latest ? [{ id, name, version: latest[0], date: latest[1] }] : []))
		.sort((a, b) => b.date.localeCompare(a.date))[0];
	$: stars = plugins.reduce((sum, plugin) => sum + (plugin.stars ?? 0), 0);

	// System 3 owns this account
	$: ours = login.toLowerCase() === 'no-instructions';

	// Until GitHub has answered, we don't know whether the account is a person or a group
	$: schema = maker.type && JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'ProfilePage',
		dateModified: maker.dataDate,
		mainEntity: {
			'@type': maker.type === 'Organization' ? 'Organization' : 'Person',
			name,
			alternateName: login,
			url,
			sameAs: [github]
		}
	}).replace(/</g, '\\u003c');

	const unlistedNote = ({ beta, latestRelease, latestReleaseAt, mentionsBrat }: UnlistedRepo) =>
		[
			beta && 'described as a beta',
			latestRelease && `version ${latestRelease}`,
			latestReleaseAt && `released ${longDate(latestReleaseAt.slice(0, 10))}`,
			mentionsBrat && 'can be installed with BRAT'
		]
			.filter(Boolean)
			.join(', ');

	/** An address as a reader would say it */
	const sourceName = (address: string) => {
		const { hostname } = new URL(address);
		return hostname === 'github.com' ? 'their GitHub profile' : hostname.replace(/^www\./, '');
	};

	const month = (date: string) => formatDate(date, { month: 'long', year: 'numeric' });
	const tile = 'border-t-2 border-foreground pt-3';
	const big = 'text-3xl font-semibold leading-tight tracking-tight tabular-nums sm:text-4xl';
	const small = 'mt-1 text-sm text-muted-foreground';
</script>

<PageMeta {title} {description} path={new URL(url).pathname} type="profile" />
<svelte:head>
	<link rel="alternate" type="text/markdown" href="{makerPath(login)}.md" />
	{#if schema}{@html `<script type="application/ld+json">${schema}</script>`}{/if}
</svelte:head>

<div class="container pb-12 pt-8">
	<header class="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
		<div class="min-w-0">
			<h1 class="break-words text-2xl font-semibold tracking-tight">{name}</h1>
			<p class="mt-1 text-sm text-muted-foreground">
				{#if name.toLowerCase() !== login.toLowerCase()}{login} on GitHub{/if}{#if first}{name.toLowerCase() !==
					login.toLowerCase()
						? ', with'
						: 'With'} plugins in Obsidian's list since {month(first)}{/if}
			</p>
			{#if maker.awards}{#key login}<div class="mt-3 max-w-3xl"><PluginAwards awards={maker.awards} /></div>{/key}{/if}
			{#if ours}
				<p class="mt-2 text-sm">These plugins are made by System 3, which also makes this site.</p>
			{/if}
		</div>
		<div class="flex flex-wrap gap-x-6 gap-y-2">
			{#if plugins.length}
				<a class="link-button link-button-main" href="/following{writePicks(plugins.map(({ id }) => id))}"
					>{plugins.length === 1 ? 'Follow this plugin' : `Follow ${plugins.length === 2 ? 'both' : `all ${plugins.length}`} plugins`}</a
				>
			{/if}
			{#if maker.loadout}<a class="link-button" href={loadoutPath(login)}>What they use</a>{/if}
			<a class="link-button" rel="nofollow" href={github}>GitHub</a>
		</div>
	</header>

	<p
		class="mt-6 max-w-4xl text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl lg:leading-[1.08]"
		data-testid="maker-headline"
	>
		{opening}
	</p>
	{#if profile}<p class="mt-4 max-w-3xl text-lg" data-testid="maker-summary">{profile.summary}</p>{/if}
	{#if note}<p class="mt-3 max-w-2xl text-muted-foreground">{note}</p>{/if}

	{#if plugins.length}
		<section class="mt-9" aria-labelledby="plugins">
			<div class="flex items-start justify-between gap-4">
				<h2 id="plugins" class="text-2xl font-semibold tracking-tight">
					Weekly downloads of their {plugins.length === 1 ? 'plugin' : 'plugins'}
				</h2>
				<ShareButton chart="timeline" choice={timelineChoice} />
			</div>
			{#key login}
				<MakerTimeline {name} {plugins} dataDate={maker.dataDate} bind:choice={timelineChoice} />
			{/key}
		</section>

		{#if maker.compare}
			<div class="mt-14">
				{#key login}
					<ComparePlugins
						maker={name}
						id={maker.compare.own.id}
						name={maker.compare.own.name}
						own={maker.compare.own}
						similar={maker.compare.others}
						category={data.category}
						dataDate={maker.dataDate}
					/>
				{/key}
			</div>
		{/if}

		<div class="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
			{#if maker.rank && place}
				<div class={tile}>
					<p class={big}>{place}</p>
					<p class={small}>
						of {formatCount(maker.rank.of)}
						<a class="text-link" href="/makers">makers of several plugins</a>, by downloads this week
					</p>
				</div>
			{/if}
			<div class={tile}>
				<p class={big}>{formatCount(maker.total)}</p>
				<p class={small}>reported downloads in total, which include updates</p>
			</div>
			{#if newest}
				<div class={tile}>
					<p class={big}>{shortDate(newest.date)}</p>
					<p class={small}>
						is when we first saw the newest version, {newest.version} of
						<a class="text-link" href="/plugins/{newest.id}">{newest.name}</a>
					</p>
				</div>
			{/if}
			{#if stars}
				<div class={tile}>
					<p class={big}>{formatCount(stars)}</p>
					<p class={small}>GitHub stars for {plugins.length === 1 ? 'this plugin' : 'these plugins'}</p>
				</div>
			{/if}
		</div>
	{/if}

	{#if profile}
		<section
			class="mt-14 grid gap-x-12 {profile.about || profile.place || profile.now
				? 'gap-y-8 lg:grid-cols-3'
				: 'max-w-4xl gap-y-3'}"
			aria-labelledby="work"
		>
			<div class="lg:col-span-2">
				<h2 id="work" class="text-2xl font-semibold tracking-tight">What {name} makes</h2>
				<dl class="mt-5 divide-y">
					{#each profile.projects as project (project.url)}
						<div class="grid gap-x-6 gap-y-1 py-4 sm:grid-cols-[11rem_1fr]">
							<dt class="break-words font-semibold">
								{#if project.id}
									<a class="text-link" href="/plugins/{project.id}">{project.name}</a>
								{:else}
									<a class="text-link" rel="nofollow" href={project.url}>{project.name}</a>
								{/if}
							</dt>
							<dd>{project.text}</dd>
						</div>
					{/each}
				</dl>
			</div>
			<div class="space-y-4">
				{#if profile.about || profile.place}
					<h2 class="text-2xl font-semibold tracking-tight">Who they are</h2>
					{#if profile.about}<p>{profile.about}</p>{/if}
					{#if profile.place}<p>On GitHub they say they are in {profile.place}.</p>{/if}
				{/if}
				{#if profile.now}
					<h3 class="font-semibold">Lately</h3>
					<p>{profile.now}</p>
				{/if}
				<p class="text-sm text-muted-foreground" data-testid="maker-sources">
					We wrote this on {longDate(profile.writtenAt)} from the pages of these projects{#if profile.sources.length}{' '}and from{' '}{/if}{#each profile.sources as source, i (source)}{i
							? i === profile.sources.length - 1
								? ' and '
								: ', '
							: ''}<a class="text-link" rel="nofollow" href={source}>{sourceName(source)}</a>{/each}.
				</p>
			</div>
		</section>
	{/if}

	{#if people.length || groups.length}
		<section class="mt-14 scroll-mt-20" id="people" aria-labelledby="people-title">
			<div class="flex items-start justify-between gap-4">
				<h2 id="people-title" class="max-w-3xl text-balance text-2xl font-semibold tracking-tight">
					{peopleTitle || (isGroup ? 'Who is in it' : 'Who they work with')}
				</h2>
				<HelpTip
					notes={[
						people.length > 0 &&
							'A thicker line means more commits on GitHub. Only people who make plugins themselves are shown, from three commits up.'
					]}
				/>
			</div>
			{#if groups.length}
				<p class="mt-2 max-w-3xl">
					{isGroup ? 'Public members who make plugins:' : 'On GitHub they belong to'}
					{#each groups as group, i (group.login)}{i ? ', ' : ''}<a
							class="text-link"
							href="/makers/{group.login}#people">{group.name}</a
						>{/each}.
				</p>
			{/if}
			{#if people.length}
				{#key login}<MakerPeople {name} {login} {people} {shared} />{/key}
			{/if}
		</section>
	{/if}

	{#if unlisted.length}
		<section class="mt-14" aria-labelledby="unlisted">
			<h2 id="unlisted" class="text-2xl font-semibold tracking-tight">Plugins that aren't in Obsidian's store</h2>
			<p class="mt-1 max-w-3xl text-sm text-muted-foreground">
				Found in {name}'s public repositories. Obsidian hasn't reviewed them, so read the page on GitHub before you
				install one. There are <a class="text-link" href="/unlisted">more by other makers</a>.
			</p>
			<ul class="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
				{#each unlisted as repo (repo.name)}
					<li class="link-card flex flex-col">
						<div class="flex items-baseline justify-between gap-4">
							<h3 class="min-w-0 break-words font-semibold">
								<a class="text-link cover-link" rel="nofollow" href="{github}/{repo.name}">{repo.manifest.name}</a>
							</h3>
							{#if repo.stars}
								<span class="shrink-0 text-sm tabular-nums"
									>{formatCount(repo.stars)} {repo.stars === 1 ? 'star' : 'stars'}</span
								>
							{/if}
						</div>
						{#if repo.description}<p class="mt-1 line-clamp-3 break-words text-sm">{repo.description}</p>{/if}
						<p class="mt-auto pt-3 text-xs text-muted-foreground">{unlistedNote(repo)}</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if otherRepos.length}
		<section class="mt-14" aria-labelledby="projects">
			<h2 id="projects" class="text-2xl font-semibold tracking-tight">Other projects on GitHub</h2>
			<p class="mt-1 text-sm text-muted-foreground">
				{maker.publicRepos && maker.publicRepos > otherRepos.length
					? 'The most starred of their public repositories, without the plugins above'
					: 'Public repositories, without the plugins above'}
			</p>
			<ul class="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
				{#each otherRepos as repo (repo.name)}
					<li class="link-card flex flex-col">
						<div class="flex items-baseline justify-between gap-4">
							<h3 class="min-w-0 break-words font-semibold">
								<a class="text-link cover-link" rel="nofollow" href="{github}/{repo.name}">{repo.name}</a>
							</h3>
							{#if repo.stars}
								<span class="shrink-0 text-sm tabular-nums"
									>{formatCount(repo.stars)} {repo.stars === 1 ? 'star' : 'stars'}</span
								>
							{/if}
						</div>
						{#if repo.description}<p class="mt-1 line-clamp-3 break-words text-sm">{repo.description}</p>{/if}
						<p class="mt-auto pt-3 text-xs text-muted-foreground">
							{[
								repo.language,
								repo.archived
									? 'archived'
									: repo.pushedAt && `last worked on in ${formatDate(repo.pushedAt, { month: 'short', year: 'numeric' })}`
							]
								.filter(Boolean)
								.join(', ')}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	{#if departed.length}
		<section class="mt-14" aria-labelledby="departed">
			<h2 id="departed" class="text-xl font-semibold">No longer in Obsidian's list</h2>
			<ul class="mt-3 space-y-1 text-sm">
				{#each departed as plugin (plugin.id)}
					<li>
						<a class="text-link" href="/plugins/{plugin.id}">{plugin.name}</a>
						<span class="text-muted-foreground">last listed {longDate(plugin.lastListed)}</span>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<aside class="mt-14 flex max-w-3xl flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t pt-6">
		<p class="min-w-0 flex-1 basis-72">
			<strong class="font-semibold">Is this you?</strong> The page can be yours: correct it, add to it, or have it
			removed.
		</p>
		<a class="link-button" href={ownershipPath(login)}>Take ownership of this page</a>
	</aside>

	<p class="mt-6 max-w-3xl text-sm text-muted-foreground">
		This page covers the plugins whose code belongs to the GitHub account {login}, so work under another
		account is missing. Download counts run to {longDate(maker.dataDate)}{#if maker.checkedAt}, and GitHub was
			checked on {longDate(maker.checkedAt)}{/if}. Please
		<a class="text-link" href="https://system3.md/contact">tell us</a> if something is wrong.
	</p>
</div>
