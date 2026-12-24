export interface Picture {
	kind: 'picture';
	/** At most 800 and 1600 pixels wide */
	small: string;
	large: string;
	/** An MP4 without sound. The picture is then its first view. */
	clip?: string;
	caption: string;
	/** Of the large picture */
	width: number;
	height: number;
	/** The original in the maker's repository */
	source: string;
	license: string;
	licenseFile: string;
}

export interface Video {
	kind: 'video';
	/** The video's id on YouTube */
	youtube: string;
	title: string;
	/** The channel */
	by: string;
	/** When it was published, because old videos show old versions */
	year: number;
	seconds: number;
}

export type MediaItem = Picture | Video;

/** 447 seconds is "7:27" */
export function videoLength(seconds: number): string {
	const hours = Math.floor(seconds / 3600);
	const minutes = Math.floor((seconds % 3600) / 60);
	const rest = String(seconds % 60).padStart(2, '0');
	return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}
