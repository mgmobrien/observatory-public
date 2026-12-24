// Kept apart from changes.ts so that pages which only link to notes don't load the parser

import { releaseNotes } from './release-notes';

/** The part of the address after "#" for one version */
export const versionAnchor = (version: string) => encodeURIComponent(version);

/** Where a version's notes are: on our page, or else on GitHub */
export function versionUrl(
	id: string,
	version: string,
	releases: { repo: string; page: boolean; missing: string[] } | undefined,
	repo: string | undefined
): string | undefined {
	// Until the plugin's releases are collected, assume that every version has one
	if (!releases) return repo && releaseNotes(repo, version);
	if (releases.missing.includes(version)) return undefined;
	return releases.page
		? `/plugins/${id}/changes#${versionAnchor(version)}`
		: releaseNotes(releases.repo, version);
}

const DAY = 24 * 60 * 60 * 1000;

/** How often new versions came in the 90 days up to `dataDate`, or when the last one did */
export function describePace(name: string, dates: string[], dataDate: string): string {
	const age = (date: string) => (Date.parse(dataDate) - Date.parse(date)) / DAY;
	const newest = dates.reduce((a, b) => (a > b ? a : b));
	const recent = dates.filter((date) => age(date) < 90).length;
	if (recent > 1) {
		const every = Math.round(90 / recent);
		const pace =
			every <= 1 ? 'about one a day' : every < 14 ? `about one every ${every} days` : `about one every ${Math.round(every / 7)} weeks`;
		return `${name} had ${recent} new versions in the last 90 days, ${pace}`;
	}
	const months = Math.floor(age(newest) / 30.44);
	if (months < 3) return `${name} had one new version in the last 90 days`;
	const [count, unit] = months < 24 ? [months, 'month'] : [Math.floor(months / 12), 'year'];
	return `${name}'s last new version came ${count} ${unit}s ago`;
}
