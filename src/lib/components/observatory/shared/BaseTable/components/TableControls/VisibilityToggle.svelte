<script lang="ts">
    import { Button } from '$lib/components/ui/button';
    
    export let visible: boolean;
    export let label: string;
</script>

<Button
    variant={visible ? 'default' : 'outline'}
    size="sm"
    class="w-20"
    on:click
>
    {visible ? 'Hide' : 'Show'}
</Button>
