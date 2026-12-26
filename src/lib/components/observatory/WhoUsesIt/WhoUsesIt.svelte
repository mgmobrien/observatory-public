<script lang="ts">
	import { LANES, type Dot, type Lane, type WhoUsesIt } from '$lib/who-uses-it';
	import AddLine from './AddLine.svelte';
	import Lines from './Lines.svelte';
	import Mark from './Mark.svelte';
	import { loadoutPath } from '$lib/visitor-loadouts';

	export let id: string;
	export let name: string;
	/** Null when we know of nobody, and then this only invites people to say something */
	export let who: WhoUsesIt | null;
	export let repo: string | undefined;
	/** The plugin does a job that Relay does too */
	export let besideRelay = false;
	/** People who sent a loadout with it, without a reason */
	export let turnedOn: string[] = [];

	const titles: Record<Lane, string> = {
		use: 'Use it or speak well of it',
		left: 'Moved away from it',
		problem: 'Had a problem or a complaint'
	};
	/** Side by side on a wide screen. Written out, so that Tailwind finds them. */
	const wide = ['', 'max-w-3xl', 'lg:grid-cols-2', 'lg:grid-cols-3'];
	/** Lines that show before "More" */
	const SHOWN = 3;
	const PEOPLE = 12;

	$: lanes = who?.lanes ?? { use: [], left: [], problem: [] };
	$: chart = who?.chart;
	$: note = who?.note;
	$: ours = repo?.toLowerCase().startsWith('no-instructions/');
	$: groups = LANES.map((lane) => ({ lane, lines: lanes[lane] })).filter(({ lines }) => lines.length);
	$: hidden = groups.filter(({ lines }) => lines.length > SHOWN);

	// Opens on the newest person who uses it or left, because that is the question here
	const first = (['use', 'left'] as const)
		.flatMap((lane) => who?.chart?.lanes[lane].flat() ?? [])
		.sort((a, b) => (a.date < b.date ? 1 : -1))[0];
	let picked: Dot | undefined = first;
</script>

<!-- Everything is escaped by Svelte. Never use {@html} here: the words come from strangers' text. -->
<section id="who-uses-it" aria-labelledby="who-uses-it-title" data-testid="who-uses-it">
	<h2 id="who-uses-it-title" class="text-xl font-semibold">Who uses {name}</h2>
	{#if who}
		<p class="mt-2 max-w-3xl text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
			{who.headline}
		</p>
	{:else if !turnedOn.length}
		<p class="mt-2">Nobody has told us yet, so you could be the first if you have used it.</p>
	{/if}
	{#if note || ours || besideRelay}
		<p class="mt-3 max-w-3xl text-pretty leading-relaxed">
			{note ?? ''}
			{#if ours}{name} is made by System 3, which also makes this site.{/if}
			{#if besideRelay}We make Relay, a plugin that does some of the same jobs.{/if}
		</p>
	{/if}

	{#if chart}
		<div class="mt-5" data-testid="who-dots">
			<p class="text-sm text-muted-foreground">
				Each mark is a post, placed by when it was written. Choose one to read what it says.
			</p>
			{#each LANES.filter((lane) => chart?.lanes[lane].some((cell) => cell.length)) as lane}
				<div class="border-b pb-1 pt-3">
					<h3 class="flex items-center gap-2 text-sm font-semibold"><Mark {lane} />{titles[lane]}</h3>
					<div class="mt-1 grid" style="grid-template-columns: repeat({chart.columns}, minmax(0, 1fr))">
						{#each chart.lanes[lane] as cell}
							<div class="flex min-h-6 flex-wrap-reverse content-start">
								{#each cell as dot}
									<button
										type="button"
										class="grid h-6 w-[22px] place-items-center rounded-full {picked === dot
											? 'ring-2 ring-inset ring-foreground'
											: ''}"
										aria-pressed={picked === dot}
										aria-label="{dot.who}, {dot.when}"
										on:click={() => (picked = dot)}
										on:pointerenter={(event) => event.pointerType === 'mouse' && (picked = dot)}
										><Mark {lane} /></button
									>
								{/each}
							</div>
						{/each}
					</div>
				</div>
			{/each}
			<div class="flex text-xs text-muted-foreground" aria-hidden="true">
				{#each chart.years as { year, columns }}
					<span class="border-l pl-1 pt-1" style="flex: {columns} 1 0">{year}</span>
				{/each}
			</div>
			{#if picked}
				<div class="mt-3 min-h-28 leading-relaxed sm:min-h-20" aria-live="polite" data-testid="who-picked">
					<p class="flex flex-wrap items-center gap-x-2 text-sm">
						<Mark lane={picked.lane} /><strong class="font-semibold">{picked.who}</strong>
						<span class="text-muted-foreground">{picked.when}</span>
						<a href={picked.href} rel="nofollow ugc" class="text-link">Read the post</a>
					</p>
					{#each picked.lines as { text, people }}
						<p class="mt-1 max-w-3xl">
							{#if people > 1}<span class="text-muted-foreground">One of {people} people behind this:</span
								>{/if}
							{text}
						</p>
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	{#if groups.length}
	<div class="mt-6 grid gap-x-10 gap-y-6 {wide[groups.length]}">
		{#each groups as { lane, lines }}
			<div>
				<h3 class="flex items-center gap-2 font-semibold"><Mark {lane} />{titles[lane]}</h3>
				<Lines lines={lines.slice(0, SHOWN)} plugin={{ id, name }} />
			</div>
		{/each}
	</div>
	{/if}
	{#if hidden.length}
		<details class="mt-4">
			<summary class="cursor-pointer py-2 font-medium">More of what people say</summary>
			<div class="mt-2 grid gap-x-10 gap-y-6 {wide[hidden.length]}">
				{#each hidden as { lane, lines }}
					<div>
						<h3 class="flex items-center gap-2 font-semibold"><Mark {lane} />{titles[lane]}</h3>
						<Lines lines={lines.slice(SHOWN)} plugin={{ id, name }} />
					</div>
				{/each}
			</div>
		</details>
	{/if}
	{#if turnedOn.length}
		<p class="mt-5 max-w-3xl break-words leading-relaxed" data-testid="turned-on">
			{who ? 'Also turned on by' : 'Turned on by'}
			{#each turnedOn.slice(0, PEOPLE) as person, i}{i ? ', ' : ''}<a class="text-link" href={loadoutPath(person)}>{person}</a>{/each}{turnedOn.length >
			PEOPLE
				? ` and ${turnedOn.length - PEOPLE} more`
				: ''}, who didn’t say why.
		</p>
	{/if}
	<AddLine {id} {name} />
</section>
