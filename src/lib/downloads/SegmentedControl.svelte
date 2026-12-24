<script lang="ts">
	type T = $$Generic<string>;

	export let label: string;
	export let options: Array<{ value: T; label: string; short?: string }>;
	export let value: T;
	/** For a value that the caller works out itself instead of binding it */
	export let change: (value: T) => void = () => {};
</script>

<div role="group" aria-label={label} class="inline-flex max-w-full flex-wrap rounded-lg bg-muted p-1 text-sm">
	{#each options as option (option.value)}
		<button
			type="button"
			class="whitespace-nowrap rounded-md {options.length > 5 ? 'px-2' : 'px-2.5'} py-1.5 transition-colors sm:px-3 {value ===
			option.value
				? 'bg-background font-medium text-foreground shadow-sm'
				: 'text-muted-foreground hover:text-foreground'}"
			aria-pressed={value === option.value}
			on:click={() => {
				value = option.value;
				change(option.value);
			}}
		>
			{#if option.short && option.short !== option.label}
				<span class="sm:hidden" aria-hidden="true">{option.short}</span>
				<span class="sr-only sm:not-sr-only">{option.label}</span>
			{:else}{option.label}{/if}
		</button>
	{/each}
</div>
