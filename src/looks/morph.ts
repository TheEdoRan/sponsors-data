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
 * The look of the Morph website: special places with a large radius on the left only, dashed outlines with a plus sign
 * for empty places, and the two colors of the Morph logo on the empty special places.
 */

type Accent = { line: string; lineOpacity: number; ink: string };

const palette: Record<Theme, { empty: string; muted: string; card: string; border: string; accents: Accent[] }> = {
	light: {
		empty: "#0a0a0a",
		muted: "#737373",
		card: "#ffffff",
		border: "#e5e5e5",
		accents: [
			{ line: "#0097bd", lineOpacity: 0.55, ink: "#00738f" },
			{ line: "#3a5fcd", lineOpacity: 0.65, ink: "#3450b8" },
		],
	},
	dark: {
		empty: "#fafafa",
		muted: "#a1a1a1",
		card: "#171717",
		border: "#2e2e2e",
		accents: [
			{ line: "#16a9cc", lineOpacity: 0.55, ink: "#5fcde6" },
			{ line: "#4a63e6", lineOpacity: 0.65, ink: "#a3b4ff" },
		],
	},
};

const font = "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

/** A rectangle with one radius on the left side and one on the right. */
function shape(x: number, y: number, w: number, h: number, left: number, right: number) {
	return [
		`M${x + left} ${y}H${x + w - right}`,
		`A${right} ${right} 0 0 1 ${x + w} ${y + right}V${y + h - right}`,
		`A${right} ${right} 0 0 1 ${x + w - right} ${y + h}H${x + left}`,
		`A${left} ${left} 0 0 1 ${x} ${y + h - left}V${y + left}`,
		`A${left} ${left} 0 0 1 ${x + left} ${y}Z`,
	].join("");
}

function plus(cx: number, cy: number, color: string, opacity: number) {
	return `<path d="M${cx - 4.7} ${cy}H${cx + 4.7}M${cx} ${cy - 4.7}V${cy + 4.7}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.5" stroke-linecap="round"/>`;
}

const dashes = `fill="none" stroke-width="1.5" stroke-dasharray="4.5 3.5"`;

type Size = { width: number; height: number; left: number; right: number };

const sizes = {
	special: { width: 232, height: 76, left: 32, right: 6 },
	partner: { width: 150, height: 52, left: 26, right: 26 },
	sponsor: { width: 96, height: 38, left: 5, right: 5 },
	backer: 32,
	supporter: 26,
	notable: 40,
	past: 20,
};

export function render(sponsors: Sponsors, theme: Theme, images: Images) {
	const colors = palette[theme];
	const id = idMaker();

	/** A company place: a solid outline with the logo, or a dashed outline with a plus sign. */
	const companyBox = (size: Size, company?: Sponsor, accent?: Accent): Box => ({
		width: size.width,
		height: size.height,
		draw: (x, y) => {
			const outline = shape(x + 0.75, y + 0.75, size.width - 1.5, size.height - 1.5, size.left, size.right);
			if (company === undefined) {
				return (
					`<path d="${outline}" stroke="${accent?.line ?? colors.empty}" stroke-opacity="${accent?.lineOpacity ?? 0.16}" ${dashes}/>` +
					plus(x + size.width / 2, y + size.height / 2, accent?.ink ?? colors.empty, accent ? 1 : 0.3)
				);
			}
			const card = `<path d="${outline}" fill="${colors.card}" stroke="${colors.border}"/>`;
			const data = images.get(company.login);
			if (data === undefined) return card;
			return card + companyImage(company, data, { x, y, width: size.width, height: size.height }, 4, id());
		},
	});

	const avatarBox = (size: number, person: Sponsor, opacity = 1, grey = false): Box => ({
		width: size,
		height: size,
		draw: (x, y) => {
			const data = images.get(person.login);
			if (data === undefined) {
				return `<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2}" fill="${colors.border}"/>`;
			}
			return avatarImage(data, x, y, size, id(), opacity, grey);
		},
	});

	const emptyAvatar = (size: number): Box => ({
		width: size,
		height: size,
		draw: (x, y) =>
			`<circle cx="${x + size / 2}" cy="${y + size / 2}" r="${size / 2 - 0.75}" stroke="${colors.empty}" stroke-opacity="0.16" ${dashes}/>`,
	});

	const { accents } = colors;
	const tierRows: Box[][] = [
		[
			...sponsors.special.map((company) => companyBox(sizes.special, company)),
			// Empty special places take the accent colors in turn, from their position in the row.
			...emptyPlaces(sponsors.special.length, places.special).map((index) =>
				companyBox(sizes.special, undefined, accents[(sponsors.special.length + index) % accents.length])
			),
		],
		[
			...sponsors.partner.map((company) => companyBox(sizes.partner, company)),
			...emptyPlaces(sponsors.partner.length, places.partner).map(() => companyBox(sizes.partner)),
		],
		[
			...sponsors.sponsor.map((company) => companyBox(sizes.sponsor, company)),
			...emptyPlaces(sponsors.sponsor.length, places.sponsor).map(() => companyBox(sizes.sponsor)),
		],
	];
	const people = [
		...sponsors.backer.map((person) => avatarBox(sizes.backer, person)),
		...sponsors.supporter.map((person) => avatarBox(sizes.supporter, person)),
	];
	people.push(...emptyPlaces(people.length, places.people).map(() => emptyAvatar(sizes.supporter)));

	let body = "";
	let y = 1;
	for (const boxes of tierRows) {
		const row = rows(boxes, 12, y);
		body += row.svg;
		y = row.bottom + 14;
	}
	const peopleRow = rows(people, 8, y + 6);
	body += peopleRow.svg;
	y = peopleRow.bottom;

	if (sponsors.notable.length + sponsors.past.length > 0) {
		y += 46;
		body += `<text x="${width / 2}" y="${y}" text-anchor="middle" font-size="13" fill="${colors.muted}" font-family="${font}">Past and one-time sponsors</text>`;
		y += 14;
		if (sponsors.notable.length > 0) {
			const row = rows(
				sponsors.notable.map((person) => avatarBox(sizes.notable, person, 0.8)),
				10,
				y
			);
			body += row.svg;
			y = row.bottom + 6;
		}
		if (sponsors.past.length > 0) {
			const row = rows(
				sponsors.past.map((person) => avatarBox(sizes.past, person, 0.5, true)),
				6,
				y
			);
			body += row.svg;
			y = row.bottom;
		}
	}

	return document(y + 1, body);
}
