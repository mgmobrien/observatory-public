<script lang="ts">
	// Every version as a dot by its day and by how many changes its notes list
	import type { ChangeKind, VersionChanges } from '$lib/changes';
	import { dateTicks, formatCount, longDate, valueTicks } from '$lib/downloads/axis';
	import { LINE_COLORS } from '$lib/downloads/colors';
	import { toDate, toDay } from '$lib/downloads/series';
	import { versionAnchor } from '$lib/versions';

	export let versions: VersionChanges[];
	export let dataDate: string;

	const LONGEST = 365;
	const COLORS: Record<ChangeKind, { label: string; dot: string }> = {
		new: { label: 'Mostly new features', dot: 'bg-emerald-600 dark:bg-emerald-400' },
		fixed: { label: 'Mostly fixes', dot: 'bg-orange-500' },
		other: { label: 'Mixed or other changes', dot: 'bg-[#257de0] dark:bg-[#338ced]' }
	};
	const total = ({ counts }: VersionChanges) => counts.new + counts.fixed + counts.other;
	function kindOf({ counts }: VersionChanges): ChangeKind {
		if (counts.new > counts.fixed + counts.other) return 'new';
		if (counts.fixed > counts.new + counts.other) return 'fixed';
		return 'other';
	}

	$: newest = versions[0].date;
	$: end = newest > dataDate ? newest : dataDate;
	$: oldest = versions[versions.length - 1].date;
	// A year at most, unless nothing came out in the past one
	$: yearAgo = toDate(toDay(end) - LONGEST);
	$: start = newest < yearAgo || oldest > yearAgo ? oldest : yearAgo;
	$: from = toDate(Math.min(toDay(start), toDay(end) - 14));
	$: shown = versions.filter(({ date }) => date >= from);
	$: span = toDay(end) - toDay(from) + 1;
	$: x = (date: string) => ((toDay(date) - toDay(from) + 0.5) / span) * 100;

	// Square roots spread out the small ones, and a rare huge one sits at the top edge instead of
	// pressing all the others flat
	$: sizes = shown.map(total).sort((a, b) => a - b);
	$: usual = sizes[Math.floor((sizes.length - 1) * 0.95)];
	$: max = Math.max(3, Math.min(sizes[sizes.length - 1], usual * 2));
	$: y = (value: number) => Math.min(100, (Math.sqrt(value) / Math.sqrt(max * 1.1)) * 100);
	$: beyond = sizes.filter((size) => size > max * 1.1).length;
	$: lines = max <= 4 ? [1, 2, 3, 4].filter((n) => n <= max) : [1, 3, ...valueTicks(max, 5)].filter((n, i, all) => all.indexOf(n) === i && n <= max);
	$: spaced = lines.reduce<number[]>((kept, line) => (kept.length && y(line) - y(kept[kept.length - 1]) < 9 ? kept : [...kept, line]), []);
	$: ticks = dateTicks(from, end).filter(({ date }) => x(date) > 2 && x(date) < 97);
	$: kinds = (Object.keys(COLORS) as ChangeKind[]).filter((kind) => shown.some((version) => total(version) && kindOf(version) === kind));
	$: silent = shown.some((version) => !total(version));
	const describe = (version: VersionChanges) => {
		const count = total(version);
		return count ? `${formatCount(count)} ${count === 1 ? 'change' : 'changes'} listed` : 'no notes';
	};
</script>

<ul class="flex flex-wrap gap-x-5 gap-y-1 text-sm">
	{#each kinds as kind}
		<li class="flex items-center gap-2"><span class="h-3 w-3 rounded-full {COLORS[kind].dot}"></span>{COLORS[kind].label}</li>
	{/each}
	{#if silent}
		<li class="flex items-center gap-2"><span class="h-3 w-3 rounded-full border-2 border-foreground/40"></span>No notes</li>
	{/if}
</ul>
<div class="pane chart-pane mt-3" style:--glow={LINE_COLORS[2].glow}>
<p class="mb-3 text-xs text-muted-foreground">
	Changes listed in the notes of each version{beyond
		? `. ${beyond === 1 ? 'One version lists' : `${beyond} versions list`} more than fits, so ${beyond === 1 ? 'it sits' : 'they sit'} at the top edge.`
		: ''}
</p>
<!-- For the pointer only: every version is also linked in the list below -->
<div class="ml-8" aria-hidden="true" data-testid="version-dots">
	<div class="relative h-56 border-b border-foreground/40 sm:h-72">
		{#each spaced as line (line)}
			<div class="absolute inset-x-0 border-t border-foreground/10" style="bottom:{y(line)}%">
				<span class="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-muted-foreground">{line}</span>
			</div>
		{/each}
		{#each shown as version (version.version)}
			{@const count = total(version)}
			<a
				href="#{versionAnchor(version.version)}"
				tabindex="-1"
				class="dot absolute h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full ring-1 ring-card {count
					? COLORS[kindOf(version)].dot
					: 'border-2 border-foreground/40 bg-card'}"
				style="left:{x(version.date)}%;bottom:{y(count)}%"
			>
				<span
					class="tip pointer-events-none absolute bottom-full mb-2 w-max rounded-md bg-foreground px-3 py-2 text-xs text-background shadow-md {x(version.date) > 50 ? 'right-0' : 'left-0'}"
				>
					<span class="block text-sm font-semibold">{version.version}</span>
					{longDate(version.date)}, {describe(version)}
				</span>
			</a>
		{/each}
	</div>
	<div class="relative h-6 text-xs text-muted-foreground">
		{#each ticks as { date, label } (date)}
			<span class="absolute top-1.5 -translate-x-1/2 whitespace-nowrap" style="left:{x(date)}%">{label}</span>
		{/each}
	</div>
</div>
</div>

<style>
	/* A larger target than the dot itself */
	.dot::before {
		content: '';
		position: absolute;
		inset: -5px;
	}
	.tip {
		display: none;
	}
	.dot:hover {
		z-index: 2;
		outline: 2px solid currentColor;
		outline-offset: 1px;
	}
	.dot:hover .tip {
		display: block;
	}
</style>
