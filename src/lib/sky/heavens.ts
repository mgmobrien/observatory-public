/**
 * Where the stars, the moon and the space station really are for a visitor, worked out in the
 * browser from their clock and the main city of their time zone. Nothing in it is made up.
 *
 * Directions are [east, north, up], each of length 1. The formulas are good to about half a
 * degree, while the city alone can be off by several.
 */
import type { Place } from './daylight';

export type Vector = [number, number, number];

const { sin, cos, asin, atan2, atanh, sqrt, PI } = Math;
const RADIANS = PI / 180;
const DAY = 864e5;
/** Kilometers from the center of the Earth to its surface */
const EARTH = 6371;

export const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vector, b: Vector): Vector => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0]
];
export const unit = (a: Vector): Vector => {
	const length = sqrt(dot(a, a)) || 1;
	return [a[0] / length, a[1] / length, a[2] / length];
};

/** Days since noon on January 1, 2000, which these formulas count from */
const daysSince2000 = (date: Date) => date.getTime() / DAY - 10957.5;

/**
 * How the sky stands over a place: the directions east, north and up, among the stars. They turn
 * with the Earth's own angle, which also takes up nearly all of its slow wobble since 2000.
 */
export function overhead(date: Date, { latitude, longitude }: Place): [Vector, Vector, Vector] {
	const turns = 0.779057 + 1.00273781191 * daysSince2000(date);
	const angle = (turns % 1) * 2 * PI + longitude * RADIANS;
	const north = latitude * RADIANS;
	return [
		[-sin(angle), cos(angle), 0],
		[-sin(north) * cos(angle), -sin(north) * sin(angle), cos(north)],
		[cos(north) * cos(angle), cos(north) * sin(angle), sin(north)]
	];
}

/** A direction among the stars, as someone standing there sees it */
export const seenFrom = (frame: Vector[], star: Vector): Vector => [
	dot(frame[0], star),
	dot(frame[1], star),
	dot(frame[2], star)
];

/** From the ecliptic, the path of the sun, to a direction among the stars */
function fromEcliptic(degrees: number, above: number, days: number): Vector {
	// Its longitudes are counted from today's equinox, and the stars from that of 2000
	const along = (degrees - 0.0000382 * days) * RADIANS;
	const off = above * RADIANS;
	const tilt = 23.44 * RADIANS;
	const [x, y, z] = [cos(off) * cos(along), cos(off) * sin(along), sin(off)];
	return [x, y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)];
}

/** The sun and the moon among the stars, after the short formulas of the Astronomical Almanac */
export function sunAndMoon(date: Date): { sun: Vector; moon: Vector } {
	const days = daysSince2000(date);
	const wave = (start: number, perDay: number) => sin((start + perDay * days) * RADIANS);
	const sun = 280.46 + 0.9856474 * days + 1.915 * wave(357.528, 0.9856003) + 0.02 * wave(355.056, 1.9712006);
	const moon =
		218.32 +
		13.17639648 * days +
		6.29 * wave(135, 13.0649929) -
		1.27 * wave(259.3, -11.31650544) +
		0.66 * wave(235.7, 24.3814981) +
		0.21 * wave(269.9, 26.1299861) -
		0.19 * wave(357.5, 0.9856003) -
		0.11 * wave(186.5, 26.4586998);
	const above =
		5.13 * wave(93.3, 13.2293503) +
		0.28 * wave(228.2, 26.2943433) -
		0.28 * wave(318.3, 0.1643573) -
		0.17 * wave(217.6, -11.1521481);
	return { sun: fromEcliptic(sun, 0, days), moon: fromEcliptic(moon, above, days) };
}

export interface Moon {
	/** In degrees above the horizon, seen from the ground and not from the center of the Earth */
	height: number;
	/** Where it stands toward the east, from 1 to -1 in the west */
	east: number;
	/** The lit share of its face */
	lit: number;
	/** Which way the lit side points, clockwise from straight up, in radians */
	tilt: number;
	/** Which way its north pole points, measured the same way */
	north: number;
}

export function moonAt(date: Date, place: Place): Moon {
	const frame = overhead(date, place);
	const { sun, moon } = sunAndMoon(date);
	const here = seenFrom(frame, moon);
	const light = seenFrom(frame, sun);
	const pole = seenFrom(frame, fromEcliptic(0, 90, 0));
	// Someone who faces the moon has this on their right, and this above it
	const right = unit(cross(here, [0, 0, 1]));
	const above = cross(right, here);
	const height = asin(here[2]);
	return {
		height: height / RADIANS - 0.95 * cos(height),
		east: here[0],
		lit: (1 - dot(moon, sun)) / 2,
		tilt: atan2(dot(light, right), dot(light, above)),
		// Its axis stands almost straight on the path of the sun
		north: atan2(dot(pole, right), dot(pole, above))
	};
}

/**
 * The path of a satellite for one day, which the nightly update takes from its operator. Around
 * noon of `day`: the size of its nearly round orbit in kilometers, its tilt, where it crosses the
 * equator and how that drifts, and how far along it is, all in radians and days.
 */
export interface Path {
	day: string;
	size: number;
	tilt: number;
	node: [number, number];
	along: [number, number, number];
}

/** Where a satellite is seen from a place, and its height in degrees. Null on a day without a path. */
export function satelliteAt(paths: Path[], date: Date, place: Place): { at: Vector; height: number } | null {
	const path = paths.find(({ day }) => day === date.toISOString().slice(0, 10));
	if (!path) return null;
	const time = (date.getTime() % DAY) / DAY - 0.5;
	const node = path.node[0] + path.node[1] * time;
	const along = path.along[0] + path.along[1] * time + path.along[2] * time * time;
	const [x, y] = [cos(along), sin(along)];
	const among: Vector = [
		x * cos(node) - y * cos(path.tilt) * sin(node),
		x * sin(node) + y * cos(path.tilt) * cos(node),
		y * sin(path.tilt)
	];
	const [east, north, up] = seenFrom(overhead(date, place), among).map((share) => share * path.size);
	const at = unit([east, north, up - EARTH]);
	return { at, height: asin(at[2]) / RADIANS };
}

/** The directions to the right, ahead at the horizon and up for someone who faces `azimuth`, clockwise from north in degrees */
export function facing(azimuth: number): [Vector, Vector, Vector] {
	const a = azimuth * RADIANS;
	return [
		[cos(a), -sin(a), 0],
		[sin(a), cos(a), 0],
		[0, 0, 1]
	];
}

/**
 * The place of a direction in a sky that is rolled out from the horizon ahead, overhead and on
 * around: to the right of that line, and up along it from 0 at the horizon, in radians. It keeps
 * the shapes of constellations, because it is Mercator's map turned on its side.
 */
export function along([right, ahead, up]: Vector[], direction: Vector): [number, number] {
	return [atanh(dot(right, direction)), atan2(dot(up, direction), dot(ahead, direction))];
}

/** The pole of the Milky Way and its center in Sagittarius, among the stars */
export const MILKY_WAY_POLE: Vector = [-0.8677, -0.1981, 0.4559];
export const MILKY_WAY_CENTER: Vector = [-0.0549, -0.8734, -0.4838];

export interface Stars {
	/** Brightest first, three numbers each */
	among: Float32Array;
	warm: Uint8Array;
}

/** Reads a star file of static/sky, which make-stars.py writes: four bytes for each star */
export function readStars(file: ArrayBuffer): Stars {
	const words = new DataView(file);
	const count = file.byteLength / 4;
	const stars = { among: new Float32Array(count * 3), warm: new Uint8Array(count) };
	for (let i = 0; i < count; i++) {
		const across = (words.getUint16(i * 4) / 65536) * 2 * PI;
		const second = words.getUint16(i * 4 + 2);
		const north = ((second >>> 1) / 32767 - 0.5) * PI;
		stars.among.set([cos(north) * cos(across), cos(north) * sin(across), sin(north)], i * 3);
		stars.warm[i] = second & 1;
	}
	return stars;
}
