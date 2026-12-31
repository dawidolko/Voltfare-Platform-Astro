<!--
  A short explanation that opens beside a term, on the Popover of Bits UI. It
  opens on a click or tap, never on hover alone, and closes with Escape or a
  click elsewhere, returning focus to the button.
-->
<script lang="ts">
  import { Popover } from 'bits-ui';

  interface Props {
    label: string;
    text: string;
  }

  let { label, text }: Props = $props();
</script>

<Popover.Root>
  <Popover.Trigger class="ui-info" aria-label={label}>
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="8" r="6.75" fill="none" stroke="currentColor" stroke-width="1.5" />
      <path d="M8 7.2v3.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
      <circle cx="8" cy="4.8" r="1" fill="currentColor" />
    </svg>
  </Popover.Trigger>
  <Popover.Portal>
    <Popover.Content
      class="ui-popup ui-tip"
      sideOffset={6}
      collisionPadding={16}
      aria-label={label}
    >
      {text}
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
