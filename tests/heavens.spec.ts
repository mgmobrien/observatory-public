// The real sky, checked against other sources: NASA's own path of the space station, and the
// open-source library Astronomy Engine 2.1 for the stars and the moon.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { along, dot, facing, MILKY_WAY_CENTER, MILKY_WAY_POLE, moonAt, overhead, readStars, satelliteAt, seenFrom, type Vector } from '../src/lib/sky/heavens';
import { STAR_FILES } from '../src/lib/sky/backdrop';

const berlin = { latitude: 52, longitude: 13 };
const sydney = { latitude: -34, longitude: 151 };
const newYork = { latitude: 41, longitude: -74 };

test('The moon stands where it really is, with its true phase', () => {
	const date = new Date('2026-12-01T00:00:00Z');
	expect(moonAt(date, berlin).height).toBeCloseTo(15.5, 0);
	expect(Math.abs(moonAt(date, sydney).height - 15.2)).toBeLessThan(0.5);
	expect(moonAt(date, newYork).height).toBeLessThan(-37);
	expect(moonAt(date, berlin).lit).toBeCloseTo(0.53, 1);
	expect(moonAt(new Date('2026-12-24T01:28:00Z'), berlin).lit).toBeGreaterThan(0.99);
});

test('A growing moon is lit on the right in the north and on the left in the south', () => {
	const side = (date: string, place: typeof berlin) => Math.sin(moonAt(new Date(date), place).tilt);
	expect(side('2027-01-15T18:00:00Z', berlin)).toBeGreaterThan(0.5);
	expect(side('2027-01-15T08:00:00Z', sydney)).toBeLessThan(-0.5);
});

test('Orion stands upright in the south at midnight on Christmas in New York', () => {
	const frame = overhead(new Date('2026-12-25T05:00:00Z'), newYork);
	const spot = (hours: number, degrees: number) => {
		const [a, d] = [(hours * Math.PI) / 12, (degrees * Math.PI) / 180];
		return along(facing(180), seenFrom(frame, [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]));
	};
	const [betelgeuse, rigel] = [spot(5.919, 7.407), spot(5.242, -8.2)];
	expect(betelgeuse[0]).toBeLessThan(rigel[0]);
	expect(betelgeuse[1]).toBeGreaterThan(rigel[1]);
});

test('The list of stars begins with Sirius', () => {
	const [some, , , all] = STAR_FILES.map(([name, holds]) => {
		const stars = readStars(new Uint8Array(readFileSync(`static/sky/${name}`)).buffer);
		expect(stars.warm.length, name).toBe(Math.min(holds, 118216));
		const [x, y, z] = stars.among;
		expect((Math.asin(z) * 180) / Math.PI).toBeCloseTo(-16.7, 1);
		expect(((Math.atan2(y, x) * 12) / Math.PI + 24) % 24).toBeCloseTo(6.75, 1);
		return stars;
	});
	expect(all.among.slice(0, some.among.length)).toEqual(some.among);
});

test('The faint stars crowd together along the Milky Way', () => {
	expect(dot(MILKY_WAY_POLE, MILKY_WAY_CENTER)).toBeCloseTo(0, 3);
	const { among, warm } = readStars(new Uint8Array(readFileSync('static/sky/stars-4.bin')).buffer);
	const close = Array.from(warm, (_, i) => Math.abs(dot([...among.slice(i * 3, i * 3 + 3)] as Vector, MILKY_WAY_POLE)));
	// Both parts are as large. They hold as many stars around any other pole, and 1.4 times as many here.
	const middle = close.filter((far) => far < 0.2).length;
	expect(middle).toBeGreaterThan(1.3 * close.filter((far) => far > 0.8).length);
});

test('The space station is where NASA says, and nowhere on a day without a path', () => {
	// One day as station-path.py writes it, and a position from NASA's file of December 18, 2026
	const paths = [
		{ day: '2026-12-24', size: 6794.8, tilt: 0.90373, node: [1.35823, -0.08629], along: [46.1714, 97.45276, 0.00015] }
	] as Parameters<typeof satelliteAt>[0];
	for (const [time, ...nasa] of NASA) {
		const frame = overhead(new Date(time), berlin);
		const [east, north, up] = seenFrom(frame, nasa as Vector);
		const seen = satelliteAt(paths, new Date(time), berlin)!;
		const far = Math.hypot(east, north, up - 6371);
		const together = (seen.at[0] * east + seen.at[1] * north + seen.at[2] * (up - 6371)) / far;
		expect((Math.acos(Math.min(1, together)) * 180) / Math.PI).toBeLessThan(1.5);
	}
	expect(satelliteAt(paths, new Date('2027-02-01T12:00:00Z'), berlin)).toBeNull();
});

const NASA: [string, number, number, number][] = [
	['2026-12-24T02:00:00.000Z', 3626.5, 4557.4, -3514.9],
	['2026-12-24T12:00:00.000Z', -4175.2, -3123.4, 4342.9],
	['2026-12-24T21:00:00.000Z', -2657.5, 4251.2, 4579.4]
];
