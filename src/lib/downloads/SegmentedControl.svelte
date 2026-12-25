<script lang="ts">
	type T = $$Generic<string>;

	export let label: string;
	export let options: Array<{ value: T; label: string; short?: string }>;
	export let value: T;
	/** For a value that the caller works out itself instead of binding it */
	export let change: (value: T) => void = () => {};
</script>

<div role="group" aria-label={label} class="inline-flex max-w-full flex-wrap {options.length > 5 ? 'gap-x-3.5' : 'gap-x-4'} text-sm sm:gap-x-5">
	{#each options as option (option.value)}
		<button
			type="button"
			class="relative whitespace-nowrap border-b-2 py-1.5 outline-none transition-colors before:absolute before:-inset-x-2 before:inset-y-0 focus-visible:ring-2 focus-visible:ring-ring {value ===
			option.value
				? 'border-emerald-600 font-medium text-foreground dark:border-emerald-500'
				: 'border-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground'}"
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
