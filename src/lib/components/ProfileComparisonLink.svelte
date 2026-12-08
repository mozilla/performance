<script lang="ts">
	interface Props {
		href: string;
	}

	let { href }: Props = $props();
</script>

<a class="comparison" {href} target="_blank" rel="noreferrer">
	<span class="label">
		Comparison Report
		<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
	</span>
	<span class="detail">Nightly vs Chromium-as-Release profiles</span>
	<span class="visually-hidden">(opens in a new tab)</span>
</a>

<style>
	.comparison {
		display: inline-flex;
		flex-direction: column;
		/* The page header centres the link when it stacks under the platforms. */
		align-items: var(--comparison-align, flex-end);
		gap: 2px;
		font-family: sans-serif;
		text-decoration: none;
	}

	.label {
		color: var(--accent);
		font-size: 15px;
		font-weight: bold;
	}

	.label i {
		font-size: 12px;
		margin-left: var(--space-1);
	}

	.comparison:hover .label {
		text-decoration: underline;
	}

	.detail {
		color: var(--ink-muted);
		font-size: 12px;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
</style>
