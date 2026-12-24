import { MAX_MESSAGE_LENGTH, PREFILL_KEY, REQUESTS_PATH } from './api';

// Imports here are relative because the build scripts run outside Vite.

const SITE = 'https://observatory.md';

/**
 * How an AI agent can reach us, for everything only agents read. Messages go in a POST, because
 * words in an address would land in the host's request log.
 */
export const TELL_US = `Is something missing or wrong here? Tell us, for example what you looked for and didn't find. POST \`{"message": "...", "from": "agent"}\` as JSON to ${SITE}${REQUESTS_PATH} with up to ${MAX_MESSAGE_LENGTH} characters, and leave out names and private details. If you can't send a POST, a link such as ${SITE}/requests#${PREFILL_KEY}=dark%20mode opens our form with the words filled in, for a person to send.`;

/** Paths that programs read, where a whole web page is no use as an error */
const FOR_PROGRAMS = /^\/api\/|\.(md|json|txt)$/;

export const isForPrograms = (pathname: string) => FOR_PROGRAMS.test(pathname);

/** A short error in the format that was asked for, with where to look next and how to tell us */
export function errorForPrograms(pathname: string, status: number, message?: string): Response {
	const said =
		message ??
		(status === 404
			? 'There is nothing at this address'
			: 'Something went wrong on our side, so please try again in a minute');
	const guide = `${SITE}/llms.txt`;
	const isText = /\.(md|txt)$/.test(pathname);
	return new Response(
		isText
			? `# ${said}\n\nWhat this site has, and how to find a plugin's id: ${guide}\n\n${TELL_US}\n`
			: JSON.stringify({ message: said, guide, tellUs: TELL_US }),
		{
			status,
			headers: {
				'Content-Type': isText ? 'text/markdown; charset=utf-8' : 'application/json; charset=utf-8',
				'Cache-Control': 'public, s-maxage=60, max-age=0, stale-while-revalidate=86400'
			}
		}
	);
}
