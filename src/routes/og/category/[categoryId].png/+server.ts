import { respondWithPicture } from '$lib/cards/render';
import type { RequestHandler } from './$types';

/** The address of this picture before every page had one. Links to it are still out there. */
export const GET: RequestHandler = ({ params, fetch }) => respondWithPicture(fetch, `/categories/${params.categoryId}`);
