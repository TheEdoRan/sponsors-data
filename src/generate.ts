import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { publicBase } from "./config.ts";
import { getSponsors, type Overrides, type Sponsors } from "./github.ts";
import * as morph from "./looks/morph.ts";
import * as nextSafeAction from "./looks/next-safe-action.ts";
import { type Images, imageSizes, isAvatar, type Theme } from "./svg.ts";

/**
 * Reads the sponsors from GitHub, applies overrides.json, and writes generated/sponsors.json and one light and one dark
 * SVG per project. Run it from the repo root with SPONSORS_TOKEN set.
 */

const outDir = "generated";

/** One pair of images (light and dark) is written for each project, in the look of its website. */
const projects = { morph: morph.render, "next-safe-action": nextSafeAction.render };

/** The image a README showed before the per-project images. Old npm READMEs still link to it, so it stays. */
const legacy = { file: "sponsors.svg", project: "next-safe-action", theme: "light" } as const;

const types: Record<string, string> = {
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".gif": "image/gif",
};

const isRemote = (image: string) => /^https?:\/\//i.test(image);

/** Reads an image as a data URL, or undefined when it cannot. A GitHub avatar comes at twice the size it shows. */
async function inline(image: string, size: number) {
	try {
		if (!isRemote(image)) {
			const type = types[extname(image).toLowerCase()];
			if (!type) throw new Error(`unknown image type: ${image}`);
			return `data:${type};base64,${(await readFile(image)).toString("base64")}`;
		}
		const url = new URL(image);
		if (isAvatar(image)) url.searchParams.set("s", String(size * 2));
		const response = await fetch(url);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		// The type goes into the SVG markup, so only known image types are accepted.
		const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
		if (!Object.values(types).includes(type)) throw new Error(`unexpected content type: ${type}`);
		return `data:${type};base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
	} catch (error) {
		console.warn(`Could not read the image ${image}:`, error);
		return undefined;
	}
}

async function readOverrides(): Promise<Overrides> {
	const raw = JSON.parse(await readFile("overrides.json", "utf8")) as Overrides;
	return Object.fromEntries(Object.entries(raw).map(([login, override]) => [login.toLowerCase(), override]));
}

const token = process.env.SPONSORS_TOKEN;
if (!token) throw new Error("SPONSORS_TOKEN is not set.");

const sponsors = await getSponsors(token, await readOverrides());

const groups = Object.keys(imageSizes) as (keyof typeof imageSizes)[];
const images: Images = new Map(
	await Promise.all(
		groups.flatMap((group) =>
			sponsors[group].map(async (sponsor) => [sponsor.login, await inline(sponsor.image, imageSizes[group])] as const)
		)
	)
);

// The websites read the JSON from the public URL, so a logo from this repo gets an absolute URL there.
const published = Object.fromEntries(
	Object.entries(sponsors).map(([group, list]) => [
		group,
		list.map((sponsor) => (isRemote(sponsor.image) ? sponsor : { ...sponsor, image: publicBase + sponsor.image })),
	])
) as Sponsors;

await mkdir(outDir, { recursive: true });
await writeFile(`${outDir}/sponsors.json`, `${JSON.stringify(published, null, "\t")}\n`);
for (const [name, render] of Object.entries(projects)) {
	for (const theme of ["light", "dark"] satisfies Theme[]) {
		await writeFile(`${outDir}/${name}-${theme}.svg`, render(sponsors, theme, images));
	}
}
await writeFile(legacy.file, projects[legacy.project](sponsors, legacy.theme, images));

const count = groups.reduce((sum, group) => sum + sponsors[group].length, 0);
console.log(`Wrote ${count} sponsors for ${Object.keys(projects).join(", ")}.`);
