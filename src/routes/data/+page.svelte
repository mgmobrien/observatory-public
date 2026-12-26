<script lang="ts">
	import PageMeta from '$lib/components/site/PageMeta.svelte';
	import { SITE } from '$lib/share';
	import { PageHeader } from '$lib/components/observatory/PageHeader';

	export let data;

	const smallFiles = [
		{
			path: '/observatory/plugin-lookup/{xx}.json',
			example: '/observatory/plugin-lookup/ex.json',
			size: 'under 50 KB',
			contents:
				'Finds a plugin id from its name. {xx} is the first two letters or digits of the name, in lowercase. Names with fewer than two are in other.json.'
		},
		{
			path: '/observatory/plugins/{id}.json',
			example: '/observatory/plugins/dataview.json',
			size: 'under 10 KB',
			contents: 'Everything about one plugin, with the fields listed below.'
		},
		{
			path: '/plugins/{id}.md',
			example: '/plugins/dataview.md',
			size: 'under 5 KB',
			contents: 'The same plugin as Markdown, with 12 months of totals and no daily numbers.'
		},
		{
			path: '/categories/{category}/{subcategory}.md',
			example: '/categories/task-management/kanban.md',
			size: 'under 20 KB',
			contents:
				'What one subcategory is for, which plugin suits which wish, what changed lately, and its most downloaded plugins.'
		},
		{
			path: '/makers/{login}.md',
			example: '/makers/blacksmithgu.md',
			size: 'under 10 KB for most',
			contents:
				'Everything one maker has published, by GitHub account in lowercase: plugins, unlisted plugins, other public projects and who they work with.'
		},
		{
			path: '/unlisted.md',
			example: '/unlisted.md',
			size: 'under 1 MB',
			contents:
				"Plugins that are only on GitHub and not in Obsidian's store, with maker, stars, latest release and description."
		},
		{
			path: '/themes.md',
			example: '/themes.md',
			size: 'about 150 KB',
			contents: 'Every Obsidian theme, with its downloads, modes, main color and repository.'
		},
		{
			path: '/themes/{id}.md',
			example: '/themes/minimal.md',
			size: 'under 4 KB',
			contents:
				'One theme: downloads, colors, fonts, pictures in Obsidian and themes with similar colors. The ids are in /themes.md.'
		},
		{
			path: '/llms.txt',
			example: '/llms.txt',
			size: 'under 15 KB',
			contents: 'A short version of this page, for agents.'
		},
		{
			path: '/openapi.json',
			example: '/openapi.json',
			size: 'under 20 KB',
			contents: 'The main files and both addresses that take a POST, described for programs in the OpenAPI format.'
		}
	];

	const largeFiles = [
		{
			path: '/observatory/plugin-directory.json',
			example: '/observatory/plugin-directory.json',
			size: '8 MB',
			contents: 'One entry for each current plugin.'
		},
		{
			path: '/observatory/category-metrics.json',
			example: '/observatory/category-metrics.json',
			size: '2 MB',
			contents: 'Totals, 60 days of daily downloads, and the plugins in each category. Each plugin is only in its main category here, so the numbers are lower than on the category pages.'
		},
		{
			path: '/observatory/top-plugins.json',
			example: '/observatory/top-plugins.json',
			size: '17 MB',
			contents: 'Daily history for the top 7 plugins overall and in each category.'
		},
		{
			path: '/observatory/departed-plugins.json',
			example: '/observatory/departed-plugins.json',
			size: '2 MB',
			contents:
				"Every plugin that has left Obsidian's list: when, Obsidian's reason if it gave one, and its download history."
		},
		{
			path: '/observatory/plugin-classifications.json',
			example: '/observatory/plugin-classifications.json',
			size: '7 MB',
			contents: 'Category, tags and repository, including for plugins since removed.'
		},
		{
			path: '/observatory/plugin-history/{category}.json',
			example: '/observatory/plugin-history/security-privacy.json',
			size: '0.1 to 2.4 MB',
			contents:
				'Every day of downloads for every plugin in one category. The format is explained below.'
		}
	];

	const fields = [
		[
			'dataDate',
			'The last day the file covers, to quote with any number. For a departed plugin, it is the last day Obsidian counted it.'
		],
		[
			'subcategories',
			'What the plugin does within its categories, up to three, main one first. Empty when none fits, or when the plugin left before we sorted plugins this way.'
		],
		[
			'departure',
			"Null while the plugin is in Obsidian's list. Otherwise: lastListed, the last copy of the list that had it; missingSince, the next copy, which didn't; and reason, from Obsidian's removal list. Some have a note instead, which quotes what Obsidian's reviewers or the maker wrote on GitHub, with a link. Without either, the reason is unknown."
		],
		[
			'firstSeen',
			'The first day Observatory saw the plugin in the Obsidian directory. Records start on 29 October 2020, so older plugins show a date near then.'
		],
		['lastUpdated', "The update time in Obsidian's own stats, in UTC."],
		['downloads.total', 'All downloads up to dataDate.'],
		[
			'downloads.lastDay',
			'New downloads on dataDate, or null when the plugin has no number for the day before or Obsidian lowered its total.'
		],
		[
			'downloads.last7Days, last30Days, last365Days',
			'New downloads, and since: the day they are counted from. That day is earlier than usual if the plugin was missing at the start of the period. Null when the plugin is too new. A day on which Obsidian lowered the total adds nothing, because its downloads are unknown.'
		],
		[
			'rank',
			'Position by total downloads, overall and within its main category, among every plugin listed there. Equal totals share a place. Null for a departed plugin, or when Obsidian has no current stats for it.'
		],
		[
			'versions.count',
			"How many versions are in Obsidian's newest stats. These can leave out old versions, so a plugin may have had more."
		],
		[
			'versions.highest',
			"The ten highest version numbers. A version's firstSeen is the day it first appeared in Obsidian's stats, which can be later than its release."
		],
		[
			'daily',
			'The last 30 days. total is cumulative and new is the change from the day before. Either is null when unknown, and new is also null on a day when Obsidian lowered the total.'
		],
		['monthly', 'The last total recorded in each month, and up to dataDate in the current one. A month with no record is left out.']
	];

	// Google Dataset Search finds the data through this
	const dataset = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Dataset',
		name: 'Obsidian community plugin downloads since 2020',
		description:
			'Daily download counts of every community plugin for Obsidian, the note-taking app, since October 2020, with versions, categories and makers. The counts are the ones Obsidian reports, not installs or users. Rebuilt once a day.',
		url: `${SITE}/data`,
		keywords: ['Obsidian', 'plugins', 'downloads', 'software ecosystem', 'note-taking'],
		isAccessibleForFree: true,
		temporalCoverage: '2020-10-30/..',
		variableMeasured: ['Total downloads', 'Daily downloads', 'Downloads by version'],
		creator: { '@type': 'Organization', name: 'System 3', url: 'https://system3.md' },
		distribution: [
			...data.historyPaths,
			...largeFiles.map(({ path }) => path).filter((path) => !path.includes('{')),
			'/observatory/this-week.json'
		].map((path) => ({
			'@type': 'DataDownload',
			encodingFormat: 'application/json',
			contentUrl: SITE + path
		}))
	});
</script>

<PageMeta
	title="Data for agents | Observatory"
	description="Public JSON and Markdown files for every Obsidian plugin: what each file contains, how large it is and how fresh it is."
	path="/data"
/>
<svelte:head>
	{@html `<script type="application/ld+json">${dataset}</script>`}
</svelte:head>

<div class="container max-w-4xl space-y-10 pb-12 pt-8">
	<div class="-mx-4">
		<PageHeader
			title="Data for agents"
			description="Observatory publishes its data as JSON and Markdown that anyone can read without a key, and rebuilds it once a day."
		/>
	</div>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Look up one plugin</h2>
		<p>
			To learn about Excalidraw, find its id in
			<a class="underline" href="/observatory/plugin-lookup/ex.json">plugin-lookup/ex.json</a>, then
			fetch
			<a class="underline" href="/observatory/plugins/obsidian-excalidraw-plugin.json"
				>plugins/obsidian-excalidraw-plugin.json</a
			>. If you already have the id from the plugin's manifest.json, skip the lookup. A plugin that
			has left Obsidian's list keeps its files, and
			<a class="underline" href="/departed">all departed plugins</a> are listed on one page.
		</p>
	</section>

	{#each [{ title: 'Small files', files: smallFiles }, { title: 'Large files', files: largeFiles }] as group}
		<section class="space-y-3">
			<h2 class="text-xl font-semibold">{group.title}</h2>
			<div class="overflow-x-auto">
				<table class="w-full text-left text-sm">
					<thead class="border-b text-muted-foreground">
						<tr>
							<th class="py-2 pr-4 font-medium">Path</th>
							<th class="py-2 pr-4 font-medium">Size</th>
							<th class="py-2 font-medium">Contents</th>
						</tr>
					</thead>
					<tbody>
						{#each group.files as file}
							<tr class="border-b align-top">
								<td class="py-2 pr-4 font-mono text-xs leading-5">
									<a class="underline" href={file.example}>{file.path}</a>
								</td>
								<td class="whitespace-nowrap py-2 pr-4">{file.size}</td>
								<td class="py-2">{file.contents}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</section>
	{/each}

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Fields in a plugin file</h2>
		<dl class="space-y-3 text-sm">
			{#each fields as [name, meaning]}
				<div>
					<dt class="font-mono text-xs">{name}</dt>
					<dd class="mt-1 text-muted-foreground">{meaning}</dd>
				</div>
			{/each}
		</dl>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">What a download is</h2>
		<p>
			Our lists and totals leave out the few plugins in <a
				class="underline"
				href="/observatory/blocked-plugins.json">blocked-plugins.json</a
			>, so they can differ slightly from Obsidian's.
		</p>
		<p>
			Every download number is the count Obsidian reports, not a number of installs or users. It
			includes updates, repeat downloads and automated requests. The automated share changes over
			time: a plugin developer
			<a
				class="underline"
				href="https://forum.obsidian.md/t/official-plugin-download-stats-bulk-manifest-json-fetches-of-the-10-latest-versions-dropped-85-around-nov-1-what-are-they-and-are-they-filtered/121588"
				>reported a sharp fall around 1 November 2026</a
			>, so compare daily numbers across that date with care.
			<a class="underline" href="/guides/falling-downloads">See how much of the fall that explains</a>.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Freshness</h2>
		<p>
			The numbers come from the stats that Obsidian publishes on GitHub. Observatory collects them
			once a day and rebuilds every file. The job is scheduled for 00:40 UTC but often starts hours
			later, so new data can arrive at any time of day. It normally covers up to the day before.
			Use <code>dataDate</code> to see what you have. In the large files, <code>lastUpdated</code> at
			the top level is when the file was built, not the day it covers.
		</p>
		<p>
			Before March 2022 Obsidian updated its stats every few days, so early history has gaps.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Every daily file since 2020</h2>
		<p>
			The files that all of this is made from are public too: Obsidian's own counts and plugin lists,
			unchanged, for nearly every day since October 2020. The
			<a class="underline" href="https://github.com/mgmobrien/observatory-public/blob/main/docs/history.md"
				>guide to the daily files</a
			> says how to download them, and how to run this whole site on them with one command.
		</p>
		<p>
			There is also a <a
				class="underline"
				href="https://github.com/mgmobrien/observatory-public/blob/main/docs/help-wanted.md"
				>list of charts we'd love help with</a
			>. If we use yours, your name and a link stand on it. If you publish something made from our data,
			please link to observatory.md so that others can find it.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Format of the history files</h2>
		<p>
			<code>dates</code> lists every collection day. Each plugin's <code>start</code> is the position
			in <code>dates</code> of its first number. In <code>counts</code>, the first number is the
			total on that day, and each later one is the change since the last known total. Add them up to
			get the total on any day. <code>null</code> means the plugin was missing that day.
			<code>left</code> appears where Obsidian stopped counting some of a plugin's versions. It gives the
			position in <code>counts</code> and the downloads those versions had, or a negative number where
			versions came back.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Versions that are no longer counted</h2>
		<p>
			On June 15, 2026, Obsidian stopped counting some versions of about 500 plugins, and their totals
			fell in one day. Most of those we could
			check were pre-releases or had been deleted from GitHub. The running totals in our charts
			keep the last count of each version, for every plugin, so they can be higher than Obsidian's own
			totals. The totals and ranks in our files are the ones Obsidian reports.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Missing days</h2>
		<p>
			Plugins sometimes drop out of Obsidian's stats and return days later. The small files and the
			history files give null for those days. In plugin-directory.json, category-metrics.json and
			top-plugins.json, the growth is instead spread evenly over the missing days, so numbers there
			can be estimates.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">Ask instead of reading</h2>
		<p>
			AI agents can put a question to the Observatory agent, the same one that answers in our search
			box. Send <code class="break-all text-sm">{'{"question": "..."}'}</code> as JSON to
			<code class="break-all text-sm">https://observatory.md/api/answers</code> in a POST. The reply has
			the answer, the pages behind it and the last day our data covers.
			<a href="/llms.txt" class="text-link">llms.txt</a> has the details and limits.
		</p>
	</section>

	<section class="space-y-3">
		<h2 class="text-xl font-semibold">If something is missing or wrong</h2>
		<p>
			<a href="/requests" class="text-link">Tell us</a> what you looked for and didn't find, because
			that is how we decide what to add. AI agents can
			<a href="/requests#agents" class="text-link">send a message</a> as well, by sending JSON to
			<code class="break-all text-sm">https://observatory.md/api/requests</code>.
		</p>
	</section>
</div>
