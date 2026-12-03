<!--
  The face of a charging plug, drawn as a 24-pixel outline with its pins:
  Type 2, CCS2 (Type 2 with the two DC pins below), CHAdeMO, Type 1, CCS1,
  the Tesla plug and a generic plug for household and industrial sockets.
  Decorative: the plug name always sits next to it as text.
-->
<script lang="ts">
  import type { ConnectorShape } from '../../lib/connectors';

  interface Props {
    shape: ConnectorShape;
    size?: number;
  }

  let { shape, size = 22 }: Props = $props();
</script>

<svg
  class="plug"
  viewBox="0 0 24 24"
  width={size}
  height={size}
  aria-hidden="true"
  focusable="false"
>
  {#if shape === 'type2'}
    <path d="M6.2 5.5h11.6a8 8 0 1 1-11.6 0z" class="body" />
    <circle cx="9.6" cy="8.3" r="1" />
    <circle cx="14.4" cy="8.3" r="1" />
    <circle cx="7.9" cy="11.8" r="1.35" />
    <circle cx="12" cy="11.8" r="1.35" />
    <circle cx="16.1" cy="11.8" r="1.35" />
    <circle cx="9.8" cy="15.5" r="1.35" />
    <circle cx="14.2" cy="15.5" r="1.35" />
  {:else if shape === 'ccs2'}
    <path d="M7.4 2.5h9.2a6 6 0 1 1-9.2 0z" class="body" />
    <circle cx="9.4" cy="6.4" r="1" />
    <circle cx="12" cy="6.4" r="1" />
    <circle cx="14.6" cy="6.4" r="1" />
    <circle cx="10.6" cy="9.6" r="1" />
    <circle cx="13.4" cy="9.6" r="1" />
    <rect x="4.5" y="14.2" width="15" height="8" rx="4" class="body" />
    <circle cx="8.7" cy="18.2" r="2" />
    <circle cx="15.3" cy="18.2" r="2" />
  {:else if shape === 'chademo'}
    <circle cx="12" cy="12" r="9.2" class="body" />
    <circle cx="8.4" cy="12" r="2.6" />
    <circle cx="15.6" cy="12" r="2.6" />
    <circle cx="12" cy="6.6" r="1" />
    <circle cx="12" cy="17.4" r="1" />
  {:else if shape === 'type1'}
    <circle cx="12" cy="12" r="8.8" class="body" />
    <circle cx="8.6" cy="9.8" r="1.7" />
    <circle cx="15.4" cy="9.8" r="1.7" />
    <circle cx="12" cy="15.6" r="1.5" />
    <circle cx="8.4" cy="15" r="0.9" />
    <circle cx="15.6" cy="15" r="0.9" />
  {:else if shape === 'ccs1'}
    <circle cx="12" cy="7.4" r="5.6" class="body" />
    <circle cx="9.9" cy="6.3" r="1.1" />
    <circle cx="14.1" cy="6.3" r="1.1" />
    <circle cx="12" cy="9.6" r="1" />
    <rect x="4.5" y="14.2" width="15" height="8" rx="4" class="body" />
    <circle cx="8.7" cy="18.2" r="2" />
    <circle cx="15.3" cy="18.2" r="2" />
  {:else if shape === 'tesla'}
    <path d="M4 10a8 8 0 0 1 16 0v.5a8 7.5 0 0 1-16 0z" class="body" />
    <circle cx="8.8" cy="10.2" r="1.9" />
    <circle cx="15.2" cy="10.2" r="1.9" />
    <circle cx="12" cy="14.6" r="1" />
  {:else}
    <path d="M8.5 2.5v5M15.5 2.5v5M5 7.5h14v4a7 7 0 0 1-14 0zM12 18.5v3" class="body" />
  {/if}
</svg>

<style>
  .plug {
    flex: none;
    fill: currentColor;
  }

  .body {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
