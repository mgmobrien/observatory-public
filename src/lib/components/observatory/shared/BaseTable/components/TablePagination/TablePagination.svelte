<script lang="ts">
	import { browser } from '$app/environment';
	import * as Pagination from '$lib/components/ui/pagination';
	import type { PaginationState } from '../../types';

	export let pagination: PaginationState;
	export let onPageChange: (page: number) => void;

	$: totalPages = pagination.totalPages;
	$: currentPage = pagination.currentPage;
</script>

{#if browser}
	<div class="flex justify-center py-4">
		<Pagination.Root
			count={pagination.totalItems}
			page={currentPage}
			perPage={pagination.itemsPerPage}
			let:pages
		>
			<Pagination.Content class="flex-wrap justify-center">
				{#if totalPages > 1}
					<Pagination.Item>
						<Pagination.PrevButton on:click={() => onPageChange(currentPage - 1)} />
					</Pagination.Item>

					<!-- Always show first page -->
					<Pagination.Item>
						<Pagination.Link
							page={{ value: 1, type: 'page' }}
							isActive={currentPage === 1}
							on:click={() => onPageChange(1)}
						/>
					</Pagination.Item>

					<!-- Show ellipsis if we're not at the start -->
					{#if currentPage > 4}
						<Pagination.Item>
							<Pagination.Ellipsis />
						</Pagination.Item>
					{/if}

					<!-- Show current page and surrounding pages -->
					{#each pages as page}
						{#if page.value !== 1 && page.value !== totalPages && page.value !== undefined}
							<Pagination.Item>
								<Pagination.Link
									{page}
									isActive={page.value === currentPage}
									on:click={() => onPageChange(page.value)}
								/>
							</Pagination.Item>
						{/if}
					{/each}

					<!-- Show ellipsis if we're not at the end -->
					{#if currentPage < totalPages - 3}
						<Pagination.Item>
							<Pagination.Ellipsis />
						</Pagination.Item>
					{/if}

					<!-- Always show last page if it's different from first page -->
					{#if totalPages > 1}
						<Pagination.Item>
							<Pagination.Link
								page={{ value: totalPages, type: 'page' }}
								isActive={currentPage === totalPages}
								on:click={() => onPageChange(totalPages)}
							/>
						</Pagination.Item>
					{/if}

					<Pagination.Item>
						<Pagination.NextButton on:click={() => onPageChange(currentPage + 1)} />
					</Pagination.Item>
				{:else}
					<Pagination.Item>
						<Pagination.Link
							page={{ value: 1, type: 'page' }}
							isActive={true}
							on:click={() => onPageChange(1)}
						/>
					</Pagination.Item>
				{/if}
			</Pagination.Content>
		</Pagination.Root>
	</div>
{:else}
	<!-- SSR placeholder -->
	<div class="h-12" />
{/if}
