<script lang="ts">
    export let title: string;
    export let description: string | undefined = undefined;
</script>

<div class="px-4 py-6">
    <h1 class="text-2xl font-bold tracking-tight">{title}</h1>
    {#if description}
        <p class="mt-1 text-muted-foreground">{description}</p>
    {/if}
</div>
