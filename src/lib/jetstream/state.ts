import type { ReadonlyURL } from '$app/state';
import type { Repository } from '#lib/api/treeherder.js';
import { normalizeParams } from '#lib/param-aliases.js';
import { JETSTREAM_RANGE_ALIASES, rangeField } from '#lib/speedometer/config.js';
import { bool, parseState, patchUrl, str, stringSet } from '#lib/url-state.js';
import { DEFAULT_PLATFORM, PLATFORM_KEYS, SCORE_TEST } from './config';

const REPOSITORIES: readonly Repository[] = ['mozilla-central', 'autoland'];

export const jetStreamSchema = {
	os: str(DEFAULT_PLATFORM, PLATFORM_KEYS),
	/**
	 * Not restricted to a list: the tests come from the signature list, which
	 * changes with the benchmark. Same reasoning as navbench's `test`.
	 */
	test: str(SCORE_TEST),

	range: rangeField(365, JETSTREAM_RANGE_ALIASES),
	repository: str('mozilla-central', REPOSITORIES),
	alerts: bool(false),
	/**
	 * Annotate the score chart with alerts from every subtest, not just the
	 * charted one. Only meaningful on the overall score, which is where the page
	 * offers it.
	 */
	allAlerts: bool(false),
	/** Series labels hidden by clicking the chart legend. */
	hide: stringSet(),
	/** Job Debug: chart every replicate rather than one summary per job. */
	replicates: bool(false),
	/** Job Debug: selected browser. Empty means "first with data". */
	browser: str(''),
	/** Job Debug: isolated machine. Empty means "all machines". */
	machine: str(''),

	filter: str(''),

	sort: str(''),
	dir: str('desc', ['asc', 'desc'] as const)
};

export interface JetStreamState {
	os: string;
	test: string;
	range: number;
	repository: Repository;
	alerts: boolean;
	allAlerts: boolean;
	hide: ReadonlySet<string>;
	replicates: boolean;
	browser: string;
	machine: string;
	filter: string;
	sort: string;
	dir: 'asc' | 'desc';
}

function normalizePageParams(url: ReadonlyURL): ReadonlyURL {
	return normalizeParams(url, { rename: { repo: 'repository' } });
}

export function parseJetStreamState(url: ReadonlyURL): JetStreamState {
	return parseState(jetStreamSchema, normalizePageParams(url)) as JetStreamState;
}

export function jetStreamHref(url: ReadonlyURL, patch: Partial<JetStreamState>): string {
	return patchUrl(jetStreamSchema, normalizePageParams(url), patch);
}
