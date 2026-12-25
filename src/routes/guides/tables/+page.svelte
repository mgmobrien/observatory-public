<script lang="ts">
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';
	import FourTables from './FourTables.svelte';

	const link = {
		help: 'https://github.com/obsidianmd/obsidian-help/blob/master/en/Editing%20and%20formatting/Advanced%20formatting%20syntax.md#tables',
		gogoga: 'https://github.com/JackWeiGogoga/gogoga-table',
		advanced: 'https://github.com/tgrosinger/advanced-tables-obsidian',
		advancedKeys: 'https://github.com/tgrosinger/advanced-tables-obsidian/releases/tag/0.20.0',
		formulas: 'https://github.com/tgrosinger/md-advanced-tables/blob/main/docs/formulas.md',
		sheetPlus: 'https://github.com/ljcoder2015/obsidian-sheet-plus',
		fixed: 'https://github.com/ljcoder2015/obsidian-sheet-plus/releases/tag/3.1.4',
		recalculate: 'https://github.com/ljcoder2015/obsidian-sheet-plus/issues/172',
		iphone: 'https://github.com/ljcoder2015/obsidian-sheet-plus/issues/177',
		sheets: 'https://github.com/NicoNekoru/obsidan-advanced-table-xt',
		checkbox: 'https://github.com/dannns/obsidian-table-checkbox-renderer',
		power: 'https://github.com/obsidian-power-plugins/obsidian-power-tables',
		calc: 'https://github.com/BenRuns/table-calc-plugin',
		csv: 'https://github.com/LIUBINfighter/csv-lite',
		asText: 'https://forum.obsidian.md/t/i-want-to-disable-new-table-editor-v1-5-3-but-i-cant-see-how/74313/7'
	};

	const formula = `| Item      | Cost | People | Each |
| --------- | ---- | ------ | ---- |
| Train     | 84   | 2      |      |
| Hotel     | 260  | 4      |      |
| Museum    | 31   | 2      |      |
| **Total** |      |        |      |
<!-- TBLFM: @>$2=sum(@I..@-1) -->
<!-- TBLFM: @2$4..@4$4=($2/$3) -->`;
	const merged = `| Day     | Morning | Afternoon |
| ------- | ------- | --------- |
| Monday  | Museum  | <         |
| Tuesday | Market  | Boat      |
| ^       | Lunch   | ^         |`;

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian and the plugins',
			links: [
				['Obsidian Help: tables', link.help],
				['gogoga Table', link.gogoga],
				['Advanced Tables', link.advanced],
				['Advanced Tables 0.20.0, December 2023', link.advancedKeys],
				['Advanced Tables: formulas', link.formulas],
				['Sheet Plus', link.sheetPlus],
				['Sheet Plus 3.1.4, November 2026', link.fixed],
				['Table Calc', link.calc],
				['Sheets Extended', link.sheets],
				['Table Checkbox Renderer', link.checkbox],
				['Power Tables', link.power],
				['CSV Lite', link.csv]
			]
		},
		{
			name: 'People who use them',
			links: [
				['Sheet Plus: formulas that didn’t always update, November 2026', link.recalculate],
				['Sheet Plus: the keyboard on an iPhone, December 2026', link.iphone],
				['NVec on editing tables as text, February 2024', link.asText]
			]
		}
	];
</script>

<GuideLayout slug="tables" {sources}>
	<svelte:fragment slot="lead"
		>Start without a plugin, because Obsidian now does much of what people used to install one for. We tried its
		own tables and five plugins in Obsidian 1.16.2 on a computer, with made-up notes.</svelte:fragment
	>

	<FourTables />

	<div class="steps">
		<div>
			<h2 id="own">Obsidian’s own tables</h2>
			<p>
				Run <code>Insert table</code> from the command palette, or right-click in a note and choose Insert, then Table. These all
				worked for us in the normal editing view:
			</p>
			<ul>
				<li><strong>Tab</strong> goes to the next cell, and from the last cell it starts a new row.</li>
				<li><strong>Shift and Enter</strong> starts a new line inside a cell.</li>
				<li><strong>A right-click</strong> sorts by that column, and adds, moves or deletes rows and columns.</li>
				<li>
					<strong>Pasting</strong> cells in the format Google Sheets copies made a table, but with an empty heading row above
					it.
				</li>
			</ul>
			<p>
				It can’t add up a column, merge cells, color them or set a column’s width. To put a link with its own text or a
				resized picture in a cell, <a href={link.help}>write <code>\|</code> instead of <code>|</code></a> inside it.
			</p>
			<Confidence level="Confident" />
		</div>
		<div>
			<h2 id="gogoga">gogoga Table, for totals, colors and widths</h2>
			<p>
				Once <a href="/plugins/gogoga-table">gogoga Table</a> is on, every table in your notes gets its tools. Point at a heading and click the
				handle above it to add a total, right-click cells to color or merge them, or
				<a href={link.gogoga}>drag a heading’s edge</a> to set a width. When we changed a cost, the total
				changed with it. Pasted cells got a proper heading row.
			</p>
			<p>
				With the plugin off, we still had a normal table with the total in it. Avoid adding rows that way, though: when
				we did, the color and the merged cells were on the wrong rows once we turned the plugin back on.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				We are not surer because it only joined Obsidian’s list in November 2026 and changes almost daily, and we found
				hardly anyone writing about it yet. Its maker <a href={link.gogoga}>advises against</a> tables with more than a few thousand
				cells.
			</p>
		</div>
		<div>
			<h2 id="sheet">Sheet Plus, for a real spreadsheet</h2>
			<p>
				<a href="/plugins/sheet-plus">Sheet Plus</a> suits a budget with many formulas. Run
				<code>Sheet Plus: Create excel file</code>, and show the sheet in any note with <code>![[Budget.univer]]</code> once you have named it
				Budget.
			</p>
			<ul>
				<li>Without the plugin, the file is a long block of code, so your numbers depend on it.</li>
				<li>Opening and saving Excel files <a href={link.sheetPlus}>needs a paid license</a>, and so do dashboards.</li>
				<li>
					Our sum updated when we changed a number. Earlier versions <a href={link.recalculate}>didn’t always do that</a>, and the maker
					listed <a href={link.fixed}>a fix</a> in November 2026, so check totals that matter.
				</li>
				<li>One person says that on an iPhone <a href={link.iphone}>the keyboard gets in the way</a>.</li>
			</ul>
			<Confidence level="Leaning this way" />
		</div>
		<div>
			<h2 id="notes">Bases, when each row deserves a note</h2>
			<p>
				Books, people, projects and trips often start as a table and outgrow it. With Bases, each one is a note, and the table
				builds itself from their properties. You can filter it, sort it and show the same notes as cards.
			</p>
			<p>
				It comes with Obsidian, and our <a href="/guides/bases">guide to Bases</a> has examples to paste. For three costs of a trip, it is more
				work than a plain table.
			</p>
			<Confidence level="Confident" />
		</div>
	</div>

	<h2 id="advanced">Do you still need Advanced Tables?</h2>
	<p>
		For most people, no. <a href="/plugins/table-editor-obsidian">Advanced Tables</a> is the most downloaded table plugin, and it is known for moving between cells with Tab and Enter. Since December 2023 it <a href={link.advancedKeys}>leaves those keys to Obsidian</a> in the normal editing
		view.
	</p>
	<p>
		It is still useful if you would <a href={link.asText}>rather edit a table as text</a> in Source mode, or want
		<a href={link.formulas}>formulas</a> kept in the note. Paste this into a note, click a cell, and run
		<code>Advanced Tables: Evaluate table formulas</code>:
	</p>
	<CopyBlock name="a table with formulas" text={formula} />
	<p>
		It fills in a total of 375 and a cost for each person. Run the command again whenever a number changes, because
		nothing updates by itself. One formula with a wrong range did nothing for us and showed no message.
	</p>

	<h2 id="other">Other things people want from a table</h2>
	<ul>
		<li>
			<strong>Only merged cells.</strong> <a href="/plugins/sheets">Sheets Extended</a> joins a cell to the one on its left if you type
			<code>&lt;</code> in it, and to the one above with <code>^</code>. It worked for us both while editing and in Reading view, and without the plugin you
			see those two signs.
			<CopyBlock name="a table with merged cells" text={merged} />
		</li>
		<li>
			<strong>Checkboxes you can tick.</strong> <a href="/plugins/table-checkbox-renderer">Table Checkbox Renderer</a>
			<a href={link.checkbox}>does only that</a>, and gogoga Table does it as well. We haven’t tried either for this.
		</li>
		<li>
			<strong>Excel’s formulas inside a note.</strong> <a href="/plugins/powertables">Power Tables</a> lists <a href={link.power}>49 of them</a>, with filters
			and rules for coloring cells, and keeps them as code inside the cells. We haven’t tried it. <a href="/plugins/table-calc">Table Calc</a>
			<a href={link.calc}>leaves the table plainer</a>, but it only showed us the results in Reading view.
		</li>
		<li>
			<strong>Working on a CSV file.</strong> <a href="/plugins/csv-lite">CSV Lite</a> <a href={link.csv}>opens one as a table</a> and leaves it a CSV file. We haven’t
			tried it.
		</li>
		<li>There are <a href="/categories/text-editing/tables">more table plugins</a> to compare.</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Totals and column widths in Obsidian itself would leave most people little reason to install anything. We would be surer about gogoga Table once
		it has been around for longer and more people have written about using it.
	</p>
</GuideLayout>

<style lang="postcss">
	.steps {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 28px 44px;
		margin: 44px 0 20px;
	}
	.steps h2 {
		margin-top: 0;
	}
	@media (max-width: 860px) {
		.steps {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
