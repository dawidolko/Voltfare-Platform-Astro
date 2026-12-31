<!--
  How many kilometres to a charger. The visitor sets a starting point by
  address, by their position or by a click on the map; the ten closest
  chargers by road are listed with distance, driving time and price, and the
  chosen one gets its route drawn. An optional range left in the battery
  marks what can still be reached. Until a start is set, the list offers the
  cities with the most chargers as a first click. When the routing server does not answer,
  the list falls back to straight-line distances and says so. The map is
  MapLibre GL on OpenFreeMap tiles; everything it shows is also in the list.
-->
<script lang="ts">
  import 'maplibre-gl/dist/maplibre-gl.css';
  import { onMount } from 'svelte';
  import { connector as connectorInfo, connectorList } from '../../lib/connectors';
  import { money, number, type Lang } from '../../lib/format';
  import {
    findPlace,
    findRoute,
    measure,
    navigationUrl,
    nearest,
    type Leg,
    type Point,
    type Route,
  } from '../../lib/routing';
  import { reader } from '../../lib/strings';
  import type { Station } from '../../lib/types';
  import NumberField from './ui/NumberField.svelte';
  import SelectField from './ui/SelectField.svelte';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    mapStyle: string;
    mapStyleDark: string;
    cities: string[];
  }

  let { locale, strings, mapStyle, mapStyleDark, cities }: Props = $props();

  const s = $derived(reader(strings));

  const SHOWN = 10;
  const POWERS = [22, 50, 100, 150];
  const POLAND: [number, number] = [19.4, 52.1];

  let stations = $state<Station[]>([]);
  let status = $state<'loading' | 'ready' | 'error'>('loading');
  let query = $state('');
  let origin = $state<(Point & { label: string }) | null>(null);
  let message = $state('');
  let failed = $state(false);
  let busy = $state(false);
  let connector = $state('');
  let minPower = $state('');
  let range = $state<number | null>(null);
  let legs = $state<Leg[]>([]);
  let straight = $state(false);
  let selectedId = $state('');
  let route = $state<Route | null>(null);
  let mapElement = $state<HTMLDivElement>();
  let mapReady = $state(0);
  let map: import('maplibre-gl').Map | null = null;
  let startMarker: import('maplibre-gl').Marker | null = null;
  let library: typeof import('maplibre-gl') | null = null;
  let placeRequest: AbortController | null = null;

  const connectors = $derived(connectorList(stations.flatMap((item) => item.connectors)));
  const matching = $derived(
    stations
      .filter(
        (item) =>
          !connector || item.connectors.some((code) => connectorInfo(code).name === connector),
      )
      .filter((item) => !minPower || (item.maxPower ?? 0) >= Number(minPower)),
  );
  const connectorOptions = $derived([
    { value: '', label: s('finder.anyConnector') },
    ...connectors.map((item) => ({
      value: item.name,
      label: item.name,
      note: item.current.toUpperCase(),
    })),
  ]);
  const powerOptions = $derived([
    { value: '', label: s('finder.anyPower') },
    ...POWERS.map((value) => ({ value: String(value), label: s('finder.kw', { value }) })),
  ]);
  const shown = $derived(legs.slice(0, SHOWN));
  const selected = $derived(shown.find((leg) => leg.station.id === selectedId) ?? null);
  const kmOf = (leg: Leg) => (straight ? leg.straightKm : leg.roadKm);
  const reach = $derived(range !== null && Number(range) > 0 ? Number(range) : null);
  const inReach = $derived(
    reach === null ? 0 : shown.filter((leg) => (kmOf(leg) ?? Infinity) <= reach).length,
  );
  const km = (value: number | null) =>
    value === null ? '–' : s('common.km', { value: number(locale, value, value < 10 ? 1 : 0) });
  const time = (minutes: number) => {
    const total = Math.max(1, Math.round(minutes));
    return total < 60
      ? s('distance.minutes', { value: total })
      : s('distance.hours', { hours: Math.floor(total / 60), minutes: total % 60 });
  };
  const price = (item: Station) => {
    const best = [item.dcPrice, item.acPrice].filter((value): value is number => value !== null);
    return best.length ? money(locale, Math.min(...best), 'PLN') : s('distance.noPrice');
  };

  function setOrigin(point: Point, label: string) {
    origin = { ...point, label };
    failed = false;
    message = s('distance.from', { place: label });
  }

  function startFrom(name: string) {
    query = name;
    search();
  }

  async function search() {
    const text = query.trim();
    if (text.length < 2 || busy) return;
    placeRequest?.abort();
    placeRequest = new AbortController();
    busy = true;
    failed = false;
    message = s('distance.searching');
    try {
      const place = await findPlace(text, locale, placeRequest.signal);
      if (place) setOrigin(place, place.label);
      else {
        failed = true;
        message = s('distance.notFound');
      }
    } catch {
      failed = true;
      message = s('distance.searchError');
    }
    busy = false;
  }

  function locate() {
    if (!('geolocation' in navigator)) {
      failed = true;
      message = s('distance.locError');
      return;
    }
    busy = true;
    failed = false;
    message = s('distance.locating');
    navigator.geolocation.getCurrentPosition(
      (result) => {
        busy = false;
        setOrigin(
          { lat: result.coords.latitude, lon: result.coords.longitude },
          s('distance.myPosition'),
        );
      },
      () => {
        busy = false;
        failed = true;
        message = s('distance.locError');
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  }

  function pointData() {
    return {
      type: 'FeatureCollection' as const,
      features: shown.map((leg, index) => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [leg.station.lon, leg.station.lat],
        },
        properties: {
          id: leg.station.id,
          number: String(index + 1),
          distance: km(kmOf(leg)),
          reach: reach === null || (kmOf(leg) ?? Infinity) <= reach,
          chosen: leg.station.id === selectedId,
        },
      })),
    };
  }

  function lineData() {
    return {
      type: 'Feature' as const,
      properties: {},
      geometry: { type: 'LineString' as const, coordinates: route?.line ?? [] },
    };
  }

  function addLayers() {
    if (!map || map.getSource('chargers')) return;
    map.addSource('route', { type: 'geojson', data: lineData() });
    map.addSource('chargers', { type: 'geojson', data: pointData() });
    map.addLayer({
      id: 'route-edge',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#ffffff', 'line-width': 9 },
    });
    map.addLayer({
      id: 'route-line',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': '#1f4fff', 'line-width': 5 },
    });
    map.addLayer({
      id: 'charger-dots',
      type: 'circle',
      source: 'chargers',
      paint: {
        'circle-color': [
          'case',
          ['get', 'chosen'],
          '#1f4fff',
          ['get', 'reach'],
          '#0c1630',
          '#66728a',
        ],
        'circle-radius': ['case', ['get', 'chosen'], 18, 14],
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': 2.5,
      },
    });
    map.addLayer({
      id: 'charger-labels',
      type: 'symbol',
      source: 'chargers',
      layout: {
        'text-field': ['get', 'number'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 13,
        'text-allow-overlap': true,
      },
      paint: { 'text-color': '#ffffff' },
    });
    map.addLayer({
      id: 'charger-km',
      type: 'symbol',
      source: 'chargers',
      layout: {
        'text-field': ['get', 'distance'],
        'text-font': ['Noto Sans Bold'],
        'text-size': 13,
        'text-offset': [0, 1.7],
        'text-anchor': 'top',
      },
      paint: { 'text-color': '#0c1630', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
    });
    mapReady += 1;
  }

  function showAll() {
    if (!map || !library) return;
    if (!origin) {
      map.easeTo({ center: POLAND, zoom: 5.2 });
      return;
    }
    const bounds = new library.LngLatBounds([origin.lon, origin.lat], [origin.lon, origin.lat]);
    const points = route
      ? route.line
      : shown.map((leg) => [leg.station.lon, leg.station.lat] as [number, number]);
    for (const point of points) bounds.extend(point);
    map.fitBounds(bounds, { padding: 56, maxZoom: 14 });
  }

  async function buildMap() {
    if (map || !mapElement) return;
    library = await import('maplibre-gl');
    const dark = () => document.documentElement.dataset.theme === 'dark';
    map = new library.Map({
      container: mapElement,
      style: dark() ? mapStyleDark : mapStyle,
      center: POLAND,
      zoom: 5.2,
      cooperativeGestures: true,
      attributionControl: { compact: true },
      locale: {
        'CooperativeGesturesHandler.WindowsHelpText': s('finder.gestureWin'),
        'CooperativeGesturesHandler.MacHelpText': s('finder.gestureMac'),
        'CooperativeGesturesHandler.MobileHelpText': s('finder.gestureTouch'),
      },
    });
    map.on('style.load', addLayers);
    map.on('click', (event) => {
      const hit = map?.getLayer('charger-dots')
        ? map.queryRenderedFeatures(event.point, { layers: ['charger-dots'] })[0]
        : undefined;
      if (hit) selectedId = String(hit.properties.id);
      else setOrigin({ lat: event.lngLat.lat, lon: event.lngLat.lng }, s('distance.mapPoint'));
    });
    map.on('mouseenter', 'charger-dots', () => map && (map.getCanvas().style.cursor = 'pointer'));
    map.on('mouseleave', 'charger-dots', () => map && (map.getCanvas().style.cursor = ''));
    window.addEventListener('voltfare-theme', () => {
      map?.setStyle(dark() ? mapStyleDark : mapStyle);
    });
  }

  onMount(async () => {
    try {
      const response = await fetch('/data/stations.json');
      if (!response.ok) throw new Error(String(response.status));
      stations = (await response.json()).stations;
      status = 'ready';
    } catch {
      status = 'error';
    }
  });

  $effect(() => {
    if (status === 'ready' && mapElement) buildMap();
  });

  $effect(() => {
    if (!origin) return;
    const start = { lat: origin.lat, lon: origin.lon };
    const picked = nearest(matching, start);
    const request = new AbortController();
    route = null;
    measure(start, picked, request.signal)
      .then((measured) => {
        straight = false;
        legs = measured;
        selectedId = measured[0]?.station.id ?? '';
      })
      .catch(() => {
        if (request.signal.aborted) return;
        straight = true;
        legs = picked;
        selectedId = picked[0]?.station.id ?? '';
      });
    return () => request.abort();
  });

  $effect(() => {
    const target = selected?.station;
    if (!origin || !target || straight) {
      route = null;
      return;
    }
    const request = new AbortController();
    findRoute(origin, target, request.signal)
      .then((found) => (route = found))
      .catch(() => {
        if (!request.signal.aborted) route = null;
      });
    return () => request.abort();
  });

  $effect(() => {
    const points = pointData();
    const line = lineData();
    if (!mapReady || !map) return;
    (map.getSource('chargers') as import('maplibre-gl').GeoJSONSource | undefined)?.setData(points);
    (map.getSource('route') as import('maplibre-gl').GeoJSONSource | undefined)?.setData(line);
  });

  $effect(() => {
    if (!mapReady || !map || !library || !origin) return;
    const place: [number, number] = [origin.lon, origin.lat];
    if (!startMarker) {
      startMarker = new library.Marker({ color: '#e8590c', draggable: true })
        .setLngLat(place)
        .addTo(map);
      startMarker.on('dragend', () => {
        const next = startMarker?.getLngLat();
        if (next) setOrigin({ lat: next.lat, lon: next.lng }, s('distance.mapPoint'));
      });
    } else startMarker.setLngLat(place);
  });

  $effect(() => {
    if (mapReady && legs.length && (route || straight)) showAll();
  });
</script>

<div class="distance">
  {#if status === 'error'}
    <p class="warn" role="alert">{s('common.loadError')}</p>
  {/if}
  <form
    class="start"
    onsubmit={(event) => {
      event.preventDefault();
      search();
    }}
  >
    <div class="field where">
      <label for="distance-place">{s('distance.where')}</label>
      <div class="where-row">
        <input
          id="distance-place"
          type="search"
          autocomplete="street-address"
          placeholder={s('distance.placeholder')}
          bind:value={query}
        />
        <button class="button volt" type="submit" disabled={busy}>{s('distance.search')}</button>
        <button class="button secondary" type="button" onclick={locate} disabled={busy}>
          <svg class="aim" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle cx="12" cy="12" r="6.5" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
          </svg>
          {s('distance.useMine')}
        </button>
      </div>
    </div>
    <SelectField
      id="distance-connector"
      label={s('finder.connector')}
      options={connectorOptions}
      bind:value={connector}
    />
    <SelectField
      id="distance-power"
      label={s('finder.power')}
      options={powerOptions}
      bind:value={minPower}
    />
    <div class="range">
      <NumberField
        id="distance-range"
        label={s('distance.range')}
        unit={s('unit.km')}
        whole
        min={1}
        max={900}
        placeholder={s('distance.rangeExample')}
        bind:value={range}
      />
    </div>
  </form>
  <p class="state" class:warn={failed} aria-live="polite">{message || s('distance.hint')}</p>

  <div class="stage" class:waiting={!origin}>
    <div class="map-box">
      <div
        class="map"
        bind:this={mapElement}
        role="region"
        aria-label={s('distance.mapLabel')}
      ></div>
      {#if selected && (route || straight)}
        <p class="readout">
          <strong>{km(route ? route.km : kmOf(selected))}</strong>
          <span>
            {straight ? s('distance.straight') : time(route?.minutes ?? selected.minutes ?? 0)}
          </span>
        </p>
      {/if}
      <div class="zoom">
        <button type="button" onclick={() => map?.zoomIn()} aria-label={s('finder.zoomIn')}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" fill="none"></path>
          </svg>
        </button>
        <button type="button" onclick={() => map?.zoomOut()} aria-label={s('finder.zoomOut')}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M5 12h14" stroke="currentColor" stroke-width="2.4" fill="none"></path>
          </svg>
        </button>
        <button type="button" onclick={showAll} aria-label={s('distance.fit')}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
              stroke="currentColor"
              stroke-width="2.4"
              fill="none"
            ></path>
          </svg>
        </button>
      </div>
    </div>

    <div class="results">
      <h3>{s('distance.listTitle')}</h3>
      {#if !origin}
        <p class="muted">{s('distance.empty')}</p>
        <p class="quick-title" id="quick-title">{s('distance.quick')}</p>
        <ul class="quick" aria-labelledby="quick-title">
          {#each cities as name (name)}
            <li>
              <button type="button" disabled={busy} onclick={() => startFrom(name)}>
                {name}<span aria-hidden="true">&rarr;</span>
              </button>
            </li>
          {/each}
        </ul>
      {:else if shown.length === 0}
        <p class="muted">
          {matching.length === 0 ? s('finder.empty') : s('distance.measuring')}
        </p>
      {:else}
        {#if straight}<p class="warn">{s('distance.fallback')}</p>{/if}
        {#if reach !== null}
          <p class="muted">
            {s('distance.inReach', { count: inReach, all: shown.length, range: reach })}
          </p>
        {/if}
        <ol>
          {#each shown as leg, index (leg.station.id)}
            {@const out = reach !== null && (kmOf(leg) ?? Infinity) > reach}
            <li class:chosen={leg.station.id === selectedId} class:out>
              <button
                type="button"
                aria-pressed={leg.station.id === selectedId}
                onclick={() => (selectedId = leg.station.id)}
              >
                <span class="place">{index + 1}</span>
                <span class="who">
                  <span class="name">{leg.station.name || leg.station.operator}</span>
                  <span class="line">
                    {[
                      leg.station.city,
                      leg.station.maxPower
                        ? s('finder.kw', { value: number(locale, leg.station.maxPower, 0) })
                        : '',
                      price(leg.station),
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                  {#if out}<span class="line far">{s('distance.outOfReach')}</span>{/if}
                </span>
                <span class="far-away">
                  <strong>{km(kmOf(leg))}</strong>
                  {#if leg.minutes !== null && !straight}<span>{time(leg.minutes)}</span>{/if}
                </span>
              </button>
              {#if leg.station.id === selectedId}
                <a
                  class="go"
                  href={navigationUrl(origin, leg.station)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s('distance.navigate')}
                </a>
              {/if}
            </li>
          {/each}
        </ol>
      {/if}
    </div>
  </div>
  <p class="small muted privacy">{s('distance.privacy')}</p>
</div>

<style>
  .start {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--s-4);
    align-items: end;
  }

  .where {
    grid-column: 1 / -1;
  }

  .privacy {
    margin: 14px 0 0;
    max-width: 90ch;
  }

  .where-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .where-row input {
    flex: 1 1 180px;
    min-width: 0;
  }

  .state {
    margin: 12px 0 14px;
    font-weight: 600;
  }

  .stage {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 372px;
    gap: 20px;
    align-items: stretch;
  }

  .waiting .map-box {
    min-height: 480px;
  }

  .aim {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
  }

  .results .quick-title {
    padding-top: 6px;
    font-weight: 600;
  }

  .quick {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .quick button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 48px;
    padding: 6px 18px;
    font-weight: 600;
  }

  .quick span {
    color: var(--volt-ink);
  }

  .map-box {
    position: relative;
    min-height: 600px;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-card);
    overflow: hidden;
    background: var(--paper);
  }

  .map {
    position: absolute;
    inset: 0;
  }

  .readout {
    position: absolute;
    top: 12px;
    left: 12px;
    z-index: 2;
    display: grid;
    margin: 0;
    padding: 10px 16px 12px;
    border-radius: var(--radius);
    background: #0c1630;
    color: #eaf0ff;
    pointer-events: none;
  }

  .readout strong {
    color: #7fe0ff;
    font-family: var(--display);
    font-size: 2rem;
    line-height: 1.1;
  }

  .zoom {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 2;
    display: grid;
    gap: 6px;
  }

  .zoom button {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 1.5px solid #0c1630;
    border-radius: var(--radius);
    background: #ffffff;
    color: #0c1630;
    cursor: pointer;
  }

  .zoom button:hover {
    background: #e3e9ff;
  }

  .results {
    display: flex;
    flex-direction: column;
    max-height: 600px;
    overflow-y: auto;
    border: 1px solid var(--line);
    border-radius: var(--radius-card);
    background: var(--paper);
  }

  .results h3 {
    margin: 0;
    padding: 18px 18px 10px;
    font-size: var(--t-lg);
  }

  .results > p {
    margin: 0;
    padding: 0 18px 14px;
  }

  ol {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    border-top: 1px solid var(--line);
  }

  li button {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) auto;
    gap: 12px;
    align-items: start;
    width: 100%;
    padding: 13px 18px;
    border: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  li button:hover,
  li.chosen {
    background: var(--volt-soft);
  }

  .place {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: #0c1630;
    color: #ffffff;
    font-size: var(--t-sm);
    font-weight: 700;
  }

  .chosen .place {
    background: #1f4fff;
  }

  .out .place {
    background: #66728a;
  }

  .who,
  .far-away {
    display: grid;
    gap: 2px;
  }

  .name {
    font-weight: 700;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .line,
  .far-away span {
    color: var(--muted);
    font-size: var(--t-sm);
  }

  .line.far {
    color: var(--warn);
    font-weight: 600;
  }

  .far-away {
    justify-items: end;
    white-space: nowrap;
  }

  .far-away strong {
    font-family: var(--display);
    font-size: var(--t-md);
  }

  .go {
    display: inline-block;
    margin: 0 18px 14px 60px;
    font-weight: 700;
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  @media (max-width: 1100px) {
    .stage {
      grid-template-columns: minmax(0, 1fr);
    }

    .map-box,
    .waiting .map-box {
      min-height: min(420px, 56vh);
    }

    .results {
      max-height: none;
    }
  }

  @media (max-width: 560px) {
    .start {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--s-3);
    }

    .range {
      grid-column: 1 / -1;
    }

    .where-row .button {
      flex: 1 1 auto;
    }

    .quick {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
