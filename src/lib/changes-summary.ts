/** What a maker has been working on, written from the release notes. */
export interface ChangesSummary {
	/** The newest version the summary covers */
	through: string;
	/** Day it was written */
	written: string;
	/** What it was written from. "code" when the notes said too little. */
	basis: 'notes' | 'code';
	/** One sentence on what the recent versions have been about */
	headline: string;
	/** What the newest versions point to, when several point the same way */
	workingOn?: string;
	/** What the work has been about, most important first */
	themes: Array<{
		title: string;
		text: string;
		/** The versions it is based on, as tagged on GitHub */
		versions: string[];
	}>;
}
