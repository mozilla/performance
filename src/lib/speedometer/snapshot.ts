import type { Measurement } from '#lib/api/treeherder.js';
import {
	fetchSnapshot,
	type SnapshotRow,
	snapshotMeasurements as toMeasurements,
	snapshotUrl
} from '#lib/api/snapshot.js';
import { SCORE_TEST } from './config';

export const SPEEDOMETER_DATA_URL: string = snapshotUrl(
	'speedometer-data.json.gz',
	import.meta.env.VITE_SPEEDOMETER_DATA_URL
);

export const SNAPSHOT_SCORE_DAYS = 365;
export const SNAPSHOT_SUBTEST_DAYS = 30;

export function snapshotCovers(
	tests: readonly string[],
	days: number,
	repository: string,
	replicates: boolean
): boolean {
	if (repository !== 'mozilla-central' || replicates) return false;
	return tests.every(
		(test) => days <= (test === SCORE_TEST ? SNAPSHOT_SCORE_DAYS : SNAPSHOT_SUBTEST_DAYS)
	);
}

export function fetchSpeedometerSnapshot(): Promise<SnapshotRow[]> {
	return fetchSnapshot(SPEEDOMETER_DATA_URL);
}

export interface SnapshotFilter {
	platforms: readonly string[];
	safariPlatform?: string;
	tests: readonly string[];
	days: number;
	now?: number;
}

export function snapshotMeasurements(
	rows: readonly SnapshotRow[],
	{ tests, ...filter }: SnapshotFilter
): Measurement[] {
	const wanted = new Set(tests);
	return toMeasurements(rows, {
		...filter,
		repository: 'mozilla-central',
		include: (row) => wanted.has(row.test)
	});
}
