/** What the site and the browser both need to know about pages saved with us */
export const PAGES_API = '/api/pages';

/**
 * The maker's private link is the page's address with this and the key behind it. Browsers don't
 * send what comes after a "#", so the key only reaches us when the maker changes something.
 */
export const KEY_PREFIX = '#key=';

export interface GalleryPage {
	id: string;
	title: string;
	/** The day it was saved */
	date: string;
}

export interface SavedPage {
	id: string;
	html: string;
	title: string;
	/** In the gallery, where everyone can find it */
	inGallery: boolean;
	/** Someone reported it, so visitors are asked before it opens */
	reported: boolean;
	/** Saved today, so its maker may not have bookmarked it yet */
	isNew: boolean;
}
