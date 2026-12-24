/**
 * Pictures, short clips and videos of plugins in use.
 *
 * plugin-media.json is edited by hand, and docs/plugin-media.md has the rules for what may go in.
 * The files are in static/plugin-media, made by scripts/plugin-media/prepare_media.py.
 */
import file from '$lib/data/plugin-media.json';
import type { MediaItem } from '$lib/plugin-media';

interface Entry {
	repo?: string;
	commit?: string;
	license?: string;
	pictures?: Array<{
		file: string;
		caption: string;
		width: number;
		height: number;
		clip?: boolean;
		/** Seconds into a clip where its still picture is taken */
		stillAt?: number;
	}>;
	video?: { youtube: string; title: string; by: string; year: number; seconds: number };
}

const media = file as Record<string, Entry>;

/** Pictures first, because they show something before anyone presses play */
export function loadMedia(id: string): MediaItem[] {
	if (!Object.hasOwn(media, id)) return [];
	const { repo, commit, license, pictures = [], video } = media[id];
	const folder = `/plugin-media/${id}`;
	const items: MediaItem[] = pictures.map(({ file, caption, width, height, clip }, i) => ({
		kind: 'picture',
		small: `${folder}/${i + 1}-800.webp`,
		large: `${folder}/${i + 1}-1600.webp`,
		clip: clip ? `${folder}/${i + 1}.mp4` : undefined,
		caption,
		width,
		height,
		source: `https://github.com/${repo}/blob/${commit}/${encodeURI(file)}`,
		license: license ?? '',
		licenseFile: `${folder}/LICENSE.txt`
	}));
	if (video) items.push({ kind: 'video', ...video });
	return items;
}
