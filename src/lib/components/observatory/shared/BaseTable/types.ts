import type { ComponentType, SvelteComponent } from 'svelte';

export interface FilterConfig {
	search?: string;
	category?: string;
	subcategory?: string;
	tags?: string[];
	startDate?: string;
	endDate?: string;
	/** The column and order that the server sorted by */
	sort?: string;
	direction?: string;
}

export interface LoadingStateInfo {
	state: 'idle' | 'loading' | 'error' | 'success';
	error?: Error | string;
	isLoading: boolean;
}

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
	birthdate?: string | null;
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
	component: ComponentType<SvelteComponent<any>> | null;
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
}

export interface TableEvents {
	onSort?: (column: string) => void;
	onFilter?: (filters: FilterConfig) => void;
	onError?: (error: Error) => void;
	onPageChange?: (page: number) => void;
}
