// A small line for each of 12,000 plugins, packed so that the directory stays quick to load: the
// exact values in base 36 with a dot between them, and nothing for an unknown one.
export const packLine = (values: Array<number | null>): string =>
	values.map((value) => (value === null ? '' : value.toString(36))).join('.');

export const unpackLine = (line: string): Array<number | null> =>
	line.split('.').map((value) => (value === '' ? null : parseInt(value, 36)));
