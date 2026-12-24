/** The level below categories. Each subcategory belongs to one category. */
export interface Subcategory {
	id: string;
	name: string;
	description: string;
	category: string;
}

/** A subcategory with the number of plugins that a list shows for it */
export interface CountedSubcategory {
	id: string;
	name: string;
	description: string;
	count: number;
}

/** The address parameter that narrows a list of plugins to one subcategory */
export const SUBCATEGORY_PARAM = 'subcategory';

/** The page of a subcategory */
export const subcategoryLink = ({ id, category }: Pick<Subcategory, 'id' | 'category'>) =>
	`/categories/${category}/${id}`;

/** The table on the page of its category, narrowed to one subcategory */
export const subcategoryTableLink = ({ id, category }: Pick<Subcategory, 'id' | 'category'>) =>
	`/categories/${category}?${SUBCATEGORY_PARAM}=${id}#plugins`;

/**
 * The subcategories of one category that hold any of these plugins, largest first. A plugin
 * counts in each of its subcategories.
 */
export function countSubcategories(
	subcategories: Subcategory[],
	category: string,
	plugins: Array<{ subcategories?: string[] }>
): CountedSubcategory[] {
	const counts = new Map<string, number>();
	for (const id of plugins.flatMap((plugin) => plugin.subcategories ?? [])) {
		counts.set(id, (counts.get(id) ?? 0) + 1);
	}
	return subcategories
		.filter((subcategory) => subcategory.category === category && counts.has(subcategory.id))
		.map(({ id, name, description }) => ({ id, name, description, count: counts.get(id)! }))
		.sort((a, b) => b.count - a.count);
}
