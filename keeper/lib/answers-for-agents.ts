import type { Answer } from '../../src/lib/answers/api';
import { MAX_MESSAGE_LENGTH } from './requests.js';

const SITE = 'https://observatory.md';

const TELL_US = `Is something missing or wrong here? Tell us, for example what you looked for and didn't find. POST \`{"message": "...", "from": "agent"}\` as JSON to ${SITE}/api/requests with up to ${MAX_MESSAGE_LENGTH} characters, and leave out names and private details. If you can't send a POST, a link such as ${SITE}/requests#want=dark%20mode opens our form with the words filled in, for a person to send.`;

/** The text with its links in Markdown */
function toMarkdown({ text, textLinks }: Answer) {
	let markdown = '';
	let from = 0;
	for (const { start, end, href } of textLinks) {
		markdown += `${text.slice(from, start)}[${text.slice(start, end)}](${SITE}${href})`;
		from = end;
	}
	return markdown + text.slice(from);
}

/** The whole answer at once, with links that work anywhere and the day our data goes up to */
export function forAgents(answer: Answer, dataDate: string) {
	const { links, hasRelay, isUrgent } = answer;
	return {
		answer: toMarkdown(answer),
		pages: links.map(({ href, name, why }) => ({
			name,
			why,
			url: SITE + href,
			// Only plugins have one
			markdown: href.startsWith('/plugins/') ? `${SITE}${href}.md` : undefined
		})),
		dataDate,
		note: hasRelay ? 'Relay is made by System 3, which also makes Observatory.' : undefined,
		tellUs: isUrgent ? undefined : TELL_US
	};
}
