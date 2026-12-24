/**
 * Places the plugins of a two-by-two and their names. It works from estimated text widths, so that
 * the server can draw the chart.
 */
export interface NamePlace {
	/** How much of the name lies left of the point, from 0 to 1 */
	shift: number;
	/** The point in pixels from the middle of the dot, and the middle of the line of text */
	x: number;
	y: number;
}

/** Where a name can stand, best first */
const PLACES: NamePlace[] = [
	{ shift: 0, x: 11, y: 0 },
	{ shift: 1, x: -11, y: 0 },
	{ shift: 0.5, x: 0, y: -17 },
	{ shift: 0.5, x: 0, y: 17 },
	{ shift: 0, x: -7, y: -17 },
	{ shift: 1, x: 7, y: -17 },
	{ shift: 0, x: -7, y: 17 },
	{ shift: 1, x: 7, y: 17 },
	{ shift: 0.35, x: 0, y: -17 },
	{ shift: 0.65, x: 0, y: -17 },
	{ shift: 0.35, x: 0, y: 17 },
	{ shift: 0.65, x: 0, y: 17 }
];

export interface Size {
	width: number;
	height: number;
	/** Average width of a letter in pixels */
	letter: number;
	/** Distance between the middles of dots that share a cell */
	step: number;
	/** Whether the quarters have room for their description */
	described: boolean;
}

interface Spot {
	id: string;
	name: string;
	x: number;
	y: number;
}
export interface Placed {
	/** Pixels from the middle of the cell */
	dx: number;
	dy: number;
	/** Where the name stands, or null when there is no room for it */
	name: NamePlace | null;
}
type Box = [left: number, top: number, right: number, bottom: number];

const CELLS = 10;
/** Share of the width that the name of a quarter may take, as in TwoByTwoChart.svelte */
const MAX_CORNER = 0.44;
const overlaps = (a: Box, b: Box) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/**
 * Plugins with the same two scores stand side by side in one cell. The first spots get their names
 * first. `corners` says how many pixels below the top of the chart each quarter's name stands.
 */
export function placeNames(
	spots: Spot[],
	quarters: Array<[name: string, text: string]>,
	size: Size
): { placed: Map<string, Placed>; corners: number[] } {
	const { width, height, letter, step } = size;
	const cell = { width: width / CELLS, height: height / CELLS };
	const cells = new Map<string, Spot[]>();
	for (const spot of spots) {
		const key = `${spot.x},${spot.y}`;
		cells.set(key, [...(cells.get(key) ?? []), spot]);
	}

	const placed = new Map<string, Placed>();
	const at = new Map<string, { x: number; y: number }>();
	for (const together of cells.values()) {
		const perRow = Math.max(1, Math.min(together.length, Math.floor((cell.width - 2) / step)));
		const rows = Math.ceil(together.length / perRow);
		together.forEach(({ id, x, y }, i) => {
			const row = Math.floor(i / perRow);
			const inRow = Math.min(perRow, together.length - row * perRow);
			const dx = ((i % perRow) - (inRow - 1) / 2) * step;
			const dy = (row - (rows - 1) / 2) * step;
			placed.set(id, { dx, dy, name: null });
			at.set(id, { x: (x - 0.5) * cell.width + dx, y: height - (y - 0.5) * cell.height + dy });
		});
	}

	const dots = new Map([...at].map(([id, { x, y }]) => [id, [x - 8, y - 8, x + 8, y + 8] as Box]));
	const taken: Box[] = [];
	const corners = quarters.map(([name, text], i) => {
		const long = Math.max(name.length * letter, size.described ? text.length * letter * 0.9 : 0);
		const lines = size.described ? 2 : Math.ceil(long / (width * MAX_CORNER));
		const [wide, high] = [Math.min(long, width * MAX_CORNER), lines * 17];
		const left = i % 2 ? width - wide - 10 : 10;
		const box = (top: number): Box => [left, top, left + wide, top + high];
		const start = i < 2 ? 0 : height / 2;
		const ends = [start + 8, start + height / 2 - high - 8];
		// The outer end, the inner one, or between two rows of dots, whichever covers the fewest
		const tops = [
			...(i < 2 ? ends : ends.reverse()),
			...[1, 2, 3, 4].map((row) => start + row * cell.height - high / 2)
		];
		const hits = (top: number) =>
			[...dots.values()].filter((dot) => overlaps(dot, box(top))).length;
		const best = tops.reduce((a, b) => (hits(b) < hits(a) ? b : a));
		taken.push(box(best));
		return best;
	});

	for (const { id, name } of spots) {
		const { x, y } = at.get(id)!;
		const length = name.length * letter + 4;
		const boxOf = ({ shift, x: right, y: down }: NamePlace): Box => {
			const left = x + right - shift * length;
			return [left, y + down - 8, left + length, y + down + 8];
		};
		const place = PLACES.find((place) => {
			const box = boxOf(place);
			return (
				box[0] > 0 &&
				box[2] < width &&
				box[1] > 0 &&
				box[3] < height &&
				!taken.some((other) => overlaps(box, other)) &&
				![...dots].some(([other, dot]) => other !== id && overlaps(box, dot))
			);
		});
		if (!place) continue;
		placed.get(id)!.name = place;
		taken.push(boxOf(place));
	}
	return { placed, corners };
}
