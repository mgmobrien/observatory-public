/**
 * Obsidian's community themes, for /themes, the pages by color below it and the page of each theme.
 *
 * The list and the download totals are what Obsidian publishes, saved each day by
 * collect-themes.yml. The colors are read from each theme's style sheet by
 * scripts/themes/read-colors.mjs, and the photographs are taken in Obsidian by
 * scripts/themes/photograph.mjs, so a theme that is newer than the last run has none yet.
 *
 * Imports here are relative because the build script runs outside Vite.
 */
import { nameSlug } from './plugin-names';

export type Mode = 'dark' | 'light';
export const MODES: Mode[] = ['dark', 'light'];

/** What the picture of a theme is drawn with, as six-digit hex colors */
export const PARTS = ['page', 'side', 'text', 'sideText', 'heading', 'link', 'tag'] as const;
export type Look = Record<(typeof PARTS)[number], string>;

export interface ListedTheme {
	name: string;
	author: string;
	repo: string;
	modes: Mode[];
}

export type ReadColors = Look & {
	accent: string;
	heading2: string;
	bold: string;
	/** Parts that take Obsidian's accent color, which is purple until someone picks another */
	follows?: string[];
};
export type ThemeColorsFile = Record<string, { repo: string } & Partial<Record<Mode, ReadColors>>>;

/** What photograph.mjs found out in Obsidian, by the id of the theme */
export interface PhotographedTheme extends ListedTheme {
	/** The day, and the version of Obsidian */
	taken: string;
	app: string;
	/** Modes with a photograph, at static/theme-pictures/{id}-{mode}.avif */
	pictures: Mode[];
	/** It has settings of its own, which only show up with the Style Settings plugin */
	settings?: true;
	/** The first font it asks for in each place, when it names one */
	fonts?: Partial<Record<'text' | 'heading' | 'code', string>>;
}
export type PhotographedThemes = Record<string, PhotographedTheme>;

export interface Theme extends ListedTheme {
	/** Its page is /themes/{id} */
	id: string;
	/** The login of its maker, when they have a page under /makers */
	maker?: string;
	/** Obsidian's total, or null when it gave none */
	downloads: number | null;
	/** By downloads, from 1 */
	rank: number;
	/** Its main color (see mainColor), and the id of the color's page. Missing when it sets none, or when we haven't read it. */
	color?: string;
	family?: string;
	/** The colors in the order of PARTS, without "#", one after the other */
	dark?: string;
	light?: string;
}

export interface ThemesData {
	/** When Obsidian's totals were read */
	date: string;
	total: number;
	families: Record<string, number>;
	/** Most downloaded first */
	themes: Theme[];
}

/** Themes in the chart, which are also the ones that the page holds when it opens */
export const IN_CHART = 240;

/** Around the color circle, with the hue in degrees of OKLCH where each one begins */
export const families = [
	{ id: 'red', name: 'Red', from: 10, sample: '#e5484d' },
	{ id: 'orange', name: 'Orange', from: 42, sample: '#f0883e' },
	{ id: 'yellow', name: 'Yellow', from: 78, sample: '#e3b341' },
	{ id: 'green', name: 'Green', from: 115, sample: '#46a758' },
	{ id: 'teal', name: 'Teal', from: 165, sample: '#12a594' },
	{ id: 'blue', name: 'Blue', from: 222, sample: '#3b82f6' },
	{ id: 'purple', name: 'Purple', from: 280, sample: '#8e6cf0' },
	{ id: 'pink', name: 'Pink', from: 325, sample: '#e54da6' }
];
export type Family = (typeof families)[number];

/** Colors duller than this look gray */
const DULL = 0.05;
/** Backgrounds are dull in nearly every theme, so less is enough to give one a color */
const TINTED = 0.03;
const PALE = 0.78;

/** The lightness, strength and hue of a color in OKLCH, which spaces hues the way people see them */
export function oklch(hex: string): { lightness: number; strength: number; hue: number } {
	const [r, g, b] = [1, 3, 5].map((i) => {
		const value = parseInt(hex.slice(i, i + 2), 16) / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const across = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const up = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	return {
		lightness: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
		strength: Math.hypot(across, up),
		hue: ((Math.atan2(up, across) * 180) / Math.PI + 360) % 360
	};
}

/** How far around the color circle, from 0 to 1, starting where red does. Pale red looks pink, so it goes there. */
export function aroundCircle(hex: string): number {
	const { lightness, hue } = oklch(hex);
	const around = ((hue - families[0].from + 360) % 360) / 360;
	return lightness > PALE && hue >= families[0].from && hue < families[1].from ? 0.99 : around;
}

export function familyOf(hex: string): Family {
	const hue = families[0].from + aroundCircle(hex) * 360;
	return families.findLast(({ from }) => from <= hue)!;
}

/**
 * How much each part says about what color a theme is. The accent colors buttons and whatever is
 * selected. A background counts when it is clearly tinted.
 */
const VOTES: Array<[part: Exclude<keyof ReadColors, 'follows'>, votes: number, from: number]> = [
	['accent', 3, DULL],
	['link', 2, DULL],
	['heading', 2, DULL],
	['tag', 1, DULL],
	['heading2', 1, DULL],
	['bold', 1, DULL],
	['side', 1.5, TINTED],
	['page', 3, TINTED]
];

/** What it adds when the theme is named after one of its colors, like Pink Topaz */
const NAMED = 8;

/**
 * The color that most of a theme shares, in dark and light mode together, shown as the first of its
 * parts that has it. Parts that follow Obsidian's accent color don't count,
 * because the theme leaves that choice to its reader.
 */
export function mainColor(name: string, colors: ThemeColorsFile[string] | undefined): string | undefined {
	const votes = new Map<string, { sum: number; color: string }>();
	for (const [part, weight, from] of VOTES) {
		for (const mode of MODES) {
			const look = colors?.[mode];
			const color = look?.[part];
			if (!color || look.follows?.includes(part) || oklch(color).strength < from) continue;
			const { id, name: word } = familyOf(color);
			const named = !votes.has(id) && new RegExp(`\\b${word}\\b`, 'i').test(name) ? NAMED : 0;
			const before = votes.get(id);
			votes.set(id, { sum: (before?.sum ?? named) + weight, color: before?.color ?? color });
		}
	}
	return [...votes.values()].sort((a, b) => b.sum - a.sum)[0]?.color;
}

/** A tag or a heading can stand on a color of its own, which the picture doesn't have. Then it takes the text's color. */
const pack = (look: Look): string =>
	PARTS.map((part) => {
		const below = part === 'sideText' ? look.side : look.page;
		const inked = part !== 'page' && part !== 'side';
		const paper = oklch(below).lightness;
		const ink = oklch(look[part]).lightness;
		// Nobody can read ink that is darker than a dark page
		const lost = inked && (Math.abs(ink - paper) < 0.15 || (paper < 0.4 && ink < paper));
		return (lost ? look.text : look[part]).slice(1);
	}).join('');
export const unpack = (packed: string): Look =>
	Object.fromEntries(PARTS.map((part, i) => [part, `#${packed.slice(i * 6, i * 6 + 6)}`])) as Look;

/**
 * The address of each theme, from its name because themes have no id: "Rosé Pine" is "rose-pine".
 * An address that is taken gets "-theme" at its end, as with the themes called Red and Orange,
 * because /themes/red is the page by color. Obsidian adds new themes at the end of its list, so an
 * older theme keeps its address.
 */
export function themeIds(listed: Array<Pick<ListedTheme, 'name'>>): string[] {
	const taken = new Set(families.map(({ id }) => id));
	return listed.map(({ name }) => {
		const slug = nameSlug(name) || 'theme';
		let id = taken.has(slug) ? `${slug}-theme` : slug;
		for (let next = 2; taken.has(id); next++) id = `${slug}-${next}`;
		taken.add(id);
		return id;
	});
}

export function prepareThemes(
	listed: ListedTheme[],
	counts: { fetched_at: string; downloads: Record<string, number> },
	colors: ThemeColorsFile,
	hasPage: (login: string) => boolean
): ThemesData {
	const ids = themeIds(listed);
	const themes = listed
		.map(({ name, author, repo, modes }, i): Theme => {
			const read = colors[name]?.repo === repo ? colors[name] : undefined;
			const color = mainColor(name, read);
			const login = repo.split('/')[0].toLowerCase();
			return {
				id: ids[i],
				name,
				author,
				repo,
				modes: MODES.filter((mode) => modes.includes(mode)),
				...(hasPage(login) && { maker: login }),
				downloads: counts.downloads[name] ?? null,
				rank: 0,
				...(color && { color, family: familyOf(color).id }),
				...(read?.dark && { dark: pack(read.dark) }),
				...(read?.light && { light: pack(read.light) })
			};
		})
		.sort((a, b) => (b.downloads ?? -1) - (a.downloads ?? -1) || a.name.localeCompare(b.name))
		.map((theme, i) => ({ ...theme, rank: i + 1 }));
	return {
		date: counts.fetched_at,
		total: themes.length,
		families: Object.fromEntries(
			families.map(({ id }) => [id, themes.filter(({ family }) => family === id).length])
		),
		themes
	};
}

export const modesText = (modes: Mode[]): string =>
	modes.length === 2 ? 'Dark and light' : modes[0] === 'dark' ? 'Dark only' : 'Light only';

export interface Dot {
	theme: Theme;
	/** Along the colors and across them */
	along: number;
	across: number;
	radius: number;
}

/**
 * Places the themes along the color circle, largest first, each as close to the middle line as it
 * can be without touching another. Themes without a color of their own gather in a heap at the end.
 */
export function placeDots(
	themes: Theme[],
	{ length, largest, smallest, gray }: { length: number; largest: number; smallest: number; gray: number }
): { dots: Dot[]; reach: number } {
	const most = Math.max(...themes.map(({ downloads }) => downloads ?? 0), 1);
	const dots: Dot[] = [];
	for (const theme of [...themes].sort((a, b) => a.rank - b.rank)) {
		const radius = Math.max(smallest, largest * Math.sqrt((theme.downloads ?? 0) / most));
		const gap = radius + 1;
		const center = theme.color ? aroundCircle(theme.color) * (length - gray * 1.2) : length - gray / 2;
		const along = theme.color ? Math.min(Math.max(center, radius), length - gray * 1.2 - radius) : center;
		const free = (x: number, y: number) =>
			dots.every((dot) => Math.hypot(dot.along - x, dot.across - y) >= dot.radius + gap - 0.01);
		const places: Array<[along: number, across: number]> = [[along, 0]];
		for (const dot of dots) {
			const apart = dot.radius + gap;
			if (theme.color) {
				const height = Math.sqrt(apart ** 2 - (dot.along - along) ** 2);
				if (height > 0) places.push([along, dot.across - height], [along, dot.across + height]);
			} else if (!dot.theme.color) {
				for (let turn = 0; turn < 48; turn++) {
					const angle = (turn / 48) * 2 * Math.PI;
					places.push([dot.along + Math.cos(angle) * apart, dot.across + Math.sin(angle) * apart]);
				}
			}
		}
		const [x, y] = places
			.map((place) => ({ place, far: Math.hypot(place[0] - along, place[1]) }))
			.sort((a, b) => a.far - b.far)
			.find(({ place }) => (theme.color || Math.abs(place[0] - center) <= gray / 2 - radius) && free(...place))!.place;
		dots.push({ theme, along: x, across: y, radius });
	}
	return { dots, reach: Math.max(...dots.map(({ across, radius }) => Math.abs(across) + radius)) };
}

/** What the page of one theme shows */
export interface ThemePageData {
	theme: Theme;
	/** When Obsidian's totals were read */
	date: string;
	total: number;
	/** It is no longer in Obsidian's list, so it has no rank */
	left?: true;
	/** Its place among the themes of its color, and how many those are */
	rankInFamily?: number;
	familyTotal?: number;
	/** The colors as they were read, without the changes that keep the small pictures readable */
	colors: Partial<Record<Mode, ReadColors>>;
	photographed?: Pick<PhotographedTheme, 'taken' | 'app' | 'pictures' | 'settings' | 'fonts'>;
	/** Themes with nearly the same colors, most downloaded first */
	similar: Theme[];
	/** Other themes from the same GitHub account, most downloaded first */
	others: Theme[];
}

/** Of the themes with the closest colors, the most downloaded ones are shown */
const CLOSEST = 24;
const SIMILAR = 8;
const OTHERS = 8;

/** How much each part says about whether two themes look alike */
const LIKENESS: Array<[part: Exclude<keyof ReadColors, 'follows'>, weight: number]> = [
	['page', 3],
	['side', 1.5],
	['text', 1],
	['heading', 2],
	['link', 1.5],
	['accent', 2]
];

type Point = [number, number, number];
const point = (hex: string): Point => {
	const { lightness, strength, hue } = oklch(hex);
	const angle = (hue * Math.PI) / 180;
	// People notice a difference in color sooner than one in lightness
	return [lightness, 2 * strength * Math.cos(angle), 2 * strength * Math.sin(angle)];
};

/** Themes that stood in Obsidian's list once and don't now, by the address of their page */
export type DepartedThemes = Record<string, Pick<ListedTheme, 'name' | 'author' | 'repo' | 'modes'>>;

/** Adds the themes that left to those known before, from the lists of several days, oldest first */
export function findDepartedThemes(days: ListedTheme[][], before: DepartedThemes): DepartedThemes {
	const themes = { ...before };
	for (const listed of days) {
		for (const [i, id] of themeIds(listed).entries()) {
			const { name, author, repo, modes } = listed[i];
			themes[id] = { name, author, repo, modes };
		}
	}
	for (const id of themeIds(days.at(-1) ?? [])) delete themes[id];
	return Object.fromEntries(Object.entries(themes).sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function prepareThemePages(
	{ date, total, themes }: ThemesData,
	colors: ThemeColorsFile,
	photographed: PhotographedThemes,
	departed: DepartedThemes
): ThemePageData[] {
	const listed = new Set(themes.map(({ id }) => id));
	const left = Object.entries({ ...departed, ...photographed })
		.filter(([id]) => !listed.has(id))
		.map(
			([id, { name, author, repo, modes }]): Theme => ({ id, name, author, repo, modes, downloads: null, rank: 0 })
		);
	const readOf = ({ name, repo }: Theme) => (colors[name]?.repo === repo ? colors[name] : undefined);
	const points = new Map(
		themes.map((theme) => {
			const read = readOf(theme);
			return [
				theme.id,
				MODES.map((mode) => read?.[mode] && LIKENESS.map(([part]) => point(read[mode]![part])))
			];
		})
	);
	const distance = (a: string, b: string): number => {
		let sum = 0;
		let shared = 0;
		MODES.forEach((_, m) => {
			const [one, other] = [points.get(a)?.[m], points.get(b)?.[m]];
			if (!one || !other) return;
			shared++;
			LIKENESS.forEach(([, weight], i) => {
				sum += weight * Math.hypot(...one[i].map((value, axis) => value - other[i][axis]));
			});
		});
		return shared ? sum / shared : Infinity;
	};
	const account = ({ repo }: Theme) => repo.split('/')[0].toLowerCase();

	return [...themes, ...left].map((theme): ThemePageData => {
		const { [theme.id]: photo } = photographed;
		const { dark, light } = readOf(theme) ?? {};
		const sameColor = themes.filter(({ family }) => family && family === theme.family);
		return {
			theme,
			date,
			total,
			...(!theme.rank && { left: true as const }),
			...(theme.family && {
				rankInFamily: sameColor.indexOf(theme) + 1,
				familyTotal: sameColor.length
			}),
			colors: { ...(dark && { dark }), ...(light && { light }) },
			...(photo && {
				photographed: {
					taken: photo.taken,
					app: photo.app,
					pictures: photo.pictures,
					...(photo.settings && { settings: photo.settings }),
					...(photo.fonts && { fonts: photo.fonts })
				}
			}),
			similar: themes
				.filter((other) => other !== theme)
				.map((other) => ({ other, far: distance(theme.id, other.id) }))
				.filter(({ far }) => far < Infinity)
				.sort((a, b) => a.far - b.far)
				.slice(0, CLOSEST)
				.map(({ other }) => other)
				.sort((a, b) => a.rank - b.rank)
				.slice(0, SIMILAR),
			others: themes.filter((other) => other !== theme && account(other) === account(theme)).slice(0, OTHERS)
		};
	});
}

/** The colors that the page of a theme lists */
export const COLOR_NAMES: Array<[part: Exclude<keyof ReadColors, 'follows'>, name: string]> = [
	['page', 'Page'],
	['side', 'Sidebar'],
	['text', 'Text'],
	['heading', 'Heading'],
	['link', 'Link'],
	['tag', 'Tag'],
	['bold', 'Bold text'],
	['accent', 'Accent']
];

export const picturePath = (id: string, mode: Mode): string => `/theme-pictures/${id}-${mode}.avif`;
/** Of the photographs, in pixels */
export const PICTURE = { width: 1200, height: 780 };

const cell = (text: string): string => text.replace(/\s+/g, ' ').replace(/\|/g, '\\|');

/** Every theme as a table, for agents */
export function themesMarkdown({ date, total, themes }: ThemesData): string {
	return `# Obsidian themes by downloads

All ${total.toLocaleString('en-US')} themes in Obsidian's list, most downloaded first. The totals are Obsidian's, read on ${date.slice(0, 10)}, and count downloads rather than people. "Color" is the one that most of its accent, links, headings, tags, bold text and tinted backgrounds share, or the one it is named after, read from its style sheet with its settings unchanged. It is empty when the theme is mostly gray, follows the accent color set in Obsidian, or has not been read yet.

Install one in Obsidian under Settings, Appearance, Themes, or open \`obsidian://show-theme?name={name}\`.

Each theme has a page with its pictures at \`https://observatory.md/themes/{id}\`, also as Markdown at \`https://observatory.md/themes/{id}.md\`.

| Rank | Theme | Id | Maker | Downloads | Modes | Color | Repository |
| ---: | --- | --- | --- | ---: | --- | --- | --- |
${themes
	.map(
		({ rank, id, name, author, repo, downloads, modes, color, family }) =>
			`| ${rank} | ${cell(name)} | ${id} | ${cell(author)} | ${downloads ?? 'unknown'} | ${modes.join(', ')} | ${color ? `${family} ${color}` : ''} | https://github.com/${repo} |`
	)
	.join('\n')}
`;
}

/** One theme, for agents */
export function themeMarkdown(page: ThemePageData): string {
	const { theme, date, total, left, colors, photographed, similar, others } = page;
	const list = (themes: Theme[]) =>
		themes
			.map(({ id, name, author, downloads }) => {
				const count = downloads === null ? 'no count yet' : `${downloads.toLocaleString('en-US')} downloads`;
				return `- [${name}](https://observatory.md/themes/${id}.md) by ${author}, ${count}`;
			})
			.join('\n');
	const facts = [
		`Maker: ${theme.author}`,
		`Repository: https://github.com/${theme.repo}`,
		left
			? "No longer in Obsidian's list of themes"
			: `Downloads: ${theme.downloads?.toLocaleString('en-US') ?? 'unknown'} (Obsidian's all-time total, read on ${date.slice(0, 10)}), number ${theme.rank} of ${total.toLocaleString('en-US')} themes`,
		`Modes: ${theme.modes.join(', ')}`,
		theme.family && `Main color: ${theme.family} (${theme.color})`,
		...Object.entries(photographed?.fonts ?? {}).map(([place, font]) => `Font it asks for, ${place}: ${font}`),
		photographed?.settings && 'Has settings of its own, which need the Style Settings plugin',
		...(photographed?.pictures ?? []).map(
			(mode) => `Picture in Obsidian ${photographed!.app}, ${mode}: https://observatory.md${picturePath(theme.id, mode)}`
		)
	].filter(Boolean);
	const palettes = MODES.flatMap((mode) => {
		const read = colors[mode];
		return read ? [`- ${mode}: ${COLOR_NAMES.map(([part, name]) => `${name.toLowerCase()} ${read[part]}`).join(', ')}`] : [];
	});
	return [
		`# ${theme.name}, an Obsidian theme`,
		facts.map((fact) => `- ${fact}`).join('\n'),
		...(palettes.length ? [`## Colors\n\n${palettes.join('\n')}`] : []),
		...(left
			? []
			: [
					`## Install\n\nIn Obsidian, open Settings, Appearance, Themes and search for "${theme.name}", or open \`obsidian://show-theme?name=${encodeURIComponent(theme.name)}\`.`
				]),
		...(similar.length ? [`## Themes with similar colors\n\n${list(similar)}`] : []),
		...(others.length ? [`## More themes by ${theme.author}\n\n${list(others)}`] : [])
	].join('\n\n') + '\n';
}
