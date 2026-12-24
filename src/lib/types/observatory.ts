// src/lib/types/observatory.ts
export interface PluginStats {
	historical_date: string;
	plugin_id: string;
	plugin_name: string;
	author: string;
	description: string;
	plugin_created_date: string;
	last_updated_as_of_historical_date: string;
	category: string;
	tags: string[];
	downloads_on_historical_date: number;
	downloads_cumulative_to_historical_date: number;
	version_current_on_historical_date: string;
	version_created_dates: Record<string, string>;
	downloads_by_version_on_historical_date: Record<string, number>;
	downloads_by_version_cumulative_to_historical_date: Record<string, number>;
	plugin_status: string;
	removal_date?: string;
	removal_reason?: string;
}

export interface EcosystemStats {
	total_downloads: number;
	total_plugins: number;
	active_plugins: number;
	downloads_last_30_days: number;
}

export interface CategoryStats {
	category: string;
	count: number;
}
