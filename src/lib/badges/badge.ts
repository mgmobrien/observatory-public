import type { Award } from '$lib/awards';
import { DOME } from '$lib/dome';

/** The ones we offer come first. The others keep working, because READMEs may have them. */
export const BADGE_LOOKS = ['laurel', 'slim', 'stars'] as const;
export type BadgeLook = (typeof BADGE_LOOKS)[number];
export type BadgeTheme = 'dark' | 'light';

/** A color that a maker picked, as six hex digits without the #. undefined for anything else. */
export const badgeColor = (value: string | null) =>
	value && /^[\da-f]{6}$/i.test(value) ? value.toLowerCase() : undefined;

/** What a badge says. All of it is in the saved results, so a badge never changes. */
export interface Badge {
	/** Such as "November 2026" */
	month: string;
	award: Pick<Award, 'name' | 'job' | 'places' | 'plugins' | 'downloads'>;
}

/** The site's logo, drawn with lines on a 24 by 24 grid */
export const MARK = DOME.map((d) => `<path d="${d}"/>`).join('');

/**
 * /badge/<plugin>/<month>-<field>.svg. People paste these into pages that we can't change, so an
 * address that worked once has to work forever.
 */
export function badgePath(
	plugin: string,
	month: string,
	field: string,
	{ look, theme, color }: { look: BadgeLook; theme: BadgeTheme; color?: string }
): string {
	const choice = new URLSearchParams();
	// The first look and the dark theme are what an address without a choice gives
	if (look !== 'stars') choice.set('look', look);
	if (color) choice.set('color', color);
	else if (theme !== 'dark') choice.set('theme', theme);
	const query = choice.toString();
	return `/badge/${encodeURIComponent(plugin)}/${month}-${field}.svg${query && `?${query}`}`;
}
