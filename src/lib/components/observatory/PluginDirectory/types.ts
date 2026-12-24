export * from '../shared/BaseTable/types';

export interface CategoryPlugin {
	id: string;
	name: string;
	downloads: number;
	dailyDownloads: number;
	description: string;
	author: string;
	category: string;
	categoryName?: string;
	tags: string[];
	birthdate: string;
	lastUpdated: number;
}

export interface CategoryPluginTableProps {
	plugins: CategoryPlugin[];
	visibleIds: Set<string>;
	onToggleVisibility: (id: string) => void;
	getPluginColor: (index: number) => string;
	showingAll: boolean;
	isLoading: boolean;
	totalCount: number;
	onToggleShowAll: () => void;
}
