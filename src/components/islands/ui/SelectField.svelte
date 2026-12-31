<!--
  A choice from a short list, on the Select of Bits UI: a button that names the
  field and its value, and a listbox with typeahead, arrow keys and Escape.
  Styles are in src/styles/controls.css, shared by every field.
-->
<script lang="ts">
  import { Select } from 'bits-ui';
  import type { Option } from '../../../lib/options';
  import ChoiceList from './ChoiceList.svelte';

  interface Props {
    id: string;
    label: string;
    options: (Option & { disabled?: boolean })[];
    value: string;
    inline?: boolean;
    onchange?: (value: string) => void;
  }

  let { id, label, options, value = $bindable(), inline = false, onchange }: Props = $props();
  const current = $derived(options.find((option) => option.value === value));
</script>

<div class="field" class:field-inline={inline}>
  <label id={`${id}-label`} for={id}>{label}</label>
  <Select.Root
    type="single"
    {value}
    allowDeselect={false}
    items={options}
    onValueChange={(next) => {
      value = next;
      onchange?.(next);
    }}
  >
    <Select.Trigger {id} class="ui-select" aria-labelledby={`${id}-label ${id}`}>
      <span class="ui-value">{current?.label ?? ''}</span>
      <svg class="ui-chevron" viewBox="0 0 12 8" width="12" height="8" aria-hidden="true">
        <path d="M1 1.5 6 6.5 11 1.5" />
      </svg>
    </Select.Trigger>
    <ChoiceList labelId={`${id}-label`} {options} />
  </Select.Root>
</div>
