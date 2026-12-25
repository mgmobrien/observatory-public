import { writable } from 'svelte/store';

/** Where the moon stands on the page, for the button on top of it */
export interface MoonSpot {
	left: number;
	top: number;
	size: number;
	/** Fetches what a turn needs */
	prepare(): Promise<unknown>;
	/** Turns the moon once around, and is done when its far side faces us, halfway */
	turn(): Promise<void>;
}

/** Null while there is no moon in the sky */
export const moonSpot = writable<MoonSpot | null>(null);
/** How far the sky lags behind the page, in pixels */
export const skyLag = writable(0);
