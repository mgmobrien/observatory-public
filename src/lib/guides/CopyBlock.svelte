<script lang="ts">
	/** Text to paste, shown exactly as it should be pasted. */
	export let text: string;
	/** What it is, for people who can't see which block the button belongs to. */
	export let name: string;
	/** For ordinary sentences: wrap them, where code keeps its lines. */
	export let wrap = false;

	let state: 'ready' | 'copied' | 'failed' = 'ready';

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			state = 'copied';
		} catch {
			state = 'failed';
		}
		setTimeout(() => (state = 'ready'), 2500);
	}
</script>

<div class="block">
	<button type="button" on:click={copy} aria-label="Copy {name}">
		<span aria-live="polite"
			>{state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy it' : 'Copy'}</span
		>
	</button>
	<!-- svelte-ignore a11y-no-noninteractive-tabindex -->
	<pre class:wrap tabindex="0" aria-label={name}>{text}</pre>
</div>

<style lang="postcss">
	.block {
		position: relative;
	}
	button {
		position: absolute;
		top: 10px;
		right: 14px;
		min-height: 36px;
		padding: 4px 14px;
		border: 1px solid hsl(var(--border));
		border-radius: 6px;
		background: hsl(var(--card));
		font-size: 14px;
		font-weight: 500;
	}
	button:hover {
		border-color: hsl(var(--foreground));
	}
	/* Named with its block, because the guide's own rule for code would win otherwise */
	.block pre.wrap {
		padding-top: 56px;
		white-space: pre-wrap;
	}
	/* On a phone the button would cover the end of the first line */
	@media (max-width: 560px) {
		.block pre {
			padding-top: 56px;
		}
	}
	@media (max-width: 860px) {
		pre {
			max-height: 270px;
			overflow: auto;
			/* A shadow at the bottom while there is more to scroll to */
			background:
				linear-gradient(hsl(var(--muted)), hsl(var(--muted))) bottom / 100% 24px no-repeat local,
				linear-gradient(transparent, hsl(var(--foreground) / 0.18)) bottom / 100% 12px no-repeat scroll,
				hsl(var(--muted));
		}
	}
</style>
