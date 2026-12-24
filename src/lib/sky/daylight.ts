/**
 * The light of the daytime sky at a visitor's own hour. Where they are is only guessed, from the
 * main city of the time zone their clock is set to. All of it happens in the browser: nothing is
 * asked, sent or saved.
 */
import { ZONES } from './zones';

type Color = [number, number, number];

export interface Place {
	latitude: number;
	longitude: number;
}

export interface Daylight {
	/** Colors overhead and at the horizon */
	top: Color;
	low: Color;
	/** The light around the sun: its color, how strong it is, and where, as shares of the screen */
	glow: Color;
	strength: number;
	sun: [number, number];
	/** 0 in twilight and at night, 1 once the sun is well up */
	day: number;
}

const { sin, cos, asin, PI, min, max } = Math;
const RADIANS = PI / 180;

/** Without a known city, a day of twelve hours that follows the clock */
export function placeOf(zone: string, date = new Date()): Place {
	const [region, ...rest] = zone.split('/');
	const city = rest.join('/');
	const line = ZONES.split('\n').find((line) => line.startsWith(`${region}/`));
	const found = line?.slice(region.length + 1).split(',').find((entry) => entry.split(' ')[0] === city);
	if (!found) return { latitude: 0, longitude: -date.getTimezoneOffset() / 4 };
	const [, latitude, longitude] = found.split(' ');
	return { latitude: +latitude, longitude: +longitude };
}

/** The sun's tilt toward the north, in radians, and how many hours a sundial runs ahead of the clock */
function season(date: Date) {
	const day = (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 864e5;
	const turn = (2 * PI * (day - 81)) / 365;
	return {
		tilt: asin(sin(23.44 * RADIANS) * sin((2 * PI * (day - 80)) / 365.25)),
		ahead: (9.87 * sin(2 * turn) - 7.53 * cos(turn) - 1.5 * sin(turn)) / 60
	};
}

/** The sun's height in degrees, and its hour angle: 0 at its highest, negative before that */
export function sunAt(date: Date, { latitude, longitude }: Place) {
	const { tilt, ahead } = season(date);
	const hours = (date.getTime() % 864e5) / 36e5 + longitude / 15 + ahead;
	const angle = (((hours % 24) + 24) % 24) * 15 * RADIANS - PI;
	const north = latitude * RADIANS;
	const height = asin(sin(north) * sin(tilt) + cos(north) * cos(tilt) * cos(angle)) / RADIANS;
	return { height, angle };
}

// Each row holds for a height of the sun, and the colors in between are mixed. Every color is
// light enough for small gray text and green links, which tests/backdrop.spec.ts measures.
const MORNING: [number, string, string, string, number][] = [
	// height, overhead, horizon, around the sun, strength
	[-14, '#e9ecf6', '#eff1f7', '#f3f1f7', 0],
	[-6, '#e8ecf8', '#f5eff5', '#fbe9ec', 0.5],
	[0, '#e8effa', '#fbf1ef', '#ffe9e0', 0.85],
	[7, '#e6f1fb', '#fbf6f1', '#fff1df', 0.75],
	[20, '#e2f1fd', '#f5fafe', '#fffaf0', 0.6],
	[60, '#dff0fd', '#f0f8fe', '#fdfdf8', 0.5]
];
const EVENING: typeof MORNING = [
	MORNING[0],
	[-6, '#e9eaf7', '#f7eef3', '#fce7e4', 0.5],
	[0, '#ebeef9', '#fcf2eb', '#ffe8d8', 0.75],
	[7, '#e8f0fa', '#fcf6ee', '#ffefda', 0.7],
	MORNING[4],
	MORNING[5]
];

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Color;
const mix = (a: number, b: number, share: number) => a + (b - a) * share;
const blend = (a: Color, b: Color, share: number) => a.map((value, i) => mix(value, b[i], share)) as Color;

function colorsAt(rows: typeof MORNING, height: number) {
	const next = max(1, min(rows.length - 1, rows.findIndex(([at]) => at > height) >>> 0));
	const [from, to] = [rows[next - 1], rows[next]];
	const share = max(0, min(1, (height - from[0]) / (to[0] - from[0])));
	return {
		top: blend(rgb(from[1]), rgb(to[1]), share),
		low: blend(rgb(from[2]), rgb(to[2]), share),
		glow: blend(rgb(from[3]), rgb(to[3]), share),
		strength: mix(from[4], to[4], share)
	};
}

export function daylight(date: Date, place: Place): Daylight {
	const { height, angle } = sunAt(date, place);
	const morning = colorsAt(MORNING, height);
	const evening = colorsAt(EVENING, height);
	const late = 0.5 + 0.5 * sin(angle);
	// Someone who faces the noon sun has the morning on their left, and on their right in the south
	const side = place.latitude < 0 ? -1 : 1;
	return {
		top: blend(morning.top, evening.top, late),
		low: blend(morning.low, evening.low, late),
		glow: blend(morning.glow, evening.glow, late),
		strength: mix(morning.strength, evening.strength, late),
		sun: [0.5 + 0.45 * side * sin(angle), max(-0.1, min(1, 0.05 + height / 60))],
		day: max(0, min(1, height / 15))
	};
}
