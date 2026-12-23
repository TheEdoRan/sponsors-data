import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import opentype from "opentype.js";

/**
 * Text as outlines from the Inter font. An SVG in a README cannot load a font, so real text would have a different
 * width on each system.
 */

const load = (file: string) =>
	opentype.parse(readFileSync(fileURLToPath(import.meta.resolve(`@expo-google-fonts/inter/${file}`))));

const fonts = {
	regular: load("400Regular/Inter_400Regular.ttf"),
	semibold: load("600SemiBold/Inter_600SemiBold.ttf"),
	bold: load("700Bold/Inter_700Bold.ttf"),
};

export type TextStyle = { size: number; weight: keyof typeof fonts };

/** The height of a capital letter in Inter, as a part of the font size. */
const capHeight = 0.727;

/** A name without emoji, or the fallback when Inter cannot draw the name. */
export function drawable(name: string, fallback: string) {
	const text = name
		.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{fe0f}\u{200d}\u{1f3fb}-\u{1f3ff}]/gu, "")
		.replace(/\s+/g, " ")
		.trim();
	const hasGlyphs = [...text].every((char) => fonts.regular.charToGlyphIndex(char) > 0);
	return text && hasGlyphs ? text : fallback;
}

export function textWidth(text: string, { size, weight }: TextStyle) {
	return fonts[weight].getAdvanceWidth(text, size);
}

/** Draws one line that starts at x, with the capital letters centered on y. */
export function drawText(text: string, x: number, y: number, style: TextStyle, color: string) {
	const path = fonts[style.weight].getPath(text, x, y + (capHeight * style.size) / 2, style.size);
	return `<path d="${path.toPathData(2)}" fill="${color}"/>`;
}
