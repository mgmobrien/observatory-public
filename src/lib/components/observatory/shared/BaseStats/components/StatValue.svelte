<script lang="ts">
	import { cn } from '$lib/utils';

	export let value: number | string;
	export let large = false;
	export let isDownloads = false; // New prop to control formatting

	function formatValue(val: number | string): string {
		if (val === undefined || val === null) return '-';
		if (typeof val === 'string') return val;

		// Only apply K/M formatting for download numbers
		if (isDownloads) {
			if (val >= 1_000_000) {
				return (val / 1_000_000).toFixed(1) + 'M';
			}
			if (val >= 1_000) {
				return (val / 1_000).toFixed(0) + 'K';
			}
		}

		return val.toLocaleString();
	}
</script>

<span class={cn('font-medium', large ? 'text-2xl' : 'text-sm', $$props.class)}>
	{formatValue(value)}
</span>
