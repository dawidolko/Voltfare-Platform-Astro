<!--
  Station finder: the cheapest kWh near the visitor. Stations load from the
  static stations.json; filters narrow them by city, connector and minimum
  power, and the list sorts by AC price, DC price or distance from the
  visitor's position (asked for only when they press the button). The map is
  MapLibre GL on OpenFreeMap tiles with clustering, loaded only when there are
  stations to show. The table under it holds the same stations, so everything
  the map shows can be reached with a keyboard or a screen reader.
-->
<script lang="ts">
  import { onMount } from 'svelte';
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

  const PAGE = 50;
  const POWERS = [11, 22, 50, 100, 150];
  let stations = $state<Station[]>([]);
  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let city = $state('');
  let connector = $state('');
  let minPower = $state(0);
  let sort = $state<'ac' | 'dc' | 'distance'>('dc');
  let shown = $state(PAGE);
  let position = $state<{ lat: number; lon: number } | null>(null);
  let locating = $state<'idle' | 'busy' | 'done' | 'error'>('idle');
  let mapElement = $state<HTMLDivElement>();
  let map: import('maplibre-gl').Map | null = null;

  const connectors = $derived([...new Set(stations.flatMap((item) => item.connectors))].sort());
  const filtered = $derived.by(() => {
    const list = stations
      .filter((item) => !city || item.citySlug === city)
      .filter((item) => !connector || item.connectors.includes(connector))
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

  onMount(async () => {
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
        properties: {
          name: item.name,
          city: item.city,
          ac: item.acPrice === null ? '' : money(locale, item.acPrice, 'PLN'),
          dc: item.dcPrice === null ? '' : money(locale, item.dcPrice, 'PLN'),
        },
      })),
    };
  }

  async function buildMap() {
    if (map || !mapElement || stations.length === 0) return;
    const maplibre = (await import('maplibre-gl')).default;
    await import('maplibre-gl/dist/maplibre-gl.css');
    const dark = document.documentElement.dataset.theme === 'dark';
    map = new maplibre.Map({
      container: mapElement,
      style: dark ? mapStyleDark : mapStyle,
      center: [19.4, 52.1],
      zoom: 5.2,
      cooperativeGestures: true,
      attributionControl: { compact: false },
    });
    map.addControl(new maplibre.NavigationControl({ showCompass: false }));
    map.on('load', () => {
      if (!map) return;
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
          'circle-color': '#1d2623',
          'circle-radius': ['step', ['get', 'point_count'], 14, 25, 18, 100, 24],
          'circle-stroke-color': '#3dff7a',
          'circle-stroke-width': 3,
        },
      });
      map.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: 'stations',
        filter: ['has', 'point_count'],
        layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 12 },
        paint: { 'text-color': '#ffffff' },
      });
      map.addLayer({
        id: 'points',
        type: 'circle',
        source: 'stations',
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#3dff7a',
          'circle-radius': 7,
          'circle-stroke-color': '#101714',
          'circle-stroke-width': 2,
        },
      });
      map.on('click', 'points', (event) => {
        const feature = event.features?.[0];
        if (!feature || !map) return;
        const p = feature.properties as Record<string, string>;
        const box = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = p.name || p.city;
        box.append(title);
        for (const [label, value] of [
          [s('finder.colAc'), p.ac],
          [s('finder.colDc'), p.dc],
        ]) {
          if (!value) continue;
          const line = document.createElement('div');
          line.textContent = `${label}: ${value}`;
          box.append(line);
        }
        new maplibre.Popup()
          .setLngLat((feature.geometry as unknown as { coordinates: [number, number] }).coordinates)
          .setDOMContent(box)
          .addTo(map);
      });
      map.on('click', 'clusters', (event) => {
        const center = (
          event.features?.[0]?.geometry as unknown as { coordinates: [number, number] } | undefined
        )?.coordinates;
        if (center && map) map.easeTo({ center, zoom: map.getZoom() + 2 });
      });
    });
  }

  $effect(() => {
    if (status === 'ready' && stations.length > 0) buildMap();
  });

  $effect(() => {
    const data = geojson();
    const source = map?.getSource('stations') as import('maplibre-gl').GeoJSONSource | undefined;
    source?.setData(data);
  });
</script>

<div class="finder">
  {#if status === 'loading'}
    <p class="muted">{s('common.loading')}</p>
  {:else if status === 'error'}
    <p class="warn">{s('common.loadError')}</p>
  {:else}
    <form
      class="filters"
      onsubmit={(event) => event.preventDefault()}
      aria-label={s('finder.filters')}
    >
      <div class="field">
        <label for="finder-city">{s('finder.city')}</label>
        <select id="finder-city" bind:value={city} onchange={() => (shown = PAGE)}>
          <option value="">{s('finder.allCities')}</option>
          {#each cities as item (item.slug)}
            <option value={item.slug}>{item.name}</option>
          {/each}
        </select>
      </div>
      <div class="field">
        <label for="finder-connector">{s('finder.connector')}</label>
        <select id="finder-connector" bind:value={connector}>
          <option value="">{s('finder.anyConnector')}</option>
          {#each connectors as item (item)}
            <option value={item}>{item}</option>
          {/each}
        </select>
      </div>
      <div class="field">
        <label for="finder-power">{s('finder.power')}</label>
        <select id="finder-power" bind:value={minPower}>
          <option value={0}>{s('finder.anyPower')}</option>
          {#each POWERS as value (value)}
            <option {value}>{s('finder.kw', { value })}</option>
          {/each}
        </select>
      </div>
      <div class="field">
        <label for="finder-sort">{s('finder.sort')}</label>
        <select id="finder-sort" bind:value={sort}>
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

    <div class="map" bind:this={mapElement} role="region" aria-label={s('finder.mapLabel')}></div>

    {#if filtered.length === 0}
      <p class="warn">{s('finder.empty')}</p>
    {:else}
      <div class="table-scroll" tabindex="0" role="region" aria-label={s('finder.tableCaption')}>
        <table>
          <caption>{s('finder.tableCaption')}</caption>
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
            {#each filtered.slice(0, shown) as item (item.id)}
              <tr>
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
                </th>
                <td>{item.city}</td>
                <td class="num">
                  {item.maxPower
                    ? s('finder.kw', { value: number(locale, item.maxPower, 0) })
                    : '–'}
                </td>
                <td class="num price">
                  {item.acPrice === null ? s('finder.noPrice') : money(locale, item.acPrice, 'PLN')}
                </td>
                <td class="num price">
                  {item.dcPrice === null ? s('finder.noPrice') : money(locale, item.dcPrice, 'PLN')}
                </td>
                {#if position}<td class="num">
                    {item.distance === null
                      ? '–'
                      : s('common.km', { value: number(locale, item.distance, 1) })}
                  </td>{/if}
                <td class="connectors">{item.connectors.join(', ')}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      {#if shown < filtered.length}
        <button class="button secondary more" type="button" onclick={() => (shown += PAGE)}>
          {s('finder.more')}
        </button>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .filters {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
    gap: 14px 18px;
    align-items: end;
    margin-bottom: 16px;
  }

  .result-count {
    font-weight: 600;
  }

  .map {
    height: min(60vh, 520px);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    margin-bottom: 24px;
    background: var(--paper);
  }

  .station-name {
    display: block;
    color: var(--ink);
  }

  .station-meta {
    display: block;
    font-weight: 400;
    font-size: 0.85rem;
    color: var(--muted);
  }

  .price {
    font-weight: 700;
  }

  .connectors {
    font-size: 0.85rem;
    min-width: 160px;
  }

  .more {
    margin-top: 16px;
  }

  .muted {
    color: var(--muted);
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }
</style>
