// Draws static/favicon.* from the logo in src/lib/dome.ts. Run it after changing the logo:
//   npx tsx scripts/draw-favicons.mjs
import { writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
import { DOME } from '../src/lib/dome.ts';

const paths = DOME.map((d) => `<path d="${d}"/>`).join('');
const lines = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const png = (svg, size) =>
	new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
const save = (name, data) => writeFileSync(new URL(`../static/${name}`, import.meta.url), data);

save(
	'favicon.svg',
	`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 24 24" ${lines}>
  <style>
    g { stroke: #18181b; }
    @media (prefers-color-scheme: dark) {
      g { stroke: #e2e8f0; }
    }
  </style>
  <g stroke-width="1.8">${paths}</g>
</svg>
`
);

const plain = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${lines}><g stroke="#18181b" stroke-width="1.8">${paths}</g></svg>`;
const [small, medium, large] = [16, 32, 48].map((size) => png(plain, size));
save('favicon-16x16.png', small);
save('favicon-32x32.png', medium);

// A phone fills transparent parts of a home screen icon with black, so this one has its own sky
save(
	'favicon.png',
	png(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${lines}><rect width="24" height="24" fill="#090b14"/><g stroke="#fafafa" stroke-width="2" transform="translate(4.56 4.56) scale(.62)">${paths}</g></svg>`,
		180
	)
);

// An .ico file is a list of pictures, each with 16 bytes that say where it is
const images = [small, medium, large];
const head = Buffer.alloc(6 + 16 * images.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(images.length, 4);
let offset = head.length;
images.forEach((image, i) => {
	const at = 6 + 16 * i;
	head.writeUInt8([16, 32, 48][i], at);
	head.writeUInt8([16, 32, 48][i], at + 1);
	head.writeUInt16LE(1, at + 4);
	head.writeUInt16LE(32, at + 6);
	head.writeUInt32LE(image.length, at + 8);
	head.writeUInt32LE(offset, at + 12);
	offset += image.length;
});
save('favicon.ico', Buffer.concat([head, ...images]));
