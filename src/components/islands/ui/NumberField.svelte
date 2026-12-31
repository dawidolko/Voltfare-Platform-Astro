<!--
  A number with its unit inside the box, so labels stay short on a phone. The
  unit is part of the accessible name; a hint and an error text are linked to
  the input, and the error shows only when the value cannot be used.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    id: string;
    label: string;
    unit: string;
    value: number | null;
    min?: number;
    max?: number;
    step?: number;
    whole?: boolean;
    hint?: string;
    error?: string;
    placeholder?: string;
    info?: Snippet;
  }

  let {
    id,
    label,
    unit,
    value = $bindable(),
    min = 0,
    max,
    step = 1,
    whole = false,
    hint = '',
    error = '',
    placeholder,
    info,
  }: Props = $props();
  const described = $derived(
    [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined,
  );
</script>

<div class="field">
  <div class="label-row">
    <label for={id}>{label}<span class="visually-hidden"> ({unit})</span></label>
    {@render info?.()}
  </div>
  <div class="ui-number" class:short={unit.length < 3} class:long={unit.length > 7}>
    <input
      {id}
      type="number"
      inputmode={whole ? 'numeric' : 'decimal'}
      {min}
      {max}
      {step}
      {placeholder}
      bind:value
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={described}
    />
    <span class="ui-unit" aria-hidden="true">{unit}</span>
  </div>
  {#if error || hint}
    <div>
      {#if error}<span class="hint field-error" id={`${id}-error`}>{error}</span>{/if}
      {#if hint}<span class="hint" id={`${id}-hint`}>{hint}</span>{/if}
    </div>
  {/if}
</div>
