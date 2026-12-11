/**
 * Treeherder data snapshots published by mozilla/performance-data.
 *
 * Each landing page's default view reads one gzipped file there instead of
 * sending a request per signature to Treeherder (bug 2083636). The files are
 * in the shape of a Redash query result, one row per datum, and are refreshed
 * every 12 hours by that repository's workflows.
 */
import type { Measurement, Repository } from '#lib/api/treeherder.js';
import { isSafariApplication } from '#lib/browsers.js';

const PERFORMANCE_DATA =
	'https://raw.githubusercontent.com/mozilla/performance-data/refs/heads/main';

/** A snapshot file's URL, overridable with a `VITE_*_DATA_URL` for local testing. */
export function snapshotUrl(file: string, override?: string): string {
	return override || `${PERFORMANCE_DATA}/${file}`;
}

export interface SnapshotRow {
	date: string;
	test: string;
	suite: string;
	platform: string;
	application: string;
	value: number;
	signature_id?: number;
	revision?: string;
	/** Absent from the JetStream and Speedometer files; null once the job expires. */
	job_id?: number | null;
	worker_id?: string | null;
}

interface RedashResult {
	query_result: { data: { rows: SnapshotRow[] } };
}

async function download(url: string): Promise<SnapshotRow[]> {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error(`${response.status} ${response.statusText} for ${url}`);
	}

	const inflated = response.body.pipeThrough(new DecompressionStream('gzip'));
	const parsed = JSON.parse(await new Response(inflated).text()) as RedashResult;
	return parsed.query_result?.data?.rows ?? [];
}

const pending = new Map<string, Promise<SnapshotRow[]>>();

/**
 * The rows of one snapshot, downloaded once per page session.
 *
 * Takes no AbortSignal: the download is shared by every view that reads it,
 * so one view going away must not cancel it for the others. A failed download
 * is forgotten, so the next view tries again.
 */
export function fetchSnapshot(url: string): Promise<SnapshotRow[]> {
	let rows = pending.get(url);
	if (!rows) {
		rows = download(url).catch((error) => {
			pending.delete(url);
			throw error;
		});
		pending.set(url, rows);
	}
	return rows;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SnapshotFilter {
	repository: Repository;
	platforms: readonly string[];
	/** A platform to also read Safari from. See `PlatformConfig.safariPlatform`. */
	safariPlatform?: string;
	days: number;
	/** Which rows to keep, on top of the platform and date. */
	include?(row: SnapshotRow): boolean;
	now?: number;
}

/**
 * The rows for a view, in the shape `loadMeasurements` returns for the same
 * signatures: the platforms' rows, plus Safari's on `safariPlatform`, from the
 * last `days` days.
 */
export function snapshotMeasurements(
	rows: readonly SnapshotRow[],
	{ repository, platforms, safariPlatform, days, include, now = Date.now() }: SnapshotFilter
): Measurement[] {
	const wanted = new Set(platforms);
	const since = now - days * DAY_MS;

	const matchesPlatform = (row: SnapshotRow) =>
		wanted.has(row.platform) ||
		(safariPlatform !== undefined &&
			row.platform === safariPlatform &&
			isSafariApplication(row.application));

	const measurements: Measurement[] = [];
	for (const row of rows) {
		if (!matchesPlatform(row) || (include && !include(row))) continue;
		const date = new Date(row.date);
		if (Number.isNaN(date.getTime()) || date.getTime() < since) continue;

		measurements.push({
			date,
			value: row.value,
			test: row.test,
			suite: row.suite,
			platform: row.platform,
			application: row.application,
			signatureId: row.signature_id ?? -1,
			repository,
			revision: row.revision ?? '',
			jobId: row.job_id ?? 0,
			machineName: row.worker_id ?? undefined,
			extraOptions: []
		});
	}
	return measurements;
}
