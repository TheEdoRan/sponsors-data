import assert from "node:assert/strict";
import { test } from "node:test";
import { backerNames } from "./config.ts";
import type { Entity, Sponsorship } from "./github.ts";
import { parseOverrides } from "./overrides.ts";
import { readmeBlock } from "./readme.ts";
import { forProject, groupSponsors, type Sponsors } from "./sponsors.ts";

const entity = (login: string, websiteUrl: string | null = null): Entity => ({
	login,
	name: null,
	avatarUrl: `https://avatars.githubusercontent.com/${login}`,
	websiteUrl,
});

const paid = (login: string, amount: number, details: Partial<Sponsorship> = {}): Sponsorship => ({
	createdAt: "2026-01-01T00:00:00Z",
	isActive: true,
	isOneTimePayment: false,
	tier: { monthlyPriceInDollars: amount },
	sponsorEntity: entity(login, "acme.com"),
	...details,
});

/** The group of each sponsor, by login. */
const groups = (sponsors: Sponsors) =>
	Object.fromEntries(Object.entries(sponsors).flatMap(([group, list]) => list.map(({ login }) => [login, group])));

const today = "2027-01-15";
const keep = { Acme: { tier: "sponsor", until: "2027-06-30" } } as const;
const overrides = (value: object) => parseOverrides(JSON.stringify(value));

test("puts sponsors in the tier they reach, and one-time payments in the past", () => {
	const sponsors = groupSponsors(
		[
			paid("partner", 400),
			paid("backer", 25),
			paid("once", 500, { isOneTimePayment: true }),
			paid("stopped", 5, { isActive: false }),
		],
		[],
		{},
		today
	);
	assert.deepEqual(groups(sponsors), { partner: "partner", backer: "backer", once: "notable", stopped: "past" });
	assert.equal(sponsors.notable[0].oneTime, true);
});

test("links companies to their website and people to their profile", () => {
	const sponsors = groupSponsors([paid("company", 100), paid("person", 5)], [], {}, today);
	assert.equal(sponsors.sponsor[0].url, "https://acme.com/");
	assert.equal(sponsors.supporter[0].url, "https://github.com/person");
	const changed = groupSponsors([paid("company", 100)], [], overrides({ company: { url: "https://x.dev" } }), today);
	assert.equal(changed.sponsor[0].url, "https://x.dev");
});

test("shows a sponsor from an override before the payment", () => {
	const sponsors = groupSponsors([], [entity("acme")], overrides({ acme: { tier: "sponsor" } }), today);
	assert.deepEqual(groups(sponsors), { acme: "sponsor" });
});

test("keeps a one-time sponsor in the tier until the last day, then moves them to the past", () => {
	const once = [paid("acme", 500, { isOneTimePayment: true })];
	assert.deepEqual(groups(groupSponsors(once, [], overrides(keep), "2027-06-30")), { acme: "sponsor" });
	assert.deepEqual(groups(groupSponsors(once, [], overrides(keep), "2027-07-01")), { acme: "notable" });
	assert.deepEqual(groups(groupSponsors([], [entity("acme")], overrides(keep), "2027-07-01")), { acme: "notable" });
});

test("shows a sponsor once, in the higher of the two tiers", () => {
	assert.deepEqual(groups(groupSponsors([paid("acme", 500)], [entity("acme")], overrides(keep), today)), {
		acme: "special",
	});
	assert.deepEqual(groups(groupSponsors([paid("acme", 5)], [], overrides(keep), today)), { acme: "sponsor" });
});

test("shows a sponsor only in the projects of the override", () => {
	const only = overrides({ acme: { tier: "sponsor", projects: ["next-safe-action"] } });
	const sponsors = groupSponsors([paid("other", 100)], [entity("acme")], only, today);
	assert.deepEqual(groups(forProject(sponsors, "next-safe-action")), { other: "sponsor", acme: "sponsor" });
	assert.deepEqual(groups(forProject(sponsors, "morph")), { other: "sponsor" });
});

test("shows the logo only in the projects of the override", () => {
	const only = overrides({ acme: { tier: "sponsor", logo: "logos/acme.svg", logoProjects: ["next-safe-action"] } });
	const sponsors = groupSponsors([], [entity("acme")], only, today);
	const [shown, hidden] = [forProject(sponsors, "next-safe-action"), forProject(sponsors, "morph")];
	assert.equal(shown.sponsor[0].logo, "logos/acme.svg");
	assert.equal(hidden.sponsor[0].logo, undefined);
	assert.match(readmeBlock("next-safe-action", shown), /companies\/acme-light\.svg/);
	assert.match(readmeBlock("morph", hidden), /companies\/acme\.morph-light\.svg/);
});

test("shows the name from $250, and for backers when the setting is on", () => {
	const once = { isOneTimePayment: true };
	const sponsors = groupSponsors(
		[paid("partner", 250), paid("sponsor", 100), paid("backer", 25), paid("large", 250, once), paid("small", 249, once)],
		[],
		{},
		today
	);
	const named = Object.values(sponsors).flat().filter(({ showName }) => showName);
	assert.deepEqual(named.map(({ login }) => login), ["partner", ...(backerNames ? ["backer"] : []), "large"]);
});

test("refuses overrides with errors", () => {
	const errors: [object, RegExp][] = [
		[{ link: "https://a.dev" }, /unknown field "link"/],
		[{ url: "javascript:alert(1)" }, /"url" must start/],
		[{ tier: "gold" }, /unknown tier "gold"/],
		[{ tier: "sponsor", until: "2027-02-30" }, /"until" must be a date/],
		[{ until: "2027-02-20" }, /"until" needs "tier"/],
		[{ projects: ["morhp"] }, /"projects" must be a list/],
		[{ projects: [] }, /"projects" must be a list/],
		[{ logo: "logos/acme.svg", logoProjects: [] }, /"logoProjects" must be a list/],
		[{ logoProjects: ["morph"] }, /"logoProjects" needs "logo"/],
		[{ logo: "logos/acme.png" }, /must be an SVG file/],
		[{ logoDark: "logos/acme.svg" }, /"logoDark" needs "logo"/],
		[{ tagline: "x".repeat(41) }, /longer than 40/],
	];
	for (const [override, message] of errors) assert.throws(() => overrides({ acme: override }), message);
});
