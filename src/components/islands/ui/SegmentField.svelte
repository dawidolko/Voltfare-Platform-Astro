<!--
  Two to four options side by side, on the RadioGroup of Bits UI: one tap
  instead of opening a list, arrow keys move the choice. With `quiet` the label
  is kept for screen readers only. Styles are in src/styles/controls.css.
-->
<script lang="ts">
  import { RadioGroup } from 'bits-ui';
  import type { Option } from '../../../lib/options';

  interface Props {
    id: string;
    label: string;
    options: Option[];
    value: string;
    quiet?: boolean;
    onchange?: (value: string) => void;
  }

  let { id, label, options, value = $bindable(), quiet = false, onchange }: Props = $props();
</script>

<div class="field">
  <span class="field-label" class:visually-hidden={quiet} id={`${id}-label`}>{label}</span>
  <RadioGroup.Root
    {id}
    class="ui-segments"
    orientation="horizontal"
    aria-labelledby={`${id}-label`}
    {value}
    onValueChange={(next) => {
      value = next;
      onchange?.(next);
    }}
  >
    {#each options as option (option.value)}
      <RadioGroup.Item class="ui-segment" value={option.value}>{option.label}</RadioGroup.Item>
    {/each}
  </RadioGroup.Root>
</div>
