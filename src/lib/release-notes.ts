/** Obsidian requires a release's tag on GitHub to be the version itself */
export const releaseNotes = (repo: string, version: string) =>
	`https://github.com/${repo}/releases/tag/${encodeURIComponent(version)}`;
