<script lang="ts">
	import { longDate } from '$lib/downloads/axis';
	import PointChart from '$lib/downloads/PointChart.svelte';
	import { toDate, toDay } from '$lib/downloads/series';
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const options = ['Agent on your folder', 'Claudian', 'Copilot', 'Smart Connections'];
	const rows = [
		[
			'What it is for',
			'Writing, tidying and reorganizing notes from a terminal or desktop app',
			'The same agents in an Obsidian sidebar',
			'Agents in a sidebar, plus a simpler chat',
			'Showing notes related to the one you are reading'
		],
		[
			'Can it change notes?',
			'Yes',
			'Yes',
			'Yes, through an agent, or with a paid plan in its simpler chat',
			'No, though you can drag a result in as a link'
		],
		[
			'Does it ask first?',
			'Claude Code does not until you switch modes, and with Codex it depends on the folder',
			'Not before editing notes, until you change the settings',
			'Yes, its agents start in Safe',
			'Not needed'
		],
		[
			'What you pay',
			'A paid Claude plan or API account for Claude Code, while Codex comes with ChatGPT plans',
			'The plugin is free, and you pay the agent’s provider',
			'The plugin is free with your own plan, key or local model, and there is a paid plan',
			'Free, with a paid Pro tier'
		],
		[
			'What leaves your computer',
			'What the agent reads, sent to its provider',
			'What the agent reads, sent to its provider',
			'Prompts and the notes used, sent to the model you pick, which can be one on your computer',
			'None of your notes, by default'
		],
		[
			'On a phone',
			'Not by itself, though the makers’ apps can steer an agent on your computer',
			'No',
			'Simpler chat only',
			'Yes'
		],
		[
			'Without internet',
			'Only if you set up a local model',
			'Depends on the agent you connect',
			'With a local model',
			'Yes, once its model has downloaded'
		],
		[
			'Open source',
			'Codex is, Claude Code is not',
			'Yes (MIT)',
			'The plugin is (AGPL), its hosted services are not',
			'No, the source is public under its own license'
		],
		['Latest release', 'Updated by the maker', 'December 2026', 'December 2026', 'August 2026']
	];

	/** Release days in 2026, counted from 1 January, from our daily records. */
	const releases: { name: string; id: string; days: number[]; note?: string }[] = [
		{
			name: 'Claudian',
			id: 'realclaudian',
			note: 'from May',
			days: [
				135, 136, 140, 143, 152, 161, 165, 173, 182, 188, 191, 192, 193, 195, 196, 199, 200, 204,
				206, 214, 215, 216, 218, 223, 230, 233, 235, 243, 250, 256, 262, 263, 264, 266, 269, 270,
				272, 273, 275, 276, 279, 280, 281, 282, 285, 286, 288, 289, 291, 292, 293, 294, 296, 297,
				298, 299, 300, 301, 303, 305, 307, 309, 312, 313, 315, 318, 321, 323, 325, 328, 329, 333,
				336, 338, 340, 341, 342, 344, 346, 348, 349, 350, 355, 356
			]
		},
		{
			name: 'Copilot',
			id: 'copilot',
			days: [
				15, 40, 42, 54, 55, 63, 78, 89, 99, 119, 133, 134, 136, 141, 224, 230, 233, 239, 241, 245,
				248, 252, 255, 260, 265, 267, 272, 276, 282, 288, 296, 304, 308, 314, 317, 326, 336, 343,
				350
			]
		},
		{
			name: 'Gemini Scribe',
			id: 'gemini-scribe',
			days: [4, 25, 27, 38, 64, 67, 73, 98, 124, 140, 141, 178, 179, 192, 271, 272, 291, 327, 329]
		},
		{
			name: 'Agent Client',
			id: 'agent-client',
			note: 'from May',
			days: [141, 150, 177, 219, 227, 257, 319, 320, 349]
		},
		{ name: 'ChatGPT MD', id: 'chatgpt-md', days: [32, 39, 40, 42, 205, 225, 245, 340] },
		{
			name: 'Smart Connections',
			id: 'smart-connections',
			days: [3, 17, 91, 125, 150, 155, 218, 219]
		},
		{
			name: 'Text Generator',
			id: 'obsidian-textgenerator-plugin',
			days: [38, 57, 74, 97, 98, 117, 118, 135, 136]
		},
		{ name: 'Smart Composer', id: 'smart-composer', days: [14, 19, 20, 26] }
	];

	/** How far along 2026 a day falls, from 0 to 1 */
	const along = (day: number) => (day - 1) / 364;
	const dateOf = (day: number) => longDate(toDate(toDay('2026-01-01') + day - 1));

	const sources: SourceGroup[] = [
		{
			name: 'Agents on a folder',
			links: [
				['Claude Code permission modes', 'https://code.claude.com/docs/en/permission-modes'],
				['Claude Code accounts', 'https://code.claude.com/docs/en/setup'],
				['Claude Code data use', 'https://code.claude.com/docs/en/data-usage'],
				['Claude Code license', 'https://github.com/anthropics/claude-code/blob/main/LICENSE.md'],
				['Codex', 'https://github.com/openai/codex'],
				['Codex approvals', 'https://learn.chatgpt.com/docs/agent-approvals-security.md'],
				['Codex in ChatGPT plans', 'https://help.openai.com/en/articles/11369540'],
				['Claude Code from a phone', 'https://code.claude.com/docs/en/remote-control'],
				['Codex from a phone', 'https://openai.com/index/work-with-codex-from-anywhere/'],
				[
					'OpenAI data use',
					'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance'
				],
				[
					'Google on the end of free Gemini CLI',
					'https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/'
				]
			]
		},
		{
			name: 'Obsidian',
			links: [
				['Command line interface', 'https://obsidian.md/help/cli'],
				['Roadmap', 'https://obsidian.md/roadmap/'],
				['Survey of 2026', 'https://obsidian.md/2026/'],
				['Official agent skills', 'https://github.com/kepano/obsidian-skills']
			]
		},
		{
			name: 'Claudian and Copilot',
			links: [
				['Claudian readme', 'https://github.com/YishenTu/claudian'],
				[
					'Claudian default settings',
					'https://github.com/YishenTu/claudian/blob/2.3.64/src/app/settings/defaultSettings.ts'
				],
				[
					'Claudian Codex settings',
					'https://github.com/YishenTu/claudian/blob/2.3.64/src/providers/codex/config.ts'
				],
				['Claudian plugin page', 'https://community.obsidian.md/plugins/realclaudian'],
				['Copilot readme', 'https://github.com/logancyang/obsidian-copilot'],
				[
					'Copilot Chat',
					'https://github.com/logancyang/obsidian-copilot/blob/master/docs/agent-mode-and-tools.md'
				],
				[
					'Copilot permissions',
					'https://github.com/logancyang/obsidian-copilot/blob/master/docs/permissions.md'
				],
				[
					'Copilot undoing changes',
					'https://github.com/logancyang/obsidian-copilot/blob/master/docs/review-changes.md'
				],
				[
					'Copilot Codex mode in code',
					'https://github.com/logancyang/obsidian-copilot/blob/4.2.0/apps/obsidian/src/agentMode/backends/codex/CodexBackend.ts'
				],
				[
					'Copilot OpenCode mode in code',
					'https://github.com/logancyang/obsidian-copilot/blob/4.2.0/apps/obsidian/src/agentMode/backends/opencode/OpencodeBackend.ts'
				],
				[
					'Copilot related notes',
					'https://github.com/logancyang/obsidian-copilot/blob/master/docs/relevant-notes.md'
				],
				['Copilot plugin page', 'https://community.obsidian.md/plugins/copilot'],
				['Copilot pricing', 'https://www.obsidiancopilot.com/en/pricing']
			]
		},
		{
			name: 'Other plugins',
			links: [
				['Smart Connections readme', 'https://github.com/brianpetro/obsidian-smart-connections'],
				['Smart Connections page', 'https://community.obsidian.md/plugins/smart-connections'],
				['Smart Chat page', 'https://community.obsidian.md/plugins/smart-chatgpt'],
				['Smart Plugins Pro prices', 'https://smartconnections.app/pro-plugins/'],
				['Agent Client readme', 'https://github.com/rait-09/obsidian-agent-client'],
				['Smart Composer page', 'https://community.obsidian.md/plugins/smart-composer'],
				['Gemini Scribe page', 'https://community.obsidian.md/plugins/gemini-scribe'],
				['ChatGPT MD page', 'https://community.obsidian.md/plugins/chatgpt-md'],
				[
					'Text Generator page',
					'https://community.obsidian.md/plugins/obsidian-textgenerator-plugin'
				],
				['MCP Connector page', 'https://community.obsidian.md/plugins/mcp-tools-istefox'],
				['Local REST API page', 'https://community.obsidian.md/plugins/obsidian-local-rest-api']
			]
		},
		{
			name: 'People who use them',
			links: [
				[
					'Sébastien Dubois, updated November 2026',
					'https://www.dsebastien.net/obsidian-ai-plugins/'
				],
				[
					'Nolen Jonker, agents without plugins, August 2026',
					'https://www.xda-developers.com/these-tools-turn-my-obsidian-vault-into-second-brain-without-touching-plugins/'
				],
				[
					'Nolen Jonker, Claude Code against a local model, October 2026',
					'https://www.xda-developers.com/tried-claude-code-vs-code-local-llm-as-note-taking-app-only-one-worked/'
				],
				[
					'Nolen Jonker, Copilot with a local model, October 2026',
					'https://www.xda-developers.com/connected-obsidian-to-local-llm-closest-ive-come-to-second-brain-that-answers-back/'
				],
				[
					'Theo Stowell on Claudian, July 2026',
					'https://parazettel.com/articles/claudian-obsidian-plugin/'
				],
				['sutero on Claudian, April 2026', 'https://note.com/sutero/n/ncdf112dba547?hl=en'],
				[
					'Eleanor Konik, January 2026',
					'https://www.eleanorkonik.com/p/claude-obsidian-got-a-level-up'
				],
				[
					'Bernie Goldbach on Smart Connections, July 2025',
					'https://insideview.ie/2025/07/16/using-summertime-to-dive-into.html'
				],
				[
					'Simon Späti on AI and Smart Connections, updated December 2026',
					'https://www.ssp.sh/brain/using-obsidian-with-ai/'
				],
				[
					'Forum: Claude Code in a terminal panel, April 2026',
					'https://forum.obsidian.md/t/plugin-cortex-an-ai-obsidian-vault-agent-powered-by-claude-code/112430/6'
				],
				[
					'Forum: what people use AI plugins for, August 2024',
					'https://forum.obsidian.md/t/which-ai-integrations-do-you-use-for-your-vault-and-which-would-be-best-for-my-workflow/87117'
				]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Claudian releases and downloads', '/plugins/realclaudian'],
				['Copilot releases and downloads', '/plugins/copilot'],
				['Smart Connections releases and downloads', '/plugins/smart-connections']
			]
		}
	];
</script>

<GuideLayout slug="ai-plugins" {sources}>
	<svelte:fragment slot="lead"
		>If you want AI to write, tidy or reorganize your notes and you already pay for Claude or
		ChatGPT, run Claude Code or Codex, the agents that come with those plans, on your vault folder,
		with no AI plugin at all. If you want it inside Obsidian, start with Copilot, which runs the
		same agents and has a simpler chat that works on phones. Claudian is the main alternative, but
		it lets agents edit without asking until you change its settings. To find
		related notes, use Smart Connections, which runs on your own device.</svelte:fragment
	>

	<figure>
		<p class="question">“What did we decide about the kitchen tiles?”</p>
		<div class="picture answers">
			<div class="panel">
				<p class="heading">Related notes: where to look</p>
				<div class="hit"><span>Meeting with the builder</span><span>82% match</span></div>
				<div class="hit"><span>Tile samples</span><span>77% match</span></div>
				<div class="hit"><span>Kitchen budget</span><span>61% match</span></div>
				<small>You open the notes and read them yourself</small>
			</div>
			<div class="panel">
				<p class="heading">Chat: an answer to read</p>
				<div class="green">
					You chose the grey porcelain tiles on December 3, according to
					<u>Meeting with the builder</u>.
				</div>
				<small>Your notes stay as they were</small>
			</div>
			<div class="panel">
				<p class="heading">Agent: an answer and changed files</p>
				<div>Grey porcelain. The budget note still lists ceramic, so I updated it.</div>
				<div class="orange diff">
					<b>Kitchen budget.md</b>
					<div><s>Ceramic tiles, 640</s></div>
					<div>Porcelain tiles, 910</div>
				</div>
				<small>It can also create, move and delete notes</small>
			</div>
		</div>
		<figcaption class="small">
			An invented example of the three kinds of help, not output from any plugin.
		</figcaption>
	</figure>

	<div class="three picks">
		<div>
			<h2>Use the agent you already have</h2>
			<p>
				Your vault is a folder of text files, so Claude Code, from Anthropic, or Codex, from OpenAI,
				can read and edit it directly, from a terminal or a desktop app. Obsidian publishes <a
					href="https://github.com/kepano/obsidian-skills"
					>official skills that teach agents its formats</a
				>, and its <a href="https://obsidian.md/help/cli">command line interface</a> lets them work through
				the running app.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href="https://www.dsebastien.net/obsidian-ai-plugins/">Sébastien Dubois</a> writes that
				there is not much need for AI plugins because these tools work on the folder, and
				<a
					href="https://www.xda-developers.com/these-tools-turn-my-obsidian-vault-into-second-brain-without-touching-plugins/"
					>Nolen Jonker</a
				>
				described doing it with no plugins. A
				<a
					href="https://forum.obsidian.md/t/plugin-cortex-an-ai-obsidian-vault-agent-powered-by-claude-code/112430/6"
					>forum member</a
				>
				has Claude maintain a vault from a terminal panel inside Obsidian. These are all fairly technical
				people. It is also the usual way in <a href="https://obsidian.md/2026/">Obsidian’s 2026 survey</a>, where
				about a quarter of those who use AI have an AI plugin.
			</p>
		</div>
		<div>
			<h2>Inside Obsidian, start with Copilot</h2>
			<p>
				<a href="/plugins/copilot">Copilot</a> can run
				<a href="https://github.com/logancyang/obsidian-copilot">Claude Code, Codex or OpenCode</a>,
				the last of which works with your own API key or a free local model. It lets you
				<a href="https://github.com/logancyang/obsidian-copilot/blob/master/docs/review-changes.md"
					>review and undo most edits</a
				>, and has a simpler chat that works on phones. <a href="/plugins/realclaudian">Claudian</a>
				also works with
				<a href="https://github.com/YishenTu/claudian">a Claude or ChatGPT plan</a>, and suits
				people who are happy to let the agent get on with it and want nothing else in the sidebar.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				We put Copilot first because it has a chat that works on phones, sets up API keys and local
				models in its own settings and, by our reading of its code, starts its agents in a mode that
				asks before edits. Few people have written about its newest
				version, though
				<a
					href="https://www.xda-developers.com/connected-obsidian-to-local-llm-closest-ive-come-to-second-brain-that-answers-back/"
					>Nolen Jonker uses its simpler chat with a local model</a
				>, after not finding that model in the agent chat. We found more accounts of Claudian, from
				<a href="https://www.dsebastien.net/obsidian-ai-plugins/">Dubois</a>, who calls it simple
				and versatile, <a href="https://note.com/sutero/n/ncdf112dba547?hl=en">sutero</a> and
				<a href="https://parazettel.com/articles/claudian-obsidian-plugin/">Theo Stowell</a>, who had
				been building something similar before finding it. Agents in both need a computer.
			</p>
		</div>
		<div>
			<h2>Find related notes with Smart Connections</h2>
			<p>
				<a href="/plugins/smart-connections">Smart Connections</a> shows notes close in meaning to
				the one you are reading. It
				<a href="https://github.com/brianpetro/obsidian-smart-connections"
					>works with no API key, offline and on phones</a
				>, because a small model on your device does the matching. Chatting with your notes has
				moved to
				<a href="https://community.obsidian.md/plugins/smart-chatgpt"
					>a separate Smart Chat plugin</a
				>, where using an API key or local model needs the paid tier.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				Its documentation is clear, but we found few accounts of using it.
				<a href="https://www.ssp.sh/brain/using-obsidian-with-ai/">Simon Späti</a>, who otherwise
				keeps generated text out of the vault, uses it to see related notes, as did
				<a
					href="https://forum.obsidian.md/t/which-ai-integrations-do-you-use-for-your-vault-and-which-would-be-best-for-my-workflow/87117"
					>a forum member in 2024</a
				>
				and
				<a href="https://insideview.ie/2025/07/16/using-summertime-to-dive-into.html"
					>Bernie Goldbach in 2025</a
				>. Copilot can
				<a href="https://github.com/logancyang/obsidian-copilot/blob/master/docs/relevant-notes.md"
					>show related notes too</a
				>, but only with a separate desktop app called Miyo.
			</p>
		</div>
	</div>

	<h2>Some agents start out free to edit your notes</h2>
	<p>
		That is convenient once you trust one, but it is worth knowing before the first request. Make a
		copy of your vault first, and choose the asking mode while you learn what the agent does.
	</p>
	<ul>
		<li>
			<strong>Claude Code</strong> starts in
			<a href="https://code.claude.com/docs/en/permission-modes">auto mode</a>, which edits files in
			the folder without asking and has a second model check riskier actions. Manual mode asks.
		</li>
		<li>
			<strong>Codex</strong>
			<a href="https://learn.chatgpt.com/docs/agent-approvals-security.md"
				>starts read-only in an ordinary folder</a
			>, but edits without asking in one kept under version control with git, once you have trusted
			it.
		</li>
		<li>
			<strong>Claudian</strong> starts Claude
			<a href="https://github.com/YishenTu/claudian/blob/2.3.64/src/app/settings/defaultSettings.ts"
				>in auto mode</a
			>
			and lets Codex
			<a href="https://github.com/YishenTu/claudian/blob/2.3.64/src/providers/codex/config.ts"
				>edit anywhere in the vault</a
			>, even in the mode called “Ask for approval”.
		</li>
		<li>
			<strong>Copilot</strong> starts Claude, Codex and
			<a
				href="https://github.com/logancyang/obsidian-copilot/blob/4.2.0/apps/obsidian/src/agentMode/backends/opencode/OpencodeBackend.ts"
				>OpenCode</a
			>
			in Safe, which
			<a
				href="https://github.com/logancyang/obsidian-copilot/blob/4.2.0/apps/obsidian/src/agentMode/backends/codex/CodexBackend.ts"
				>asks before edits according to its code</a
			>, although
			<a href="https://github.com/logancyang/obsidian-copilot/blob/master/docs/permissions.md"
				>one of its help pages</a
			>
			says Codex may edit without asking.
		</li>
	</ul>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From the documentation of
		<a href="https://code.claude.com/docs/en/setup">Claude Code</a>
		(<a href="https://code.claude.com/docs/en/permission-modes">modes</a>,
		<a href="https://github.com/anthropics/claude-code/blob/main/LICENSE.md">license</a>) and
		<a href="https://github.com/openai/codex">Codex</a>, the
		<a href="https://github.com/YishenTu/claudian">Claudian readme</a> and
		<a href="https://community.obsidian.md/plugins/realclaudian">plugin page</a>, Copilot’s pages on
		<a
			href="https://github.com/logancyang/obsidian-copilot/blob/master/docs/agent-mode-and-tools.md"
			>chat</a
		>
		and
		<a href="https://github.com/logancyang/obsidian-copilot/blob/master/docs/permissions.md"
			>permissions</a
		>
		and its <a href="https://community.obsidian.md/plugins/copilot">plugin page</a>, and Smart
		Connections’
		<a href="https://community.obsidian.md/plugins/smart-connections">plugin page</a>. OpenAI’s help
		says Codex is
		<a href="https://help.openai.com/en/articles/11369540"
			>included in every ChatGPT plan, even the free one</a
		>, though its readme names only paid ones. Steering an agent from a phone is covered by
		<a href="https://code.claude.com/docs/en/remote-control">Anthropic</a> and
		<a href="https://openai.com/index/work-with-codex-from-anywhere/">OpenAI</a>. Copilot’s paid
		Plus plan was
		<a href="https://www.obsidiancopilot.com/en/pricing">listed at about $15 a month</a>, with
		discounts, and Smart Connections’ Pro tier at
		<a href="https://smartconnections.app/pro-plugins/">$30 a month or $299 a year</a>, when we
		checked. Both
		<a href="https://code.claude.com/docs/en/data-usage">Anthropic</a> and
		<a
			href="https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance"
			>OpenAI</a
		> may train on what personal accounts send, depending on a setting you can turn off.
	</p>

	<h2>Some of these are much busier than others</h2>
	<div class="releases">
		{#each releases as { name, id, days, note }}
			<div class="row">
				<b><a href="/plugins/{id}">{name}</a>{#if note}<span> {note}</span>{/if}</b>
				<PointChart
					at={days.map(along)}
					describe={(index) => ({ value: 'New release', note: `${name}, ${dateOf(days[index])}` })}
					label="Days in 2026 with a new release of {name}: {days.length}, the last on {dateOf(
						days[days.length - 1]
					)}"
					class="track"
					let:index
				>
					{#each days as day, i}
						<i class:on={i === index} style="left: {along(day) * 100}%"></i>
					{/each}
				</PointChart>
			</div>
		{/each}
		<div class="row months">
			<span />
			<div class="track"><span>January 2026</span><span>July</span><span>December</span></div>
		</div>
	</div>
	<p class="mt-5">
		Smart Composer
		<a href="https://community.obsidian.md/plugins/smart-composer"
			>says it is not under active development</a
		>, so we would not start with it, although it still installs and lists community forks. Frequent
		releases also mean that menus and settings change quickly, and much advice written before autumn
		2026 describes an older Copilot.
	</p>
	<p class="small">
		Each dot is a day with a release, from our daily records. Claudian and Agent Client are shown
		from after they joined Obsidian’s plugin list in May.
	</p>

	<h2>What people ran into</h2>
	<ul>
		<li>
			Nolen Jonker
			<a
				href="https://www.xda-developers.com/tried-claude-code-vs-code-local-llm-as-note-taking-app-only-one-worked/"
				>compared Claude Code with a local model for note taking</a
			> and preferred Claude Code, because searching with the local setup matched file names rather than
			what was in the notes. That was one model on one computer.
		</li>
		<li>
			Jonker also noted that an agent working on the folder
			<a
				href="https://www.xda-developers.com/these-tools-turn-my-obsidian-vault-into-second-brain-without-touching-plugins/"
				>does not know to update links when it renames a note</a
			>, which is a good reason to have it rename through Obsidian’s command line interface.
		</li>
		<li>
			sutero found that Claudian
			<a href="https://note.com/sutero/n/ncdf112dba547?hl=en"
				>did not link new notes until told to in an instructions file</a
			>, and was watching how much of the plan it used up.
		</li>
		<li>
			Eleanor Konik, writing about an earlier Claudian,
			<a href="https://www.eleanorkonik.com/p/claude-obsidian-got-a-level-up"
				>preferred Claude Code in a terminal panel</a
			> and recommends saving a version of the vault with git after each change, so that it can be rolled
			back. Remember that Codex edits more freely in a folder that uses git.
		</li>
		<li>
			Simon Späti
			<a href="https://www.ssp.sh/brain/using-obsidian-with-ai/"
				>keeps AI-written text out of the main vault</a
			>, because it makes it hard to tell later what you wrote yourself.
		</li>
	</ul>

	<h2>How to try each one</h2>
	<div class="three">
		<div>
			<h3>An agent on your folder</h3>
			<p>
				Install <a href="https://code.claude.com/docs/en/setup">Claude Code</a> or
				<a href="https://github.com/openai/codex">Codex</a>. In a desktop app, open your vault as
				the folder to work in and pick the mode that asks. In a terminal, go to the vault folder and
				run one of these:
			</p>
			<pre class="wrap">claude --permission-mode manual</pre>
			<pre class="wrap">codex --sandbox read-only --ask-for-approval on-request</pre>
			<p>Then paste this:</p>
			<pre
				class="wrap">Look through this Obsidian vault and tell me how it is organized. Do not change anything yet. When I ask for changes, rename or move notes only with the Obsidian command line interface so that links keep working.</pre>
			<p class="small">
				For the last part, turn on Command line interface in
				<a href="https://obsidian.md/help/cli">Obsidian’s general settings</a> and “Automatically
				update internal links” under Files and links, and keep Obsidian open.
			</p>
		</div>
		<div>
			<h3>Copilot or Claudian</h3>
			<p>
				For Copilot, install it, open Settings, then Copilot, Basic and Agents, and set up OpenCode,
				Claude or Codex. For a local model, choose OpenCode, start Ollama or LM Studio, and add the
				model on the BYOK tab, because Claude and Codex cannot use it. Then run <code
					>Open Copilot Chat window</code
				> and check that it says Safe.
			</p>
			<p>
				Claudian needs Obsidian 1.13 or later, and Claude Code or Codex already installed. For
				Claude, switch the permission mode to Manual. Codex has to be turned on under Settings,
				Claudian, Providers. Set its Sandbox to Read only and choose “Ask for approval”, because
				otherwise it edits notes without asking.
			</p>
		</div>
		<div>
			<h3>Smart Connections</h3>
			<p>
				Install and enable it, and let it finish reading your vault. Then open any note and run
				<code>Open: Connection view</code> from the command palette.
			</p>
		</div>
	</div>

	<h2>Other options</h2>
	<ul>
		<li>
			<strong>If you use several agents,</strong>
			<a href="/plugins/agent-client">Agent Client</a> connects
			<a href="https://github.com/rait-09/obsidian-agent-client">eleven preset ones and others</a>
			on desktop, and shows their permission requests in Obsidian.
		</li>
		<li>
			<strong>If you hoped to use Gemini for free,</strong> Google’s
			<a
				href="https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/"
				>Gemini CLI stopped serving free and consumer-plan users in June 2026</a
			>
			in favor of its Antigravity CLI, which Claudian can run.
			<a href="/plugins/gemini-scribe">Gemini Scribe</a> still takes a
			<a href="https://community.obsidian.md/plugins/gemini-scribe">Gemini API key</a>, as well as
			Ollama and several other providers, and is the one agent plugin here that also runs on phones.
		</li>
		<li>
			<strong>If you want to chat inside a note,</strong>
			<a href="/plugins/chatgpt-md">ChatGPT MD</a>
			<a href="https://community.obsidian.md/plugins/chatgpt-md"
				>works with cloud or local models and on phones</a
			>.
			<a href="/plugins/obsidian-textgenerator-plugin">Text Generator</a> is built around templates,
			but has
			<a href="https://community.obsidian.md/plugins/obsidian-textgenerator-plugin"
				>had no release for months</a
			>.
		</li>
		<li>
			<strong>If you want a desktop AI app to reach your vault through MCP,</strong>
			<a href="/plugins/mcp-tools-istefox">MCP Connector</a> and
			<a href="/plugins/obsidian-local-rest-api">Local REST API with MCP</a> both
			<a href="https://community.obsidian.md/plugins/mcp-tools-istefox"
				>do it from inside Obsidian</a
			>
			<a href="https://community.obsidian.md/plugins/obsidian-local-rest-api">on a computer</a>.
			Our guide to <a href="/guides/connect-ai">connecting an AI app</a> has the steps, and explains
			when you don’t need MCP.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Obsidian’s <a href="https://obsidian.md/roadmap/">roadmap</a> lists its own MCP connection as in active
		development, which could replace the two plugins above. We would be more confident between Claudian
		and Copilot with more accounts from people who have used the current Copilot for a few months, and
		we would change the related-notes pick if Smart Connections went quiet or its free part shrank further.
	</p>
</GuideLayout>

<style>
	.question {
		margin-bottom: 10px;
		font-size: 20px;
		font-weight: 600;
	}
	figure .answers {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.hit {
		display: flex;
		justify-content: space-between;
		gap: 10px;
		padding: 6px 0;
		border-bottom: 1px solid hsl(var(--border));
	}
	.diff {
		margin-top: 10px;
	}
	.diff s {
		color: hsl(var(--foreground) / 0.75);
	}
	.releases {
		margin-top: 18px;
	}
	.row {
		display: grid;
		grid-template-columns: 180px minmax(0, 1fr);
		align-items: center;
		gap: 14px;
		min-height: 34px;
		border-top: 1px solid hsl(var(--border));
	}
	.row b {
		font-size: 15px;
		font-weight: 600;
	}
	.row b span {
		margin-left: 6px;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
		font-weight: 400;
	}
	.row :global(.track) {
		height: 30px;
		margin-right: 8px;
	}
	.row i {
		position: absolute;
		top: 10px;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		background: #c2540f;
		transform: translateX(-50%);
	}
	.row i.on {
		z-index: 1;
		background: hsl(var(--foreground));
		transform: translateX(-50%) scale(1.4);
	}
	.months .track {
		display: flex;
		justify-content: space-between;
		height: auto;
		color: hsl(var(--muted-foreground));
		font-size: 13px;
	}
	@media (max-width: 860px) {
		figure .answers {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 600px) {
		.row {
			grid-template-columns: 104px minmax(0, 1fr);
		}
		.row b {
			font-size: 13px;
		}
	}
</style>
