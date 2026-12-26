<script lang="ts">
	import { videoLength, type MediaItem } from '$lib/plugin-media';
	import PlayMark from './PlayMark.svelte';

	export let name: string;
	export let items: MediaItem[];

	let selected = 0;
	/** Nothing is requested from YouTube, and no clip is downloaded, until someone presses play */
	let playing = false;

	$: item = items[selected];

	// The first item sets the shape, so choosing another one doesn't move the page
	const first = items[0];
	const shape =
		first.kind === 'video' ? 16 / 9 : Math.min(2, Math.max(1.5, first.width / first.height));

	function show(index: number) {
		playing = items[index].kind === 'video' || (index === selected && !playing);
		selected = index;
	}

	const labelOf = (item: MediaItem) =>
		item.kind === 'video'
			? `Play the video “${item.title}”`
			: `Show ${item.clip ? 'the clip' : 'the picture'}: ${item.caption}`;
</script>

<section aria-labelledby="in-use" data-testid="plugin-media">
	<h2 id="in-use" class="text-2xl font-semibold tracking-tight">See {name} in use</h2>
	<div
		class="mt-4 grid gap-3 {items.length > 1
			? 'lg:grid-cols-[minmax(0,1fr)_14rem]'
			: 'max-w-4xl'}"
	>
		<figure class="min-w-0">
			<div
				class="relative rounded-xl border bg-card overflow-hidden"
				style="aspect-ratio: {shape.toFixed(3)}"
			>
				{#if item.kind === 'video'}
					{#if playing}
						<iframe
							class="absolute inset-0 h-full w-full"
							src="https://www.youtube-nocookie.com/embed/{item.youtube}?autoplay=1&rel=0"
							title={item.title}
							allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
							allowfullscreen
							referrerpolicy="strict-origin-when-cross-origin"
						></iframe>
					{:else}
						<button
							type="button"
							class="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-900 p-6 text-center text-white"
							aria-label={labelOf(item)}
							on:click={() => show(selected)}
						>
							<PlayMark class="h-16 w-16" />
							<span class="max-w-md text-balance text-lg font-semibold">{item.title}</span>
							<span class="text-sm text-zinc-300">{videoLength(item.seconds)}</span>
						</button>
					{/if}
				{:else if item.clip && playing}
					<!-- svelte-ignore a11y-media-has-caption The clips have no sound -->
					<video
						class="absolute inset-0 h-full w-full object-contain"
						src={item.clip}
						poster={item.small}
						aria-label={item.caption}
						controls
						autoplay
						loop
						muted
						playsinline
					></video>
				{:else}
					{#key item.large}
						<img
							class="absolute inset-0 h-full w-full object-contain"
							src={item.small}
							srcset="{item.small} {Math.min(800, item.width)}w{item.width > 800
								? `, ${item.large} ${item.width}w`
								: ''}"
							sizes="(min-width: 1024px) 60rem, 100vw"
							width={item.width}
							height={item.height}
							alt={item.caption}
							loading="lazy"
							decoding="async"
						/>
					{/key}
					{#if item.clip}
						<button
							type="button"
							class="absolute inset-0 flex items-center justify-center"
							aria-label="Play the clip"
							on:click={() => show(selected)}
						>
							<PlayMark class="h-16 w-16" />
						</button>
					{:else}
						<a class="absolute inset-0" href={item.large} aria-label="Open the picture on its own"></a>
					{/if}
				{/if}
			</div>
			<figcaption class="mt-2 text-sm">
				{#if item.kind === 'video'}
					<p>{item.title}, by {item.by}, {item.year}</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Pressing play loads the video from YouTube, which can then see your IP address.
					</p>
				{:else}
					<p>{item.caption}</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						From the <a class="text-link" rel="nofollow" href={item.source}
							>{name} repository on GitHub</a
						>, shared under the
						<a class="text-link" rel="nofollow" href={item.licenseFile}>{item.license} license</a>
					</p>
				{/if}
			</figcaption>
		</figure>
		{#if items.length > 1}
			<ul class="grid grid-cols-3 content-start gap-3 lg:grid-cols-1">
				{#each items as other, i}
					<li>
						<button
							type="button"
							class="relative block aspect-[16/10] w-full overflow-hidden rounded-md border bg-card {i ===
							selected
								? 'outline outline-2 outline-offset-1 outline-emerald-600'
								: 'hover:border-foreground'}"
							aria-label={labelOf(other)}
							aria-pressed={i === selected}
							on:click={() => i !== selected && show(i)}
						>
							{#if other.kind === 'video'}
								<span
									class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-zinc-900 p-2 text-xs text-white"
								>
									<PlayMark class="h-8 w-8" />
									<span>Video, {videoLength(other.seconds)}</span>
								</span>
							{:else}
								<img
									class="absolute inset-0 h-full w-full object-cover object-top"
									src={other.small}
									alt=""
									loading="lazy"
									decoding="async"
								/>
								{#if other.clip}
									<span class="absolute inset-0 flex items-center justify-center">
										<PlayMark class="h-8 w-8" />
									</span>
								{/if}
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
