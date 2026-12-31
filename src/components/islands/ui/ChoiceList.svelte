<!--
  The open list of SelectField and SearchField. The library draws a listbox
  with a scrolling box inside it; here both are one element, so the part that
  scrolls is the listbox its field points at, which is what the keyboard moves
  through. With no option to show, a disabled one says so.
-->
<script lang="ts">
  import { Select } from 'bits-ui';
  import type { Option } from '../../../lib/options';

  interface Props {
    labelId: string;
    options: (Option & { disabled?: boolean })[];
    emptyText?: string;
    anchor?: HTMLElement | null;
  }

  let { labelId, options, emptyText = '', anchor = null }: Props = $props();
</script>

<Select.Portal>
  <Select.Content sideOffset={4} customAnchor={anchor} aria-labelledby={labelId}>
    {#snippet child({ props: list, wrapperProps })}
      <div {...wrapperProps}>
        <Select.Viewport>
          {#snippet child({ props: viewport })}
            <div {...viewport} {...list} class="ui-popup ui-list">
              {#each options as option (option.value)}
                <Select.Item
                  class="ui-option"
                  value={option.value}
                  label={option.label}
                  disabled={option.disabled}
                >
                  <span>{option.label}</span>
                  {#if option.note}<span class="ui-note">{option.note}</span>{/if}
                </Select.Item>
              {:else}
                <div class="ui-empty" role="option" aria-selected="false" aria-disabled="true">
                  {emptyText}
                </div>
              {/each}
            </div>
          {/snippet}
        </Select.Viewport>
      </div>
    {/snippet}
  </Select.Content>
</Select.Portal>
