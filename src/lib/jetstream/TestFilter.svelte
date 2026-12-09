<script lang="ts">
	import { FILTER_PRESETS } from './filter';

	interface Props {
		/** The filter text, from the URL. */
		value: string;
		/** Called per keystroke with the new filter text. */
		oninput(value: string): void;
		/** URL for selecting a preset, from the page's state patcher. */
		presetHref(value: string): string;
		/** Rows left after filtering. */
		count: number;
	}

	let { value, oninput, presetHref, count }: Props = $props();
</script>

<div class="filter">
	<label for="test-filter">Filter tests:</label>
	<!--
		`oninput` rather than a binding: the page writes the value to the URL with
		replaceState, so typing does not push a history entry per keystroke, and
		the presets below and the back button both drive the box.
	-->
	<input
		id="test-filter"
		type="search"
		placeholder="e.g. wasm, crypto, -wasm"
		title="Comma-separated terms. A term must appear in the test name; prefix with '-' to exclude."
		{value}
		oninput={(event) => oninput(event.currentTarget.value)}
	/>
	<span class="presets" data-sveltekit-reset="false">
		<strong>Presets:</strong>
		{#each FILTER_PRESETS as preset (preset.label)}
			<a href={presetHref(preset.value)} class:active={value === preset.value}>
				{preset.label}
			</a>
		{/each}
	</span>
	<span class="count" aria-live="polite">
		{count}
		{count === 1 ? 'test' : 'tests'}
	</span>
</div>

<style>
	.filter {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
		width: 100%;
		max-width: var(--content-max);
		margin: 0 auto;
		font-family: sans-serif;
		font-size: 13px;
	}

	.filter input {
		flex: 0 1 18rem;
		padding: var(--space-1) var(--space-2);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-sm);
		font: inherit;
	}

	.presets {
		display: flex;
		align-items: center;
		gap: var(--space-2);
	}

	.presets a {
		padding: var(--space-1) var(--space-2);
		border: 1px solid var(--border-default);
		border-radius: var(--radius-sm);
		background: var(--surface-card);
		color: inherit;
		text-decoration: none;
	}

	.presets a:hover {
		border-color: var(--accent);
	}

	.presets a.active {
		background: var(--surface-accent-soft);
		border-color: var(--accent);
	}

	/* Pushed to the far end so it does not move as the presets wrap. */
	.count {
		margin-left: auto;
		color: var(--ink-muted);
	}
</style>
