/** Finds what some plugins' pages lead on to, for generate-page-data.ts */
import { parentPort, workerData } from 'worker_threads';
import {
	prepareNextPlugins,
	type Candidate,
	type NextPlugins,
	type PluginPairs
} from '../../src/lib/next-plugins';

export interface NextPluginsInput {
	subjects: Candidate[];
	listed: Candidate[];
	pairs: PluginPairs;
	dataDate: string;
	places: Map<string, Array<number | null>>;
	/** The thread's share of the subjects, from one index up to another */
	from: number;
	to: number;
}

const { subjects, listed, pairs, dataDate, places, from, to }: NextPluginsInput = workerData;
const found: Map<string, NextPlugins> = prepareNextPlugins(
	subjects,
	listed,
	pairs,
	dataDate,
	places,
	subjects.slice(from, to)
);
parentPort!.postMessage(found);
