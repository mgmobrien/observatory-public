import { updateFile } from './storage.js';

/**
 * How many questions get an answer in a day. At about $0.0017 each, a full month costs about $8,
 * which leaves enough of the $10 monthly limit for the weekly check of saved searches.
 */
const DAILY_ANSWERS = 150;

/** Agents share these, so that a busy one can't use up the answers for people */
const DAILY_FOR_AGENTS = 100;

/** Only numbers, nothing about a question or who asked it */
export interface AnswerCount {
	people: number;
	agents: number;
}

export const ANSWER_COUNTS = 'answers/';

/** Counts one more question for today. False if today's limit is reached. */
export async function countAnswer(isAgent: boolean): Promise<boolean> {
	const today = new Date().toISOString().slice(0, 10);
	let isAllowed = false;
	await updateFile<AnswerCount>(
		`${ANSWER_COUNTS}${today}.json`,
		(before) => {
			const { people = 0, agents = 0 } = before ?? {};
			isAllowed = people + agents < DAILY_ANSWERS && (!isAgent || agents < DAILY_FOR_AGENTS);
			if (!isAllowed) return { people, agents };
			return isAgent ? { people, agents: agents + 1 } : { people: people + 1, agents };
		},
		{ keepDays: 400 }
	);
	return isAllowed;
}
