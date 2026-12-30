import { maintainer, type Project, publicBase } from "./config.ts";
import { labels } from "./look.ts";
import { companyFile, type CompanyGroup, type PeopleGroup, type Sponsors } from "./sponsors.ts";

const sponsorsPage = `https://github.com/sponsors/${maintainer}`;

const escapes: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const escape = (text: string) => text.replace(/[&<>"]/g, (char) => escapes[char]);

/** A linked image that follows the GitHub theme. `file` is the path in generated/, without the theme. */
function linkedImage(url: string, file: string, alt: string) {
	const image = `${publicBase}generated/${file}`;
	return (
		`<a href="${escape(url)}"><picture>` +
		`<source media="(prefers-color-scheme: dark)" srcset="${image}-dark.svg">` +
		`<img src="${image}-light.svg" alt="${escape(alt)}" title="${escape(alt)}"></picture></a>`
	);
}

const paragraph = (lines: string[][]) =>
	`<p align="center">\n${lines.map((images) => images.map((image) => `  ${image}`).join("\n")).join("<br>\n")}\n</p>\n`;

/**
 * The sponsors of a project as HTML for its README. The images carry their own size, so the block only changes when a
 * company joins or leaves, or when a link or the order changes.
 */
export function readmeBlock(project: Project, sponsors: Sponsors) {
	const companies = (group: CompanyGroup) =>
		sponsors[group].map((company) => linkedImage(company.url, companyFile(company, project), company.name));
	const people = (group: PeopleGroup) =>
		sponsors[group].length > 0 ? [linkedImage(sponsorsPage, `${project}/${group}`, labels[group])] : [];

	/** The label and the sponsors of a group. Each list of images starts on a new line. */
	const group = (name: keyof typeof labels, ...lists: string[][]) => {
		const shown = lists.filter((images) => images.length > 0);
		if (shown.length === 0) return "";
		return paragraph([[linkedImage(sponsorsPage, `labels/${name}`, labels[name])], ...shown]);
	};
	return [
		group("premier", companies("premier")),
		group("special", companies("special")),
		group("partner", companies("partner")),
		group("sponsor", companies("sponsor")),
		group("backer", people("backer")),
		group("supporter", people("supporter")),
		group("past", companies("notable"), people("past")),
		paragraph([[linkedImage(sponsorsPage, "button", "Become a sponsor")]]),
	].join("");
}
