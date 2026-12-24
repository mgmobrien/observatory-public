<script lang="ts">
	// A map that leads from a maker's plugins to the people who work on them, and on to those
	// people's own plugins. A plugin and a person are joined by a line as thick as the number of
	// commits. A click on a person opens their page at the same map, so that one can walk on.
	import { formatCount } from '$lib/downloads/axis';
	import { tipFor } from '$lib/downloads/pointing';
	import type { MakerPerson, SharedPlugin } from '$lib/makers';

	export let name: string;
	export let login: string;
	export let people: MakerPerson[];
	export let shared: SharedPlugin[];

	const PERSON_HEIGHT = 84;
	const PLUGIN_HEIGHT = 60;
	/** The least width of a person's row of tiles on a wide screen, in pixels */
	const TILES_WIDTH = 340;

	/** The plugin or person pointed at, as "plugin:id" or "person:login" */
	let active: string | null = null;

	$: order = new Map(people.map(({ login }, i) => [login, i]));
	/** Beside the people they belong to, so that few lines cross */
	$: plugins = [...shared].sort((a, b) => middle(a) - middle(b));
	$: height = Math.max(people.length * PERSON_HEIGHT, plugins.length * PLUGIN_HEIGHT);

	$: links = plugins.flatMap(({ id, name: plugin, owner, repo, commits }, from) =>
		Object.entries(commits)
			.filter(([person]) => order.has(person))
			.map(([person, count]) => {
				const y1 = ((from + 0.5) / plugins.length) * height;
				const y2 = ((order.get(person)! + 0.5) / people.length) * height;
				const by = owner ? login : person;
				return {
					id,
					person,
					count,
					owner,
					plugin,
					path: `M0 ${y1}C50 ${y1} 50 ${y2} 100 ${y2}`,
					width: 1 + Math.log2(count),
					href: `https://github.com/${repo}/commits?author=${by}`,
					tip: {
						value: commitText(count),
						note: `by ${owner ? name : people[order.get(person)!].name} on ${plugin}`,
						hint: 'Click to see them on GitHub'
					}
				};
			})
	);

	$: isLit = (key: string) =>
		!active ||
		active === key ||
		links.some(({ id, person }) => {
			const ends = [`plugin:${id}`, `person:${person}`];
			return ends.includes(active!) && ends.includes(key);
		});
	$: isLinkLit = (id: string, person: string) =>
		!active || active === `plugin:${id}` || active === `person:${person}`;

	function middle({ commits }: SharedPlugin): number {
		const places = Object.keys(commits).flatMap((person) => order.get(person) ?? []);
		return places.reduce((sum, place) => sum + place, 0) / places.length;
	}
	const commitText = (count: number) => `${formatCount(count)} ${count === 1 ? 'commit' : 'commits'}`;

	/** What ties someone to this maker, in a line under their name */
	function tieText(person: string): string {
		const mine = links.filter((link) => link.person === person);
		const says = (part: typeof mine, whose: string) => {
			if (!part.length) return [];
			const count = part.reduce((sum, { count }) => sum + count, 0);
			return [`${commitText(count)}${whose} to ${part.length === 1 ? part[0].plugin : `${part.length} plugins`}`];
		};
		return [
			...says(mine.filter(({ owner }) => !owner), ''),
			...says(mine.filter(({ owner }) => owner), ` by ${name}`)
		].join(', and ');
	}
	/** Whether a name fits its tile, going by its longest word. The tip has it either way. */
	const hasRoom = (plugin: string, total: number, all: MakerPerson['plugins']) =>
		(total / all.reduce((sum, { total }) => sum + total, 1)) * TILES_WIDTH >
		18 + 7.5 * Math.max(...plugin.split(/\s+/).map((word) => word.length));

	const point = (key: string | null) => () => (active = key);
</script>

<ul class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm" data-testid="people-key">
	{#if shared.some(({ owner }) => !owner)}
		<li class="flex items-center gap-2">
			<span class="h-3 w-1 bg-[#257de0] dark:bg-[#338ced]" aria-hidden="true"></span>{name}'s own plugin
		</li>
	{/if}
	{#if shared.some(({ owner }) => owner)}
		<li class="flex items-center gap-2">
			<span class="h-3 w-1 bg-[#f47230] dark:bg-[#e76624]" aria-hidden="true"></span>Someone else's plugin that {name}
			works on
		</li>
	{/if}
</ul>
<div
	class="pane chart-pane mt-3 grid grid-cols-[minmax(0,2fr)_2.5rem_minmax(0,3fr)] sm:grid-cols-[minmax(0,12rem)_minmax(3rem,1fr)_minmax(0,17rem)_1.5rem_minmax(0,26rem)]"
	style:--glow="#257de0"
	data-testid="maker-people"
>
	<p class="pb-3 text-sm font-medium">Plugin</p>
	<span></span>
	<p class="pb-3 text-sm font-medium">Worked on with</p>
	<span class="hidden sm:block"></span>
	<p class="hidden pb-3 text-sm font-medium sm:block">Their own plugins, by total downloads</p>

	<ul class="flex flex-col justify-around" style="height:{height}px">
		{#each plugins as { id, name: plugin, owner } (id)}
			<li
				class="flex min-w-0 items-center border-r-4 pr-2 text-right transition-opacity {owner
					? 'border-[#f47230] dark:border-[#e76624]'
					: 'border-[#257de0] dark:border-[#338ced]'}"
				class:opacity-25={!isLit(`plugin:${id}`)}
				style="height:{PLUGIN_HEIGHT - 16}px"
				on:pointerenter={point(`plugin:${id}`)}
				on:pointerleave={point(null)}
				on:focusin={point(`plugin:${id}`)}
				on:focusout={point(null)}
			>
				<a class="text-link line-clamp-2 w-full break-words text-sm font-medium" href="/plugins/{id}">{plugin}</a>
			</li>
		{/each}
	</ul>

	<svg class="w-full overflow-visible" {height} viewBox="0 0 100 {height}" preserveAspectRatio="none" aria-hidden="true">
		{#each links as { id, person, owner, path, width, href, tip } (`${id} ${person}`)}
			<a
				{href}
				rel="nofollow"
				tabindex="-1"
				use:tipFor={tip}
				on:pointerenter={point(`person:${person}`)}
				on:pointerleave={point(null)}
			>
				<path d={path} fill="none" stroke="transparent" stroke-width="16" vector-effect="non-scaling-stroke" />
				<path
					class="transition-[stroke-opacity] {owner
						? 'stroke-[#f47230] dark:stroke-[#e76624]'
						: 'stroke-[#257de0] dark:stroke-[#338ced]'}"
					d={path}
					fill="none"
					stroke-width={width}
					vector-effect="non-scaling-stroke"
					stroke-opacity={isLinkLit(id, person) ? 0.7 : 0.1}
				/>
			</a>
		{/each}
	</svg>

	<ul class="flex flex-col justify-around" style="height:{height}px">
		{#each people as { login, name, plugins, count } (login)}
			<li
				class="relative flex min-w-0 flex-col justify-center rounded-lg border bg-card px-3 transition-opacity hover:border-foreground"
				class:opacity-25={!isLit(`person:${login}`)}
				style="height:{PERSON_HEIGHT - 12}px"
				on:pointerenter={point(`person:${login}`)}
				on:pointerleave={point(null)}
				on:focusin={point(`person:${login}`)}
				on:focusout={point(null)}
			>
				<a class="text-link cover-link truncate text-sm font-semibold" href="/makers/{login}#people">{name}</a>
				<span class="line-clamp-1 text-xs text-muted-foreground">{tieText(login)}</span>
				<span class="truncate text-xs text-muted-foreground sm:hidden">
					{#if plugins.length}
						Made {plugins[0].name}{count > 1 ? ` and ${count - 1} more` : ''}
					{/if}
				</span>
			</li>
		{/each}
	</ul>

	<svg class="hidden w-full sm:block" {height} viewBox="0 0 100 {height}" preserveAspectRatio="none" aria-hidden="true">
		{#each people as { login }, i (login)}
			<path
				class="stroke-border"
				d="M0 {((i + 0.5) / people.length) * height}H100"
				stroke-width="2"
				vector-effect="non-scaling-stroke"
			/>
		{/each}
	</svg>

	<ul class="hidden flex-col justify-around sm:flex" style="height:{height}px">
		{#each people as { login, name, plugins, count } (login)}
			<li
				class="flex min-w-0 items-center gap-2 transition-opacity"
				class:opacity-25={!isLit(`person:${login}`)}
				style="height:{PERSON_HEIGHT - 12}px"
			>
				<div class="flex h-full min-w-0 flex-1 gap-0.5 overflow-hidden rounded-lg">
					{#each plugins as { id, name: plugin, total } (id)}
						<a
							class="flex min-w-[3px] basis-0 items-center overflow-hidden bg-[#257de0]/15 text-xs font-medium hover:bg-[#257de0]/35 focus-visible:bg-[#257de0]/35 dark:bg-[#338ced]/25 dark:hover:bg-[#338ced]/50"
							style="flex-grow:{Math.max(total, 1)}"
							href="/plugins/{id}"
							use:tipFor={{
								value: plugin,
								note: `${formatCount(total)} downloads in total, made by ${name}`,
								hint: 'Click to open it'
							}}
						>
							{#if hasRoom(plugin, total, plugins)}<span class="line-clamp-2 px-2">{plugin}</span>{/if}
						</a>
					{/each}
				</div>
				{#if count > plugins.length}
					<a class="text-link w-14 shrink-0 text-xs" href="/makers/{login}">{count - plugins.length} more</a>
				{/if}
			</li>
		{/each}
	</ul>
</div>
<p class="mt-3 max-w-3xl text-sm text-muted-foreground">
	A thicker line means more commits on GitHub. Only people who make plugins themselves are shown, from three
	commits up.
</p>
