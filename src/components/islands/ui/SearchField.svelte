<!--
  A choice from a long list by typing, on the Combobox of Bits UI: cities and
  countries. The list opens on focus by click, on typing and on arrow down; it
  ignores accents and case, puts names that start with the text first and
  shows at most a screenful, so more than a thousand cities stay light. Leaving
  the field without a choice puts the last choice back, and with `allLabel` an
  emptied field means "all". Styles are in src/styles/controls.css.
-->
<script lang="ts">
  import { Combobox } from 'bits-ui';
  import { type Option, searchOptions } from '../../../lib/options';
  import ChoiceList from './ChoiceList.svelte';

  interface Props {
    id: string;
    label: string;
    options: Option[];
    value: string;
    allLabel?: string;
    emptyText: string;
    clearLabel?: string;
    openLabel: string;
    onchange?: (value: string) => void;
  }

  let {
    id,
    label,
    options,
    value = $bindable(),
    allLabel = '',
    emptyText,
    clearLabel = '',
    openLabel,
    onchange,
  }: Props = $props();

  const labelOf = (key: string) => options.find((option) => option.value === key)?.label ?? '';
  const initial = () => labelOf(value);
  let text = $state(initial());
  let query = $state('');
  let open = $state(false);
  let input = $state<HTMLInputElement | null>(null);
  let box = $state<HTMLElement | null>(null);
  const shown = $derived(searchOptions(options, query));

  $effect(() => {
    const next = labelOf(value);
    if (!open) text = next;
  });

  function choose(next: string) {
    if (!next && !allLabel) return;
    value = next;
    text = labelOf(next);
    query = '';
    onchange?.(next);
  }

  function setOpen(next: boolean) {
    open = next;
    if (next) return;
    if (allLabel && value && !text.trim()) choose('');
    query = '';
    text = labelOf(value);
    if (input) input.value = text;
  }

  function clear() {
    choose('');
    if (input) input.value = '';
    input?.focus();
  }
</script>

<div class="field">
  <label id={`${id}-label`} for={id}>{label}</label>
  <Combobox.Root
    type="single"
    {value}
    inputValue={text}
    bind:open={() => open, setOpen}
    allowDeselect={false}
    items={options}
    onValueChange={choose}
  >
    <div class="ui-search" bind:this={box}>
      <Combobox.Input
        {id}
        bind:ref={input}
        class="ui-search-input"
        placeholder={allLabel}
        autocomplete="off"
        spellcheck="false"
        onclick={() => {
          setOpen(true);
          input?.select();
        }}
        oninput={(event) => {
          text = event.currentTarget.value;
          query = text;
          open = true;
        }}
      />
      {#if allLabel && value}
        <button class="ui-clear" type="button" aria-label={clearLabel} onclick={clear}>
          <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      {:else}
        <Combobox.Trigger class="ui-open" tabindex={-1} aria-label={openLabel}>
          <svg class="ui-chevron" viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
            <path d="M1 1.5 6 6.5 11 1.5" />
          </svg>
        </Combobox.Trigger>
      {/if}
    </div>
    <ChoiceList labelId={`${id}-label`} options={shown} {emptyText} anchor={box} />
  </Combobox.Root>
  <span class="visually-hidden" role="status">
    {open && query && shown.length === 0 ? emptyText : ''}
  </span>
</div>
