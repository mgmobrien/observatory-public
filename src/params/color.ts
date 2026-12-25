import type { ParamMatcher } from '@sveltejs/kit';
import { families } from '$lib/themes';

export const match: ParamMatcher = (param) => families.some(({ id }) => id === param);
