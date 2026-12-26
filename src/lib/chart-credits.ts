/**
 * Who made a chart that someone outside sent us. Their name stands beside the chart on our page and
 * in every copy of it that people embed. Add a line in the pull request that brings the chart.
 */
import { chartsOn } from './share';

export interface Credit {
	/** Any page with this chart, such as /plugins/dataview for a chart on every plugin's page */
	page: string;
	chart: string;
	/** As the maker wants to be named */
	name: string;
	/** Where the name leads, such as their site or their GitHub account */
	link: string;
}

const CREDITS: Credit[] = [];

export const creditOf = (page: string, chart: string, credits = CREDITS): Credit | undefined =>
	credits.find((credit) => credit.chart === chart && chartsOn(credit.page) === chartsOn(page));
