<!--
  The plugs of a station as small labels: the outline of the plug, its name and
  the current it carries.
-->
<script lang="ts">
  import { connectorList } from '../../../lib/connectors';
  import ConnectorIcon from '../ConnectorIcon.svelte';

  interface Props {
    codes: string[];
    label?: string;
  }

  let { codes, label }: Props = $props();
</script>

<ul aria-label={label}>
  {#each connectorList(codes) as plug (plug.name)}
    <li>
      <ConnectorIcon shape={plug.shape} size={20} />{plug.name}
      <span class="current">{plug.current.toUpperCase()}</span>
    </li>
  {/each}
</ul>

<style>
  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px 2px 5px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--page);
    font-size: var(--t-sm);
    font-weight: 600;
    white-space: nowrap;
  }

  li :global(.plug) {
    color: var(--volt-ink);
  }

  .current {
    font-family: var(--display);
    font-size: var(--t-xs);
    font-weight: 700;
    color: var(--muted);
  }

  @media (max-width: 480px) {
    ul {
      gap: 4px;
    }

    li {
      gap: 4px;
      padding-right: 6px;
    }
  }
</style>
