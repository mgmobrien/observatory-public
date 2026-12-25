const MINUTES = 10;

/**
 * Says when an address sends too much. How many it sent is only held in memory, for minutes,
 * and is never written down or saved with what was sent.
 */
export function createFloodLimit(limit: number) {
	const recent = new Map<string, number>();
	let resetAt = 0;

	return (address: string) => {
		if (Date.now() > resetAt) {
			recent.clear();
			resetAt = Date.now() + MINUTES * 60_000;
		}
		const count = (recent.get(address) ?? 0) + 1;
		recent.set(address, count);
		return count > limit;
	};
}
