// @ts-nocheck
/* Runs inside an embedded chart: shows the values under the pointer, a finger or the arrow keys.
   It loads nothing, saves nothing and tells nobody. */
(() => {
	const layouts = JSON.parse(document.getElementById('marks').textContent);
	const tip = document.getElementById('tip');
	const NS = 'http://www.w3.org/2000/svg';
	const make = (name, attributes, parent) => {
		const node = document.createElementNS(NS, name);
		for (const key in attributes) node.setAttribute(key, attributes[key]);
		return parent.appendChild(node);
	};
	document.querySelectorAll('.layout').forEach((holder, number) => {
		const marks = layouts[number];
		const svg = holder.querySelector('svg');
		if (!marks.length) return;
		const { width, height } = svg.viewBox.baseVal;
		const layer = make('g', { 'pointer-events': 'none' }, svg);
		let key = null;

		const hide = () => {
			tip.hidden = true;
			layer.replaceChildren();
			key = null;
		};
		const row = (color, name, says, strong) => {
			const line = document.createElement('div');
			if (strong) line.className = 'on';
			if (color) {
				const dot = document.createElement('i');
				dot.style.background = color;
				line.append(dot);
			}
			if (name) {
				const label = document.createElement('span');
				label.textContent = name;
				line.append(label);
			}
			const value = document.createElement('b');
			value.textContent = says;
			line.append(value);
			return line;
		};
		const place = (x, y, reach = -1) => {
			const box = svg.getBoundingClientRect();
			const scale = Math.min(box.width / width, box.height / height);
			const left = box.left + (box.width - width * scale) / 2 + x * scale;
			const top = box.top + (box.height - height * scale) / 2 + y * scale;
			tip.hidden = false;
			const beside = left + 14 + tip.offsetWidth > innerWidth - 6 ? left - 14 - tip.offsetWidth : left + 14;
			tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, beside)) + 'px';
			if (reach >= 0) {
				// Above the thing itself, or below it, so that a finger's tap still shows what it hit
				const over = top - reach * scale - tip.offsetHeight - 8;
				tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, left - tip.offsetWidth / 2)) + 'px';
				tip.style.top = Math.min(innerHeight - tip.offsetHeight - 6, over > 6 ? over : top + reach * scale + 8) + 'px';
				return;
			}
			tip.style.top = Math.max(6, Math.min(innerHeight - tip.offsetHeight - 6, top - tip.offsetHeight / 2)) + 'px';
		};
		const showTrack = (mark, column, y) => {
			const x = mark.x + (column / (mark.heads.length - 1)) * mark.width;
			const lines = mark.lines.filter((line) => line.at[column] !== null && line.says[column] !== null);
			if (!lines.length) return hide();
			const nearest = lines.reduce((a, b) => (Math.abs(b.at[column] - y) < Math.abs(a.at[column] - y) ? b : a));
			layer.replaceChildren();
			make('path', { d: `M${x} ${mark.y}V${mark.y + mark.height}`, class: 'guide' }, layer);
			make('circle', { cx: x, cy: nearest.at[column], r: 9, fill: nearest.color, class: 'spot' }, layer);
			const head = document.createElement('p');
			head.textContent = mark.heads[column];
			const sorted = [...lines].sort((a, b) => a.at[column] - b.at[column]);
			tip.replaceChildren(head, ...sorted.map((line) => row(line.name && line.color, line.name, line.says[column], line === nearest && lines.length > 1)));
			key = { mark, at: column };
			place(x, nearest.at[column]);
		};
		const showSpot = (mark, at) => {
			const [x, y, w, h, name, says] = mark.spots[at];
			layer.replaceChildren();
			make('rect', { x: x - 2, y: y - 2, width: w + 4, height: h + 4, rx: Math.min(9, w / 2), class: 'ring' }, layer);
			const head = document.createElement('p');
			head.textContent = name;
			tip.replaceChildren(head, ...(says ? [row('', '', says)] : []));
			key = { mark, at };
			place(x + w / 2, y + h / 2, h > 160 ? -1 : h / 2);
		};
		const point = (event) => {
			if (event.target.closest('a')) return hide();
			const box = svg.getBoundingClientRect();
			const scale = Math.min(box.width / width, box.height / height);
			const x = (event.clientX - box.left - (box.width - width * scale) / 2) / scale;
			const y = (event.clientY - box.top - (box.height - height * scale) / 2) / scale;
			for (const mark of marks) {
				if (mark.kind === 'track') {
					if (y < mark.y - 20 || y > mark.y + mark.height + 40 || x > mark.x + mark.width + 40) continue;
					const last = mark.heads.length - 1;
					const column = Math.max(0, Math.min(last, Math.round(((x - mark.x) / mark.width) * last)));
					return showTrack(mark, column, y);
				}
				let best = -1;
				let least = 26;
				mark.spots.forEach(([left, top, w, h], i) => {
					const away = Math.hypot(Math.max(left - x, 0, x - left - w), Math.max(top - y, 0, y - top - h));
					if (away < least) [best, least] = [i, away];
				});
				if (best >= 0) return showSpot(mark, best);
			}
			hide();
		};
		svg.addEventListener('pointermove', point);
		svg.addEventListener('pointerdown', point);
		svg.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && hide());
		holder.addEventListener('keydown', (event) => {
			const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
			if (event.key === 'Escape') return hide();
			if (!step) return;
			event.preventDefault();
			const mark = key?.mark ?? marks[0];
			const last = (mark.kind === 'track' ? mark.heads : mark.spots).length - 1;
			const at = Math.max(0, Math.min(last, key ? key.at + step : mark.kind === 'track' ? last : 0));
			if (mark.kind === 'track') showTrack(mark, at, mark.y + mark.height / 2);
			else showSpot(mark, at);
		});
		holder.addEventListener('focusout', hide);
	});
})();
