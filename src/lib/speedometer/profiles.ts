/**
 * Links to a side-by-side comparison of Chrome and Firefox profiles from the
 * latest mozilla-central run of a `*-native-profiling-vs-custom-car` A/B job.
 *
 * The job's `base` side runs Chrome and its `new` side runs Firefox. Its
 * Taskcluster index path always points at the latest run, so these links
 * need no data from Treeherder.
 */

/**
 * The profiler's compare-benchmark view. It is still a Netlify preview of
 * firefox-devtools/profiler#6012; switch this to profiler.firefox.com once
 * that ships.
 */
const COMPARE_BENCHMARK_URL =
	'https://deploy-preview-6012--perf-html.netlify.app/compare-benchmark/';

const TASKCLUSTER_INDEX = 'https://firefox-ci-tc.services.mozilla.com/api/index/v1/task';

/**
 * The platforms the jobs run on, by `PlatformConfig.key`. Values are the test
 * platform with `/` replaced by `-`, as in the index path.
 */
const JOB_PLATFORMS: Record<string, string> = {
	windows: 'windows11-64-24h2-shippable-opt',
	'windows-hwref': 'windows11-64-24h2-hw-ref-shippable-opt'
};

function profileUrl(test: string, jobPlatform: string, side: 'base' | 'new'): string {
	const artifact =
		`${TASKCLUSTER_INDEX}/gecko.v2.mozilla-central.latest.test.ab.` +
		`browsertime-benchmark-firefox-${test}-native-profiling-vs-custom-car.${jobPlatform}` +
		`/artifacts/public/test_info/${side}/profile_${test}_compact.jslb.gz`;
	return (
		`https://profiler.firefox.com/from-url/${encodeURIComponent(artifact)}` +
		'/calltree/?globalTrackOrder=0&thread=0&v=17'
	);
}

/**
 * The comparison for one test, such as `speedometer3`, on one dashboard
 * platform, or null where the job does not run.
 */
export function profileComparisonUrl(test: string, platform: string): string | null {
	const jobPlatform = JOB_PLATFORMS[platform];
	if (!jobPlatform) return null;

	const params = new URLSearchParams();
	params.append('names[]', 'Chrome');
	params.append('names[]', 'Firefox');
	params.append('profiles[]', profileUrl(test, jobPlatform, 'base'));
	params.append('profiles[]', profileUrl(test, jobPlatform, 'new'));
	return `${COMPARE_BENCHMARK_URL}?${params}`;
}
