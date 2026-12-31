<!--
  The charger display beside the map. With a station chosen it shows its
  prices, power and plugs; with none it lists the first stations of the
  current order, so the best prices are readable next to the map and one click
  shows any of them on it.
-->
<script lang="ts">
  import { money, number, type Lang } from '../../lib/format';
  import { reader } from '../../lib/strings';
  import type { Station } from '../../lib/types';
  import PlugList from './ui/PlugList.svelte';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    selected: Station | null;
    top: (Station & { distance: number | null })[];
    topTitle: string;
    figure: (station: Station & { distance: number | null }) => string;
    onpick: (id: string) => void;
    onclear: () => void;
  }

  let { locale, strings, selected, top, topTitle, figure, onpick, onclear }: Props = $props();
  const s = $derived(reader(strings));
  const price = (value: number | null) =>
    value === null ? s('finder.noPrice') : money(locale, value, 'PLN');
</script>

<aside class="panel" class:picked={selected !== null} tabindex="-1" aria-labelledby="panel-title">
  {#if selected}
    <h3 id="panel-title">{s('finder.panelTitle')}</h3>
    <p class="panel-name">{selected.name || selected.operator}</p>
    <p class="panel-line">
      {[selected.operator, selected.address, selected.city].filter(Boolean).join(', ')}
    </p>
    <dl class="panel-prices">
      <div>
        <dt>{s('finder.colAc')}</dt>
        <dd>{price(selected.acPrice)}</dd>
      </div>
      <div>
        <dt>{s('finder.colDc')}</dt>
        <dd>{price(selected.dcPrice)}</dd>
      </div>
      <div>
        <dt>{s('finder.colPower')}</dt>
        <dd>
          {selected.maxPower
            ? s('finder.kw', { value: number(locale, selected.maxPower, 0) })
            : '–'}
        </dd>
      </div>
    </dl>
    <PlugList codes={selected.connectors} label={s('finder.colConnectors')} />
    {#if selected.costText}
      <p class="panel-line">{s('finder.costText', { text: selected.costText })}</p>
    {/if}
    {#if selected.provider}
      <p class="panel-line">{s('finder.provider', { provider: selected.provider })}</p>
    {/if}
    <button class="button secondary" type="button" onclick={onclear}>
      {s('finder.clearSelection')}
    </button>
  {:else}
    <h3 id="panel-title">{topTitle}</h3>
    <ol class="top">
      {#each top as item (item.id)}
        <li>
          <button type="button" onclick={() => onpick(item.id)}>
            <span class="who">
              <span class="name">{item.name || item.operator}</span>
              <span class="city">{item.city}</span>
            </span>
            <strong>{figure(item)}</strong>
          </button>
        </li>
      {/each}
    </ol>
    <p class="panel-line">{s('finder.panelHint')}</p>
  {/if}
</aside>

<style>
  .panel {
    border: 1px solid var(--asphalt-line);
    border-radius: var(--radius-card);
    background: var(--asphalt);
    color: var(--sign-text);
    padding: var(--s-5) var(--s-5) var(--s-4);
    --muted: var(--sign-dim);
    --line: var(--asphalt-line);
    --line-strong: #66779c;
    --ink: var(--sign-text);
    --page: #13204a;
    --volt-soft: #17244a;
    --volt-ink: #9db4ff;
    --focus: #9db4ff;
  }

  .panel h3 {
    margin-bottom: 10px;
    color: #ffffff;
    font-size: var(--t-lg);
  }

  .panel-name {
    font-weight: 700;
    font-size: var(--t-md);
    margin: 0 0 4px;
  }

  .panel-line {
    margin: 0 0 10px;
    color: var(--muted);
    font-size: var(--t-sm);
  }

  .panel-prices {
    display: grid;
    gap: 6px;
    margin: 0 0 12px;
  }

  .panel-prices div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    border-bottom: 1px solid var(--line);
    padding-bottom: 6px;
  }

  .panel-prices dt {
    color: var(--muted);
  }

  .panel-prices dd {
    margin: 0;
    font-weight: 700;
  }

  .panel-prices dd {
    color: var(--lcd);
    font-family: var(--display);
  }

  .panel .button {
    margin-top: 14px;
  }

  .top {
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }

  .top li {
    border-top: 1px solid var(--line);
  }

  .top button {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    align-items: center;
    width: 100%;
    min-height: 58px;
    padding: 8px 6px;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--t-sm);
    text-align: left;
    cursor: pointer;
  }

  .top button:hover {
    background: var(--volt-soft);
  }

  .who {
    display: grid;
    min-width: 0;
    line-height: 1.35;
  }

  .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .city {
    color: var(--muted);
  }

  .top strong {
    font-family: var(--display);
    font-size: var(--t-md);
    color: var(--lcd);
    white-space: nowrap;
  }

  @media (max-width: 959px) {
    .panel:not(.picked) {
      display: none;
    }
  }
</style>
