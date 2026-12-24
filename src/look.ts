import { avatarSizes, type Images, type Logos } from "./images.ts";
import type { CompanyGroup, Group, PeopleGroup, Sponsor, Sponsors } from "./sponsors.ts";
import { type Box, colors, pad, picture, row, stack, type Theme } from "./svg.ts";
import { drawable, drawText, type TextStyle, textWidth } from "./text.ts";

/**
 * The look of the sponsors, the same for every project: a label with thin lines for each tier, then logos without a
 * card, in their own colors, larger for a higher tier. The tagline is below the logo.
 */

export type Assets = { images: Images; logos: Logos };

/** The label above each group. */
export const labels: Record<Exclude<Group, "notable">, string> = {
	premier: "Premier sponsors",
	special: "Special sponsors",
	partner: "Partners",
	sponsor: "Sponsors",
	backer: "Backers",
	supporter: "Supporters",
	past: "Past sponsors",
};

type CompanySize = {
	/** The largest size of a logo. An avatar has the size from avatarSizes. */
	height: number;
	maxWidth: number;
	/** The font size of the name next to an avatar. */
	name: number;
	/** The font size of the tagline. Only partners and higher have one. */
	tagline?: number;
	/** The empty space at each side, which also keeps the logos apart in the README. */
	space: number;
};

const companySizes: Record<CompanyGroup, CompanySize> = {
	premier: { height: 84, maxWidth: 460, name: 62, tagline: 16, space: 24 },
	special: { height: 70, maxWidth: 400, name: 50, tagline: 15, space: 24 },
	partner: { height: 60, maxWidth: 340, name: 42, tagline: 14, space: 24 },
	sponsor: { height: 52, maxWidth: 280, name: 34, space: 16 },
	notable: { height: 22, maxWidth: 140, name: 17, space: 12 },
};

/** The widest row of avatars. A wider image would be too small on a phone. */
const peopleWidth = 480;

/** The width of a label with its lines. It fits on a phone. */
const labelWidth = 340;

/** The width of the image with all sponsors. */
const sectionWidth = 800;

function textBox(text: string, style: TextStyle, color: string): Box {
	return {
		width: textWidth(text, style),
		height: style.size,
		draw: (x, y) => drawText(text, x, y + style.size / 2, style, color),
	};
}

/** The logo of a company, or its avatar when it has no logo. From $250, the name is next to the avatar. */
function companyLogo(company: Sponsor, group: CompanyGroup, theme: Theme, { images, logos }: Assets): Box {
	const size = companySizes[group];
	const logo = logos.get((theme === "dark" && company.logoDark) || company.logo || "");
	if (logo) {
		const height = Math.min(size.height, size.maxWidth / logo.ratio);
		const width = height * logo.ratio;
		return {
			width,
			height,
			draw: (x, y) =>
				`<image href="${logo.data}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height.toFixed(2)}"/>`,
		};
	}
	const side = avatarSizes[group];
	const avatar = picture(images.get(company.image), side, side * 0.22, `c-${company.login}`, theme);
	if (!company.showName) return avatar;
	const gap = size.name * 0.36;
	const name = drawable(company.name, company.login);
	const available = size.maxWidth - side - gap;
	const scale = Math.min(1, available / textWidth(name, { size: size.name, weight: "bold" }));
	return row(
		[
			avatar,
			textBox(name, { size: size.name * scale, weight: "bold" }, colors[theme].text),
		],
		gap,
		Infinity
	);
}

/** One company with its tagline. All companies of a group have the same height, so that they line up in the README. */
export function companyBox(company: Sponsor, group: CompanyGroup, sponsors: Sponsors, theme: Theme, assets: Assets): Box {
	const size = companySizes[group];
	const logo = companyLogo(company, group, theme, assets);
	const height = Math.max(size.height, avatarSizes[group]);
	const centered: Box = {
		width: logo.width,
		height,
		draw: (x, y) => logo.draw(x, y + (height - logo.height) / 2),
	};
	if (!size.tagline || !sponsors[group].some(({ tagline }) => tagline)) return pad(centered, size.space, 10);
	const tagline = textBox(company.tagline ?? "", { size: size.tagline, weight: "regular" }, colors[theme].muted);
	return pad(stack([centered, tagline], 12, Math.max(logo.width, tagline.width)), size.space, 10);
}

/** The avatars of a group of people, with their names if they show, or undefined when it is empty. */
export function peopleBox(group: PeopleGroup, sponsors: Sponsors, theme: Theme, { images }: Assets): Box | undefined {
	if (sponsors[group].length === 0) return undefined;
	const size = avatarSizes[group];
	const people = sponsors[group].map(({ image, login, name, showName }) => {
		const avatar = picture(images.get(image), size, size / 2, `c-${login}`, theme);
		if (!showName) return avatar;
		const text = drawable(name, login);
		const short = text.length > 24 ? `${text.slice(0, 23).trimEnd()}…` : text;
		return row([avatar, textBox(short, { size: 14, weight: "regular" }, colors[theme].text)], 8, Infinity);
	});
	return pad(row(people, sponsors[group][0].showName ? 20 : 8, peopleWidth), 8, 6);
}

/** The label of a group, between two thin lines that fade out. */
export function labelBox(text: string, theme: Theme): Box {
	const style: TextStyle = { size: 13, weight: "semibold" };
	const { muted, empty } = colors[theme];
	const width = textWidth(text, style);
	const line = (labelWidth - width) / 2 - 14;
	const id = `l-${text.replaceAll(" ", "-")}`;
	const fade = (name: string, from: number, to: number) =>
		`<linearGradient id="${name}"><stop stop-color="${empty}" stop-opacity="${from}"/><stop offset="1" stop-color="${empty}" stop-opacity="${to}"/></linearGradient>`;
	return {
		width: labelWidth,
		height: 20,
		draw: (x, y) => {
			const bar = (left: number, fill: string) =>
				`<rect x="${left.toFixed(2)}" y="${Math.round(y + 10)}" width="${line.toFixed(2)}" height="1" fill="url(#${fill})"/>`;
			return (
				fade(`${id}-a`, 0, 1) +
				fade(`${id}-b`, 1, 0) +
				bar(x, `${id}-a`) +
				bar(x + labelWidth - line, `${id}-b`) +
				drawText(text, x + (labelWidth - width) / 2, y + 10, style, muted)
			);
		},
	};
}

const heart =
	"M7.655 14.916v-.001h-.002l-.006-.003-.018-.01a22.066 22.066 0 0 1-3.744-2.584C2.045 10.731 0 8.35 0 5.5 0 2.836 2.086 1 4.25 1 5.797 1 7.153 1.802 8 3.02 8.847 1.802 10.203 1 11.75 1 13.914 1 16 2.836 16 5.5c0 2.85-2.044 5.231-3.886 6.818a22.094 22.094 0 0 1-3.433 2.414 7.152 7.152 0 0 1-.31.17l-.018.01-.008.004a.75.75 0 0 1-.69 0Z";

const heartbeat =
	"<style>@media(prefers-reduced-motion:no-preference){.heart{transform-origin:8px 8px;animation:beat 2.4s ease-in-out infinite}}" +
	"@keyframes beat{0%,16%,28%,100%{transform:scale(1)}8%{transform:scale(1.18)}22%{transform:scale(1.1)}}</style>";

/** The "Become a sponsor" button: black in the light theme, white in the dark theme. */
export function buttonBox(theme: Theme): Box {
	const label = "Become a sponsor";
	const style: TextStyle = { size: 15, weight: "semibold" };
	const [fill, ink, pink] = theme === "light" ? ["#1f2328", "#ffffff", "#ff80bf"] : ["#f0f6fc", "#1f2328", "#d6409f"];
	const [height, side, heartSize, gap] = [44, 24, 17, 9];
	const width = side * 2 + heartSize + gap + textWidth(label, style);
	return {
		width,
		height,
		draw: (x, y) =>
			heartbeat +
			`<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${width.toFixed(2)}" height="${height}" rx="${height / 2}" fill="${fill}"/>` +
			`<g transform="translate(${(x + side).toFixed(2)} ${(y + (height - heartSize) / 2).toFixed(2)}) scale(${heartSize / 16})"><path class="heart" d="${heart}" fill="${pink}"/></g>` +
			drawText(label, x + side + heartSize + gap, y + height / 2, style, ink),
	};
}

/** All sponsors in one image, for the READMEs on npm and GitHub that link to an image from before the HTML block. */
export function sectionBox(sponsors: Sponsors, theme: Theme, assets: Assets): Box {
	const companies = (group: CompanyGroup) =>
		sponsors[group].map((company) => companyBox(company, group, sponsors, theme, assets));
	const line = (boxes: (Box | undefined)[]) => row(boxes.filter((box) => box !== undefined), 0, sectionWidth);
	const people = (group: PeopleGroup) => line([peopleBox(group, sponsors, theme, assets)]);
	const group = (label: string, ...lines: Box[]) => {
		const shown = lines.filter((box) => box.height > 0);
		return shown.length > 0 ? [stack([labelBox(label, theme), ...shown], 6, sectionWidth)] : [];
	};
	return pad(
		stack(
			[
				...group(labels.premier, line(companies("premier"))),
				...group(labels.special, line(companies("special"))),
				...group(labels.partner, line(companies("partner"))),
				...group(labels.sponsor, line(companies("sponsor"))),
				...group(labels.backer, people("backer")),
				...group(labels.supporter, people("supporter")),
				...group(labels.past, line(companies("notable")), people("past")),
				buttonBox(theme),
			],
			22,
			sectionWidth
		),
		0,
		4
	);
}
