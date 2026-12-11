import type { Measurement, Repository } from '#lib/api/treeherder.js';
import { isSafariApplication } from '#lib/browsers.js';
import {
	fetchSnapshot,
	type SnapshotRow,
	snapshotMeasurements,
	snapshotUrl
} from '#lib/api/snapshot.js';
import { loadMeasurements, loadSignatures } from '#lib/speedometer/data.js';
import { JETSTREAM_FRAMEWORK, JETSTREAM_SUITE, platformByKey, SCORE_TEST } from './config';

export const JETSTREAM_DATA_URL = snapshotUrl(
	'jetstream-data.json.gz',
	import.meta.env.VITE_JETSTREAM_DATA_URL
);

export type JetStreamRow = SnapshotRow;

/** The snapshot holds the score since 2025 and 14 days of each subtest. */
export const SNAPSHOT_SCORE_DAYS = 365;
export const SNAPSHOT_SUBTEST_DAYS = 14;

export function fetchJetStreamSnapshot(): Promise<JetStreamRow[]> {
	return fetchSnapshot(JETSTREAM_DATA_URL);
}

/** Whether the snapshot holds the chart for this view. */
export function snapshotCovers(test: string, days: number, repository: Repository): boolean {
	if (repository !== 'mozilla-central') return false;
	return days <= (test === SCORE_TEST ? SNAPSHOT_SCORE_DAYS : SNAPSHOT_SUBTEST_DAYS);
}

/** The chart's series from the snapshot: one test, Safari from both platforms. */
export function chartMeasurements(
	rows: readonly JetStreamRow[],
	platformKey: string,
	test: string,
	days: number
): Measurement[] {
	const { platforms, safariPlatform } = platformByKey(platformKey);
	return snapshotMeasurements(rows, {
		repository: 'mozilla-central',
		platforms,
		safariPlatform,
		days,
		include: (row) => row.test === test
	});
}

/**
 * Rows for one platform, converted to the shared Measurement shape.
 *
 * With a `safariPlatform`, Safari's rows come from there and only from there:
 * this feeds the comparison table, where Safari's old platform would skew the
 * average.
 */
export function toMeasurements(
	rows: readonly JetStreamRow[],
	platforms: readonly string[],
	safariPlatform?: string
): Measurement[] {
	const wanted = new Set(platforms);
	const matches = (row: JetStreamRow) =>
		safariPlatform && isSafariApplication(row.application)
			? row.platform === safariPlatform
			: wanted.has(row.platform);

	return rows
		.filter(matches)
		.map((row) => ({
			date: new Date(row.date),
			value: row.value,
			test: row.test,
			suite: row.suite,
			platform: row.platform,
			application: row.application,
			signatureId: -1,
			repository: 'mozilla-central' as Repository,
			revision: '',
			jobId: -1,
			extraOptions: []
		}))
		.filter((measurement) => !Number.isNaN(measurement.date.getTime()));
}

/** Every test present in the snapshot for a platform, score first. */
export function testsIn(measurements: readonly Measurement[]): string[] {
	const tests = [...new Set(measurements.map((m) => m.test))].sort();
	return tests.includes('score') ? ['score', ...tests.filter((t) => t !== 'score')] : tests;
}

export async function loadJetStreamSignatures(
	platformKey: string,
	repository: Repository,
	signal?: AbortSignal
) {
	const { platforms, safariPlatform } = platformByKey(platformKey);
	return loadSignatures(platformKey, repository, signal, {
		platforms,
		safariPlatform,
		suite: JETSTREAM_SUITE
	});
}

export async function loadJetStreamSeries(
	signatures: Parameters<typeof loadMeasurements>[0],
	days: number,
	replicates: boolean,
	signal?: AbortSignal
) {
	return loadMeasurements(signatures, days, replicates, signal, JETSTREAM_FRAMEWORK);
}
