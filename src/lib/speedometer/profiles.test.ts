import { describe, expect, it } from 'vitest';
import { profileComparisonUrl } from './profiles';

describe('profileComparisonUrl', () => {
	it('links Chrome’s base profile and Firefox’s new profile from the latest run', () => {
		expect(profileComparisonUrl('speedometer3', 'windows')).toBe(
			'https://deploy-preview-6012--perf-html.netlify.app/compare-benchmark/?names%5B%5D=Chrome&names%5B%5D=Firefox&profiles%5B%5D=https%3A%2F%2Fprofiler.firefox.com%2Ffrom-url%2Fhttps%253A%252F%252Ffirefox-ci-tc.services.mozilla.com%252Fapi%252Findex%252Fv1%252Ftask%252Fgecko.v2.mozilla-central.latest.test.ab.browsertime-benchmark-firefox-speedometer3-native-profiling-vs-custom-car.windows11-64-24h2-shippable-opt%252Fartifacts%252Fpublic%252Ftest_info%252Fbase%252Fprofile_speedometer3_compact.jslb.gz%2Fcalltree%2F%3FglobalTrackOrder%3D0%26thread%3D0%26v%3D17&profiles%5B%5D=https%3A%2F%2Fprofiler.firefox.com%2Ffrom-url%2Fhttps%253A%252F%252Ffirefox-ci-tc.services.mozilla.com%252Fapi%252Findex%252Fv1%252Ftask%252Fgecko.v2.mozilla-central.latest.test.ab.browsertime-benchmark-firefox-speedometer3-native-profiling-vs-custom-car.windows11-64-24h2-shippable-opt%252Fartifacts%252Fpublic%252Ftest_info%252Fnew%252Fprofile_speedometer3_compact.jslb.gz%2Fcalltree%2F%3FglobalTrackOrder%3D0%26thread%3D0%26v%3D17'
		);
	});

	it('names the test in both the index path and the file name', () => {
		const url = profileComparisonUrl('speedometer-experimental', 'windows-hwref')!;
		const profiles = new URL(url).searchParams.getAll('profiles[]');
		const artifacts = profiles.map((profile) =>
			decodeURIComponent(new URL(profile).pathname.split('/')[2])
		);
		expect(artifacts).toEqual(
			['base', 'new'].map(
				(side) =>
					'https://firefox-ci-tc.services.mozilla.com/api/index/v1/task/gecko.v2.mozilla-central.latest.test.ab.browsertime-benchmark-firefox-speedometer-experimental-native-profiling-vs-custom-car.windows11-64-24h2-hw-ref-shippable-opt' +
					`/artifacts/public/test_info/${side}/profile_speedometer-experimental_compact.jslb.gz`
			)
		);
	});

	it('gives no link where the job does not run', () => {
		expect(profileComparisonUrl('speedometer3', 'linux')).toBeNull();
	});
});
