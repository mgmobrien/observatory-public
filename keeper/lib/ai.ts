import Anthropic from '@anthropic-ai/sdk';
import { getVercelOidcToken } from '@vercel/oidc';

/**
 * Asks a small AI model through Vercel's AI Gateway. The gateway has a monthly spending limit for
 * this project, and refuses requests once it is reached. It signs in with the deployment's own
 * identity, so there is no key to store. Providers that keep requests are never used.
 */
const MODEL = 'anthropic/claude-haiku-5.5';

interface ModelOptions {
	system: string;
	input: unknown;
	schema: Record<string, unknown>;
	maxTokens: number;
	timeoutMs: number;
	/** Turn this off where a second try would keep someone waiting too long */
	retry?: boolean;
	/** Turn this off for simple tasks where someone is waiting */
	think?: boolean;
}

async function prepare(options: ModelOptions) {
	const client = new Anthropic({
		apiKey: process.env.AI_GATEWAY_API_KEY || (await getVercelOidcToken()),
		baseURL: process.env.AI_GATEWAY_URL || 'https://ai-gateway.vercel.sh',
		timeout: options.timeoutMs,
		maxRetries: options.retry === false ? 0 : 1
	});
	const request = {
		model: MODEL,
		max_tokens: options.maxTokens,
		system: options.system,
		messages: [{ role: 'user' as const, content: JSON.stringify(options.input) }],
		output_config: {
			effort: 'low' as const,
			format: { type: 'json_schema' as const, schema: options.schema }
		},
		...(options.think === false ? { thinking: { type: 'disabled' as const } } : {}),
		...{ providerOptions: { gateway: { zeroDataRetention: true } } }
	};
	return { client, request };
}

/** A refusal or an answer that was cut off is not an answer */
function checkEnd(reason: string | null) {
	if (reason !== 'end_turn') throw new Error(`Stopped: ${reason}`);
}

export async function askModel<T>(options: ModelOptions): Promise<T> {
	const { client, request } = await prepare(options);
	const response = await client.messages.create(request);
	checkEnd(response.stop_reason);
	const text = response.content.map((block) => (block.type === 'text' ? block.text : '')).join('');
	return JSON.parse(text);
}

/** Like `askModel`, but gives all the JSON written so far each time there is more of it */
export async function* streamModel(options: ModelOptions): AsyncGenerator<string> {
	const { client, request } = await prepare(options);
	const stream = await client.messages.create(
		{ ...request, stream: true },
		{ signal: AbortSignal.timeout(options.timeoutMs) }
	);
	let json = '';
	let end: string | null = null;
	for await (const event of stream) {
		if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
			json += event.delta.text;
			yield json;
		} else if (event.type === 'message_delta') end = event.delta.stop_reason;
	}
	checkEnd(end);
}
