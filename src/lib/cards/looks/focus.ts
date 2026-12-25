import { PANE, calmFrame } from './calm';
import { LIGHT } from './light';
import type { Look } from './look';

export const focus: Look = {
	id: 'focus',
	name: 'One color',
	about: 'What matters in color, and the rest in gray',
	themes: {
		light: { ...LIGHT, all: { ...LIGHT.all, '#6b7080': '#b4b7c0' } },
		dark: PANE
	},
	style: { glow: false, calm: true, focus: true, round: 0.5 },
	frame: calmFrame
};
