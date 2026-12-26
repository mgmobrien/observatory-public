// src/routes/plugins/[pluginId]/+page.server.ts
import { isHttpError } from '@sveltejs/kit';
import { getMaintenanceSignal } from '$lib/components/observatory/PluginMaintenance/utils/maintenanceSignal';
import { loadCategoryLeaders, loadDates, loadPlugin, redirectNameOr404 } from '$lib/server/page-data';
import { loadMedia } from '$lib/server/plugin-media';
import { buildSeries, weeklyTotals } from '$lib/downloads/series';
import { prepareOpening } from '$lib/plugin-opening';
import { decodeDownloads, sortVersions } from '$lib/utils/plugin-history';
import { prepareVersionLine } from '$lib/version-line';
import { whoUsesIt } from '$lib/who-uses-it';
import type { CategoryLeaders } from '$lib/next-plugins';
import type { PageServerLoad } from './$types';

export const load = (async ({ params, fetch, url }) => {
	const { pluginId } = params;
	const [plugin, dates, leaders] = await Promise.all([
		loadPlugin(fetch, pluginId).catch((err) => {
			if (isHttpError(err, 404)) return redirectNameOr404(fetch, pluginId, '', url.search);
			throw err;
		}),
		loadDates(),
		loadCategoryLeaders(fetch)
	]);
	const {
		metadata,
		categoryName,
		alsoIn,
		subcategories,
		dailyDownloads,
		categoryWeek,
		totalRank,
		sameAge,
		history,
		maintenance,
		releases,
		maker,
		departure,
		writeUp,
		next,
		awards,
		said,
		besideRelay,
		vaults,
		turnedOn
	} = plugin;
	if (!history) return redirectNameOr404(fetch, pluginId, '', url.search);

	const categoryLeaders = leaders[metadata.category] as CategoryLeaders | undefined;
	const now = new Date();
	const dataDate = dates[dates.length - 1];
	const downloads = decodeDownloads(dates, history);
	const series = buildSeries(downloads);
	// The newest count leaves some listed plugins out, and their total is then 0
	const totalDownloads = metadata.totalDownloads || (series?.total ?? 0);
	const versions = sortVersions(history.versions);

	const { voices, ...written } = writeUp ?? {};

	return {
		// Everything the chart draws, worked out here so the page doesn't carry the full history
		chart: series && { series, totals: weeklyTotals(downloads), dataDate },
		versions,
		versionLine: series && prepareVersionLine(downloads, versions, releases),
		releases: releases && {
			repo: releases.repo,
			page: releases.page,
			missing: releases.missing,
			headline: releases.headline
		},
		opening: prepareOpening({
			metadata: { ...metadata, totalDownloads },
			categoryName,
			categoryWeek,
			totalRank,
			sameAge,
			departed: departure !== undefined,
			maintenance,
			series,
			versions,
			now
		}),
		writeUp: writeUp && (written as Omit<typeof writeUp, 'voices'>),
		who: whoUsesIt({ id: pluginId, name: metadata.name }, voices, dataDate, said),
		besideRelay,
		vaults,
		turnedOn,
		media: loadMedia(pluginId),
		metadata: {
			...metadata,
			description: writeUp?.description ?? metadata.description,
			totalDownloads,
			id: pluginId,
			categoryName,
			alsoIn,
			subcategories,
			dailyDownloads,
			maker
		},
		next,
		awards,
		dataDate,
		// The totals of the other ranges come from compared.json when someone asks for them
		leaders: categoryLeaders && { plugins: categoryLeaders.plugins, totals: categoryLeaders.totals },
		categoryName,
		departure,
		// Optional: a plugin GitHub has not been checked for yet has no maintenance card
		maintenance: maintenance && {
			...maintenance,
			signal: getMaintenanceSignal(maintenance, now),
			asOf: now.toISOString()
		}
	};
}) satisfies PageServerLoad;
