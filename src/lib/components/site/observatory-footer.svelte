<script lang="ts">
	import { navGroups } from '$lib/navigation';
</script>

<!-- The sky ends here, and the footer stands on the ground. See "The sky behind the pages" in docs/style-guide.md. -->
<!-- The sky reads from data-ground where its horizon is -->
<footer class="relative mt-32 pb-8 pt-6" data-ground>
	<svg class="horizon" viewBox="0 0 2400 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
		<path class="far" d="M0 100V66C27 66.9 53 68.1 80 68.0C107 67.8 133 66.2 160 64.7C187 63.2 213 60.4 240 59.0C267 57.6 293 56.4 320 56.3C347 56.2 373 57.5 400 58.2C427 58.9 453 60.2 480 60.5C507 60.8 533 60.3 560 60.0C587 59.6 613 58.6 640 58.4C667 58.2 693 58.7 720 58.9C747 59.1 773 60.2 800 59.8C827 59.4 853 58.5 880 56.5C907 54.5 933 50.8 960 47.9C987 45.0 1013 41.2 1040 39.0C1067 36.7 1093 35.4 1120 34.6C1147 33.9 1173 34.4 1200 34.4C1227 34.4 1253 34.5 1280 34.5C1307 34.6 1333 34.0 1360 34.6C1387 35.1 1413 36.0 1440 37.9C1467 39.8 1493 43.2 1520 45.9C1547 48.5 1573 52.1 1600 54.0C1627 55.9 1653 56.9 1680 57.2C1707 57.5 1733 56.3 1760 55.9C1787 55.5 1813 54.7 1840 54.8C1867 54.9 1893 55.8 1920 56.4C1947 56.9 1973 57.9 2000 58.0C2027 58.2 2053 57.5 2080 57.3C2107 57.0 2133 56.0 2160 56.4C2187 56.8 2213 58.0 2240 59.6C2267 61.2 2293 64.3 2320 66.1C2347 67.9 2373 69.9 2400 70.3V100Z" />
		<path class="near" d="M0 100V79C27 78.3 53 77.9 80 77.6C107 77.3 133 77.2 160 76.9C187 76.7 213 76.5 240 76.1C267 75.6 293 74.9 320 74.0C347 73.1 373 71.8 400 70.6C427 69.4 453 67.8 480 66.7C507 65.6 533 64.5 560 63.9C587 63.4 613 63.2 640 63.4C667 63.5 693 64.2 720 64.9C747 65.6 773 66.6 800 67.5C827 68.3 853 69.2 880 69.9C907 70.7 933 71.3 960 72.0C987 72.7 1013 73.4 1040 74.3C1067 75.2 1093 76.3 1120 77.5C1147 78.7 1173 80.2 1200 81.5C1227 82.8 1253 84.3 1280 85.3C1307 86.2 1333 87.1 1360 87.4C1387 87.7 1413 87.6 1440 87.3C1467 87.0 1493 86.2 1520 85.6C1547 85.0 1573 84.2 1600 83.8C1627 83.3 1653 83.0 1680 82.9C1707 82.8 1733 83.0 1760 83.1C1787 83.2 1813 83.5 1840 83.5C1867 83.5 1893 83.5 1920 83.3C1947 83.2 1973 82.8 2000 82.5C2027 82.3 2053 81.9 2080 81.9C2107 81.9 2133 82.1 2160 82.5C2187 82.9 2213 83.6 2240 84.2C2267 84.8 2293 85.7 2320 86.1C2347 86.5 2373 86.8 2400 86.6V100Z" />
	</svg>
	<nav aria-label="All pages" class="container mb-8 grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3">
		{#each navGroups as group}
			<div>
				<p class="text-sm font-semibold">{group.title}</p>
				<ul class="mt-2">
					{#each group.pages as { path, label }}
						<li>
							<a
								href={path}
								class="inline-block py-1 text-sm text-muted-foreground hover:text-foreground hover:underline"
								>{label}</a
							>
						</li>
					{/each}
				</ul>
			</div>
		{/each}
	</nav>
	<p class="container text-sm text-muted-foreground">
		Obsidian Ecosystem Observatory by
		<a href="https://system3.md" class="hover:text-foreground" target="_blank" rel="noopener noreferrer"
			>System 3</a
		>
	</p>
</footer>

<style>
	/* The ground is one plain color, so small gray text is as easy to read on it as anywhere else */
	footer {
		--near: #e3e8e0;
		--far: #e6ebe7;
		--haze: rgb(255 255 255 / 0.5);
		background: var(--near);
	}
	:global(.dark) footer {
		--near: #040505;
		--far: #07090b;
		--haze: rgb(72 104 128 / 0.16);
	}
	/* Above the sky and below everything on the page, so that it never covers anything */
	.horizon,
	footer::before {
		position: absolute;
		bottom: 100%;
		left: 0;
		z-index: -1;
		width: 100%;
		pointer-events: none;
	}
	.horizon {
		height: 100px;
		/* No thin line of sky between the hills and the ground */
		margin-bottom: -1px;
	}
	.far {
		fill: var(--far);
	}
	.near {
		fill: var(--near);
	}
	/* The last light above the hills, without which they would hardly stand out at night */
	footer::before {
		content: '';
		height: 220px;
		background: linear-gradient(transparent, var(--haze));
	}
	@media print, (forced-colors: active), (prefers-contrast: more) {
		footer {
			background: none;
			border-top: 1px solid hsl(var(--border));
		}
		.horizon,
		footer::before {
			display: none;
		}
	}
</style>
