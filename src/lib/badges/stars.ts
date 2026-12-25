/**
 * The plugins of one field as stars. The area of a star is its downloads against the winner's, and
 * its place means nothing. The same field and month always give the same picture.
 */
export interface Star {
	x: number;
	y: number;
	radius: number;
	/** Downloads as a share of the winner's */
	share: number;
}

export interface Plate {
	width: number;
	height: number;
	/** Radius of the winner, of the faintest star, and of the empty ring around the winner */
	big: number;
	small: number;
	ring: number;
	/** Where the winner may stand, as shares of the plate */
	winner: { x: [number, number]; y: [number, number] };
}

/** The same numbers for the same words */
export function random(seed: string): () => number {
	let state = 2166136261;
	for (const letter of seed) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/** `room` gives how far a spot is from something else on the plate, such as a line to the words */
export function arrangeStars(
	seed: string,
	downloads: number[],
	plate: Plate,
	room: (x: number, y: number, winner: Star) => number = () => Infinity
): Star[] {
	const { width, height, big, small, ring } = plate;
	const next = random(seed);
	const within = ([from, to]: [number, number], size: number) => (from + next() * (to - from)) * size;
	const winner = {
		x: within(plate.winner.x, width),
		y: within(plate.winner.y, height),
		radius: big,
		share: 1
	};
	const others: Star[] = [];
	for (const value of downloads.slice(1)) {
		const share = value / downloads[0];
		const radius = Math.max(small, big * Math.sqrt(share));
		const edge = 7 + radius;
		let x = 0;
		let y = 0;
		for (let tries = 0; tries < 400; tries++) {
			x = edge + next() * (width - 2 * edge);
			y = edge + next() * (height - 2 * edge);
			const free =
				Math.hypot(x - winner.x, y - winner.y) > ring + radius + 5 &&
				room(x, y, winner) > radius + 3.5 &&
				others.every(
					(one) =>
						Math.hypot(one.x - x, one.y - y) > one.radius + radius + (radius > big / 3 ? 5 : 2.6)
				);
			if (free) break;
		}
		others.push({ x, y, radius, share });
	}
	return [winner, ...others];
}
