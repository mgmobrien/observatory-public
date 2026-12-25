<script lang="ts">
	// A maker's name wherever one is printed. It leads to their page when they have one.
	export let name: string;
	/** `maker` in the page data: the maker's GitHub login in lowercase. Missing when they have no page. */
	export let maker: string | undefined = undefined;
</script>

{#if maker}<a class="text-link" href="/makers/{maker}">{name}</a>{:else}{name}{/if}
