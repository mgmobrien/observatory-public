export interface MaintenanceRecord {
	repo: string;
	checkedAt: string;
	status: 'ok' | 'not_found';
	archived?: boolean;
	openIssues?: number;
	latestRelease?: string | null;
	latestReleaseAt?: string | null;
	lastCommitAt?: string | null;
	lastHumanCommitAt?: string | null;
	commitsPastYear?: number;
	contributorsPastYear?: number;
}

export type MaintenanceLevel = 'active' | 'quiet' | 'inactive' | 'archived' | 'not_found';

export interface MaintenanceSignal {
	level: MaintenanceLevel;
	label: string;
	summary: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ACTIVE_DAYS = 182;
const QUIET_DAYS = 365;

export function timeAgo(date: string, now: Date): string {
	const days = Math.max(0, Math.floor((now.getTime() - new Date(date).getTime()) / DAY_MS));
	if (days === 0) return 'today';
	if (days < 60) return `${days} day${days === 1 ? '' : 's'} ago`;
	if (days < 730) return `${Math.floor(days / 30.44)} months ago`;
	return `${Math.floor(days / 365.25)} years ago`;
}

/**
 * Describes what the repository shows, not whether the plugin works: a finished
 * plugin can go a long time without needing a change. Commits by bots do not
 * count as activity.
 */
export function getMaintenanceSignal(record: MaintenanceRecord, now: Date): MaintenanceSignal {
	if (record.status === 'not_found') {
		return {
			level: 'not_found',
			label: 'Repository not found',
			summary: 'The GitHub repository listed for this plugin is private or no longer exists.'
		};
	}
	if (record.archived) {
		return {
			level: 'archived',
			label: 'Archived',
			summary: 'The author has archived the repository, so it no longer accepts changes.'
		};
	}

	const activity = [record.latestReleaseAt, record.lastHumanCommitAt]
		.filter((date): date is string => Boolean(date))
		.map((date) => new Date(date).getTime());
	const latest = activity.length ? Math.max(...activity) : 0;
	const days = (now.getTime() - latest) / DAY_MS;

	if (days <= ACTIVE_DAYS) {
		return {
			level: 'active',
			label: 'Active',
			summary: 'New release or commit in the past 6 months.'
		};
	}
	if (days <= QUIET_DAYS) {
		return {
			level: 'quiet',
			label: 'Quiet',
			summary: 'Last release or commit was 6 to 12 months ago.'
		};
	}
	return {
		level: 'inactive',
		label: 'Inactive',
		summary: 'No release or commit in the past year.'
	};
}
