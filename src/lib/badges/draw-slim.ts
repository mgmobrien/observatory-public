/** The small badge, for the row of badges at the top of a README. The background shows through. */
import { readable, shorten } from '$lib/cards/draw';
import { outline } from '$lib/cards/outline';
import { AWARD_LEAD } from '$lib/awards';
import { MARK, type Badge, type BadgeTheme } from './badge';
import { line, wide, type Run } from './words';

/** Room for a second line, and still a neighbor to the usual badges of 20 pixels */
const HEIGHT = 30;
/** Room for the logo, where other badges have their label */
const CELL = 28;
const PAD = 7;
const STAMP = 9.5;
const LEAD_SIZE = 10;
const JOB_SIZE = 13;
const MOST_FOR_NAME = 150;

const THEMES = {
	dark: {
		edge: '#6e7681',
		soft: '#d1d7e0',
		ink: '#ffffff',
		rule: '#6e7681'
	},
	light: {
		edge: '#8c959f',
		soft: '#3d444d',
		ink: '#000000',
		rule: '#c0c6cd'
	}
};

export function drawSlim({ month, award }: Badge, theme: BadgeTheme, color?: string): string {
	const own = color && `#${color}`;
	const c = own ? { edge: own, soft: own, ink: own, rule: own } : THEMES[theme];
	const job = readable(award.job);
	const [monthName, year] = month.split(' ');
	const site: Run[] = [['Observatory', true, c.ink]];
	const date: Run[] = [[`${monthName.slice(0, 3)} ${year}`, false, c.soft]];
	const stampWidth = Math.max(wide(STAMP, site), wide(STAMP, date));
	const x = CELL + PAD;

	const holder = shorten(readable(award.places[0].name), MOST_FOR_NAME, LEAD_SIZE, 'Bold');
	const lead: Run[] = [
		[holder, true, c.ink],
		[`, ${AWARD_LEAD[0].toLowerCase()}${AWARD_LEAD.slice(1)}`, false, c.soft]
	];
	const main: Run[] = [[job, true, c.ink]];
	const words = {
		width: Math.max(wide(LEAD_SIZE, lead), wide(JOB_SIZE, main)),
		svg: line(x, 11.8, LEAD_SIZE, lead) + line(x, 24.4, JOB_SIZE, main)
	};

	const rule = Math.round(x + words.width + PAD) + 0.5;
	const stamp = rule + 0.5 + PAD;
	const width = Math.ceil(stamp + stampWidth + PAD);

	return outline(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${HEIGHT}" viewBox="0 0 ${width} ${HEIGHT}">
<rect x="0.5" y="0.5" width="${width - 1}" height="${HEIGHT - 1}" rx="4.5" fill="none" stroke="${c.edge}"/>
<g transform="translate(6 3.8) scale(.93)" fill="none" stroke="${c.ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${MARK}</g>
${words.svg}
<path d="M${rule} 7V23" fill="none" stroke="${c.rule}"/>
${line(stamp, 12.9, STAMP, site)}
${line(stamp, 23.6, STAMP, date)}
</svg>`);
}
