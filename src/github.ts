import { maintainer } from "./config.ts";

/** A GitHub user or organization. */
export type Entity = {
	login: string;
	name: string | null;
	avatarUrl: string;
	bio?: string | null;
	description?: string | null;
	websiteUrl: string | null;
};

export type Sponsorship = {
	createdAt: string;
	isActive: boolean;
	isOneTimePayment: boolean;
	tier: { monthlyPriceInDollars: number } | null;
	sponsorEntity: Entity | null;
};

const entityFields = `
	... on User { login name avatarUrl(size: 160) bio websiteUrl }
	... on Organization { login name avatarUrl(size: 160) description websiteUrl }
`;

const sponsorshipsQuery = `query ($login: String!, $after: String) {
	user(login: $login) {
		sponsorshipsAsMaintainer(first: 100, after: $after, activeOnly: false, orderBy: { field: CREATED_AT, direction: ASC }) {
			pageInfo { hasNextPage endCursor }
			nodes {
				createdAt
				isActive
				isOneTimePayment
				tier { monthlyPriceInDollars }
				sponsorEntity { ${entityFields} }
			}
		}
	}
}`;

const entityQuery = `query ($login: String!) { repositoryOwner(login: $login) { ${entityFields} } }`;

async function request<Data>(token: string, query: string, variables: Record<string, unknown>) {
	const response = await fetch("https://api.github.com/graphql", {
		method: "POST",
		headers: { authorization: `bearer ${token}`, "content-type": "application/json" },
		body: JSON.stringify({ query, variables }),
	});
	const { data, errors } = (await response.json()) as { data?: Data; errors?: { message: string }[] };
	if (!response.ok || errors || !data) {
		throw new Error(errors?.map((error) => error.message).join("; ") || `HTTP ${response.status}`);
	}
	return data;
}

/** Reads every public sponsorship, current and past, oldest first. GitHub leaves private sponsorships out. */
export async function fetchSponsorships(token: string) {
	type Connection = { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: Sponsorship[] };
	const sponsorships: Sponsorship[] = [];
	let after: string | null = null;
	do {
		const data: { user: { sponsorshipsAsMaintainer: Connection } | null } = await request(token, sponsorshipsQuery, {
			login: maintainer,
			after,
		});
		if (!data.user) throw new Error(`GitHub has no user ${maintainer}`);
		const { nodes, pageInfo } = data.user.sponsorshipsAsMaintainer;
		sponsorships.push(...nodes);
		after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
	} while (after);
	return sponsorships;
}

/** Reads a user or organization that has no sponsorship on GitHub yet. */
export async function fetchEntity(token: string, login: string) {
	const { repositoryOwner } = await request<{ repositoryOwner: Entity | null }>(token, entityQuery, { login });
	if (!repositoryOwner) throw new Error(`overrides.json: GitHub has no account ${login}`);
	return repositoryOwner;
}
