// @ts-nocheck: this file is sent to browsers as it is
// What every custom page can use, as `observatory`. instructions.md explains it to agents.
// Pages in people's bookmarks rely on it, so add to it but never rename or remove anything.
(() => {
	// Direct connections to other computers, which the security policy doesn't cover
	for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection']) delete window[name];

	const waiting = new Map();
	let last = 0;
	const send = (message) => parent.postMessage(message, '*');

	addEventListener('message', ({ source, data }) => {
		if (source !== parent || !data) return;
		if (data.here) send({ here: true });
		if (data.dark !== undefined) document.documentElement.classList.toggle('dark', data.dark);
		const asked = waiting.get(data.id);
		if (!asked) return;
		waiting.delete(data.id);
		if (data.error) asked.reject(new Error(data.error));
		else asked.resolve(data.text);
	});

	const tellError = (error) => send({ error: String((error && error.message) || error) });
	addEventListener('error', (event) => {
		// Browsers report this harmless one whenever a page resizes something while it is measured
		if (!/ResizeObserver loop/.test(event.message)) tellError(event.message);
	});
	addEventListener('unhandledrejection', (event) => tellError(event.reason));

	addEventListener('click', (event) => {
		const link = event.target instanceof Element && event.target.closest('a[href]');
		const address = link && link.getAttribute('href').trim();
		if (event.defaultPrevented || !address) return;
		event.preventDefault();
		if (address.startsWith('#')) {
			// The browser would leave the page, because the frame has no address of its own
			const id = address.slice(1);
			let name = id;
			try {
				name = decodeURIComponent(id);
			} catch {}
			const target = document.getElementById(id) || document.getElementById(name);
			if (target) target.scrollIntoView();
			else if (!id || id === 'top') scrollTo(0, 0);
			return;
		}
		// We only follow a link while the frame has the focus, and a page can stop a click from giving it
		focus();
		send({ open: address, newTab: event.metaKey || event.ctrlKey || link.target === '_blank' });
	});

	addEventListener('securitypolicyviolation', ({ blockedURI }) =>
		tellError(`${blockedURI} is blocked, because a custom page can't load anything from other sites`)
	);

	async function get(path) {
		const text = await new Promise((resolve, reject) => {
			waiting.set(++last, { resolve, reject });
			send({ id: last, get: path });
		});
		return /\.json$/.test(path.split(/[?#]/)[0]) ? JSON.parse(text) : text;
	}

	const DAY = 86400000;
	const dayBefore = (date, days) =>
		new Date(Date.parse(date) - days * DAY).toISOString().slice(0, 10);

	const plugin = (id) => get(`/observatory/plugins/${encodeURIComponent(id)}.json`);

	async function weeks(id) {
		const [facts, compared] = await Promise.all([
			plugin(id),
			get(`/plugins/${encodeURIComponent(id)}/compared.json`)
		]);
		const { name, week, change, weeks: counts, places } = compared.plugin;
		return {
			id,
			name,
			week,
			change,
			dates: counts.map((_, i) => dayBefore(facts.dataDate, 7 * (counts.length - 1 - i))),
			downloads: counts,
			places
		};
	}

	/** Every plugin in a category, most downloaded this week first */
	async function category(id) {
		const [plugins, all] = await Promise.all([
			get(`/categories/${encodeURIComponent(id)}/plugins.json`),
			get('/observatory/page-data/following.json')
		]);
		const places = new Map(all.plugins.id.map((one, i) => [one, i]));
		return plugins
			.map(({ id, name, author, description, week, totalDownloads, subcategories, birthdate }) => {
				const i = places.get(id);
				const latest = all.plugins.latest[i];
				return {
					id,
					name,
					author,
					description,
					subcategories,
					week,
					change: all.plugins.change[i] ?? null,
					total: totalDownloads,
					firstSeen: birthdate,
					latest: latest ? { version: latest[0], date: latest[1] } : null
				};
			})
			.sort((a, b) => (b.week ?? -1) - (a.week ?? -1));
	}

	const words = (parts) =>
		(parts || [])
			.map((part) => (typeof part === 'string' ? part : (part.text ?? words(part.of))))
			.join('');
	const lines = (blocks) =>
		(blocks || []).flatMap((block) =>
			block.is === 'list' ? block.items.flatMap(lines) : [words(block.of) || block.text || '']
		);

	async function changes(id) {
		const found = await get(`/observatory/page-data/changes/${encodeURIComponent(id)}.json`);
		return {
			id,
			name: found.name,
			headline: found.summary ? found.summary.headline : null,
			versions: found.versions.map(({ version, date, prerelease, notes }) => ({
				version,
				date,
				early: Boolean(prerelease),
				notes: lines(notes).filter(Boolean)
			}))
		};
	}

	const number = (value) => (value == null ? 'unknown' : Number(value).toLocaleString('en-US'));
	const short = (value) =>
		value == null
			? 'unknown'
			: Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
	const percent = (value) => {
		if (value == null) return 'unknown';
		const rounded = Math.round(value * 100);
		return `${rounded > 0 ? '+' : rounded < 0 ? '−' : ''}${Math.abs(rounded)}%`;
	};
	const date = (value) =>
		new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

	/** An element with text in it, so that names and notes from data can never turn into code */
	function el(tag, attributes, ...children) {
		const node = document.createElement(tag);
		for (const [name, value] of Object.entries(attributes || {})) {
			if (value != null && value !== false) node.setAttribute(name, value);
		}
		node.append(...children.flat().filter((child) => child != null));
		return node;
	}

	const SVG = 'http://www.w3.org/2000/svg';
	function shape(tag, attributes, text) {
		const node = document.createElementNS(SVG, tag);
		for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
		if (text != null) node.textContent = text;
		return node;
	}

	function niceTop(value) {
		const power = 10 ** Math.floor(Math.log10(value || 1));
		return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((n) => n * power).find((n) => n >= value);
	}

	/** Lines over time: { dates, series: [{ name, values, color?, strong? }], height?, format? } */
	function chart(target, { dates, series, height = 320, format = number }) {
		const box = typeof target === 'string' ? document.querySelector(target) : target;
		const color = (i) => series[i].color || `var(--c${(i % 8) + 1})`;
		const known = series.flatMap(({ values }) => values).filter((value) => value != null);
		const top = niceTop(Math.max(1, ...known));
		const key = el(
			'div',
			{ class: 'chart-key' },
			series.map(({ name }, i) => el('span', { style: `--color:${color(i)}` }, name))
		);
		const plot = el('div', { class: 'chart' });
		const tip = el('div', { class: 'chart-tip', hidden: '' });
		box.replaceChildren(key, plot);

		const LEFT = 44;
		const BOTTOM = 24;
		const TOP = 8;
		function draw() {
			const width = Math.max(260, plot.clientWidth);
			const x = (i) => LEFT + ((width - LEFT - 8) * i) / Math.max(1, dates.length - 1);
			const y = (value) => height - BOTTOM - ((height - BOTTOM - TOP) * value) / top;
			const svg = shape('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img' });
			svg.setAttribute('aria-label', `Line chart of ${series.map(({ name }) => name).join(', ')}`);
			for (const part of [0, 0.5, 1]) {
				const at = y(top * part);
				svg.append(
					shape('line', { x1: LEFT, x2: width, y1: at, y2: at, stroke: 'var(--border)' }),
					shape('text', { x: LEFT - 8, y: at + 4, 'text-anchor': 'end' }, short(top * part))
				);
			}
			const steps = Math.min(dates.length - 1, width < 520 ? 3 : 6);
			for (let step = 0; step <= steps; step++) {
				const i = Math.round(((dates.length - 1) * step) / Math.max(1, steps));
				const anchor = step === 0 ? 'start' : step === steps ? 'end' : 'middle';
				svg.append(shape('text', { x: x(i), y: height - 4, 'text-anchor': anchor }, date(dates[i])));
			}
			series.forEach(({ values, strong }, n) => {
				let path = '';
				let open = false;
				values.forEach((value, i) => {
					if (value == null) return void (open = false);
					path += `${open ? 'L' : 'M'}${x(i).toFixed(1)} ${y(value).toFixed(1)}`;
					open = true;
				});
				svg.append(
					shape('path', {
						d: path,
						fill: 'none',
						stroke: color(n),
						'stroke-width': strong ? 3.5 : 2,
						'stroke-linejoin': 'round',
						'stroke-linecap': 'round'
					})
				);
			});
			const mark = shape('line', { y1: TOP, y2: height - BOTTOM, stroke: 'var(--muted)', visibility: 'hidden' });
			svg.append(mark);

			const show = (event) => {
				const at = event.clientX - svg.getBoundingClientRect().left;
				const i = Math.max(0, Math.min(dates.length - 1, Math.round(((at - LEFT) / (width - LEFT - 8)) * (dates.length - 1))));
				mark.setAttribute('x1', x(i));
				mark.setAttribute('x2', x(i));
				mark.setAttribute('visibility', 'visible');
				const rows = series
					.map(({ name, values }, n) => ({ name, value: values[i], n }))
					.sort((a, b) => (b.value ?? -1) - (a.value ?? -1));
				tip.replaceChildren(
					el('strong', null, date(dates[i])),
					...rows.map(({ name, value, n }) =>
						el('div', null, el('span', { style: `color:${color(n)}` }, name), el('span', null, format(value)))
					)
				);
				tip.hidden = false;
				const right = x(i) > width / 2;
				tip.style.left = right ? 'auto' : `${x(i) + 12}px`;
				tip.style.right = right ? `${width - x(i) + 12}px` : 'auto';
			};
			svg.addEventListener('pointerdown', show);
			svg.addEventListener('pointermove', show);
			svg.addEventListener('pointerleave', ({ pointerType }) => {
				// A finger always leaves, and the values should stay to be read
				if (pointerType !== 'mouse') return;
				tip.hidden = true;
				mark.setAttribute('visibility', 'hidden');
			});
			plot.replaceChildren(svg, tip);
		}
		let drawn = 0;
		new ResizeObserver(() => {
			if (plot.clientWidth !== drawn) {
				drawn = plot.clientWidth;
				draw();
			}
		}).observe(plot);
	}

	window.observatory = Object.freeze({
		get,
		plugin,
		weeks,
		category,
		changes,
		chart,
		el,
		number,
		short,
		percent,
		date,
		dayBefore
	});
})();
