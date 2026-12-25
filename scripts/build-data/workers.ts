import os from 'os';
import { Worker } from 'worker_threads';

/** Threads worth starting: one per core, but not so many that a large machine only loads files */
export const THREADS = Math.min(4, os.availableParallelism());

/** Splits a list into `count` runs of neighbours, or fewer when it is short */
export function split<T>(list: T[], count = THREADS): T[][] {
	const size = Math.ceil(list.length / count);
	return Array.from({ length: Math.ceil(list.length / size) || 0 }, (_, i) =>
		list.slice(i * size, (i + 1) * size)
	);
}

/** A thread doesn't take over tsx, which reads TypeScript, so it starts its own */
const START = `
	const { workerData } = require('worker_threads');
	const { register } = require('tsx/esm/api');
	register();
	import(workerData.script);
`;

/** Runs a script of this folder in a thread of its own, and resolves to the one message it posts */
export function inWorker<Input extends object, Output>(script: string, workerData: Input): Promise<Output> {
	return new Promise((resolve, reject) => {
		const worker = new Worker(START, {
			eval: true,
			workerData: { ...workerData, script: new URL(script, import.meta.url).href }
		});
		worker.once('message', resolve);
		worker.once('error', reject);
		// Does nothing when the message came first
		worker.once('exit', (code) => reject(new Error(`${script} stopped with ${code} and no result`)));
	});
}
