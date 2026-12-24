<script lang="ts">
	import { Card } from '$lib/components/ui/card';
	import {
		timeAgo,
		type MaintenanceLevel,
		type MaintenanceRecord,
		type MaintenanceSignal
	} from './utils/maintenanceSignal';

	export let maintenance: MaintenanceRecord & { signal: MaintenanceSignal; asOf: string };

	const dotColors: Record<MaintenanceLevel, string> = {
		active: 'bg-green-500',
		quiet: 'bg-yellow-500',
		inactive: 'bg-orange-500',
		archived: 'bg-red-500',
		not_found: 'bg-red-500'
	};

	const formatDate = (date: string) =>
		new Date(date).toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric',
			timeZone: 'UTC'
		});

	// Ages are measured from the time the server rendered the page.
	$: now = new Date(maintenance.asOf);
	$: ago = (date: string | null | undefined) => (date ? timeAgo(date, now) : 'None');
	$: commits = maintenance.commitsPastYear ?? 0;
	$: people = maintenance.contributorsPastYear ?? 0;
	$: onlyBots = commits > 0 && !maintenance.lastHumanCommitAt;
	$: lastCommit = maintenance.lastHumanCommitAt ?? maintenance.lastCommitAt;
	// People are only counted over the 100 most recent changes
	$: contributors = `${commits > 100 ? 'the latest 100 of them ' : ''}by ${people === 1 ? 'one person' : `${people} people`}`;
	$: facts =
		maintenance.status === 'ok'
			? [
					{
						label: 'Latest version on GitHub',
						value: ago(maintenance.latestReleaseAt),
						detail: maintenance.latestRelease ?? ''
					},
					{
						label: 'Latest change to the code',
						value: ago(lastCommit),
						detail: onlyBots ? 'by a bot' : lastCommit ? formatDate(lastCommit) : ''
					},
					{
						label: 'Code changes in the past year',
						value: commits.toLocaleString('en-US'),
						detail: people ? contributors : ''
					},
					{
						label: 'Open reports and requests',
						value: (maintenance.openIssues ?? 0).toLocaleString('en-US'),
						detail: ''
					}
				]
			: [];
</script>

<Card class="bg-accent/40">
	<section class="p-6" aria-labelledby="maintenance-heading">
		<div class="flex flex-wrap items-baseline justify-between gap-2 pb-4">
			<h2 id="maintenance-heading" class="text-sm font-medium text-muted-foreground">
				Maintenance
			</h2>
			<div class="text-sm text-muted-foreground">
				<a
					href="https://github.com/{maintenance.repo}"
					class="hover:text-foreground hover:underline">{maintenance.repo}</a
				>, checked {formatDate(maintenance.checkedAt)}
			</div>
		</div>

		<div class="flex items-center gap-2">
			<span
				class="h-2.5 w-2.5 shrink-0 rounded-full {dotColors[maintenance.signal.level]}"
				aria-hidden="true"
			></span>
			<span class="text-2xl font-bold" data-testid="maintenance-label"
				>{maintenance.signal.label}</span
			>
		</div>
		<p class="mt-1 text-sm text-muted-foreground">{maintenance.signal.summary}</p>

		{#if facts.length}
			<dl class="mt-4 grid grid-cols-2 gap-4 border-t pt-4 md:grid-cols-4">
				{#each facts as fact}
					<div>
						<dt class="text-sm text-muted-foreground">{fact.label}</dt>
						<dd class="font-medium">{fact.value}</dd>
						{#if fact.detail}
							<dd class="break-words text-sm text-muted-foreground">{fact.detail}</dd>
						{/if}
					</div>
				{/each}
			</dl>
		{/if}
	</section>
</Card>
