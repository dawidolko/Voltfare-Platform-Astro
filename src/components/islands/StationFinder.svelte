<!--
  Station finder: the cheapest kWh near the visitor. Stations load from the
  static stations.json; the filters narrow them by city (typed, not scrolled
  for), connector and minimum power, and the list sorts by AC price, DC price,
  power or distance from the visitor's position, which is asked for only when
  they press the button. The filters, order, page and size live in the URL, so
  any view is a link. The map (StationMap) and the display beside it
  (StationPanel) show the same stations as the table, so everything on the map
  can be reached with a keyboard or a screen reader. On a phone the list comes
  first, with its prices in full view, and one tap switches to the map; the
  table folds into blocks there.
-->
<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { connector as connectorInfo, connectorList } from '../../lib/connectors';
  import { money, number, type Lang } from '../../lib/format';
  import { distanceKm } from '../../lib/geo';
  import type { Option } from '../../lib/options';
  import {
    PAGE_SIZES,
    readParams,
    readState,
    type TableState,
    writeParams,
    writeState,
  } from '../../lib/paging';
  import { reader } from '../../lib/strings';
  import type { Station } from '../../lib/types';
  import Pagination from './Pagination.svelte';
  import StationMap from './StationMap.svelte';
  import StationPanel from './StationPanel.svelte';
  import InfoTip from './ui/InfoTip.svelte';
  import PlugList from './ui/PlugList.svelte';
  import SearchField from './ui/SearchField.svelte';
  import SegmentField from './ui/SegmentField.svelte';
  import SelectField from './ui/SelectField.svelte';
  import SortButton from './ui/SortButton.svelte';

  type Order = 'ac' | 'dc' | 'power' | 'distance';
  type Located = Station & { distance: number | null };

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    cities: { slug: string; name: string; count: number }[];
    mapStyle: string;
    mapStyleDark: string;
  }

  let { locale, strings, cities, mapStyle, mapStyleDark }: Props = $props();

  const s = $derived(reader(strings));
  const POWERS = [11, 22, 50, 100, 150];
  const FILTERS = ['city', 'plug', 'kw', 'order', 'view'] as const;
  const base: TableState = { page: 1, size: 10, sort: -1, dir: 'asc', query: '' };

  let stations = $state<Station[]>([]);
  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let city = $state('');
  let connector = $state('');
  let minPower = $state('');
  let order = $state<Order>('dc');
  let view = $state('list');
  let page = $state(1);
  let size = $state(base.size);
  let selectedId = $state('');
  let position = $state<{ lat: number; lon: number } | null>(null);
  let locating = $state<'idle' | 'busy' | 'done' | 'error'>('idle');
  let mapArea = $state<HTMLElement>();
  let mapView = $state<StationMap>();

  const cityOptions = $derived<Option[]>(
    cities.map((item) => ({
      value: item.slug,
      label: item.name,
      note: number(locale, item.count, 0),
    })),
  );
  const connectorOptions = $derived<Option[]>([
    { value: '', label: s('finder.anyConnector') },
    ...connectorList(stations.flatMap((item) => item.connectors)).map((item) => ({
      value: item.name,
      label: item.name,
      note: item.current.toUpperCase(),
    })),
  ]);
  const powerOptions = $derived<Option[]>([
    { value: '', label: s('finder.anyPower') },
    ...POWERS.map((value) => ({ value: String(value), label: s('finder.kw', { value }) })),
  ]);
  const orderLabels = $derived<Record<Order, string>>({
    dc: s('finder.sortDc'),
    ac: s('finder.sortAc'),
    power: s('finder.sortPower'),
    distance: s('finder.sortDistance'),
  });
  const orderOptions = $derived(
    (Object.keys(orderLabels) as Order[]).map((value) => ({
      value,
      label: orderLabels[value],
      disabled: value === 'distance' && !position,
    })),
  );

  const filtered = $derived.by<Located[]>(() => {
    const start = position;
    const least = Number(minPower);
    const plugs = (item: Station) => item.connectors.map((code) => connectorInfo(code).name);
    const list = stations
      .filter((item) => !city || item.citySlug === city)
      .filter((item) => !connector || plugs(item).includes(connector))
      .filter((item) => !least || (item.maxPower ?? 0) >= least)
      .map((item) => ({
        ...item,
        distance: start ? distanceKm(start.lat, start.lon, item.lat, item.lon) : null,
      }));
    const key = (item: Located) =>
      order === 'distance'
        ? (item.distance ?? Infinity)
        : order === 'power'
          ? -(item.maxPower ?? 0)
          : ((order === 'ac' ? item.acPrice : item.dcPrice) ?? Infinity);
    return list.sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name, locale));
  });

  const pages = $derived(Math.max(1, Math.ceil(filtered.length / size)));
  const current = $derived(Math.min(page, pages));
  const visible = $derived(filtered.slice((current - 1) * size, current * size));
  const selected = $derived(filtered.find((item) => item.id === selectedId) ?? null);
  const anyFilter = $derived(Boolean(city || connector || minPower));
  const frameKey = $derived(city ? `city:${city}` : position ? 'near' : '');
  const framed = $derived(city ? filtered : filtered.slice(0, 10));

  const kw = (value: number | null) =>
    value ? s('finder.kw', { value: number(locale, value, 0) }) : '–';
  const price = (value: number | null) =>
    value === null ? s('finder.noPrice') : money(locale, value, 'PLN');
  const figure = (item: Located) =>
    order === 'distance'
      ? s('common.km', { value: number(locale, item.distance, 1) })
      : order === 'power'
        ? kw(item.maxPower)
        : price(order === 'ac' ? item.acPrice : item.dcPrice);

  function go(patch: { page?: number; size?: number } = { page: 1 }) {
    if (patch.page !== undefined) page = patch.page;
    if (patch.size !== undefined) size = patch.size;
    writeState('st-', { ...base, page, size }, base);
    writeParams('st-', {
      city,
      plug: connector,
      kw: minPower,
      order: order === 'dc' || order === 'distance' ? '' : order,
      view: view === 'map' ? view : '',
    });
  }

  function orderBy(next: Order) {
    order = next;
    go();
  }

  function clearFilters() {
    city = '';
    connector = '';
    minPower = '';
    go();
  }

  function pick(id: string) {
    selectedId = id;
    mapView?.focusOn(id);
  }

  async function showOnMap(id: string) {
    view = 'map';
    pick(id);
    await tick();
    mapArea?.scrollIntoView({ block: 'start' });
    mapArea?.querySelector<HTMLElement>('.panel')?.focus({ preventScroll: true });
  }

  onMount(async () => {
    const saved = readState('st-', base);
    page = saved.page;
    size = PAGE_SIZES.includes(saved.size) ? saved.size : base.size;
    const filters = readParams('st-', FILTERS);
    if (cities.some((item) => item.slug === filters.city)) city = filters.city;
    if (POWERS.includes(Number(filters.kw))) minPower = filters.kw;
    if (filters.order === 'ac' || filters.order === 'power') order = filters.order;
    if (filters.view === 'map') view = 'map';
    try {
      const response = await fetch('/data/stations.json');
      if (!response.ok) throw new Error(String(response.status));
      stations = (await response.json()).stations;
      status = 'ready';
      if (connectorOptions.some((item) => item.value === filters.plug)) connector = filters.plug;
      if (order === 'dc' && !stations.some((item) => item.dcPrice !== null)) order = 'ac';
    } catch {
      status = 'error';
    }
  });

  function locate() {
    if (!('geolocation' in navigator)) {
      locating = 'error';
      return;
    }
    locating = 'busy';
    navigator.geolocation.getCurrentPosition(
      (result) => {
        position = { lat: result.coords.latitude, lon: result.coords.longitude };
        order = 'distance';
        city = '';
        locating = 'done';
        go();
      },
      () => {
        locating = 'error';
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }
</script>

{#snippet head(label: string, key: Order)}
  <SortButton
    {label}
    direction={order === key ? (key === 'power' ? 'desc' : 'asc') : null}
    title={orderLabels[key]}
    onclick={() => orderBy(key)}
  />
{/snippet}

{#if status === 'error'}
  <p class="warn" role="alert">{s('common.loadError')}</p>
{:else}
  <div class="finder" data-view={view}>
    <form
      class="filters"
      onsubmit={(event) => event.preventDefault()}
      aria-label={s('finder.filters')}
    >
      <div class="wide">
        <SearchField
          id="finder-city"
          label={s('finder.city')}
          options={cityOptions}
          bind:value={city}
          allLabel={s('finder.allCities')}
          emptyText={s('finder.noCity')}
          clearLabel={s('finder.clearCity')}
          openLabel={s('finder.openCities')}
          onchange={() => go()}
        />
      </div>
      <SelectField
        id="finder-connector"
        label={s('finder.connector')}
        options={connectorOptions}
        bind:value={connector}
        onchange={() => go()}
      />
      <SelectField
        id="finder-power"
        label={s('finder.power')}
        options={powerOptions}
        bind:value={minPower}
        onchange={() => go()}
      />
      <SelectField
        id="finder-sort"
        label={s('finder.sort')}
        options={orderOptions}
        value={order}
        onchange={(value) => orderBy(value as Order)}
      />
      <button
        class="button secondary near"
        type="button"
        onclick={locate}
        disabled={locating === 'busy'}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <circle cx="12" cy="12" r="6.5" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
        </svg>
        {s('finder.near')}
      </button>
    </form>

    <div class="summary">
      <p aria-live="polite">
        {#if status === 'loading'}
          {s('common.loading')}
        {:else}
          {s('finder.results', { count: number(locale, filtered.length, 0) })}
          {#if locating === 'busy'}{s('finder.locating')}{/if}
          {#if locating === 'done' && order === 'distance'}{s('finder.located')}{/if}
          {#if locating === 'error'}<span class="warn">{s('finder.locError')}</span>{/if}
        {/if}
      </p>
      {#if anyFilter}
        <button class="reset" type="button" onclick={clearFilters}>{s('finder.clear')}</button>
      {/if}
      <div class="switch">
        <SegmentField
          id="finder-view"
          label={s('finder.view')}
          quiet
          options={[
            { value: 'list', label: s('finder.viewList') },
            { value: 'map', label: s('sec.map') },
          ]}
          bind:value={view}
          onchange={() => go({})}
        />
      </div>
    </div>

    <section class="page-section map-part" id="map" aria-labelledby="map-title" bind:this={mapArea}>
      <h2 id="map-title" class="visually-hidden">{s('sec.map')}</h2>
      <div class="map-layout">
        <StationMap
          bind:this={mapView}
          bind:selectedId
          stations={filtered}
          {framed}
          {frameKey}
          {strings}
          {mapStyle}
          {mapStyleDark}
        />
        <StationPanel
          {locale}
          {strings}
          {selected}
          top={filtered.slice(0, 7)}
          topTitle={orderLabels[order]}
          {figure}
          onpick={pick}
          onclear={() => (selectedId = '')}
        />
      </div>
    </section>

    <section class="page-section list-part" id="list" aria-labelledby="list-title">
      <div class="list-head">
        <h2 id="list-title">{s('sec.list')}</h2>
        <InfoTip label={s('finder.aboutLabel')} text={s('finder.about')} />
      </div>
      {#if status === 'ready' && filtered.length === 0}
        <p class="warn">{s('finder.empty')}</p>
      {:else if status === 'ready'}
        <div class="table-scroll" tabindex="0" role="region" aria-label={s('finder.tableCaption')}>
          <table role="table">
            <caption class="visually-hidden">{s('finder.tableCaption')}</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th scope="col" role="columnheader">{s('finder.colStation')}</th>
                <th
                  scope="col"
                  role="columnheader"
                  class="num"
                  aria-sort={order === 'dc' ? 'ascending' : 'none'}
                >
                  {@render head(s('finder.colDc'), 'dc')}
                </th>
                <th
                  scope="col"
                  role="columnheader"
                  class="num"
                  aria-sort={order === 'ac' ? 'ascending' : 'none'}
                >
                  {@render head(s('finder.colAc'), 'ac')}
                </th>
                <th
                  scope="col"
                  role="columnheader"
                  class="num"
                  aria-sort={order === 'power' ? 'descending' : 'none'}
                >
                  {@render head(s('finder.colPower'), 'power')}
                </th>
                {#if position}
                  <th
                    scope="col"
                    role="columnheader"
                    class="num"
                    aria-sort={order === 'distance' ? 'ascending' : 'none'}
                  >
                    {@render head(s('finder.colDistance'), 'distance')}
                  </th>
                {/if}
                <th scope="col" role="columnheader">{s('finder.colConnectors')}</th>
                <th scope="col" role="columnheader">
                  <span class="visually-hidden">{s('sec.map')}</span>
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {#each visible as item (item.id)}
                <tr role="row" class:chosen={item.id === selectedId}>
                  <th scope="row" role="rowheader">
                    <span class="station-name">{item.name || item.operator}</span>
                    <span class="station-meta">
                      {[item.city, item.address, item.operator].filter(Boolean).join(', ')}
                    </span>
                    {#if item.costText}
                      <span class="station-meta">
                        {s('finder.costText', { text: item.costText })}
                      </span>
                    {/if}
                    {#if item.provider}
                      <span class="station-meta">
                        {s('finder.provider', { provider: item.provider })}
                      </span>
                    {/if}
                  </th>
                  <td
                    role="cell"
                    class="num price"
                    class:none={item.dcPrice === null}
                    data-label={s('finder.colDc')}
                  >
                    {price(item.dcPrice)}
                  </td>
                  <td
                    role="cell"
                    class="num price"
                    class:none={item.acPrice === null}
                    data-label={s('finder.colAc')}
                  >
                    {price(item.acPrice)}
                  </td>
                  <td role="cell" class="num" data-label={s('finder.colPower')}>
                    {kw(item.maxPower)}
                  </td>
                  {#if position}
                    <td role="cell" class="num" data-label={s('finder.colDistance')}>
                      {item.distance === null
                        ? '–'
                        : s('common.km', { value: number(locale, item.distance, 1) })}
                    </td>
                  {/if}
                  <td role="cell" class="connectors"><PlugList codes={item.connectors} /></td>
                  <td role="cell" class="action">
                    <button class="show" type="button" onclick={() => showOnMap(item.id)}>
                      {s('finder.showOnMap')}<span class="visually-hidden">
                        : {item.name || item.operator}
                      </span>
                    </button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <Pagination
          total={filtered.length}
          page={current}
          {size}
          {strings}
          idPrefix="finder"
          onpage={(value) => go({ page: value })}
          onsize={(value) => go({ size: value, page: 1 })}
        />
      {/if}
    </section>
  </div>
{/if}

<style>
  .filters {
    display: grid;
    grid-template-columns: 1.4fr repeat(3, minmax(0, 1fr)) auto;
    gap: var(--s-3) var(--s-4);
    align-items: end;
  }

  .near svg {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
  }

  .summary {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 16px;
    min-height: 44px;
    margin: 10px 0;
  }

  .summary p {
    margin: 0;
    font-weight: 600;
  }

  .reset {
    min-height: 44px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--volt-ink);
    font: inherit;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 0.18em;
    cursor: pointer;
  }

  .switch {
    display: none;
  }

  .map-part {
    padding-top: 0;
  }

  .map-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 20px;
    align-items: start;
  }

  .list-part {
    margin-top: 40px;
  }

  .list-head {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 8px;
    padding-bottom: 10px;
    border-bottom: 2px solid var(--ink);
  }

  .list-head h2 {
    margin: 0;
  }

  .station-name {
    display: block;
    color: var(--ink);
  }

  .station-meta {
    display: block;
    font-weight: 400;
    font-size: var(--t-sm);
    color: var(--muted);
  }

  .show {
    min-height: 44px;
    padding: 2px 12px;
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius);
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--t-sm);
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
  }

  .show:hover {
    border-color: var(--volt-ink);
    background: var(--volt-soft);
  }

  tr.chosen {
    background: var(--volt-soft);
  }

  .price {
    font-family: var(--display);
    font-size: var(--t-md);
    font-weight: 600;
  }

  .price.none {
    font-family: var(--body);
    font-size: var(--t-sm);
    font-weight: 400;
    color: var(--muted);
  }

  .action {
    text-align: right;
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  @media (min-width: 960px) {
    .connectors {
      width: 280px;
    }
  }

  @media (max-width: 1100px) {
    .filters {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .wide {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 959px) {
    .map-layout {
      grid-template-columns: minmax(0, 1fr);
    }

    .switch {
      display: block;
      flex: 1 1 100%;
    }

    .finder[data-view='list'] .map-part,
    .finder[data-view='map'] .list-part {
      display: none;
    }

    .list-part {
      margin-top: 8px;
    }

    thead {
      display: none;
    }

    table,
    tbody {
      display: block;
    }

    tbody tr {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
      gap: 8px 12px;
      padding: 14px 0;
      border-bottom: 1px solid var(--line);
    }

    tbody th,
    tbody td {
      padding: 0;
      border: 0;
      text-align: left;
    }

    tbody th {
      grid-area: 1 / 1 / 2 / 3;
      overflow-wrap: anywhere;
    }

    .action {
      grid-area: 1 / 3;
    }

    .connectors {
      grid-column: 1 / -1;
    }

    td.num::before {
      content: attr(data-label);
      display: block;
      font-family: var(--body);
      font-size: var(--t-xs);
      font-weight: 400;
      color: var(--muted);
    }
  }

  @media (min-width: 380px) {
    .near {
      padding-inline: 12px;
      white-space: nowrap;
    }
  }
</style>
