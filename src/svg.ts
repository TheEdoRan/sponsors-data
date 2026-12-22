import type { Sponsor } from "./github.ts";

/** Shared parts of the README images. Each project draws its own look in src/looks. */

export const width = 800;

export type Theme = "light" | "dark";

/** Image data by sponsor login. A missing entry means the image could not be read. */
export type Images = Map<string, string | undefined>;

/**
 * The largest size in pixels at which each group shows an image, across all looks. Avatars are read at twice this
 * size, to keep the SVG small and still sharp.
 */
export const imageSizes = { special: 44, partner: 31, sponsor: 23, backer: 32, supporter: 26, notable: 40, past: 20 };

/** True when the image is a GitHub avatar, which is square. Any other image is a logo from an override. */
export function isAvatar(image: string) {
	return image.startsWith("https://avatars.githubusercontent.com/");
}

/** One shape in a row. It draws itself at the top left corner it gets. */
export type Box = { width: number; height: number; draw: (x: number, y: number) => string };

/** Puts the boxes in centered rows that wrap at the image width. Returns the markup and the bottom edge. */
export function rows(boxes: Box[], gap: number, top: number) {
	const lines: Box[][] = [];
	let line: Box[] = [];
	let used = 0;
	for (const box of boxes) {
		if (line.length > 0 && used + gap + box.width > width) {
			lines.push(line);
			line = [];
			used = 0;
		}
		used += (line.length > 0 ? gap : 0) + box.width;
		line.push(box);
	}
	if (line.length > 0) lines.push(line);

	let svg = "";
	let y = top;
	for (const items of lines) {
		const lineWidth = items.reduce((sum, box) => sum + box.width, 0) + gap * (items.length - 1);
		const lineHeight = Math.max(...items.map((box) => box.height));
		let x = (width - lineWidth) / 2;
		for (const box of items) {
			svg += box.draw(x, y + (lineHeight - box.height) / 2);
			x += box.width + gap;
		}
		y += lineHeight + gap;
	}
	return { svg, bottom: lines.length > 0 ? y - gap : top };
}

/** The number of empty places a row needs after its sponsors, to reach its size. */
export function emptyPlaces(filled: number, size: number) {
	return Array.from({ length: Math.max(size - filled, 0) }, (_, index) => index);
}

/** Gives clip path ids that are unique inside one SVG. */
export function idMaker() {
	let next = 0;
	return () => `c${next++}`;
}

/**
 * The image of a company inside its card. A logo from an override keeps its shape. A GitHub avatar is square and gets
 * round corners.
 */
export function companyImage(
	company: Sponsor,
	data: string,
	card: { x: number; y: number; width: number; height: number },
	radius: number,
	id: string
) {
	const { x, y, width: w, height: h } = card;
	if (!isAvatar(company.image)) {
		return `<image href="${data}" x="${x + w * 0.15}" y="${y + h * 0.225}" width="${w * 0.7}" height="${h * 0.55}"/>`;
	}
	const side = Math.min(w * 0.7, h * 0.55);
	const ix = x + (w - side) / 2;
	const iy = y + (h - side) / 2;
	return (
		`<clipPath id="${id}"><rect x="${ix}" y="${iy}" width="${side}" height="${side}" rx="${radius}"/></clipPath>` +
		`<image href="${data}" x="${ix}" y="${iy}" width="${side}" height="${side}" clip-path="url(#${id})"/>`
	);
}

/** A round avatar. Past sponsors can be grey and faded. */
export function avatarImage(data: string, x: number, y: number, size: number, id: string, opacity = 1, grey = false) {
	const r = size / 2;
	return (
		`<clipPath id="${id}"><circle cx="${x + r}" cy="${y + r}" r="${r}"/></clipPath>` +
		`<image href="${data}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#${id})" opacity="${opacity}"${grey ? ` filter="url(#grey)"` : ""} preserveAspectRatio="xMidYMid slice"/>`
	);
}

/** The plus sign in the middle of an empty company place. */
export function plus(cx: number, cy: number, color: string, opacity = 1) {
	return `<path d="M${cx - 4.7} ${cy}H${cx + 4.7}M${cx} ${cy - 4.7}V${cy + 4.7}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.5" stroke-linecap="round"/>`;
}

/** Wraps the body in an SVG document of the full width. */
export function document(height: number, body: string) {
	const h = Math.ceil(height);
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="0 0 ${width} ${h}">` +
		`<filter id="grey"><feColorMatrix type="saturate" values="0"/></filter>` +
		body +
		`</svg>\n`
	);
}
