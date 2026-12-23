/** The parts that every image is made of. */

export type Theme = "light" | "dark";
export const themes: Theme[] = ["light", "dark"];

/** The text colors of GitHub, so that the images look like a part of the README. */
export const colors = {
	light: { text: "#1f2328", muted: "#59636e", empty: "#d1d9e0" },
	dark: { text: "#f0f6fc", muted: "#9198a1", empty: "#3d444d" },
};

/** A shape with a size. It draws itself at the top left corner it gets. */
export type Box = { width: number; height: number; draw: (x: number, y: number) => string };

const round = (value: number) => Math.round(value * 100) / 100;

/** Boxes next to each other, centered, that wrap at the maximum width. */
export function row(boxes: Box[], gap: number, maxWidth: number): Box {
	const lines: { boxes: Box[]; width: number; height: number }[] = [];
	for (const box of boxes) {
		const line = lines.at(-1);
		if (line && line.width + gap + box.width <= maxWidth) {
			line.boxes.push(box);
			line.width += gap + box.width;
			line.height = Math.max(line.height, box.height);
		} else {
			lines.push({ boxes: [box], width: box.width, height: box.height });
		}
	}
	const width = Math.max(0, ...lines.map((line) => line.width));
	return {
		width,
		height: lines.reduce((sum, line) => sum + line.height, 0) + gap * Math.max(lines.length - 1, 0),
		draw: (left, top) => {
			let svg = "";
			let y = top;
			for (const line of lines) {
				let x = left + (width - line.width) / 2;
				for (const box of line.boxes) {
					svg += box.draw(x, y + (line.height - box.height) / 2);
					x += box.width + gap;
				}
				y += line.height + gap;
			}
			return svg;
		},
	};
}

/** Boxes below each other, centered in the given width. */
export function stack(boxes: Box[], gap: number, width: number): Box {
	return {
		width,
		height: boxes.reduce((sum, box) => sum + box.height, 0) + gap * Math.max(boxes.length - 1, 0),
		draw: (left, top) => {
			let y = top;
			return boxes
				.map((box) => {
					const svg = box.draw(left + (width - box.width) / 2, y);
					y += box.height + gap;
					return svg;
				})
				.join("");
		},
	};
}

/** Empty space around a box. */
export function pad(box: Box, horizontal: number, vertical: number): Box {
	return {
		width: box.width + horizontal * 2,
		height: box.height + vertical * 2,
		draw: (x, y) => box.draw(x + horizontal, y + vertical),
	};
}

/** An image with round corners. The id must be unique in the document. A failed image is a plain shape. */
export function picture(data: string | undefined, size: number, radius: number, id: string, theme: Theme, opacity = 1): Box {
	return {
		width: size,
		height: size,
		draw: (left, top) => {
			const [x, y] = [round(left), round(top)];
			const shape = `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${round(radius)}"`;
			if (data === undefined) return `${shape} fill="${colors[theme].empty}"/>`;
			return (
				`<clipPath id="${id}">${shape}/></clipPath>` +
				`<image href="${data}" x="${x}" y="${y}" width="${size}" height="${size}" clip-path="url(#${id})"${opacity < 1 ? ` opacity="${opacity}"` : ""}/>`
			);
		},
	};
}

/** The SVG file of one box. */
export function document(box: Box) {
	const [width, height] = [Math.ceil(box.width), Math.ceil(box.height)];
	return (
		`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">` +
		`${box.draw((width - box.width) / 2, (height - box.height) / 2)}</svg>\n`
	);
}

/** An image with nothing in it, for a file that old READMEs can still show. */
export const blank = `<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>\n`;
