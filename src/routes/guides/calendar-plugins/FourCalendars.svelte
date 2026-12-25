<script lang="ts">
	// What each of the four calendars shows. Drawn by us, not screenshots.
	const month = Array.from({ length: 35 }, (_, i) => i);
	/** Days of December 2026 with a daily note, and how many dots */
	const written: Record<number, number> = { 2: 1, 3: 2, 4: 1, 8: 3, 9: 1, 14: 2, 15: 1, 16: 1, 18: 2, 21: 1, 22: 3, 23: 1 };
	const weeks = [
		[14, 15, 16, 17, 18, 19, 20],
		[21, 22, 23, 24, 25, 26, 27],
		[28, 29, 30, 31, 1, 2, 3]
	];
	/** Notes with a date: week, first day of the week, days, name */
	const notes = [
		{ week: 0, day: 2, days: 3, name: 'Photo trip' },
		{ week: 1, day: 1, days: 2, name: 'Bread' },
		{ week: 2, day: 0, days: 2, name: 'Soups' },
		{ week: 2, day: 4, days: 3, name: 'New garden' }
	];
	const plan = [
		{ from: 0, hours: 1.5, name: 'Write the article' },
		{ from: 2, hours: 1, name: 'Call the printer' },
		{ from: 4, hours: 1.5, name: 'Walk' }
	];
	const events = [
		{ day: 0, from: 0.5, hours: 1.5, name: 'Team', google: true },
		{ day: 0, from: 3, hours: 1.5, name: 'Lunch', google: true },
		{ day: 1, from: 1.5, hours: 2, name: 'Dentist', google: false },
		{ day: 2, from: 0, hours: 1, name: 'Call', google: true },
		{ day: 2, from: 3, hours: 2, name: 'Write', google: false }
	];
	const hours = [9, 10, 11, 12, 13, 14];
</script>

<figure>
	<figcaption class="small mt-7">
		In these drawings of ours, <span class="key note" /> comes from your notes and <span class="key google" /> from an online calendar.
	</figcaption>
	<div class="four">
		<div>
			<h2 class="want">Your daily notes</h2>
			<div class="drawing" aria-hidden="true">
				<div class="grid h-full grid-cols-7 content-between px-3 py-3 text-center text-[11px]">
					{#each month as i (i)}
						<!-- December 1, 2026 is a Tuesday, and the weeks here start on Monday -->
						{@const day = i < 1 ? 30 : i > 31 ? i - 31 : i}
						{@const here = i >= 1 && i <= 31}
						<span class="day" class:today={here && day === 25} class:away={!here}>
							{day}
							<span class="dots">{#each Array.from({ length: here ? (written[day] ?? 0) : 0 }) as _}<i />{/each}</span>
						</span>
					{/each}
				</div>
			</div>
			<p><a href="/plugins/calendar">Calendar</a> opens the daily note of the day you click, or offers to make it.</p>
		</div>
		<div>
			<h2 class="want">Notes with a date</h2>
			<div class="drawing" aria-hidden="true">
				<div class="flex h-full flex-col">
					{#each weeks as days, week}
						<div class="relative grid flex-1 grid-cols-7 text-[11px] [&:not(:first-child)]:border-t">
							{#each days as day}
								<span class="px-1 pt-0.5 text-right text-muted-foreground [&:not(:first-child)]:border-l">{day}</span>
							{/each}
							{#each notes.filter((note) => note.week === week) as { day, days, name } (name)}
								<span class="block note" style="left:calc({(day / 7) * 100}% + 2px);width:calc({(days / 7) * 100}% - 4px);top:24px">{name}</span>
							{/each}
						</div>
					{/each}
				</div>
			</div>
			<p>
				<a href="/plugins/calendar-bases">Calendar Bases</a> puts notes on the date in their properties, and dragging one changes it.
			</p>
		</div>
		<div>
			<h2 class="want">Today, hour by hour</h2>
			<div class="drawing" aria-hidden="true">
				<div class="relative h-full">
					{#each hours as hour, i}
						<span class="hour" style="top:{(i / 6) * 100}%">{hour}:00</span>
					{/each}
					{#each plan as { from, hours, name } (name)}
						<span class="block note" style="left:52px;right:8px;top:calc({(from / 6) * 100}% + 2px);height:calc({(hours / 6) * 100}% - 4px)">{name}</span>
					{/each}
				</div>
			</div>
			<p>
				<a href="/plugins/obsidian-day-planner">Day Planner</a> draws the times in your daily note as blocks, and dragging a block changes the time.
			</p>
		</div>
		<div>
			<h2 class="want">Your Google calendar</h2>
			<div class="drawing" aria-hidden="true">
				<div class="relative h-full">
					{#each hours as hour, i}
						<span class="hour" style="top:{(i / 6) * 100}%">{hour}:00</span>
					{/each}
					{#each events as { day, from, hours, name, google } (name)}
						<span
							class="block {google ? 'google' : 'note'}"
							style="left:calc(46px + (100% - 50px) * {day / 3});width:calc((100% - 50px) / 3 - 3px);top:calc({(from / 6) * 100}% + 2px);height:calc({(hours / 6) * 100}% - 4px)"
							>{name}</span
						>
					{/each}
				</div>
			</div>
			<p>
				<a href="/plugins/full-calendar-remastered">Full Calendar Remastered</a> shows online calendars beside your own events, and can sign in to Google to change them.
			</p>
		</div>
	</div>
</figure>

<style lang="postcss">
	.four {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 28px 32px;
		margin-top: 14px;
	}
	.want {
		margin: 0 0 10px !important;
		font-size: 18px !important;
	}
	.four p {
		margin: 10px 0 0;
		font-size: 15px;
	}
	.drawing {
		height: 216px;
		overflow: hidden;
		border: 1px solid hsl(var(--border));
		border-radius: 10px;
		background: hsl(var(--card));
	}
	.day {
		position: relative;
		padding: 3px 0 9px;
		border-radius: 6px;
	}
	.away {
		opacity: 0.4;
	}
	.today,
	.note {
		background: #047857;
		color: #fff;
	}
	.google {
		background: #1d4ed8;
		color: #fff;
	}
	.dots {
		position: absolute;
		inset: auto 0 4px;
		display: flex;
		justify-content: center;
		gap: 2px;
	}
	.dots i {
		width: 4px;
		height: 4px;
		border-radius: 50%;
		background: #059669;
	}
	.hour {
		position: absolute;
		inset-inline: 0;
		padding: 2px 6px;
		border-top: 1px solid hsl(var(--border));
		font-size: 11px;
		color: hsl(var(--muted-foreground));
	}
	.hour:first-child {
		border-top: 0;
	}
	.block {
		position: absolute;
		overflow: hidden;
		padding: 1px 6px;
		border-radius: 5px;
		font-size: 11px;
		line-height: 1.45;
		white-space: nowrap;
	}
	.key {
		display: inline-block;
		width: 12px;
		height: 12px;
		border-radius: 3px;
		vertical-align: -1px;
	}
	@media (max-width: 960px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 560px) {
		.four {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
