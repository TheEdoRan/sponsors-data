import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import type { Group, Sponsors } from "./sponsors.ts";

/** The size in pixels at which each group shows an avatar. Avatars are read at twice this size, to stay sharp. */
export const avatarSizes: Record<Group, number> = {
	premier: 60,
	special: 46,
	partner: 38,
	sponsor: 34,
	backer: 44,
	supporter: 36,
	notable: 26,
	past: 28,
};

const types: Record<string, string> = {
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif": "image/gif",
};

export const isRemote = (image: string) => /^https?:\/\//i.test(image);

/** Image data by the URL or path of the image. A missing entry means the image could not be read. */
export type Images = Map<string, string>;

/** Logos by path. The ratio is the width divided by the height. */
export type Logos = Map<string, { data: string; ratio: number }>;

const toDataUrl = (type: string, content: Buffer) => `data:${type};base64,${content.toString("base64")}`;

async function readImage(image: string, size: number) {
	if (!isRemote(image)) {
		const type = types[extname(image).toLowerCase()];
		if (!type) throw new Error(`unknown image type: ${image}`);
		return toDataUrl(type, await readFile(image));
	}
	const url = new URL(image);
	if (url.hostname === "avatars.githubusercontent.com") url.searchParams.set("s", String(size * 2));
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	// The type goes into the SVG markup, so only known image types are accepted.
	const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
	if (!Object.values(types).includes(type)) throw new Error(`unexpected content type: ${type}`);
	return toDataUrl(type, Buffer.from(await response.arrayBuffer()));
}

/** The width divided by the height of an SVG file, from its viewBox. */
export function svgRatio(svg: string) {
	const viewBox = /<svg\b[^>]*\bviewBox\s*=\s*["']([^"']+)["']/i.exec(svg)?.[1];
	const [, , width, height] = (viewBox ?? "").trim().split(/[\s,]+/).map(Number);
	if (!(width > 0 && height > 0)) throw new Error("the SVG file needs a viewBox");
	return width / height;
}

/** Reads the avatars and symbols of all sponsors. One that fails is left out with a warning. */
export async function readImages(sponsors: Sponsors) {
	const images: Images = new Map();
	await Promise.all(
		(Object.keys(avatarSizes) as Group[]).flatMap((group) =>
			sponsors[group].map(async ({ image }) => {
				try {
					images.set(image, await readImage(image, avatarSizes[group]));
				} catch (error) {
					console.warn(`Could not read the image ${image}:`, error);
				}
			})
		)
	);
	return images;
}

/** Reads the logos of all sponsors. They are files in this repo, so an error stops the run. */
export async function readLogos(sponsors: Sponsors) {
	const logos: Logos = new Map();
	for (const { logo, logoDark } of Object.values(sponsors).flat()) {
		for (const path of [logo, logoDark]) {
			if (!path) continue;
			try {
				const content = await readFile(path);
				logos.set(path, { data: toDataUrl(types[".svg"], content), ratio: svgRatio(content.toString()) });
			} catch (error) {
				throw new Error(`Could not read the logo ${path}`, { cause: error });
			}
		}
	}
	return logos;
}
