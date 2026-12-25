/**
 * The looks as people pick them. Kept apart from the drawings in src/lib/cards/looks, which are too
 * large to send to a browser for a row of buttons. tests/embed.spec.ts checks that the two agree.
 */
export interface LookChoice {
	id: string;
	name: string;
	about: string;
	/** Page, line and second line, for the small picture on the button */
	swatch: [string, string, string];
}

export const LOOK_CHOICES: LookChoice[] = [
	{ id: 'site', name: 'Like our site', about: 'The chart as it stands on our own pages', swatch: ['#ffffff', '#257de0', '#f47230'] },
	{ id: 'focus', name: 'One color', about: 'What matters in color, and the rest in gray', swatch: ['#ffffff', '#059669', '#b4b7c0'] }
];
