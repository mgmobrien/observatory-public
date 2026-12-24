import { respondWithPicture } from '$lib/cards/render';
import type { RequestHandler } from './$types';

/** The one picture that every page once had. Old previews still ask for it. */
export const GET: RequestHandler = ({ fetch }) => respondWithPicture(fetch, '/');
