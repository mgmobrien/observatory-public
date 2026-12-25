/** Every look that people can pick for a chart on their own page */
import { focus } from './focus';
import { site } from './site';
import type { Look, Theme } from './look';

export const LOOKS: Look[] = [site, focus];
export const lookOf = (id: string | undefined): Look => LOOKS.find((look) => look.id === id) ?? LOOKS[0];
/** The theme asked for, if the look has it, and otherwise the one it has */
export const themeOf = (look: Look, asked: Theme): Theme =>
	look.themes[asked] ? asked : look.themes.dark ? 'dark' : 'light';
