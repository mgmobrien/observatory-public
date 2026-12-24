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

export interface BaseStatCard {
    title: string;
    icon?: any;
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

export type StatCard = MetricStatCard | ListStatCard;

export interface BaseStatsProps {
    cards: StatCard[];
    columns?: 2 | 3 | 4;
}
