import { PANE, calmFrame } from './calm';
import { LIGHT } from './light';
import type { Look } from './look';

/** The usual look */
export const site: Look = {
	id: 'site',
	name: 'Like our site',
	about: 'The chart as it stands on our own pages',
	themes: { light: LIGHT, dark: PANE },
	style: { glow: false, calm: true, round: 0.5 },
	frame: calmFrame
};
