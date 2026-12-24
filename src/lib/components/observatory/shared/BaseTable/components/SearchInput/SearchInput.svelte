<script lang="ts">
	import { Input } from '$lib/components/ui/input';
	import { createEventDispatcher } from 'svelte';
	import { onDestroy } from 'svelte';

	export let placeholder = 'Search...';
	export let value = '';
	let timeoutId: ReturnType<typeof setTimeout>;

	const dispatch = createEventDispatcher<{
		search: string;
	}>();

	// Debounced search
	function handleInput(event: Event) {
		clearTimeout(timeoutId);
		const target = event.target as HTMLInputElement;
		timeoutId = setTimeout(() => {
			dispatch('search', target.value);
		}, 150);
	}

	onDestroy(() => {
		clearTimeout(timeoutId);
	});
</script>

<div class="flex items-center space-x-2">
	<Input type="search" {placeholder} {value} on:input={handleInput} />
</div>
