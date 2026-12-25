import type { SvelteComponent } from 'svelte';
import type { FilterConfig, FilterOptions } from './types/filterConfig';
import type { LoadingStateInfo } from './types/loadingState';

export interface PaginationState {
	currentPage: number;
	totalPages: number;
	totalItems: number;
	itemsPerPage: number;
}

export interface Plugin {
	id: string;
	name: string;
	author: string;
	/** GitHub login in lowercase, when the maker has a page */
	maker?: string;
	description: string;
	downloads?: number;
	week?: number | null;
	weeks?: string;
	dailyDownloads?: number;
	totalDownloads?: number;
	birthdate?: string;
	category?: string;
	categoryName?: string;
	tags?: string[];
	lastUpdated?: number;
}

export interface ColumnRenderHelpers {
	visibleIds: Set<string>;
	onToggleVisibility: (id: string) => void;
	getPluginColor: (plugin: Plugin) => string;
	index: number;
}

export interface ComponentRenderResult {
	component: typeof SvelteComponent;
	props: Record<string, unknown>;
	after?: string;
	href?: string;
	wrapperClass?: string;
	tooltipText?: string;
}

export interface TextRenderResult {
	text: string;
	tooltipText?: string;
	wrapperClass?: string;
}

export type RenderResult = ComponentRenderResult | TextRenderResult | string;

export interface Column {
	key: string;
	label: string;
	sortable?: boolean;
	width?: string;
	/** Classes for the column's cells, for example to leave it out on phones */
	class?: string;
	render: (plugin: Plugin, helpers?: ColumnRenderHelpers) => RenderResult;
}

export interface TableControls {
	search?: boolean;
	toggles?: boolean;
	categoryFilter?: boolean;
	tags?: boolean;
}

export interface TableEvents {
	onSort?: (column: string) => void;
	onFilter?: (filters: FilterConfig) => void;
	onSelect?: (items: string[]) => void;
	onError?: (error: Error) => void;
	onPageChange?: (page: number) => void;
}

export interface TableProps {
	plugins: Plugin[];
	columns: Column[];
	showControls?: TableControls;
	loading?: LoadingStateInfo;
	mode?: 'directory' | 'category';
	filterOptions?: FilterOptions;
	activeFilters?: FilterConfig;
	pagination?: PaginationState;
	events?: TableEvents;
}
