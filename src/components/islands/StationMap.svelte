<!--
  The map of the station finder: MapLibre GL on OpenFreeMap tiles with
  clustering, loaded only when the map box comes near the viewport, with large
  zoom, reset and full-screen buttons and a legend. It frames the stations it is
  given whenever `frameKey` changes (a chosen city, the visitor's surroundings)
  and all of Poland when the key is empty; focusOn() moves it to one station.
-->
<script lang="ts">
  import 'maplibre-gl/dist/maplibre-gl.css';
  import { onMount, untrack } from 'svelte';
  import { reader } from '../../lib/strings';
  import type { Station } from '../../lib/types';

  interface Props {
    stations: Station[];
    framed: Station[];
    frameKey: string;
    selectedId: string;
    strings: Record<string, string>;
    mapStyle: string;
    mapStyleDark: string;
  }

  let {
    stations,
    framed,
    frameKey,
    selectedId = $bindable(),
    strings,
    mapStyle,
    mapStyleDark,
  }: Props = $props();

  const s = $derived(reader(strings));
  const POLAND: [number, number] = [19.4, 52.1];
  let fullscreen = $state(false);
  let mapBox = $state<HTMLDivElement>();
  let mapElement = $state<HTMLDivElement>();
  let mapNear = $state(false);
  let map: import('maplibre-gl').Map | null = null;

  export function focusOn(id: string) {
    const item = stations.find((entry) => entry.id === id);
    if (item && map) {
      map.easeTo({ center: [item.lon, item.lat], zoom: Math.max(map.getZoom(), 13) });
    }
  }

  function showPoland() {
    map?.easeTo({ center: POLAND, zoom: 5.2 });
  }

  function frame(animate: boolean) {
    if (!map) return;
    if (!frameKey || framed.length === 0) {
      if (animate) showPoland();
      return;
    }
    const lons = framed.map((item) => item.lon);
    const lats = framed.map((item) => item.lat);
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      { padding: 48, maxZoom: 14, animate },
    );
  }

  async function toggleFullscreen() {
    if (!mapBox) return;
    if (document.fullscreenElement) await document.exitFullscreen();
    else await mapBox.requestFullscreen();
  }

  onMount(() => {
    const onFullscreen = () => {
      fullscreen = document.fullscreenElement === mapBox;
      map?.resize();
    };
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  });

  function geojson() {
    return {
      type: 'FeatureCollection' as const,
      features: stations.map((item) => ({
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
    if (map || !mapElement) return;
    const maplibre = (await import('maplibre-gl')).default;
    if (map) return;
    const dark = () => document.documentElement.dataset.theme === 'dark';
    map = new maplibre.Map({
      container: mapElement,
      style: dark() ? mapStyleDark : mapStyle,
      center: POLAND,
      zoom: 5.2,
      cooperativeGestures: true,
      locale: gestureText(),
      attributionControl: { compact: true },
    });
    map.on('style.load', addLayers);
    if (selectedId) focusOn(selectedId);
    else frame(false);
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
    if (stations.length > 0 && mapNear) untrack(() => buildMap());
  });

  $effect(() => {
    const data = geojson();
    const source = map?.getSource('stations') as import('maplibre-gl').GeoJSONSource | undefined;
    source?.setData(data);
  });

  $effect(() => {
    void frameKey;
    untrack(() => frame(true));
  });

  $effect(() => {
    const id = selectedId;
    if (map?.getLayer('selected')) map.setFilter('selected', ['==', ['get', 'id'], id]);
  });
</script>

<div>
  <div class="map-box" bind:this={mapBox}>
    <div class="map" bind:this={mapElement} role="region" aria-label={s('finder.mapLabel')}></div>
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
        onclick={showPoland}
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
  <ul class="legend" aria-label={s('finder.legend')}>
    <li><span class="swatch station" aria-hidden="true"></span>{s('finder.legendStation')}</li>
    <li><span class="swatch cluster" aria-hidden="true"></span>{s('finder.legendCluster')}</li>
    <li><span class="swatch chosen" aria-hidden="true"></span>{s('finder.legendSelected')}</li>
  </ul>
</div>

<style>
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

  @media (max-width: 959px) {
    .map {
      height: 48vh;
      min-height: 320px;
    }
  }

  @media (max-width: 640px) {
    .legend {
      gap: 4px 16px;
      font-size: var(--t-xs);
    }
  }
</style>
