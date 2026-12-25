<script lang="ts">
	// A small Obsidian window drawn in a theme's own colors. Not a screenshot: the shapes are ours.
	import type { Look } from '$lib/themes';

	export let look: Look;
	export let name: string;
</script>

<div
	class="flex h-full min-w-0 overflow-hidden text-left"
	style="background:{look.page};color:{look.text}"
	aria-hidden="true"
>
	<div class="flex w-[30%] shrink-0 flex-col gap-2 p-2.5 pt-3" style="background:{look.side}">
		{#each [75, 55, 88, 62] as width}
			<span class="h-1 rounded-full opacity-70" style="width:{width}%;background:{look.sideText}"></span>
		{/each}
	</div>
	<div class="min-w-0 flex-1 p-2.5">
		<div class="truncate text-sm font-bold leading-5" style="color:{look.heading}">{name}</div>
		<div class="mt-1 text-[11px] leading-4">
			Sample text with <span class="underline" style="color:{look.link}">a link</span> and
			<span style="color:{look.tag}">#tags</span>
		</div>
	</div>
</div>
