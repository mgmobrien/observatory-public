<script lang="ts">
	// The plugins of /this-week in plain HTML. AI assistants, search engines and screen readers
	// can't read the charts, so whatever opens that page, keep these lists in it.
	import { ArrowRight } from 'lucide-svelte';
	import { categoryIcon } from '$lib/category-icons';
	import type { ThisWeekPageData } from '$lib/page-data';

	export let week: ThisWeekPageData;

	const number = new Intl.NumberFormat('en-US');
	const formatCount = (value: number | null) => (value === null ? 'unknown' : number.format(value));

	$: dataDate = new Date(week.dataDate).toLocaleDateString('en-US', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
	$: lists = [
		{
			title: 'Most downloaded in the last 7 days',
			plugins: week.mostDownloadedThisWeek,
			more: '/categories',
			moreText: 'See the leaders in each category'
		},
		{
			title: 'Most downloaded plugins',
			plugins: week.mostDownloaded,
			more: '/plugins',
			moreText: 'See the full ranking'
		}
	];

	/** Tints that tell neighboring cards apart. They carry no meaning. */
	const TINTS = [
		'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
		'bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-200',
		'bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200',
		'bg-violet-100 text-violet-800 dark:bg-violet-900/60 dark:text-violet-200',
		'bg-rose-100 text-rose-800 dark:bg-rose-900/60 dark:text-rose-200'
	];
</script>

<section class="space-y-14">
	<div>
		<h2 class="text-2xl font-semibold tracking-tight">Explore by category</h2>
		<p class="mt-1 text-muted-foreground">
			Each card names the plugins with the most downloads in the last seven days.
		</p>
		<ul class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
			{#each week.categories as category, i (category.id)}
				<li class="link-card flex gap-3 p-4">
					<span
						class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg {TINTS[
							i % TINTS.length
						]}"
					>
						<svelte:component this={categoryIcon(category.id)} class="h-5 w-5" aria-hidden="true" />
					</span>
					<div class="min-w-0">
						<a class="text-link cover-link font-semibold" href="/categories/{category.id}"
							>{category.name}</a
						>
						<p class="text-sm text-muted-foreground">{formatCount(category.pluginCount)} plugins</p>
						<p class="mt-1.5 text-sm">
							{#each category.leaders as plugin, j (plugin.id)}{j ? ', ' : ''}<a
									class="text-link relative z-10"
									href="/plugins/{plugin.id}">{plugin.name}</a
								>{/each}
						</p>
					</div>
				</li>
			{/each}
		</ul>
	</div>

	<div class="grid gap-x-8 gap-y-12 lg:grid-cols-2">
		{#each lists as list}
			<div class="min-w-0">
				<h2 class="text-xl font-semibold">{list.title}</h2>
				<div class="pane mt-3 overflow-x-auto px-2 pb-1">
					<table class="w-full text-left text-sm">
						<thead class="border-b text-muted-foreground">
							<tr>
								<th class="py-2 pl-2 pr-4 font-medium">Plugin</th>
								<th class="py-2 pr-4 font-medium">Category</th>
								<th class="py-2 pr-4 text-right font-medium">Total downloads</th>
								<th class="py-2 pr-2 text-right font-medium">Last 7 days</th>
							</tr>
						</thead>
						<tbody>
							{#each list.plugins as plugin (plugin.id)}
								<tr
									class="border-b transition-colors hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
								>
									<td class="pl-2 pr-4">
										<a class="text-link block py-2.5 font-semibold" href="/plugins/{plugin.id}"
											>{plugin.name}</a
										>
									</td>
									<td class="pr-4">
										<a class="text-link block py-2.5" href="/categories/{plugin.category.id}"
											>{plugin.category.name}</a
										>
									</td>
									<td class="pr-4 text-right tabular-nums">{formatCount(plugin.downloads)}</td>
									<td class="pr-2 text-right tabular-nums">{formatCount(plugin.last7Days)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<a class="link-button mt-4" href={list.more}
					>{list.moreText} <ArrowRight class="h-4 w-4" aria-hidden="true" /></a
				>
			</div>
		{/each}
	</div>

	<p class="text-sm text-muted-foreground">
		These numbers run through <time datetime={week.dataDate}>{dataDate}</time>. Obsidian counts every
		download, including updates, so a total is not the number of people using a plugin. You can also read
		the <a class="text-link" href="/data">data as JSON and Markdown</a>.
	</p>
</section>
