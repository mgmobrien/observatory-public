<script lang="ts">
	// The same costs kept in four ways, and what each way saves. Drawn by us from what we saw, not screenshots.
	const costs = [
		['Train', '84', 'Ana'],
		['Hotel', '260', 'Ben'],
		['Museum', '31', 'Ana']
	];
	const row = (cells: string[]) => `| ${cells.join(' | ')} |`;
	const table = [row(['Item', 'Cost', 'Paid by']), '| --- | --- | --- |', ...costs.map(row)];
	const saved = {
		own: table.join('\n'),
		// The plugin reads its comment only when all of it is on one line, so the page wraps it instead
		gogoga: [...table, '| Total | 375 |  |', '<!-- gogoga-table: {"calc":[null,"sum"],"bg":{"A3":"yellow"}} -->'].join('\n'),
		sheet: '{"id":"0kXqZK","name":"Budget",\n"sheets":{"cellData":{"0":{"0":\n{"v":"Item","t":1},"1":{"v":\n"Cost","t":1}},"1":{"0":{"v":\n"Train","t":1},"1":{"v":84 …',
		notes: '---\ntype: cost\ncost: 260\npaid by: Ben\n---'
	};
</script>

<figure>
	<div class="four">
		<div>
			<h2 class="want">A plain table</h2>
			<div class="drawing">
				<table>
					<caption class="sr-only">Three costs in a plain table</caption>
					<thead><tr><th>Item</th><th>Cost</th><th>Paid by</th></tr></thead>
					<tbody>{#each costs as cells}<tr>{#each cells as cell}<td>{cell}</td>{/each}</tr>{/each}</tbody>
				</table>
			</div>
			<pre aria-label="What is saved in the note">{saved.own}</pre>
			<p>Obsidian edits these without a plugin, and any other app can read them.</p>
		</div>
		<div>
			<h2 class="want">Totals and colors</h2>
			<div class="drawing">
				<table>
					<caption class="sr-only">The same costs in gogoga Table, with a total and the Hotel cell in yellow</caption>
					<thead><tr><th>Item</th><th>Cost</th><th>Paid by</th></tr></thead>
					<tbody>
						{#each costs as cells, i}<tr>{#each cells as cell, j}<td class:yellow={i === 1 && j === 0}>{cell}</td>{/each}</tr>{/each}
						<tr class="total"><td>Total</td><td>375</td><td></td></tr>
					</tbody>
				</table>
			</div>
			<pre class="wrap" aria-label="What is saved in the note">{saved.gogoga}</pre>
			<p><a href="/plugins/gogoga-table">gogoga Table</a> keeps a plain table, with its extras in a comment below it.</p>
		</div>
		<div>
			<h2 class="want">A real spreadsheet</h2>
			<div class="drawing">
				<table class="sheet">
					<caption class="sr-only">The same costs in Sheet Plus, with the cell of the total selected</caption>
					<thead><tr><td></td><th>A</th><th>B</th><th>C</th></tr></thead>
					<tbody>
						{#each [['Item', 'Cost', 'Paid by'], ...costs, ['Total', '375', '']] as cells, i}
							<tr><th>{i + 1}</th>{#each cells as cell, j}<td class:chosen={i === 4 && j === 1}>{cell}</td>{/each}</tr>
						{/each}
					</tbody>
				</table>
			</div>
			<pre aria-label="What is saved in the file, shortened">{saved.sheet}</pre>
			<p><a href="/plugins/sheet-plus">Sheet Plus</a> has formulas and charts, and a file that only it shows as a table.</p>
		</div>
		<div>
			<h2 class="want">A list of notes</h2>
			<div class="drawing">
				<table>
					<caption class="sr-only">The same costs in Bases, where each name opens a note</caption>
					<thead><tr><th>Name</th><th>cost</th><th>paid by</th></tr></thead>
					<tbody>
						{#each costs as [name, cost, by]}<tr><td class="note">{name}</td><td>{cost}</td><td>{by}</td></tr>{/each}
					</tbody>
				</table>
			</div>
			<p class="file">Hotel.md</p>
			<pre class="named" aria-label="What is saved in Hotel.md, one of the notes">{saved.notes}</pre>
			<p><a href="/guides/bases">Bases</a>, a part of Obsidian, makes each row from a note of its own.</p>
		</div>
	</div>
	<figcaption class="small mt-5">Our own drawings of the same three costs. Under each table is what ends up in your vault, shortened for the spreadsheet.</figcaption>
</figure>

<style lang="postcss">
	.four {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 32px;
		margin-top: 32px;
	}
	.want {
		margin: 0 0 10px !important;
		font-size: 18px !important;
	}
	.four p {
		margin: 12px 0 0;
		font-size: 15px;
	}
	.drawing {
		height: 172px;
	}
	.drawing table {
		width: 100%;
		margin: 0;
		border-collapse: collapse;
		font-size: 13px;
		line-height: 1.3;
	}
	.drawing :is(th, td) {
		height: 28px;
		min-width: 0;
		padding: 3px 8px;
		border: 1px solid hsl(var(--border));
		text-align: left;
		white-space: nowrap;
	}
	.drawing th {
		font-weight: 600;
	}
	.total td {
		border-top: 2px solid hsl(var(--muted-foreground));
		font-weight: 600;
	}
	.yellow {
		background: #fde68a;
		color: #1c1917;
	}
	.sheet th,
	.sheet thead td {
		width: 1px;
		background: hsl(var(--muted));
		color: hsl(var(--muted-foreground));
		font-weight: 400;
		text-align: center;
	}
	.sheet thead th {
		width: auto;
	}
	.chosen {
		outline: 2px solid #047857;
		outline-offset: -2px;
	}
	.note {
		color: #047857;
		text-decoration: underline;
	}
	:global(.dark) .note {
		color: #34d399;
	}
	.four pre {
		height: 148px;
		margin: 14px 0 0;
		padding: 0 0 0 10px;
		overflow: hidden;
		border: 0;
		border-left: 2px solid hsl(var(--border));
		background: none;
		color: hsl(var(--muted-foreground));
		font-size: 11px;
		line-height: 16px;
	}
	.four .wrap {
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
	.four .file {
		margin-top: 14px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
		line-height: 20px;
	}
	.four .named {
		height: 122px;
		margin-top: 6px;
	}
	@media (max-width: 1100px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 560px) {
		.four {
			grid-template-columns: minmax(0, 1fr);
		}
		.drawing,
		.four .named,
		.four pre {
			height: auto;
		}
	}
</style>
