import type { ComponentType } from 'svelte';

export interface StatValue {
	value: number | string;
	label?: string;
	change?: {
		value: number;
		trend: 'up' | 'down' | 'neutral';
		label?: string;
	};
	href?: string;
}

export interface TitleWithLink {
	text: string;
	link?: {
		text: string;
		href: string;
	};
}

export interface BaseStatCard {
	title: string | TitleWithLink;
	icon?: ComponentType;
}

export interface MetricStatCard extends BaseStatCard {
	type: 'metric';
	mainMetric: StatValue;
	supportingMetrics?: StatValue[];
}

export interface ListStatCard extends BaseStatCard {
	type: 'list';
	items: Array<StatValue & { rank?: number }>;
	showRank?: boolean;
}

export interface CustomCard {
	type: 'custom';
	component: ComponentType;
	props: Record<string, any>;
	width?: string;
}

export type StatCard = MetricStatCard | ListStatCard | CustomCard;

export interface BaseStatsProps {
	cards: StatCard[];
	columns?: 2 | 3 | 4;
	columnWidths?: string[];
}
