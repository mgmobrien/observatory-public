import type { RequestMessage } from '../requests/api';
import type { AnswerUse } from '../search/api';

export const INBOX_PATH = '/api/inbox';

/** What GET /api/inbox answers, newest day first */
export interface Inbox {
	searches: Array<{ query: string; date: string; found: boolean; answer?: AnswerUse }>;
	messages: Array<RequestMessage & { date: string }>;
}
