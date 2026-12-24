<!-- src/lib/components/observatory/shared/BaseTable/components/TableCell/AuthorCell.svelte -->
<script lang="ts">
	import type { Plugin } from '../../types';
	export let plugin: Plugin;
</script>

<div class="text-sm text-muted-foreground/80">
	{plugin.author || 'Unknown'}
</div>
