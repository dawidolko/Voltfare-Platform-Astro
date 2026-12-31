<!--
  The button inside a sortable column header: the column name and two arrows,
  the active one in the accent colour. The column itself carries aria-sort.
-->
<script lang="ts">
  interface Props {
    label: string;
    direction: 'asc' | 'desc' | null;
    title: string;
    onclick: () => void;
  }

  let { label, direction, title, onclick }: Props = $props();
</script>

<button type="button" {title} {onclick}>
  {label}
  <svg viewBox="0 0 10 14" width="10" height="14" aria-hidden="true">
    <path class:on={direction === 'asc'} d="M1.5 5 5 1.5 8.5 5" />
    <path class:on={direction === 'desc'} d="M1.5 9 5 12.5 8.5 9" />
  </svg>
</button>

<style>
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 2px 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 700;
    text-align: inherit;
    cursor: pointer;
  }

  button:hover {
    color: var(--ink);
  }

  svg {
    flex: none;
  }

  path {
    fill: none;
    stroke: var(--line-strong);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  path.on {
    stroke: var(--volt-ink);
    stroke-width: 2.4;
  }
</style>
