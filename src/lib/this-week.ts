/** What changed among Obsidian's plugins in the latest seven days: static/observatory/this-week.json */
export interface ThisWeek {
	/** First and last day of the week, both included */
	start: string;
	end: string;
	/** Plugins seen for the first time, per week, oldest first. The last entry is this week. */
	weeks: Array<{
		end: string;
		/** null when no data was collected that week */
		added: number | null;
	}>;
	/** Plugins in Obsidian's list when the week began that no longer are, or null without a copy of the list from then */
	left: number | null;
	/** The new plugins with the most downloads since the first day they were counted */
	arrivals: WeekPlugin[];
	/**
	 * Plugins whose downloads grew the most from the week before, among the widely downloaded that
	 * were counted on every day of both weeks
	 */
	climbing: Array<WeekPlugin & { previous: number }>;
}

export interface WeekPlugin {
	id: string;
	name: string;
	description: string;
	/** Downloads during the week. For a new plugin, those before its first count are left out. */
	downloads: number;
}
