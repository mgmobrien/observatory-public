import type { StatCard, StatValue } from '../types';

export function createMetricCard(
    title: string,
    mainMetric: StatValue,
    supportingMetrics?: StatValue[],
    icon?: any
): StatCard {
    return {
        type: 'metric',
        title,
        mainMetric,
        supportingMetrics,
        icon
    };
}

export function createListCard(
    title: string,
    items: StatValue[],
    showRank = true,
    icon?: any
): StatCard {
    return {
        type: 'list',
        title,
        items,
        showRank,
        icon
    };
}
