import type { ParamMatcher } from '@sveltejs/kit';
import { blockedPlugins } from '$lib/blocked-plugins';

export const match: ParamMatcher = (param) => blockedPlugins.has(param);
