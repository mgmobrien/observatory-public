<script lang="ts">
	// The one way to choose which period a chart covers. Offer only the ranges that the data can
	// fill, and say above the chart which period is on.
	import SegmentedControl from './SegmentedControl.svelte';
	import { RANGE_LABELS, RANGE_SHORT_LABELS, type Range } from './series';

	export let ranges: readonly Range[];
	export let value: Range;
</script>

<SegmentedControl
	label="Period"
	options={ranges.map((range) => ({
		value: range,
		label: RANGE_LABELS[range],
		short: RANGE_SHORT_LABELS[range]
	}))}
	bind:value
/>
