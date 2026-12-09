import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { snapshotCovers as androidCovers, androidSnapshotMeasurements } from '#lib/android/data.js';
import { snapshotCovers as jetStreamCovers, chartMeasurements } from '#lib/jetstream/data.js';
import { type SnapshotRow, snapshotMeasurements } from './snapshot';

const NOW = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;

// The page helpers filter by the real clock.
beforeAll(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(NOW);
});
afterAll(() => {
	vi.useRealTimers();
});

const row = (overrides: Partial<SnapshotRow> = {}): SnapshotRow => ({
	date: new Date(NOW - DAY).toISOString(),
	test: 'score',
	suite: 'speedometer3',
	platform: 'macosx1500-aarch64-shippable',
	application: 'firefox',
	value: 20,
	signature_id: 7,
	revision: 'abc',
	job_id: 42,
	worker_id: 'worker-1',
	...overrides
});

describe('snapshotMeasurements', () => {
	const filter = {
		repository: 'mozilla-central' as const,
		platforms: ['macosx1500-aarch64-shippable'],
		days: 30,
		now: NOW
	};

	it('converts a row to a measurement', () => {
		expect(snapshotMeasurements([row()], filter)).toEqual([
			{
				date: new Date(NOW - DAY),
				value: 20,
				test: 'score',
				suite: 'speedometer3',
				platform: 'macosx1500-aarch64-shippable',
				application: 'firefox',
				signatureId: 7,
				repository: 'mozilla-central',
				revision: 'abc',
				jobId: 42,
				machineName: 'worker-1',
				extraOptions: []
			}
		]);
	});

	it('gives an expired job no job id, so a click opens nothing', () => {
		const [measurement] = snapshotMeasurements([row({ job_id: null })], filter);
		expect(measurement.jobId).toBe(0);
	});

	it('keeps only the platforms and days asked for', () => {
		const rows = [
			row(),
			row({ platform: 'linux2404-64-shippable' }),
			row({ date: new Date(NOW - 31 * DAY).toISOString() }),
			row({ date: 'not a date' })
		];
		expect(snapshotMeasurements(rows, filter)).toHaveLength(1);
	});

	it('reads Safari, and only Safari, from its own platform too', () => {
		const rows = [
			row({ platform: 'macosx2700-aarch64-shippable', application: 'safari' }),
			row({ platform: 'macosx2700-aarch64-shippable', application: 'firefox' }),
			row({ application: 'safari' })
		];
		const measurements = snapshotMeasurements(rows, {
			...filter,
			safariPlatform: 'macosx2700-aarch64-shippable'
		});
		expect(measurements.map((m) => [m.platform, m.application])).toEqual([
			['macosx2700-aarch64-shippable', 'safari'],
			['macosx1500-aarch64-shippable', 'safari']
		]);
	});

	it('applies the include filter', () => {
		const rows = [row(), row({ test: 'TodoMVC-Vue/total' })];
		const measurements = snapshotMeasurements(rows, {
			...filter,
			include: (each) => each.test !== 'score'
		});
		expect(measurements.map((m) => m.test)).toEqual(['TodoMVC-Vue/total']);
	});
});

describe('JetStream snapshot', () => {
	it('covers a year of the score and 14 days of a subtest, on mozilla-central', () => {
		expect(jetStreamCovers('score', 365, 'mozilla-central')).toBe(true);
		expect(jetStreamCovers('Air', 7, 'mozilla-central')).toBe(true);
		expect(jetStreamCovers('Air', 30, 'mozilla-central')).toBe(false);
		expect(jetStreamCovers('score', 7, 'autoland')).toBe(false);
	});

	it('charts one test', () => {
		const rows = [row({ suite: 'jetstream3' }), row({ suite: 'jetstream3', test: 'Air' })];
		const measurements = chartMeasurements(rows, 'osxm4', 'Air', 365);
		expect(measurements.map((m) => m.test)).toEqual(['Air']);
	});
});

describe('Android snapshot', () => {
	const device = 'android-hw-a55-14-0-aarch64-shippable';

	it('covers mozilla-central without replicates', () => {
		expect(androidCovers(90, 'mozilla-central', false)).toBe(true);
		expect(androidCovers(90, 'mozilla-central', true)).toBe(false);
		expect(androidCovers(90, 'autoland', false)).toBe(false);
	});

	it('tells two tests with the same name apart by suite', () => {
		const rows = [
			row({ platform: device, suite: 'newssite-applink-startup', test: 'applink_startup' }),
			row({ platform: device, suite: 'shopify-applink-startup', test: 'applink_startup' }),
			row({ platform: device, suite: 'unknown-suite', test: 'applink_startup' })
		];
		const one = androidSnapshotMeasurements(rows, 'a55', 30, {
			suite: 'shopify-applink-startup',
			test: 'applink_startup'
		} as Parameters<typeof androidSnapshotMeasurements>[3]);
		expect(one.map((m) => m.suite)).toEqual(['shopify-applink-startup']);

		// Without a test, every catalogue test and nothing else.
		expect(androidSnapshotMeasurements(rows, 'a55', 30)).toHaveLength(2);
	});
});
