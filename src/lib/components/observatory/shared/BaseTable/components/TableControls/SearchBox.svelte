<script lang="ts">
    import { createEventDispatcher } from 'svelte';
    
    export let value = '';
    
    const dispatch = createEventDispatcher<{
        search: string;
    }>();

    function handleInput(event: Event) {
        const target = event.target as HTMLInputElement;
        dispatch('search', target.value);
    }
</script>

<input
    type="search"
    placeholder="Search plugins..."
    {value}
    on:input={handleInput}
    class="flex-1 rounded-lg border px-4 py-2"
/>
