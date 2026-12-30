import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { projects, publicBase } from "./config.ts";
import { fetchEntity, fetchSponsorships } from "./github.ts";
import { isRemote, readImages, readLogos } from "./images.ts";
import { buttonBox, companyBox, labelBox, labels, peopleBox, sectionBox } from "./look.ts";
import { parseOverrides } from "./overrides.ts";
import { readmeBlock } from "./readme.ts";
import {
	companyFile,
	companyGroups,
	forProject,
	groupSponsors,
	peopleGroups,
	type Sponsor,
	type Sponsors,
} from "./sponsors.ts";
import { blank, document, themes } from "./svg.ts";

/**
 * Reads the sponsors from GitHub, applies overrides.json, and writes the images, the README blocks and the JSON files.
 * Run it from the repo root with SPONSORS_TOKEN set.
 */

const token = process.env.SPONSORS_TOKEN;
if (!token) throw new Error("SPONSORS_TOKEN is not set.");

const overrides = parseOverrides(await readFile("overrides.json", "utf8"));
const sponsorships = await fetchSponsorships(token);
const known = new Set(sponsorships.map(({ sponsorEntity }) => sponsorEntity?.login.toLowerCase()));
const added = await Promise.all(
	Object.keys(overrides)
		.filter((login) => overrides[login].tier && !known.has(login))
		.map((login) => fetchEntity(token, login))
);
const sponsors = groupSponsors(sponsorships, added, overrides, new Date().toISOString().slice(0, 10));
const assets = { images: await readImages(sponsors), logos: await readLogos(sponsors) };

/** The websites read the JSON from the public URL, so files from this repo get absolute URLs. */
function toJson(list: Sponsors) {
	const absolute = (file: string | undefined) => (file && !isRemote(file) ? publicBase + file : file);
	const publish = (sponsor: Sponsor) => ({
		...sponsor,
		image: absolute(sponsor.image),
		logo: absolute(sponsor.logo),
		logoDark: absolute(sponsor.logoDark),
	});
	const published = Object.fromEntries(Object.entries(list).map(([group, items]) => [group, items.map(publish)]));
	return `${JSON.stringify(published, null, "\t")}\n`;
}

const files = new Map<string, string>();
for (const theme of themes) {
	files.set(`button-${theme}.svg`, document(buttonBox(theme)));
	for (const [group, label] of Object.entries(labels)) {
		files.set(`labels/${group}-${theme}.svg`, document(labelBox(label, theme)));
	}
	for (const group of companyGroups) {
		for (const company of sponsors[group]) {
			const image = document(companyBox(company, group, sponsors, theme, assets));
			files.set(`companies/${company.login.toLowerCase()}-${theme}.svg`, image);
		}
	}
}
for (const project of projects) {
	const shown = forProject(sponsors, project);
	files.set(`${project}/sponsors.json`, toJson(shown));
	files.set(`${project}/readme.html`, readmeBlock(project, shown));
	for (const theme of themes) {
		for (const group of companyGroups) {
			for (const company of shown[group]) {
				// Only a company whose logo this project hides has no image yet.
				const file = `${companyFile(company, project)}-${theme}.svg`;
				if (!files.has(file)) files.set(file, document(companyBox(company, group, sponsors, theme, assets)));
			}
		}
		for (const group of peopleGroups) {
			const people = peopleBox(group, shown, theme, assets);
			files.set(`${project}/${group}-${theme}.svg`, people ? document(people) : blank);
		}
		// READMEs from before the HTML block link to this image.
		files.set(`${project}-${theme}.svg`, document(sectionBox(shown, theme, assets)));
	}
}
files.set("sponsors.json", toJson(sponsors));

for (const folder of ["companies", "labels", ...projects]) await mkdir(`generated/${folder}`, { recursive: true });
// READMEs can still show a company that is no longer public. Its image stays, but empty.
for (const file of await readdir("generated/companies")) {
	if (!files.has(`companies/${file}`)) files.set(`companies/${file}`, blank);
}
for (const [file, content] of files) await writeFile(`generated/${file}`, content);
// The README of next-safe-action 8 on npm links to this file.
await writeFile("sponsors.svg", document(sectionBox(forProject(sponsors, "next-safe-action"), "light", assets)));

console.log(`Wrote ${Object.values(sponsors).flat().length} sponsors for ${projects.join(", ")}.`);
