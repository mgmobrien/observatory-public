export const REQUESTS_PATH = '/api/requests';
export const MAX_MESSAGE_LENGTH = 500;

/**
 * Starts a link to /requests with the form filled in: /requests#want=dark%20mode. The words come
 * after a #, so they stay in the browser until the person presses Send.
 */
export const PREFILL_KEY = 'want';

/** What POST /api/requests takes */
export interface RequestMessage {
	message: string;
	from: 'person' | 'agent';
}
