/**
 * Vaults that people put on GitHub for others to use. docs/shared-vaults.md says how they get here.
 *
 * What someone wrote about a vault is one small file in src/lib/data/shared-vaults/, and what is in
 * the vault itself is collected every night into observatory-derived/shared-vaults.json.
 */

export const USES = {
	start: 'Getting started',
	life: 'Life and tasks',
	research: 'Research',
	study: 'Study',
	work: 'Work',
	games: 'Games and worlds',
	publish: 'Publishing',
	writing: 'Writing and media',
	agents: 'AI agents',
	security: 'Security',
	learn: 'Learning a plugin'
} as const;
export type VaultUse = keyof typeof USES;

/** One hand-written file. Its name is the vault's id. */
export interface VaultEntry {
	/** Owner and name on GitHub */
	repo: string;
	use: VaultUse;
	name: string;
	/** What someone can do with it, in one sentence */
	about: string;
	/** Where the vault is inside the repository, when it holds several */
	path?: string;
	/** What its maker says a plugin is for, by the plugin's id */
	why?: Record<string, string>;
}

/** What was read from the vault itself */
export interface VaultFound {
	repo: string;
	/** The folder of the vault, ending in a slash, or nothing when it is the whole repository */
	path: string;
	plugins: string[];
	folders: string[];
	/** The day of the newest change */
	changed: string;
	/** The day we last read it */
	checked: string;
	stars?: number;
	license?: string;
	/** Since when it can't be read any more */
	missing?: string;
}

export interface VaultsFile {
	vaults: Record<string, VaultFound>;
	/** Vaults that had a page once. Their addresses lead to the list. */
	gone: string[];
}

export interface VaultCard {
	id: string;
	name: string;
	about: string;
	use: VaultUse;
	owner: string;
	plugins: number;
	changed: string;
	stars: number;
}

export interface PluginInVaults {
	id: string;
	name: string;
	/** In how many of the vaults it is turned on */
	count: number;
}

export interface VaultsPageData {
	/** By use, and those with the most plugins first. `runs` holds places in `plugins`. */
	vaults: Array<VaultCard & { runs: number[] }>;
	/** The plugins with a page here, the most common first */
	plugins: PluginInVaults[];
	/** The day the newest vault was read */
	checked: string;
}

export interface VaultPageData {
	vault: VaultCard & { repo: string; path: string; folders: string[]; license?: string; checked: string };
	total: number;
	groups: Array<{ category: { id: string; name: string }; plugins: Array<PluginInVaults & { why?: string }> }>;
	/** Turned on in the vault, but not in Obsidian's directory. Those that were once have a name and a page. */
	unlisted: Array<{ id: string; name?: string; why?: string }>;
	similar: Array<{ vault: VaultCard; common: string[]; count: number }>;
}

/** What a plugin's page shows */
export interface SeenInVaults {
	total: number;
	count: number;
	said: Array<{ vault: VaultCard; why: string }>;
	others: VaultCard[];
}

/** What we know about a plugin that a vault turns on */
export interface KnownPlugin {
	name: string;
	/** Missing when Obsidian doesn't list the plugin any more */
	category?: { id: string; name: string };
	listed: boolean;
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const REPO = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_][\w.-]*$/;
export const PLUGIN_ID = /^[\w.-]{1,80}$/;
const FIELDS = ['repo', 'use', 'name', 'about', 'path', 'why'];
/** Characters that nobody sees, such as those that turn the text after them around */
export const UNSEEN = /[\p{Cc}\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069]/gu;
const LINK = /https?:|www\.|\]\(|<[a-z/]/i;

/** What is wrong with a file someone wrote, in words that say how to fix it */
export function problemsOf(id: string, entry: unknown): string[] {
	if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return ['The file must hold one JSON object'];
	const { repo, use, name, about, path, why } = entry as Record<string, unknown>;
	const problems: string[] = [];
	const text = (field: string, value: unknown, [from, to]: [number, number]) => {
		if (typeof value !== 'string' || value.trim() !== value || value.length < from || value.length > to)
			problems.push(`"${field}" must be ${from} to ${to} characters, without spaces around them`);
		else if (LINK.test(value) || value.search(UNSEEN) >= 0)
			problems.push(`"${field}" must be plain text on one line, without links`);
	};
	if (!ID.test(id) || id === 'my-vault')
		problems.push('Name the file after the vault, in small letters, digits and hyphens, such as garden-notes.json');
	if (typeof repo !== 'string' || !REPO.test(repo))
		problems.push('"repo" must be the owner and name on GitHub, such as "ana/garden-notes"');
	if (typeof use !== 'string' || !Object.hasOwn(USES, use))
		problems.push(`"use" must be one of ${Object.keys(USES).join(', ')}`);
	text('name', name, [2, 60]);
	text('about', about, [20, 180]);
	if (path !== undefined && (typeof path !== 'string' || !/^[^/].*\/$/.test(path) || path.includes('..')))
		problems.push('"path" must be the folder of the vault inside the repository, ending in a slash');
	if (why !== undefined) {
		if (!why || typeof why !== 'object' || Array.isArray(why))
			problems.push('"why" must give a reason for each plugin id, such as {"dataview": "Lists my open projects"}');
		else
			for (const [plugin, reason] of Object.entries(why)) {
				if (!PLUGIN_ID.test(plugin)) problems.push(`"${plugin}" in "why" is not a plugin id`);
				text(`why.${plugin}`, reason, [5, 200]);
			}
	}
	for (const field of Object.keys(entry)) if (!FIELDS.includes(field)) problems.push(`"${field}" is not a known field`);
	return problems;
}

/** Days after which a vault that can't be read any more loses its page. GitHub can have a bad day too. */
const PATIENCE = 7;
export const isGone = ({ missing, checked }: VaultFound) =>
	missing !== undefined && Date.parse(checked) - Date.parse(missing) >= PATIENCE * 86_400_000;

const byStars = (a: VaultCard, b: VaultCard) => b.stars - a.stars || a.name.localeCompare(b.name);

/** How many vaults and reasons a plugin's page shows */
const SEEN = { said: 6, others: 6 };
const SIMILAR = 3;

/** Everything the pages show about the vaults */
export function prepareVaults(
	entries: Record<string, VaultEntry>,
	found: Record<string, VaultFound>,
	known: (plugin: string) => KnownPlugin | undefined,
	/** Plugins we never show, src/lib/blocked-plugins.ts */
	blocked: ReadonlySet<string>
) {
	const uses = Object.keys(USES);
	const vaults = Object.entries(entries)
		.flatMap(([id, entry]) => {
			if (!found[id] || isGone(found[id])) return [];
			const inside = { ...found[id], plugins: found[id].plugins.filter((plugin) => !blocked.has(plugin)) };
			if (!inside.plugins.length) return [];
			const card: VaultCard = {
				id,
				name: entry.name,
				about: entry.about,
				use: entry.use,
				owner: entry.repo.split('/')[0],
				plugins: inside.plugins.length,
				changed: inside.changed,
				stars: inside.stars ?? 0
			};
			return [{ card, entry, inside }];
		})
		.sort(
			(a, b) =>
				uses.indexOf(a.card.use) - uses.indexOf(b.card.use) ||
				b.card.plugins - a.card.plugins ||
				a.card.name.localeCompare(b.card.name)
		);

	const counts = new Map<string, number>();
	for (const { inside } of vaults) for (const id of inside.plugins) counts.set(id, (counts.get(id) ?? 0) + 1);
	const plugins = [...counts]
		.flatMap(([id, count]): PluginInVaults[] => {
			const plugin = known(id);
			return plugin?.listed ? [{ id, name: plugin.name, count }] : [];
		})
		.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
	const placeOf = new Map(plugins.map(({ id }, i) => [id, i]));

	const list: VaultsPageData = {
		vaults: vaults.map(({ card, inside }) => ({
			...card,
			runs: inside.plugins.flatMap((id) => placeOf.get(id) ?? []).sort((a, b) => a - b)
		})),
		plugins,
		checked: vaults.map(({ inside }) => inside.checked).sort().at(-1) ?? ''
	};

	// Two vaults are alike when they share plugins that few others have
	const weight = (id: string) => Math.log(vaults.length / counts.get(id)!) + 0.1;
	const weigh = (ids: string[]) => ids.reduce((sum, id) => sum + weight(id), 0);
	const comparable = vaults.map(({ card, inside }) => {
		const ids = inside.plugins.filter((id) => placeOf.has(id));
		return { card, ids: new Set(ids), size: weigh(ids) };
	});

	const pages = vaults.map(({ card, entry, inside }, at): VaultPageData => {
		const groups = new Map<string, VaultPageData['groups'][number]>();
		const unlisted: VaultPageData['unlisted'] = [];
		for (const id of inside.plugins) {
			const plugin = known(id);
			const why = entry.why?.[id];
			if (!plugin?.listed) {
				unlisted.push({ id, name: plugin?.name, why });
				continue;
			}
			const category = plugin.category ?? { id: '', name: 'Not sorted yet' };
			const group = groups.get(category.id) ?? { category, plugins: [] };
			group.plugins.push({ id, name: plugin.name, count: counts.get(id)!, why });
			groups.set(category.id, group);
		}
		for (const group of groups.values())
			group.plugins.sort((a, b) => +!!b.why - +!!a.why || b.count - a.count || a.name.localeCompare(b.name));
		const own = comparable[at];
		return {
			vault: {
				...card,
				repo: entry.repo,
				path: inside.path,
				folders: inside.folders,
				license: inside.license,
				checked: inside.checked
			},
			total: vaults.length,
			groups: [...groups.values()].sort(
				(a, b) => b.plugins.length - a.plugins.length || a.category.name.localeCompare(b.category.name)
			),
			unlisted,
			similar: comparable
				.flatMap((other) => {
					if (other === own) return [];
					const common = [...own.ids].filter((id) => other.ids.has(id));
					return common.length
						? [{ other, common, likeness: weigh(common) / Math.sqrt(own.size * other.size) }]
						: [];
				})
				.sort((a, b) => b.likeness - a.likeness)
				.slice(0, SIMILAR)
				.map(({ other, common }) => ({
					vault: other.card,
					count: common.length,
					common: common
						.sort((a, b) => counts.get(a)! - counts.get(b)!)
						.slice(0, 2)
						.map((id) => known(id)!.name)
				}))
		};
	});

	const seen = (plugin: string): SeenInVaults | undefined => {
		const running = vaults
			.filter(({ inside }) => inside.plugins.includes(plugin))
			.sort((a, b) => byStars(a.card, b.card));
		if (!running.length) return undefined;
		const said = running.flatMap(({ card, entry }) => {
			const why = entry.why?.[plugin];
			return why ? [{ vault: card, why }] : [];
		});
		return {
			total: vaults.length,
			count: running.length,
			said: said.slice(0, SEEN.said),
			others: running
				.map(({ card }) => card)
				.filter((card) => !said.some(({ vault }) => vault === card))
				.slice(0, SEEN.others)
		};
	};

	return { list, pages, seen };
}

export const vaultPath = (id: string) => `/loadouts/vaults/${id}`;

const LIST = 'https://github.com/mgmobrien/observatory-public';
const EXAMPLE: VaultEntry = {
	repo: 'your-name/your-vault',
	use: 'start',
	name: 'Your vault',
	about: 'What someone can do with it, in one sentence.'
};
/** Opens a new file on GitHub with everything to fill in */
export const ADD_VAULT = `${LIST}/new/main/src/lib/data/shared-vaults?filename=my-vault.json&value=${encodeURIComponent(
	JSON.stringify(EXAMPLE, null, '\t') + '\n'
)}`;
