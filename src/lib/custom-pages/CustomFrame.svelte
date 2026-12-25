<script lang="ts">
	// Shows a page that a visitor's agent wrote. src/lib/custom-pages/frame.ts keeps it apart.
	import { createEventDispatcher, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { mode } from 'mode-watcher';
	import { buildFrame, SANDBOX, serveFrame, type FrameEvent } from './frame';

	export let html: string;
	export let title: string;
	/** Only to look at: the page can't open links, whatever the visitor clicks elsewhere */
	export let preview = false;

	const tell = createEventDispatcher<{ error: string; refused: string; left: void }>();
	let frame: HTMLIFrameElement;
	let left = false;
	// Only ever drawn in the browser. The frame gets its page at once, because one that starts empty
	// sometimes stays empty.
	const source = buildFrame(html, location.origin, document.documentElement.classList.contains('dark'));

	function onEvent(event: FrameEvent) {
		if (event.type === 'error') tell('error', event.message);
		else if (event.type === 'refused') tell('refused', event.address);
		else if (event.type === 'left') {
			left = true;
			tell('left');
		} else if (preview) return;
		else if (!event.own || event.newTab) window.open(event.url, '_blank', 'noopener');
		else goto(event.url);
	}

	onMount(() => {
		const stop = serveFrame(frame, onEvent);
		const unsubscribe = mode.subscribe((now) =>
			frame?.contentWindow?.postMessage({ dark: now === 'dark' }, '*')
		);
		return () => {
			stop();
			unsubscribe();
		};
	});
</script>

{#if !left}
	<iframe bind:this={frame} srcdoc={source} sandbox={SANDBOX} {title} class="block w-full border-0 {$$props.class ?? ''}"></iframe>
{/if}
