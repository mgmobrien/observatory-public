/**
 * A look is how a chart appears on someone else's page: its colors, its type, what lies behind it
 * and how its title and source are set. The numbers and the shapes of the chart are never part of it.
 */
import type { Drawing } from '../drawing';
import type { Box, Card } from '../draw';

export type Theme = 'light' | 'dark';

/**
 * What the colors in draw.ts and charts.ts become. A color that isn't named stays as it is. `words`
 * is for text only, because a yellow that works as a line can't be read as a name on white.
 */
export interface Palette {
	/** The plain color of the page, for the frame while it loads and for outlines between marks */
	page: string;
	all?: Record<string, string>;
	words?: Record<string, string>;
}

/** The parts of a picture, ready to be placed */
export interface Parts {
	card: Pick<Card, 'title' | 'line' | 'stat' | 'by'>;
	width: number;
	height: number;
	theme: Theme;
	/** Whether the title and the finding are shown */
	titled: boolean;
	/** What is counted, such as "Weekly downloads". Can be empty. */
	unit: string;
	/** "Updated daily, through Dec 23, 2026", or the day a chart was frozen. Always has to be shown. */
	dated: string;
	/** The same in the fewest words */
	datedShort: string;
	/** Whether it keeps the numbers of one day */
	frozen: boolean;
	/** Draws the chart into a box that reaches from the left edge to the right one */
	chart: (box: Box) => string;
	/** Makes a part lead to the chart on our site, where the picture can hold links */
	link: (drawn: string) => string;
	/** Nothing behind the chart, so that the other page shows through */
	bare: boolean;
}

export interface Look {
	id: string;
	name: string;
	/** One line for the people who pick it */
	about: string;
	themes: Partial<Record<Theme, Palette>>;
	style: Partial<Pick<Drawing, 'glow' | 'round' | 'calm' | 'focus'>>;
	/** The whole picture. `calmFrame` in calm.ts does it for the looks we have. */
	frame: (parts: Parts) => string;
}
