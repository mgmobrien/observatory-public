<script lang="ts">
	import { page } from '$app/stores';
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { askedOf, type ShareChoice } from '$lib/share';
	import ShareButton from '$lib/components/site/share/ShareButton.svelte';
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { keptNote } from '$lib/downloads/notes';
	import Later from '$lib/components/site/Later.svelte';
	import { drawsVersions, type VersionLine } from '$lib/version-line';
	import { versionUrl } from '$lib/versions';
	import DownloadsChart from '$lib/components/observatory/DownloadsChart/DownloadsChart.svelte';
	import PluginMaintenance from '$lib/components/observatory/PluginMaintenance/PluginMaintenance.svelte';
	import type {
		MaintenanceRecord,
		MaintenanceSignal
	} from '$lib/components/observatory/PluginMaintenance/utils/maintenanceSignal';
	import DepartureNotice from '$lib/components/observatory/DepartureNotice/DepartureNotice.svelte';
	import { describeDeparture } from '$lib/departed-plugins';
	import type { PluginPageData } from '$lib/page-data';
	import type { DownloadSeries } from '$lib/downloads/series';
	import type { PluginOpening as Opening } from '$lib/plugin-opening';
	import PluginOpening from '$lib/components/observatory/PluginOpening/PluginOpening.svelte';
	import PluginWriteUp from '$lib/components/observatory/PluginWriteUp/PluginWriteUp.svelte';
	import type { WriteUp } from '$lib/plugin-profile';
	import PluginMedia from '$lib/components/observatory/PluginMedia/PluginMedia.svelte';
	import type { MediaItem } from '$lib/plugin-media';

	import PluginAwards from '$lib/components/observatory/Awards/PluginAwards.svelte';
	import SimilarPlugins from '$lib/components/observatory/NextPlugins/SimilarPlugins.svelte';
	import WhereNext from '$lib/components/observatory/NextPlugins/WhereNext.svelte';
	import type { CategoryLeaders, NextPlugins } from '$lib/next-plugins';
	import WhoUsesIt from '$lib/components/observatory/WhoUsesIt/WhoUsesIt.svelte';
	import type { WhoUsesIt as Who } from '$lib/who-uses-it';
	import SeenInVaults from '$lib/components/observatory/SharedVaults/SeenInVaults.svelte';

	interface PluginMetadata {
		name: string;
		author: string;
		description: string;
		category: string;
		categoryName?: string;
		alsoIn?: Array<{ id: string; name: string }>;
		subcategories?: PluginPageData['subcategories'];
		id: string;
		tags?: string[];
		dailyDownloads: number;
		totalDownloads: number;
		birthdate: string;
		repo?: string;
		maker?: string;
	}

	interface PageData {
		chart: { series: DownloadSeries; totals: number[]; dataDate: string } | null;
		/** [version, first seen date], oldest first */
		versions: Array<[string, string]>;
		versionLine: VersionLine | null;
		releases?: Omit<NonNullable<PluginPageData['releases']>, 'published' | 'early'>;
		opening: Opening;
		next?: NextPlugins;
		awards?: PluginPageData['awards'];
		/** Of the plugin's main category */
		leaders?: Pick<CategoryLeaders, 'plugins' | 'totals'>;
		dataDate: string;
		/** Without what people said, which is in `who` */
		writeUp?: Omit<WriteUp, 'voices'>;
		who: Who | null;
		besideRelay?: boolean;
		vaults?: PluginPageData['vaults'];
		turnedOn?: PluginPageData['turnedOn'];
		/** Pictures and videos of it in use. Empty for most plugins. */
		media: MediaItem[];
		metadata: PluginMetadata;
		departure?: PluginPageData['departure'];
		maintenance?: MaintenanceRecord & { signal: MaintenanceSignal; asOf: string };
	}

	export let data: PageData;
	let versionsChoice: ShareChoice = {};

	/** The charts share one place, because each answers another question about the same downloads */
	type View = 'downloads' | 'versions' | 'compare';
	let view: View = 'downloads';
	/** The charts behind the other two buttons, which load when the pointer reaches their button */
	let later: Partial<Record<View, Later>> = {};
	$: views = [
		{ id: 'downloads' as const, label: 'Downloads', there: true },
		{ id: 'versions' as const, label: 'Versions', there: !!releases?.page || showVersions },
		{ id: 'compare' as const, label: 'Compare', there: !!next && (next.similar.length > 0 || !!leaders) }
	].filter(({ there }) => there);
	// Another plugin's page starts with its downloads again
	$: startOver(metadata.id);
	const startOver = (_: string) => (view = 'downloads');
	afterNavigate(async ({ to }) => {
		const { hash } = to?.url ?? location;
		const asked = views.find(({ id }) => id !== 'downloads' && (hash === `#${id}` || askedOf(id)));
		if (!asked) return;
		view = asked.id;
		await tick();
		if (hash) document.getElementById('charts')?.scrollIntoView();
	});
	// Reactive, because this page stays mounted when a link leads to another plugin
	$: ({ chart, versions, versionLine, releases, opening, writeUp, who, media, next, awards, leaders, dataDate, metadata, maintenance, departure } = data);
	$: showVersions = drawsVersions(versionLine);
	$: notesUrl = (version: string) =>
		versionUrl(metadata.id, version, releases, departure ? undefined : metadata.repo);
	$: [latestVersion, latestVersionDate] = versions[versions.length - 1] ?? [];

	// Format dates for schema
	$: schemaLd = {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: metadata.name,
		applicationCategory: 'Plugin',
		operatingSystem: 'Any',
		author: metadata.author ? { '@type': 'Person', name: metadata.author } : undefined,
		description: metadata.description,
		softwareVersion: latestVersion, // new plugins can have none yet
		datePublished: metadata.birthdate,
		dateModified: latestVersionDate
			? new Date(latestVersionDate).toISOString()
			: metadata.birthdate,
		category: metadata.category,
		keywords: metadata.tags?.join(', '),
		applicationSubCategory: 'Obsidian plugin',
		url: `https://observatory.md/plugins/${metadata.id}`,
		interactionStatistic: metadata.totalDownloads
			? {
					'@type': 'InteractionCounter',
					interactionType: 'https://schema.org/DownloadAction',
					userInteractionCount: metadata.totalDownloads
				}
			: undefined,
		offers: {
			'@type': 'Offer',
			price: '0',
			priceCurrency: 'USD'
		}
	};

	$: byline = metadata.author ? ` by ${metadata.author}` : '';
	$: title = `${metadata.name}: Obsidian plugin${byline} | Observatory`;
	$: departureStatus = departure && describeDeparture(departure, departure.listDate).status;
	$: downloadsKnown = !departure || metadata.totalDownloads > 0;
	// What it does comes first, because Google cuts a description at about 150 characters. A plugin
	// that left Obsidian's list says so before anything else.
	$: does = metadata.description.trim().replace(/([^.!?…])$/, '$1.');
	$: facts = `See its history${downloadsKnown ? ` of ${metadata.totalDownloads.toLocaleString('en-US')} downloads` : ''}, its versions and similar plugins.`;
	$: summary = departureStatus
		? `${metadata.name} ${departureStatus}. ${does} ${facts}`
		: `${does} ${facts}`;

	// Names and descriptions are written by plugin authors, so they must not close the script tag
	$: schemaString = JSON.stringify(schemaLd).replace(/</g, '\\u003c');
</script>

<PageMeta {title} description={summary} path="/plugins/{metadata.id}" />
<svelte:head>
	<meta
		name="keywords"
		content="Obsidian plugin, {metadata.name}, {metadata.category}, plugin analytics, download statistics, version history, {metadata.tags?.join(
			', '
		)}"
	/>
	<link rel="alternate" type="text/markdown" href="/plugins/{metadata.id}.md" />
	<link
		rel="alternate"
		type="application/json"
		href="/observatory/plugins/{metadata.id}.json"
	/>
	{@html `<script type="application/ld+json">${schemaString}</script>`}
</svelte:head>

<div class="pb-6">
	<div class="container">
		<div class="pt-8">
			{#if departure}
				<div class="mb-8">
					<DepartureNotice {departure} name={metadata.name} repo={metadata.repo} />
				</div>
			{/if}
			<PluginOpening plugin={metadata} {opening} hasChart={!!chart}>
				{#if $page.state.found}
					<p class="mt-3 text-sm text-muted-foreground" data-testid="found">
						{$page.state.found.stars} people have starred it on GitHub. Plugins with about as many downloads usually
						have {$page.state.found.usual} stars.
					</p>
				{/if}
				{#if awards}{#key metadata.id}<div class="mt-3"><PluginAwards {awards} /></div>{/key}{/if}
			</PluginOpening>
			{#if media.length}
				<div class="page-part">
					{#key metadata.id}
						<PluginMedia name={metadata.name} items={media} />
					{/key}
				</div>
			{/if}
			{#if views.length > 1}
				<div class="page-part"></div>
				<div id="charts" class="-mt-2 flex scroll-mt-4 gap-x-6 sm:gap-x-8" role="group" aria-label="Charts of {metadata.name}">
					{#each views as { id, label } (id)}
						<button
							type="button"
							class="whitespace-nowrap border-b-2 pb-2 text-lg font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring {view ===
							id
								? 'border-emerald-600 text-foreground'
								: 'border-transparent text-muted-foreground hover:text-foreground'}"
							aria-pressed={view === id}
							on:pointerenter={() => later[id]?.ahead()}
							on:focus={() => later[id]?.ahead()}
							on:click={() => (view = id)}>{label}</button
						>
					{/each}
				</div>
			{/if}
			{#if chart}
				<div class="mt-7" class:hidden={view !== 'downloads'}>
					{#key metadata.id}
						<DownloadsChart
							reveal={() => (view = 'downloads')}
							id={metadata.id}
							onGitHub={releases}
							runningTotal={!showVersions}
							name={metadata.name}
							{...chart}
							{versions}
							repo={departure ? undefined : metadata.repo}
						/>
					{/key}
				</div>
			{:else}
				<p class="mt-8 text-muted-foreground" class:hidden={view !== 'downloads'}>
					{departure
						? 'Obsidian never reported downloads by version for this plugin, so there is no chart.'
						: 'A chart will appear here once Obsidian has counted downloads of this plugin for a few days.'}
				</p>
			{/if}
			{#if releases?.page || showVersions}
				<section class="mt-7" id="versions" class:hidden={view !== 'versions'}>
					<div class="flex items-start justify-between gap-4">
						<h2 class="text-2xl font-semibold tracking-tight">
							{showVersions ? `How ${metadata.name} grew` : 'What has been changing'}
						</h2>
						{#if chart && showVersions}<ShareButton chart="versions" choice={versionsChoice} />{/if}
					</div>
					{#if releases?.headline}<p class="mt-2 max-w-3xl">{releases.headline}</p>{/if}
					{#if chart && versionLine && showVersions}
						{#key metadata.id}
							<Later
								bind:this={later.versions}
								load={() => import('$lib/components/observatory/VersionChart/VersionChart.svelte')}
								wanted={view === 'versions'}
								anchor="versions"
								what="This chart"
								let:part
							>
								<svelte:component
									this={part}
									visible={view === 'versions'}
									name={metadata.name}
									line={versionLine}
									steps={chart.series.steps}
									keptNote={keptNote(metadata.name, chart.series)}
									{notesUrl}
									bind:choice={versionsChoice}
								/>
							</Later>
						{/key}
					{/if}
					{#if releases?.page}<p class="mt-4">
						<a class="link-button" href="/plugins/{metadata.id}/changes"
							>See what changed in each version of {metadata.name}</a
						>
					</p>{/if}
				</section>
			{/if}
			{#if next && (next.similar.length || leaders)}
				<div class="mt-7" class:hidden={view !== 'compare'}>
					{#key metadata.id}
						<Later
							bind:this={later.compare}
							load={() => import('$lib/components/observatory/NextPlugins/ComparePlugins.svelte')}
							wanted={view === 'compare'}
							anchor="compare"
							what="This chart"
							let:part
						>
							<svelte:component
								this={part}
								id={metadata.id}
								name={metadata.name}
								own={next.self}
								similar={next.similar}
								category={leaders && {
									id: metadata.category,
									name: metadata.categoryName ?? metadata.category,
									...leaders
								}}
								{dataDate}
							/>
						</Later>
					{/key}
				</div>
			{/if}
			{#if writeUp}
				<div class="page-part">
					<PluginWriteUp name={metadata.name} {writeUp} repo={metadata.repo} />
				</div>
			{/if}
			{#if maintenance}
				<div class="mt-10">
					<PluginMaintenance {maintenance} />
				</div>
			{/if}
			<div class="page-part">
				{#key metadata.id}
					<WhoUsesIt
						id={metadata.id}
						name={metadata.name}
						{who}
						repo={metadata.repo}
						besideRelay={data.besideRelay}
						turnedOn={data.turnedOn}
					/>
				{/key}
			</div>
			{#if data.vaults}
				<div class="page-part">
					<SeenInVaults name={metadata.name} seen={data.vaults} />
				</div>
			{/if}
			{#if next?.similar.length}
				<div class="page-part">
					{#key metadata.id}
						<SimilarPlugins
							name={metadata.name}
							own={next.self?.week ?? null}
							similar={next.similar}
							close={next.close}
							{dataDate}
						/>
					{/key}
				</div>
			{/if}
			{#if next}
				{#key metadata.id}
					<WhereNext plugin={metadata} {next} {dataDate} />
				{/key}
			{/if}
		</div>
	</div>
</div>
