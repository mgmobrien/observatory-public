<script lang="ts">
	import Compare from '$lib/guides/Compare.svelte';
	import Confidence from '$lib/guides/Confidence.svelte';
	import CopyBlock from '$lib/guides/CopyBlock.svelte';
	import GuideLayout from '$lib/guides/GuideLayout.svelte';
	import MonthlyReleases from '$lib/guides/MonthlyReleases.svelte';
	import type { SourceGroup } from '$lib/guides/guides';

	const link = {
		cli: 'https://obsidian.md/help/cli',
		headless: 'https://obsidian.md/help/sync/headless',
		recovery: 'https://obsidian.md/help/plugins/file-recovery',
		roadmap: 'https://obsidian.md/roadmap/',
		skills: 'https://github.com/kepano/obsidian-skills',
		modes: 'https://code.claude.com/docs/en/permission-modes',
		setup: 'https://code.claude.com/docs/en/setup',
		rewind: 'https://code.claude.com/docs/en/checkpointing',
		claudeData: 'https://code.claude.com/docs/en/data-usage',
		claudeRemote: 'https://code.claude.com/docs/en/remote-control',
		claudeWeb: 'https://code.claude.com/docs/en/claude-code-on-the-web',
		extensions: 'https://support.claude.com/en/articles/10949351',
		connectors: 'https://support.claude.com/en/articles/11175166',
		codex: 'https://github.com/openai/codex',
		codexModes: 'https://learn.chatgpt.com/docs/agent-approvals-security.md',
		codexMcp: 'https://learn.chatgpt.com/docs/extend/mcp',
		codexCloud: 'https://learn.chatgpt.com/docs/cloud',
		codexPhone: 'https://openai.com/index/work-with-codex-from-anywhere/',
		chatgptMcp: 'https://developers.openai.com/api/docs/guides/developer-mode',
		chatgptTunnel: 'https://developers.openai.com/plugins/deploy/connect-chatgpt',
		openaiData:
			'https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance',
		connector: 'https://github.com/istefox/obsidian-mcp-connector',
		connectorOverwrite: 'https://forum.obsidian.md/t/mcp-connector-an-mcp-server-that-runs-inside-obsidian/117465/5',
		rest: 'https://github.com/coddingtonbear/obsidian-local-rest-api',
		mcpvault: 'https://github.com/bitbonsai/mcpvault',
		filesystem: 'https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem',
		mcpObsidian: 'https://github.com/MarkusPfundstein/mcp-obsidian',
		dubois: 'https://www.dsebastien.net/obsidian-ai-plugins/',
		jonker: 'https://www.xda-developers.com/hooked-up-claude-to-obsidian-without-setting-up-mcp/',
		jonkerFix: 'https://www.xda-developers.com/added-one-thing-to-claude-obsidian-setup-and-wikilinks-stopped-breaking/',
		rigarcia: 'https://forum.obsidian.md/t/plugin-cortex-an-ai-obsidian-vault-agent-powered-by-claude-code/112430/6',
		gandalf: 'https://forum.obsidian.md/t/design-your-vault-for-ai-orientation-not-just-human-navigation/112010/6',
		vombatidae: 'https://forum.obsidian.md/t/design-your-vault-for-ai-orientation-not-just-human-navigation/112010/5',
		lilsizzle: 'https://forum.obsidian.md/t/open-source-agent-skill-for-obsidian-cli-prevents-13-silent-failures/111169/2',
		jackal: 'https://forum.obsidian.md/t/open-source-agent-skill-for-obsidian-cli-prevents-13-silent-failures/111169',
		lakshan: 'https://forum.obsidian.md/t/obsidian-mcp-servers-experiences-and-recommendations/99936/7',
		martineau: 'https://zander.wtf/blog/obsidian-mcp-pi/'
	};

	const options = [
		'Agent on the folder',
		'Obsidian’s command line',
		'Server inside Obsidian',
		'Server on the folder',
		'Phone or web chat'
	];
	const rows = [
		['Must Obsidian be open?', 'No', 'Yes, and it starts it if needed', 'Yes, on a computer', 'No', 'Depends on the route below'],
		['Beyond reading and writing files', 'Nothing by itself', 'Updates links on a move, lists backlinks, restores old versions, runs commands', 'Updates links on a move, uses Obsidian’s own search and properties, and can run commands', 'Can be locked to reading only', 'Lets you ask away from your desk'],
		['What it can change', 'Any file the agent can reach', 'Anything in the app, including by running code', 'Notes, and Obsidian commands: any of them with Local REST API, only ones you allow with MCP Connector', 'Notes in the folder you give it, or nothing', 'Whatever the computer or copy it reaches allows'],
		['What it needs', 'An app that opens folders', 'The same, plus a setting in Obsidian', 'A plugin and a key', 'Node.js and a few lines of setup', 'A computer left on, a GitHub copy, or a server online'],
		['If a note is deleted', 'May be gone for good', 'Trash by default, unless told to delete permanently', 'MCP Connector follows your Obsidian setting for one file but deletes a whole folder permanently unless told to use the trash. Local REST API follows the setting too, unless told to delete permanently', 'MCPVault deletes permanently unless told otherwise', 'As the route behind it']
	];

	/** Versions per month in 2026, to December 23, from our daily records. */
	const releases = [
		{ name: 'Local REST API with MCP', id: 'obsidian-local-rest-api', months: [4, 2, 3, 2, 8, 1, 8, 1, 3, 4, 1, 0] },
		{ name: 'MCP Connector', id: 'mcp-tools-istefox', months: [0, 0, 0, 0, 14, 23, 26, 13, 5, 17, 0, 1] },
		{ name: 'Semantic Notes Vault MCP', id: 'semantic-vault-mcp', months: [0, 0, 0, 0, 7, 3, 6, 0, 2, 1, 0, 1] }
	];

	const agentPrompt = `This folder is my Obsidian vault. Read and search the files directly. Rename or move notes only with the "obsidian" command line tool, run from this folder, so that links are updated. Don't use its eval command, and don't use the overwrite or permanent flags. Start by telling me how the vault is organized, without changing anything.`;
	const skillsClaude = `claude plugin marketplace add obsidianmd/obsidian-skills
claude plugin install obsidian@obsidian-skills`;
	const restClaude = `claude mcp add --transport http --scope user obsidian http://127.0.0.1:27123/mcp/ --header "Authorization: Bearer YOUR_KEY"`;
	const restCodex = `export OBSIDIAN_API_KEY=YOUR_KEY
codex mcp add obsidian --url http://127.0.0.1:27123/mcp/ --bearer-token-env-var OBSIDIAN_API_KEY
codex`;
	const vaultClaude = `claude mcp add --scope user obsidian-readonly -- npx -y @bitbonsai/mcpvault@0.20.0 "/path/to/your/vault" --read-only`;
	const vaultCodex = `codex mcp add obsidian-readonly -- npx -y @bitbonsai/mcpvault@0.20.0 "/path/to/your/vault" --read-only`;
	const vaultJson = `{
  "mcpServers": {
    "obsidian-readonly": {
      "command": "npx",
      "args": ["-y", "@bitbonsai/mcpvault@0.20.0", "/path/to/your/vault", "--read-only"]
    }
  }
}`;

	const sources: SourceGroup[] = [
		{
			name: 'Obsidian',
			links: [
				['Command line interface', link.cli],
				['Headless Sync', link.headless],
				['File recovery', link.recovery],
				['Roadmap', link.roadmap],
				['Official agent skills', link.skills]
			]
		},
		{
			name: 'Claude',
			links: [
				['Claude Code setup', link.setup],
				['Permission modes', link.modes],
				['What rewinding covers', link.rewind],
				['Data use', link.claudeData],
				['Remote Control', link.claudeRemote],
				['Claude Code on the web', link.claudeWeb],
				['Desktop extensions', link.extensions],
				['Custom connectors', link.connectors]
			]
		},
		{
			name: 'ChatGPT and Codex',
			links: [
				['Codex', link.codex],
				['Codex approvals', link.codexModes],
				['Codex and MCP', link.codexMcp],
				['Codex cloud', link.codexCloud],
				['Codex from a phone', link.codexPhone],
				['Custom MCP servers in ChatGPT', link.chatgptMcp],
				['Connecting a private server', link.chatgptTunnel],
				['OpenAI data use', link.openaiData]
			]
		},
		{
			name: 'MCP servers',
			links: [
				['MCP Connector readme', link.connector],
				['Local REST API with MCP readme', link.rest],
				['MCPVault readme', link.mcpvault],
				['Filesystem server readme', link.filesystem],
				['mcp-obsidian readme', link.mcpObsidian]
			]
		},
		{
			name: 'People who tried them',
			links: [
				['Sébastien Dubois, updated November 2026', link.dubois],
				['Nolen Jonker, no MCP, April 2026', link.jonker],
				['Nolen Jonker, broken links, May 2026', link.jonkerFix],
				['rigarcia, April 2026', link.rigarcia],
				['Vombatidae, March 2026', link.vombatidae],
				['gandalf-bro, March 2026', link.gandalf],
				['JackalX, February 2026', link.jackal],
				['lilsizzle, February 2026', link.lilsizzle],
				['lakshan, June 2025', link.lakshan],
				['MCP Connector’s developer on a lost note, August 2026', link.connectorOverwrite],
				['Zander Martineau, September 2026', link.martineau]
			]
		},
		{
			name: 'Our own data',
			links: [
				['Local REST API releases and downloads', '/plugins/obsidian-local-rest-api'],
				['MCP Connector releases and downloads', '/plugins/mcp-tools-istefox'],
				['Semantic Notes Vault MCP releases and downloads', '/plugins/semantic-vault-mcp']
			]
		}
	];
</script>

<GuideLayout slug="connect-ai" {sources}>
	<svelte:fragment slot="lead"
		>If your AI app can open a folder, as Claude Code, Codex and their desktop apps can, open your
		vault folder with it and skip MCP, adding Obsidian’s command line tool when it needs to rename
		or move notes. If it can’t, connect it with an Obsidian MCP server: a plugin inside Obsidian
		if you want the app’s features, or a read-only server on the folder if it should never change
		anything.</svelte:fragment
	>

	<p>
		MCP, the Model Context Protocol, is a common plug that lets an AI app use tools another
		program offers, such as “search my notes” or “edit this file”.
	</p>

	<figure>
		<p class="key">
			<span><i class="closed"></i>Works with Obsidian closed</span>
			<span><i class="open"></i>Obsidian must be running</span>
		</p>
		<div class="routes">
			<a href="#folder" class="route closed">
				<b>AI app that opens folders</b><span aria-hidden="true">→</span>
				<span>reads the files</span><span aria-hidden="true">→</span><b>Your vault</b>
			</a>
			<a href="#cli" class="route open">
				<b>The same app</b><span aria-hidden="true">→</span>
				<span>types <code>obsidian</code> commands</span><span aria-hidden="true">→</span><b>Obsidian, then your vault</b>
			</a>
			<a href="#plugin-server" class="route open">
				<b>AI app that uses MCP</b><span aria-hidden="true">→</span>
				<span>asks a plugin, with a key</span><span aria-hidden="true">→</span><b>Obsidian, then your vault</b>
			</a>
			<a href="#folder-server" class="route closed">
				<b>AI app that uses MCP</b><span aria-hidden="true">→</span>
				<span>starts a small server, read-only if you say</span><span aria-hidden="true">→</span><b>Your vault</b>
			</a>
		</div>
		<figcaption class="small">
			A chat on the web or a phone can’t use any of these directly, so
			<a href="#phone">it needs another route</a>.
			We have not tested any of them ourselves.
		</figcaption>
	</figure>

	<div class="three four picks">
		<div>
			<h2 id="folder">Open the folder</h2>
			<p>
				A vault is a folder of text files, so an agent such as
				<a href={link.setup}>Claude Code</a> or <a href={link.codex}>Codex</a> can read, search and
				edit it with nothing installed in Obsidian.
			</p>
			<Confidence level="Fairly confident" />
			<p class="small">
				<a href={link.dubois}>Sébastien Dubois</a> sees little need for plugins because these tools
				work on the folder, <a href={link.jonker}>Nolen Jonker</a> gave Claude’s desktop app the
				folder instead of setting up an Obsidian server, and <a href={link.rigarcia}>one forum member</a> has
				Claude maintain a whole vault from a terminal. The catch Jonker hit is that renaming files
				this way <a href={link.jonkerFix}>broke half the links on their dashboards</a>.
			</p>
		</div>
		<div>
			<h2 id="cli">Add the command line for moves</h2>
			<p>
				<a href={link.cli}>Obsidian’s command line interface</a> comes with the app. Its
				<code>move</code> and <code>rename</code> commands update links if that setting is on, and
				it can also list backlinks, read File recovery and Sync history, and restore an old
				version.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				The documentation is clear, and <a href={link.lilsizzle}>lilsizzle</a>, using
				JackalX’s instructions for the commands, found it working well on a vault of 18,876 files. <a href={link.jackal}>JackalX</a> reported in February 2026
				that some commands returned empty or wrong results without an error, which lilsizzle said
				a newer version by then reported as errors.
			</p>
		</div>
		<div>
			<h2 id="plugin-server">For MCP with Obsidian’s features, use a plugin</h2>
			<p>
				<a href="/plugins/mcp-tools-istefox">MCP Connector</a> is the one we would set up, because
				it <a href={link.connector}>has buttons that configure Claude, Codex and other apps</a>,
				can give each its own key and leaves Obsidian commands switched off.
				<a href="/plugins/obsidian-local-rest-api">Local REST API with MCP</a> is the older and far
				more downloaded one, and suits you if scripts need the vault too.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests mostly on the two readmes. Local REST API has about 930,000 reported downloads
				against MCP Connector’s 83,000, though downloads include updates and are not people.
				Neither has many user accounts yet.
			</p>
		</div>
		<div>
			<h2 id="folder-server">For read-only, serve the folder</h2>
			<p>
				<a href={link.mcpvault}>MCPVault</a> understands tags and properties, and with
				<code>--read-only</code> it offers no tool that changes anything. The MCP project’s own
				<a href={link.filesystem}>filesystem server</a> has the same switch if you want nothing
				specific to Obsidian. Both had releases in December 2026.
			</p>
			<Confidence level="Leaning this way" />
			<p class="small">
				This rests on their documentation and published code, and we found no user accounts we
				could count. The limit covers only the server’s tools, so an agent that can also open the
				folder itself is not held back by it. MCP Connector can also limit a key to chosen tools, and
				Semantic Notes Vault MCP has a read-only mode, if you want Obsidian’s features too.
			</p>
		</div>
	</div>

	<h2>How they compare</h2>
	<Compare {options} {rows} />
	<p class="small mt-3">
		From <a href={link.cli}>Obsidian’s command line page</a>, the readmes of
		<a href={link.connector}>MCP Connector</a>, <a href={link.rest}>Local REST API</a> and
		<a href={link.mcpvault}>MCPVault</a>, and the pages under <a href="#phone">phones</a>.
	</p>

	<h2>What it can overwrite, and what leaves your computer</h2>
	<p>
		An agent with write access can replace a whole note with a few lines, move files, delete them
		and change many at once. MCP Connector’s developer described a user who
		<a href={link.connectorOverwrite}>nearly lost an 18 KB note twice</a> when an assistant meant to
		add a line and wrote that line over everything. Version 2.4.0 added a guard
		against overwriting a note the assistant hasn’t just read, which you turn on by ticking
		“Require a write precondition” under MCP Tools in its settings and pressing Save. The same plugin can also delete a whole folder for good.
	</p>
	<ul>
		<li>
			<strong>Back up first</strong>, ideally by one of the ways in our guide to
			<a href="/guides/back-up-and-undo">backing up and undoing mistakes</a>, or at least by copying
			the whole vault folder somewhere the agent can’t reach. Don’t count on undo, because
			<a href={link.recovery}>File recovery</a> covers only notes and canvases, for seven days by
			default, and Claude Code’s rewind
			<a href={link.rewind}>misses files changed only by commands</a>.
		</li>
		<li>
			<strong>Choose a mode that asks.</strong> Claude Code
			<a href={link.modes}>starts in auto mode</a>, which edits without asking, and Codex
			<a href={link.codexModes}>does too in a folder kept in git</a> once you have trusted it, while
			in other folders it starts read-only.
		</li>
		<li>
			<strong>What the AI reads is sent to the company that runs it</strong>, including search
			results, unless the model runs on your computer. A server that says nothing leaves your
			machine is speaking only for itself. <a href={link.claudeData}>Anthropic</a> and
			<a href={link.openaiData}>OpenAI</a> may train on what personal accounts send, depending on a
			setting you can turn off, and other companies have their own terms.
		</li>
		<li>
			<strong>A server’s key opens your vault.</strong> Any program that gets it can read and change
			your notes while Obsidian is running. It sits in your AI app’s settings, and the plugin keeps
			it <a href={link.rest}>inside the vault’s settings folder</a>, so think about who receives
			that folder when you sync or share the vault. Leave the server listening only on your own
			computer.
		</li>
		<li>
			<strong>Text in your notes can give orders.</strong> A saved web page may hide instructions
			that an assistant follows, so keep clippings away from an agent that can write or reach the
			internet. MCP Connector has a tool that fetches web addresses, so an agent connected to it can
			reach the internet. To stop that, select your app’s key under Access control, tick
			“Limit to specific tools” under Tool Loading, which starts with nothing ticked, and tick each tool
			the agent should have. Leave out <code>fetch</code>, and <code>execute_template</code> if you use
			Templater.
		</li>
	</ul>
	<p>
		Our <a href="/guides/second-brain">guide to a vault for AI</a> shows how to let an assistant
		write in only one folder.
	</p>

	<h2>Set it up</h2>
	<h3>The folder, with the command line</h3>
	<p>
		Claude Code <a href={link.setup}>needs a paid Claude plan or an API account</a>, while Codex
		comes with ChatGPT plans, as our <a href="/guides/ai-plugins">AI plugin guide</a> explains.
		In Claude’s or ChatGPT’s desktop app, choose your vault folder for Claude Code or Codex, and
		pick the mode that asks. In a terminal, go to the folder and run <code
			>claude --permission-mode manual</code
		>
		or <code>codex --sandbox read-only --ask-for-approval on-request</code>. In Claude’s chat, you
		can instead install the Filesystem <a href={link.extensions}>desktop extension</a> and give it
		the folder. It can change and overwrite files there, so back up first and keep approval on for each
		write.
	</p>
	<p>
		For moves, update Obsidian with installer 1.12.7 or later, turn on Settings, General,
		<strong>Command line interface</strong> and follow the prompt, turn on “Automatically update
		internal links” under Files and links, and restart the terminal. Then paste this to the agent:
	</p>
	<CopyBlock name="the first request" text={agentPrompt} wrap />
	<p class="gap">
		These words are a request and don’t block anything. The command line can do whatever Obsidian can,
		so read each <code>obsidian</code> command before you approve it, and don’t let the app stop
		asking about them.
	</p>
	<p class="gap">
		Obsidian also publishes <a href={link.skills}>skills that teach agents</a> its formats and these
		commands. For Claude Code, run the two lines below. The same page has the steps for Codex,
		ChatGPT and other apps.
	</p>
	<CopyBlock name="the Claude Code skills commands" text={skillsClaude} />

	<h3 class="gap">A plugin server</h3>
	<p>
		In Settings, Community plugins, Browse, install and enable <strong>MCP Connector</strong>. Open
		its settings and find Access control, where a token called Default is waiting. Press
		<strong>.mcpb</strong> and drag the file onto Claude’s desktop app, press
		<strong>Codex</strong> and choose “Install into user Codex config”, or press
		<strong>Claude Code</strong> and run the copied command. Other apps use “Copy config”. Then restart the app,
		keep the vault open and ask the app to call <code>get_server_info</code>.
	</p>
	<p>
		For <strong>Local REST API with MCP</strong>, install and enable it, switch on “Enable HTTP
		server” in its settings and copy the API key. This plain address keeps to your own computer and
		avoids trusting the plugin’s certificate. Run the lines for your app with your key in place of
		<code>YOUR_KEY</code>. The Codex lines are for Mac or Linux, and the variable must be set each
		time you start Codex. A key typed into these commands stays in your shell history. This server lets
		the app run any Obsidian command, including ones other plugins add, and the plugin has no switch to
		turn that off.
	</p>
	<CopyBlock name="the Claude Code command for Local REST API" text={restClaude} wrap />
	<CopyBlock name="the Codex commands for Local REST API" text={restCodex} wrap />
	<p class="gap">
		Many older tutorials install a separate program such as
		<a href={link.mcpObsidian}>mcp-obsidian</a> to talk to this plugin, which you no longer need
		because the plugin <a href={link.rest}>has MCP built in</a>.
	</p>

	<h3 class="gap">A read-only server on the folder</h3>
	<p>
		Install <a href={link.mcpvault}>Node.js 22.12 or later</a>, then use whichever block fits your
		app, with your vault’s full path. The last one goes in the settings file of Claude’s desktop app
		and of many other apps that start local servers. If that file already has an
		<code>mcpServers</code> list, add only the <code>obsidian-readonly</code> entry to it instead of
		replacing the file, then restart the app. The version number is fixed so that MCPVault itself
		doesn’t change unnoticed, though the packages it builds on still can.
	</p>
	<CopyBlock name="the Claude Code command for MCPVault" text={vaultClaude} wrap />
	<CopyBlock name="the Codex command for MCPVault" text={vaultCodex} wrap />
	<CopyBlock name="the settings file entry for MCPVault" text={vaultJson} />
	<p class="gap">
		If you remove <code>--read-only</code>, know that its delete tool
		<a href={link.mcpvault}>deletes permanently by default</a> and its move tool reports affected
		links without rewriting them.
	</p>

	<h2 id="phone">From a phone or a web chat</h2>
	<p>
		A web chat connects to MCP servers over the internet, not to your computer. Claude’s
		<a href={link.connectors}>custom connectors</a> call from Anthropic’s servers and need a public
		HTTPS address, and ChatGPT takes a <a href={link.chatgptMcp}>server address added on the web</a>,
		with a <a href={link.chatgptTunnel}>tunnel option for private servers</a>. That leaves these
		routes, from easiest to hardest.
	</p>
	<ul>
		<li>
			<strong>Steer an agent on your computer</strong> from the
			<a href={link.claudeRemote}>Claude app</a> or the
			<a href={link.codexPhone}>ChatGPT app</a>. The computer has to stay on, and Claude’s
			version needs a paid plan.
		</li>
		<li>
			<strong>Let a cloud agent work on a copy.</strong> If your vault is in GitHub,
			<a href={link.claudeWeb}>Claude Code on the web</a> or
			<a href={link.codexCloud}>Codex in the cloud</a> can edit it and offer the changes as a pull
			request, with your computer off. Claude’s needs a paid plan. First check that the copy leaves
			out <code>.obsidian/plugins</code>, because plugins keep their keys there, including both
			servers above. If a key has already been pushed, replace it.
		</li>
		<li>
			<strong>Stay inside Obsidian.</strong> Some
			<a href="/guides/ai-plugins">AI plugins have a chat that works on phones</a>.
		</li>
		<li>
			<strong>Run your own server online.</strong>
			<a href={link.martineau}>Zander Martineau</a> keeps a copy of the vault on a Raspberry Pi with
			<a href={link.headless}>Obsidian’s headless Sync client</a>, which is in open beta and needs a
			Sync subscription, and reaches it from Claude behind a sign-in. A public server needs real
			care, and Martineau keeps approval for each write turned on.
		</li>
	</ul>

	<h2>Where people got stuck</h2>
	<ul>
		<li>
			<a href={link.vombatidae}>Vombatidae</a> found updates slow and unreliable through Local REST API and a separate MCP
			server, before that plugin had its own, and had Claude write scripts that change the files instead.
			<a href={link.gandalf}>gandalf-bro</a> replied that treating the vault as plain files makes
			writing much less painful, and leaves Obsidian for templates and Dataview.
		</li>
		<li>
			<a href={link.jonkerFix}>Jonker’s fix for broken links</a> was a note of rules in the vault,
			including to look for incoming links before renaming anything.
		</li>
		<li>
			<a href={link.lakshan}>lakshan</a> was disappointed by summaries over close to 4,000 notes
			through MCP in 2025, and put it down to limits on how much the model could take in.
		</li>
	</ul>

	<h2>The three most downloaded MCP plugins are all being updated</h2>
	<MonthlyReleases rows={releases} start={2026} />
	<p class="small mt-3">
		Versions per month in 2026, to December 23, from our daily records. Everything already listed on
		a plugin’s first day in the records counts once, and MCP Connector and
		<a href="/plugins/semantic-vault-mcp">Semantic Notes Vault MCP</a> first appear in May. Frequent
		releases also mean that buttons move, so trust the plugin’s own readme over older tutorials.
	</p>

	<h2>Other options</h2>
	<ul>
		<li>
			<a href="/plugins/semantic-vault-mcp">Semantic Notes Vault MCP</a> is another server inside
			Obsidian, with search by meaning and by following links.
		</li>
		<li>
			If you would rather chat beside your notes than connect an outside app, see
			<a href="/guides/ai-plugins">which AI plugin to use</a>.
		</li>
	</ul>

	<h2>What would change this advice</h2>
	<p>
		Obsidian’s <a href={link.roadmap}>roadmap</a> shows its own MCP connection as being worked on,
		for agents that can’t use its command line or headless client, and that could replace both
		plugin servers. We would be surer about MCP Connector with more accounts from people who have
		used it for months.
	</p>
</GuideLayout>

<style>
	.key {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 22px;
		margin-bottom: 10px;
		font-size: 15px;
	}
	.key i {
		display: inline-block;
		width: 14px;
		height: 14px;
		margin-right: 7px;
		border-radius: 3px;
		vertical-align: -2px;
	}
	.key i.closed {
		background: #047857;
	}
	.key i.open {
		background: #c2540f;
	}
	.routes {
		display: grid;
		gap: 10px;
	}
	.route {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.2fr) auto minmax(0, 1fr);
		align-items: center;
		gap: 14px;
		padding: 14px 16px;
		border: 1px solid hsl(var(--border));
		border-left: 8px solid;
		border-radius: 8px;
		background: hsl(var(--card));
		color: inherit;
		text-decoration: none;
	}
	.route.closed {
		border-left-color: #047857;
	}
	.route.open {
		border-left-color: #c2540f;
	}
	.route:hover {
		background: hsl(var(--muted));
	}
	.gap {
		margin-top: 26px;
	}
	@media (min-width: 861px) {
		.four {
			grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
		}
	}
	@media (max-width: 600px) {
		.route {
			grid-template-columns: minmax(0, 1fr);
			gap: 2px;
			font-size: 15px;
		}
		.route > span[aria-hidden] {
			display: none;
		}
	}
</style>
