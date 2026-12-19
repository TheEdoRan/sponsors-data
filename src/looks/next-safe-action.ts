import { places } from "../config.ts";
import type { Sponsor, Sponsors } from "../github.ts";
import {
	avatarImage,
	type Box,
	companyImage,
	document,
	emptyPlaces,
	idMaker,
	type Images,
	rows,
	type Theme,
	width,
} from "../svg.ts";

/**
 * The look of next-safe-action: monochrome, with a small uppercase label above each tier. Every place has the same
 * kind of rounded corners. An empty place is a soft filled shape, and an empty company place invites a logo.
 */

const palette: Record<Theme, { muted: string; faint: string; card: string; border: string; slot: string; slotOpacity: number }> = {
	light: { muted: "#737373", faint: "#a3a3a3", card: "#ffffff", border: "#e5e5e5", slot: "#0a0a0a", slotOpacity: 0.035 },
	dark: { muted: "#a1a1a1", faint: "#737373", card: "#171717", border: "#2e2e2e", slot: "#ffffff", slotOpacity: 0.05 },
};

const font = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

type Size = { width: number; height: number; radius: number };

const sizes = {
	special: { width: 236, height: 80, radius: 14 },
	partner: { width: 164, height: 56, radius: 12 },
	sponsor: { width: 108, height: 42, radius: 10 },
	backer: 32,
	supporter: 26,
	notable: 40,
	past: 20,
};

/** The space between a row and the label of the next tier. */
const sectionGap = 26;

export function render(sponsors: Sponsors, theme: Theme, images: Images) {
	const colors = palette[theme];
	const id = idMaker();

	const text = (x: number, y: number, content: string, color: string, size: number, extra = "") =>
		`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" font-family="${font}"${extra}>${content}</text>`;

	/** A company place: a card with the logo, or a soft shape with a short text or a plus sign. */
	const companyBox = (size: Size, company?: Sponsor, emptyText?: { content: string; size: number }): Box => ({
		width: size.width,
		height: size.height,
		draw: (x, y) => {
			const { width: w, height: h, radius } = size;
			if (company === undefined) {
				const label = emptyText ?? { content: "+", size: 16 };
				return (
					`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${colors.slot}" fill-opacity="${colors.slotOpacity}"/>` +
					text(x + w / 2, y + h / 2 + label.size * 0.35, label.content, colors.faint, label.size)
				);
			}
			const card = `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${radius}" fill="${colors.card}" stroke="${colors.border}"/>`;
			const data = images.get(company.login);
			if (data === undefined) return card;
			return card + companyImage(company, data, { x, y, width: w, height: h }, Math.min(w * 0.7, h * 0.55) * 0.22, id());
		},
	});

	const avatarBox = (size: number, person?: Sponsor, opacity = 1, grey = false): Box => ({
		width: size,
		height: size,
		draw: (x, y) => {
			const r = size / 2;
			const data = person && images.get(person.login);
			if (data === undefined) {
				const fill = person ? `fill="${colors.border}"` : `fill="${colors.slot}" fill-opacity="${colors.slotOpacity * 1.6}"`;
				return `<circle cx="${x + r}" cy="${y + r}" r="${r}" ${fill}/>`;
			}
			return avatarImage(data, x, y, size, id(), opacity, grey);
		},
	});

	const logoHere = (size: number) => ({ content: "Your logo here", size });
	const sections: { label: string; boxes: Box[]; gap: number }[] = [
		{
			label: "SPECIAL SPONSORS",
			boxes: [
				...sponsors.special.map((company) => companyBox(sizes.special, company)),
				...emptyPlaces(sponsors.special.length, places.special).map(() =>
					companyBox(sizes.special, undefined, logoHere(13))
				),
			],
			gap: 12,
		},
		{
			label: "PARTNERS",
			boxes: [
				...sponsors.partner.map((company) => companyBox(sizes.partner, company)),
				...emptyPlaces(sponsors.partner.length, places.partner).map(() =>
					companyBox(sizes.partner, undefined, logoHere(12))
				),
			],
			gap: 12,
		},
		{
			label: "SPONSORS",
			boxes: [
				...sponsors.sponsor.map((company) => companyBox(sizes.sponsor, company)),
				...emptyPlaces(sponsors.sponsor.length, places.sponsor).map(() => companyBox(sizes.sponsor)),
			],
			gap: 10,
		},
	];
	const people = [
		...sponsors.backer.map((person) => avatarBox(sizes.backer, person)),
		...sponsors.supporter.map((person) => avatarBox(sizes.supporter, person)),
	];
	people.push(...emptyPlaces(people.length, places.people).map(() => avatarBox(sizes.supporter)));
	sections.push({ label: "BACKERS &amp; SUPPORTERS", boxes: people, gap: 8 });

	let body = "";
	let y = 0;
	const label = (content: string) => {
		y += 12;
		body += text(width / 2, y, content, colors.muted, 11, ` font-weight="500" letter-spacing="1.4"`);
		y += 14;
	};
	for (const [index, section] of sections.entries()) {
		if (index > 0) y += sectionGap;
		label(section.label);
		const row = rows(section.boxes, section.gap, y);
		body += row.svg;
		y = row.bottom;
	}

	if (sponsors.notable.length + sponsors.past.length > 0) {
		y += sectionGap;
		label("PAST SPONSORS");
		if (sponsors.notable.length > 0) {
			const row = rows(
				sponsors.notable.map((person) => avatarBox(sizes.notable, person, 0.85)),
				10,
				y
			);
			body += row.svg;
			y = row.bottom + 8;
		}
		if (sponsors.past.length > 0) {
			const row = rows(
				sponsors.past.map((person) => avatarBox(sizes.past, person, 0.55, true)),
				6,
				y
			);
			body += row.svg;
			y = row.bottom;
		}
	}

	return document(y + 1, body);
}
