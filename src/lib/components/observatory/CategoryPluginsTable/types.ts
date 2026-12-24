export * from '../shared/BaseTable/types';

export interface CategoryPlugin {
	id: string;
	name: string;
	/** Downloads in the last seven days, or null when none were counted */
	week: number | null;
	description: string;
	author: string;
	totalDownloads: number;
	category: string;
	/** Those that belong to this category */
	subcategories: string[];
	tags: string[];
	birthdate: string | null;
}
