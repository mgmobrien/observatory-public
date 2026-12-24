import type { StatCard } from '../../shared/BaseStats/types';
import { createMetricCard, createListCard } from '../../shared/BaseStats/utils/statPrep';
import type { CategoryPlugin } from '../../CategoryPluginsTable/types';
import { formatCount } from '../../../../downloads/axis';
import { toDay } from '../../../../downloads/series';

const NEW_DAYS = 30;

interface CategoryData {
	name: string;
	/** In the last seven days */
	weekDownloads: number;
	totalDownloads: number;
	totalPlugins: number;
}

export function prepareCategoryStats(
	category: CategoryData,
	plugins: CategoryPlugin[],
	/** Most downloaded in the last seven days */
	leaders: Array<{ id: string; name: string; week: number }>,
	dataDate: string
): StatCard[] {
	const newCount = plugins.filter(
		({ birthdate }) => birthdate && toDay(birthdate) > toDay(dataDate) - NEW_DAYS
	).length;

	return [
		createMetricCard(
			category.name,
			{
				value: `${formatCount(category.totalPlugins)} plugins`,
				change: {
					value: newCount,
					trend: 'neutral',
					label: `joined in the last ${NEW_DAYS} days`
				}
			},
			[
				{
					value: category.weekDownloads,
					label: 'downloads in the last 7 days'
				},
				{
					value: category.totalDownloads,
					label: 'total downloads'
				}
			]
		),
		createListCard(
			'Most downloaded in the last 7 days',
			leaders.map(({ id, name, week }) => ({ value: week, label: name, href: `/plugins/${id}` })),
			true
		)
	];
}
