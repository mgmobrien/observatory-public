/** Sends JSON back. Errors look like the site's own, with a "message". */
export const json = (body: unknown, init?: ResponseInit) => Response.json(body, init);

export const refuse = (status: number, message: string) => json({ message }, { status });

/** Browsers only let another site send JSON here if this site agrees, which it never does */
export const isJson = (request: Request) =>
	!!request.headers.get('content-type')?.startsWith('application/json');

/** Vercel sets this header itself, also when the site passes a visitor's request on */
export const addressOf = (request: Request) =>
	request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';

/** Only Vercel's schedule knows the secret */
export function isFromSchedule(request: Request) {
	const secret = process.env.CRON_SECRET;
	return !!secret && request.headers.get('authorization') === `Bearer ${secret}`;
}

/** The id in /api/pages/<id> and what is below it. Whoever uses it checks what it looks like. */
export const pageIdOf = (request: Request) => new URL(request.url).pathname.split('/')[3] ?? '';
