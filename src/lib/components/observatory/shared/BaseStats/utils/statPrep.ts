import type { StatCard, StatValue } from '../types';

export function prepareGrowthRate(current: number, previous: number): number {
    if (!previous) return 0;
    const rate = ((current - previous) / previous) * 100;
    return Math.min(Math.max(rate, -100), 1000); // Clamp between -100% and 1000%
}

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
