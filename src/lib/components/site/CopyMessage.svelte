<script lang="ts">
	/** Something to give to an AI agent */
	export let message: string;
	export let main = false;

	let copied = '';

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(message);
			copied = message;
		} catch {
			// The message can still be selected and copied by hand
		}
	};
</script>

<p class="mt-2 select-all break-words rounded-lg bg-muted p-3 text-sm">{message}</p>
<button type="button" class="link-button mt-2" class:link-button-main={main} on:click={copy}
	>{copied === message ? 'Copied' : 'Copy the message'}</button
>
