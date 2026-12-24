<script lang="ts">
	import { navGroups } from '$lib/navigation';

	const currentYear = new Date().getFullYear();
</script>

<footer class="border-t py-8">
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
	<div class="container flex flex-col items-center justify-between gap-4 md:flex-row">
		<p class="text-sm text-muted-foreground">
			Obsidian Ecosystem Observatory by
			<a
				href="https://system3.md"
				class="text-muted-foreground hover:text-foreground"
				target="_blank"
				rel="noopener noreferrer"
			>
				System 3
			</a>
		</p>
		<div
			class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground"
		>
			<a
				href="https://relay.md"
				class="hover:text-foreground"
				target="_blank"
				rel="noopener noreferrer"
			>
				Relay
			</a>
			<span>·</span>
			<span>© {currentYear} No Instructions LLC</span>
		</div>
	</div>
</footer>
