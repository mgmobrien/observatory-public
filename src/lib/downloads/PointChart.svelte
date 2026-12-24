<script lang="ts">
	// A small chart that answers the pointer, touch and the keyboard. The marks go in the slot, which
	// gets the index of the value being read and the id of the line pointed at.
	import { onDestroy } from 'svelte';
	import {
		lineAt,
		placeTip,
		pointing,
		speak,
		tip,
		type LineHeight,
		type Place,
		type TipPlace,
		type TipText
	} from './pointing';

	/** Where each value stands along the width, from 0 to 1: see `columns` and `points` */
	export let at: number[];
	/** `pointed` is the id of the line pointed at, in a chart with `lines` */
	export let describe: (index: number, pointed: string | null) => TipText;
	/** For a chart with several lines: how high each stands at a value */
	export let lines: ((index: number) => LineHeight[]) | undefined = undefined;
	/** For screen readers: what the chart shows */
	export let label: string;
	/** Where a click on a value leads. Without it the chart only shows values. */
	export let href: ((index: number) => string) | undefined = undefined;
	export let rel: string | undefined = undefined;
	/**
	 * Set for charts that repeat in a long list, where a stop at each would make the keyboard slow.
	 * The name beside such a chart must lead to a page with the same numbers.
	 */
	export let listed = false;
	export let place: TipPlace = 'above';

	let node: HTMLElement;
	let index: number | null = null;
	let pointed: string | null = null;
	$: if (index !== null && index >= at.length) index = null;

	function read(next: number | null, byKey: boolean) {
		index = next;
		if (next === null) {
			pointed = null;
			return tip.set(null);
		}
		const text = describe(next, pointed);
		placeTip(node, at[next], text, place);
		if (byKey) speak(text);
	}

	function follow(spot: Place) {
		if (!lines) return;
		const before = pointed;
		pointed = lineAt(spot, at, lines);
		// Another line at the same value
		if (pointed !== before && index !== null) placeTip(node, at[index], describe(index, pointed), place);
	}

	/** Later, because the browser still has to read the address, which depends on the index */
	const followed = () => setTimeout(() => read(null, false));

	onDestroy(() => index !== null && tip.set(null));
</script>

<svelte:element
	this={href ? 'a' : 'div'}
	bind:this={node}
	href={href?.(index ?? at.length - 1)}
	rel={href ? rel : undefined}
	data-mark={href ? '' : undefined}
	role={href || listed ? undefined : 'img'}
	aria-label={listed ? undefined : label}
	aria-hidden={listed || undefined}
	tabindex={listed ? -1 : 0}
	{...$$restProps}
	class="relative block touch-pan-y rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 {$$restProps.class ??
		''}"
	use:pointing={{ at, index, read, follow, choose: href && followed }}
>
	<slot {index} {pointed} />
</svelte:element>
