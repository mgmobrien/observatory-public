/** Email addresses, @names, links and phone numbers, which are never saved, not even for a week */
const PRIVATE = [
	/@\S/,
	/\w:\/\//,
	/\bwww\./i,
	// "draw.io" is a plugin's name, so a bare domain only counts with a path after it
	/\b[\w-]+\.[a-z]{2,}\/\S/i,
	/\d(?:[\s().-]*\d){6,}/
];

export function looksPrivate(text: string): boolean {
	return PRIVATE.some((pattern) => pattern.test(text));
}
