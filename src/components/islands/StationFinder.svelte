<!--
  Station finder: the cheapest kWh near the visitor. Stations load from the
  static stations.json; filters narrow them by city, connector and minimum
  power, and the list sorts by AC price, DC price or distance from the
  visitor's position (asked for only when they press the button). The map is
  MapLibre GL on OpenFreeMap tiles with clustering, loaded only when there are
  stations to show and the map box comes near the viewport. The map has large
  zoom, reset and full-screen buttons, a legend and a details panel for the
  chosen station. The table under it holds the same stations, paginated with
  the page and size in the URL, so everything the map shows can be reached
  with a keyboard or a screen reader.
-->
<script lang="ts">
  import 'maplibre-gl/dist/maplibre-gl.css';
  import { onMount } from 'svelte';
  import { PAGE_SIZES, readState, writeState, type TableState } from '../../lib/paging';
  import ConnectorIcon from './ConnectorIcon.svelte';
  import Pagination from './Pagination.svelte';
  import { connector as connectorInfo, connectorList } from '../../lib/connectors';
  import { distanceKm } from '../../lib/geo';
  import { money, number, type Lang } from '../../lib/format';
  import type { Station } from '../../lib/types';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    cities: { slug: string; name: string }[];
    mapStyle: string;
    mapStyleDark: string;
    focusCity?: string;
  }

  let { locale, strings, cities, mapStyle, mapStyleDark, focusCity = '' }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

  const POWERS = [11, 22, 50, 100, 150];
  let stations = $state<Station[]>([]);
  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let city = $state('');
  let connector = $state('');
  let minPower = $state(0);
  let sort = $state<'ac' | 'dc' | 'distance'>('dc');
  let page = $state(1);
  let size = $state(25);
  let selectedId = $state('');
  let fullscreen = $state(false);
  let mapBox = $state<HTMLDivElement>();
  let panel = $state<HTMLElement>();
  let position = $state<{ lat: number; lon: number } | null>(null);
  let locating = $state<'idle' | 'busy' | 'done' | 'error'>('idle');
  let mapElement = $state<HTMLDivElement>();
  let mapNear = $state(false);
  let map: import('maplibre-gl').Map | null = null;

  const connectors = $derived(connectorList(stations.flatMap((item) => item.connectors)));
  const filtered = $derived.by(() => {
    const list = stations
      .filter((item) => !city || item.citySlug === city)
      .filter(
        (item) => !connector || item.connectors.some((code) => connectorName(code) === connector),
      )
      .filter((item) => !minPower || (item.maxPower ?? 0) >= minPower)
      .map((item) => ({
        ...item,
        distance: position ? distanceKm(position.lat, position.lon, item.lat, item.lon) : null,
      }));
    const key = (item: (typeof list)[number]) =>
      sort === 'distance'
        ? (item.distance ?? Infinity)
        : ((sort === 'ac' ? item.acPrice : item.dcPrice) ?? Infinity);
    return list.sort((a, b) => key(a) - key(b) || a.name.localeCompare(b.name, locale));
  });

  const pages = $derived(Math.max(1, Math.ceil(filtered.length / size)));
  const current = $derived(Math.min(page, pages));
  const visible = $derived(filtered.slice((current - 1) * size, current * size));
  const selected = $derived(filtered.find((item) => item.id === selectedId) ?? null);
  const base: TableState = { page: 1, size: 25, sort: -1, dir: 'asc', query: '' };

  const connectorName = (code: string) => connectorInfo(code).name;

  function go(patch: { page?: number; size?: number }) {
    if (patch.page !== undefined) page = patch.page;
    if (patch.size !== undefined) size = patch.size;
    writeState('st-', { ...base, page, size }, base);
  }

  function choose(id: string) {
    selectedId = id;
    const item = stations.find((entry) => entry.id === id);
    if (item && map)
      map.easeTo({ center: [item.lon, item.lat], zoom: Math.max(map.getZoom(), 11) });
  }

  function showOnMap(id: string) {
    choose(id);
    mapBox?.scrollIntoView({ block: 'start' });
    panel?.focus({ preventScroll: true });
  }

  function resetView() {
    map?.easeTo({ center: [19.4, 52.1], zoom: 5.2 });
  }

  async function toggleFullscreen() {
    if (!mapBox) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await mapBox.requestFullscreen();
  }

  onMount(async () => {
    const saved = readState('st-', base);
    page = saved.page;
    size = PAGE_SIZES.includes(saved.size) ? saved.size : 25;
    const onFullscreen = () => {
      fullscreen = document.fullscreenElement === mapBox;
      map?.resize();
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    city = focusCity;
    try {
      const response = await fetch('/data/stations.json');
      if (!response.ok) throw new Error(String(response.status));
      stations = (await response.json()).stations;
      status = 'ready';
      if (!stations.some((item) => item.dcPrice !== null)) sort = 'ac';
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
        sort = 'distance';
        city = '';
        locating = 'done';
      },
      () => {
        locating = 'error';
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }

  function geojson() {
    return {
      type: 'FeatureCollection' as const,
      features: filtered.map((item) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [item.lon, item.lat] },
        properties: { id: item.id },
      })),
    };
  }

  function gestureText() {
    return {
      'CooperativeGesturesHandler.WindowsHelpText': s('finder.gestureWin'),
      'CooperativeGesturesHandler.MacHelpText': s('finder.gestureMac'),
      'CooperativeGesturesHandler.MobileHelpText': s('finder.gestureTouch'),
    };
  }

  function addLayers() {
    if (!map || map.getSource('stations')) return;
    map.addSource('stations', {
      type: 'geojson',
      data: geojson(),
      cluster: true,
      clusterRadius: 44,
      clusterMaxZoom: 12,
    });
    map.addLayer({
      id: 'clusters',
      type: 'circle',
      source: 'stations',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': '#0c1630',
        'circle-radius': ['step', ['get', 'point_count'], 16, 25, 21, 100, 27],
        'circle-stroke-color': '#7fe0ff',
        'circle-stroke-width': 3,
      },
    });
    map.addLayer({
      id: 'cluster-count',
      type: 'symbol',
      source: 'stations',
      filter: ['has', 'point_count'],
      layout: {
        'text-field': ['get', 'point_count_abbreviated'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 13,
      },
      paint: { 'text-color': '#ffffff' },
    });
    map.addLayer({
      id: 'points',
      type: 'circle',
      source: 'stations',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-color': '#1f4fff',
        'circle-radius': 8,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    });
    map.addLayer({
      id: 'selected',
      type: 'circle',
      source: 'stations',
      filter: ['==', ['get', 'id'], selectedId],
      paint: {
        'circle-color': '#1f4fff',
        'circle-radius': 13,
        'circle-stroke-color': '#e8590c',
        'circle-stroke-width': 4,
      },
    });
    map.on('click', 'points', (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id === 'string') selectedId = id;
    });
    map.on('click', 'selected', (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id === 'string') selectedId = id;
    });
    map.on('click', 'clusters', (event) => {
      const center = (
        event.features?.[0]?.geometry as unknown as { coordinates: [number, number] } | undefined
      )?.coordinates;
      if (center && map) map.easeTo({ center, zoom: map.getZoom() + 2 });
    });
    for (const layer of ['points', 'clusters']) {
      map.on('mouseenter', layer, () => map && (map.getCanvas().style.cursor = 'pointer'));
      map.on('mouseleave', layer, () => map && (map.getCanvas().style.cursor = ''));
    }
  }

  async function buildMap() {
    if (map || !mapElement || stations.length === 0) return;
    const maplibre = (await import('maplibre-gl')).default;
    const dark = () => document.documentElement.dataset.theme === 'dark';
    map = new maplibre.Map({
      container: mapElement,
      style: dark() ? mapStyleDark : mapStyle,
      center: [19.4, 52.1],
      zoom: 5.2,
      cooperativeGestures: true,
      locale: gestureText(),
      attributionControl: { compact: true },
    });
    map.on('style.load', addLayers);
    window.addEventListener('voltfare-theme', () => {
      map?.setStyle(dark() ? mapStyleDark : mapStyle);
    });
  }

  $effect(() => {
    if (!mapElement || mapNear) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          mapNear = true;
          observer.disconnect();
        }
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(mapElement);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (status === 'ready' && stations.length > 0 && mapNear) buildMap();
  });

  $effect(() => {
    const data = geojson();
    const source = map?.getSource('stations') as import('maplibre-gl').GeoJSONSource | undefined;
    source?.setData(data);
  });

  $effect(() => {
    const id = selectedId;
    if (map?.getLayer('selected')) map.setFilter('selected', ['==', ['get', 'id'], id]);
  });
</script>

<div class="finder">
  {#if status === 'loading'}
    <section class="page-section" id="map" aria-labelledby="map-title">
      <h2 id="map-title">{s('sec.map')}</h2>
      <p class="muted">{s('common.loading')}</p>
    </section>
    <section class="page-section" id="list" aria-labelledby="list-title">
      <h2 id="list-title">{s('sec.list')}</h2>
    </section>
  {:else if status === 'error'}
    <p class="warn" role="alert">{s('common.loadError')}</p>
  {:else}
    <section class="page-section" id="map" aria-labelledby="map-title">
      <h2 id="map-title">{s('sec.map')}</h2>
      <form
        class="filters"
        onsubmit={(event) => event.preventDefault()}
        aria-label={s('finder.filters')}
      >
        <div class="field">
          <label for="finder-city">{s('finder.city')}</label>
          <select id="finder-city" bind:value={city} onchange={() => go({ page: 1 })}>
            <option value="">{s('finder.allCities')}</option>
            {#each cities as item (item.slug)}
              <option value={item.slug}>{item.name}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="finder-connector">{s('finder.connector')}</label>
          <select id="finder-connector" bind:value={connector} onchange={() => go({ page: 1 })}>
            <option value="">{s('finder.anyConnector')}</option>
            {#each connectors as item (item.name)}
              <option value={item.name}>{item.name} ({item.current.toUpperCase()})</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="finder-power">{s('finder.power')}</label>
          <select id="finder-power" bind:value={minPower} onchange={() => go({ page: 1 })}>
            <option value={0}>{s('finder.anyPower')}</option>
            {#each POWERS as value (value)}
              <option {value}>{s('finder.kw', { value })}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="finder-sort">{s('finder.sort')}</label>
          <select id="finder-sort" bind:value={sort} onchange={() => go({ page: 1 })}>
            <option value="ac">{s('finder.sortAc')}</option>
            <option value="dc">{s('finder.sortDc')}</option>
            <option value="distance" disabled={!position}>{s('finder.sortDistance')}</option>
          </select>
        </div>
        <div class="field locate">
          <button
            class="button secondary"
            type="button"
            onclick={locate}
            disabled={locating === 'busy'}
          >
            {s('finder.near')}
          </button>
        </div>
      </form>
      <p class="result-count" aria-live="polite">
        {s('finder.results', { count: filtered.length })}
        {#if locating === 'busy'}
          {s('finder.locating')}{/if}
        {#if locating === 'done'}
          {s('finder.located')}{/if}
        {#if locating === 'error'}
          <span class="warn">{s('finder.locError')}</span>{/if}
      </p>

      <div class="map-layout">
        <div class="map-box" bind:this={mapBox}>
          <div
            class="map"
            bind:this={mapElement}
            role="region"
            aria-label={s('finder.mapLabel')}
          ></div>
          <div class="map-controls">
            <button
              type="button"
              onclick={() => map?.zoomIn()}
              aria-label={s('finder.zoomIn')}
              title={s('finder.zoomIn')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  stroke-width="2.6"
                  fill="none"
                  stroke-linecap="round"
                ></path>
              </svg>
            </button>
            <button
              type="button"
              onclick={() => map?.zoomOut()}
              aria-label={s('finder.zoomOut')}
              title={s('finder.zoomOut')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                <path
                  d="M5 12h14"
                  stroke="currentColor"
                  stroke-width="2.6"
                  fill="none"
                  stroke-linecap="round"
                ></path>
              </svg>
            </button>
            <button
              type="button"
              onclick={resetView}
              aria-label={s('finder.reset')}
              title={s('finder.reset')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                <circle cx="12" cy="12" r="6.5" stroke="currentColor" stroke-width="2.4" fill="none"
                ></circle>
                <path
                  d="M12 2v4M12 18v4M2 12h4M18 12h4"
                  stroke="currentColor"
                  stroke-width="2.4"
                  fill="none"
                  stroke-linecap="round"
                ></path>
              </svg>
            </button>
            <button
              type="button"
              onclick={toggleFullscreen}
              aria-pressed={fullscreen}
              aria-label={fullscreen ? s('finder.exitFullscreen') : s('finder.fullscreen')}
              title={fullscreen ? s('finder.exitFullscreen') : s('finder.fullscreen')}
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
                {#if fullscreen}
                  <path
                    d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                    stroke="currentColor"
                    stroke-width="2.4"
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></path>
                {:else}
                  <path
                    d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
                    stroke="currentColor"
                    stroke-width="2.4"
                    fill="none"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  ></path>
                {/if}
              </svg>
            </button>
          </div>
        </div>
        <aside class="panel" bind:this={panel} tabindex="-1" aria-labelledby="panel-title">
          <h3 id="panel-title">{s('finder.panelTitle')}</h3>
          {#if selected}
            <p class="panel-name">{selected.name || selected.operator}</p>
            <p class="panel-line">
              {[selected.operator, selected.address, selected.city].filter(Boolean).join(', ')}
            </p>
            <dl class="panel-prices">
              <div>
                <dt>{s('finder.colAc')}</dt>
                <dd>
                  {selected.acPrice === null
                    ? s('finder.noPrice')
                    : money(locale, selected.acPrice, 'PLN')}
                </dd>
              </div>
              <div>
                <dt>{s('finder.colDc')}</dt>
                <dd>
                  {selected.dcPrice === null
                    ? s('finder.noPrice')
                    : money(locale, selected.dcPrice, 'PLN')}
                </dd>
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
            <ul class="plugs" aria-label={s('finder.colConnectors')}>
              {#each connectorList(selected.connectors) as plug (plug.name)}
                <li>
                  <ConnectorIcon shape={plug.shape} size={20} />{plug.name}<span class="current">
                    {plug.current.toUpperCase()}
                  </span>
                </li>
              {/each}
            </ul>
            {#if selected.costText}<p class="panel-line">
                {s('finder.costText', { text: selected.costText })}
              </p>{/if}
            {#if selected.provider}<p class="panel-line">
                {s('finder.provider', { provider: selected.provider })}
              </p>{/if}
            <button class="button secondary" type="button" onclick={() => (selectedId = '')}>
              {s('finder.clearSelection')}
            </button>
          {:else}
            <p class="panel-line">{s('finder.panelEmpty')}</p>
          {/if}
        </aside>
      </div>
      <ul class="legend" aria-label={s('finder.legend')}>
        <li><span class="swatch station" aria-hidden="true"></span>{s('finder.legendStation')}</li>
        <li><span class="swatch cluster" aria-hidden="true"></span>{s('finder.legendCluster')}</li>
        <li><span class="swatch chosen" aria-hidden="true"></span>{s('finder.legendSelected')}</li>
      </ul>
    </section>

    <section class="page-section" id="list" aria-labelledby="list-title">
      <h2 id="list-title">{s('sec.list')}</h2>
      {#if filtered.length === 0}
        <p class="warn">{s('finder.empty')}</p>
      {:else}
        <div class="table-scroll" tabindex="0" role="region" aria-label={s('finder.tableCaption')}>
          <table>
            <caption class="visually-hidden">{s('finder.tableCaption')}</caption>
            <thead>
              <tr>
                <th scope="col">{s('finder.colStation')}</th>
                <th scope="col">{s('finder.colCity')}</th>
                <th scope="col" class="num">{s('finder.colPower')}</th>
                <th scope="col" class="num">{s('finder.colAc')}</th>
                <th scope="col" class="num">{s('finder.colDc')}</th>
                {#if position}<th scope="col" class="num">{s('finder.colDistance')}</th>{/if}
                <th scope="col">{s('finder.colConnectors')}</th>
              </tr>
            </thead>
            <tbody>
              {#each visible as item (item.id)}
                <tr class:chosen={item.id === selectedId}>
                  <th scope="row">
                    <span class="station-name">{item.name || item.operator}</span>
                    <span class="station-meta">
                      {[item.operator, item.address].filter(Boolean).join(', ')}
                    </span>
                    {#if item.costText}<span class="station-meta">
                        {s('finder.costText', { text: item.costText })}
                      </span>{/if}
                    {#if item.provider}<span class="station-meta">
                        {s('finder.provider', { provider: item.provider })}
                      </span>{/if}
                    <button class="show" type="button" onclick={() => showOnMap(item.id)}>
                      {s('finder.showOnMap')}
                    </button>
                  </th>
                  <td>{item.city}</td>
                  <td class="num">
                    {item.maxPower
                      ? s('finder.kw', { value: number(locale, item.maxPower, 0) })
                      : '–'}
                  </td>
                  <td class="num price" class:none={item.acPrice === null}>
                    {item.acPrice === null
                      ? s('finder.noPrice')
                      : money(locale, item.acPrice, 'PLN')}
                  </td>
                  <td class="num price" class:none={item.dcPrice === null}>
                    {item.dcPrice === null
                      ? s('finder.noPrice')
                      : money(locale, item.dcPrice, 'PLN')}
                  </td>
                  {#if position}<td class="num">
                      {item.distance === null
                        ? '–'
                        : s('common.km', { value: number(locale, item.distance, 1) })}
                    </td>{/if}
                  <td class="connectors">
                    <ul class="plugs">
                      {#each connectorList(item.connectors) as plug (plug.name)}
                        <li>
                          <ConnectorIcon shape={plug.shape} size={20} />{plug.name}<span
                            class="current"
                          >
                            {plug.current.toUpperCase()}
                          </span>
                        </li>
                      {/each}
                    </ul>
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
  {/if}
</div>

<style>
  .filters {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
    gap: var(--s-4);
    align-items: end;
    margin-bottom: var(--s-4);
  }

  @media (max-width: 1100px) {
    .filters {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .locate {
      grid-column: 1 / -1;
    }
  }

  @media (max-width: 480px) {
    .filters {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .result-count {
    font-weight: 600;
  }

  .map-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 20px;
    align-items: start;
  }

  .map-box {
    position: relative;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-card);
    overflow: hidden;
    background: var(--paper);
  }

  .map {
    height: min(62vh, 560px);
    min-height: 340px;
  }

  .map-box:fullscreen {
    border: 0;
    border-radius: 0;
  }

  .map-box:fullscreen .map {
    height: 100vh;
  }

  .map-controls {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2;
    display: grid;
    gap: 8px;
  }

  .map-controls button {
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    padding: 0;
    border: 2px solid #0c1630;
    border-radius: var(--radius);
    background: #ffffff;
    color: #0c1630;
    cursor: pointer;
    box-shadow: 0 3px 10px rgb(0 0 0 / 0.35);
    transition: background-color 120ms ease;
  }

  .map-controls button:hover {
    background: #e3e9ff;
  }

  .map-controls button:focus-visible {
    outline: 4px solid #e8590c;
    outline-offset: 2px;
  }

  .panel {
    border: 1px solid var(--asphalt-line);
    border-radius: var(--radius-card);
    background: var(--asphalt);
    color: var(--sign-text);
    padding: var(--s-5);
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
    color: #ffffff;
  }

  .panel-prices dd {
    color: var(--lcd);
    font-family: var(--display);
  }

  .panel h3 {
    font-size: var(--t-lg);
    margin-bottom: 10px;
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

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    list-style: none;
    margin: 14px 0 0;
    padding: 0;
    font-size: var(--t-sm);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .swatch {
    display: inline-block;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 3px solid #ffffff;
    background: #1f4fff;
    box-shadow: 0 0 0 1px var(--line-strong);
  }

  .swatch.cluster {
    background: #0c1630;
    border-color: #7fe0ff;
  }

  .swatch.chosen {
    border-color: #e8590c;
  }

  th[scope='row'] {
    min-width: 190px;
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
    margin-top: 6px;
    min-height: 32px;
    padding: 2px 10px;
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius);
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--t-sm);
    font-weight: 700;
    cursor: pointer;
  }

  .show:hover {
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

  .locate {
    justify-items: start;
  }

  .connectors {
    font-size: var(--t-sm);
    min-width: 150px;
  }

  .plugs {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
  }

  .connectors .plugs {
    margin: 0;
  }

  .plugs li {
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

  .plugs :global(.plug) {
    color: var(--volt-ink);
  }

  .current {
    font-family: var(--display);
    font-size: var(--t-xs);
    font-weight: 700;
    color: var(--muted);
  }

  .muted {
    color: var(--muted);
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  @media (max-width: 959px) {
    .map-layout {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
