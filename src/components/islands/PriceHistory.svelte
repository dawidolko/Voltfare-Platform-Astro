<!--
  Price history: weekly petrol and diesel prices as a line chart and the
  home electricity price per half-year as bars, for the country the visitor
  picks. Both charts are drawn as SVG with a text description, and each has a
  table with the same numbers. The first country's data is rendered on the
  server; other countries load from /data/oil/<code>.json.
-->
<script lang="ts">
  import type { FuelHistory } from '../../lib/history';
  import { currencySymbol, date, halfYear, money, type Lang } from '../../lib/format';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    countries: { code: string; name: string }[];
    initial: FuelHistory;
    electricity: Record<string, { currency: string; series: [string, number, number | null][] }>;
  }

  let { locale, strings, countries, initial, electricity }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

  const first = () => initial;
  let code = $state(first().code);
  let data = $state<FuelHistory>(first());
  let range = $state<'1' | '3' | 'all'>('3');
  let failed = $state(false);

  async function load(next: string) {
    failed = false;
    if (next === data.code) return;
    try {
      const response = await fetch(`/data/oil/${next}.json`);
      if (!response.ok) throw new Error(String(response.status));
      data = await response.json();
    } catch {
      failed = true;
    }
  }

  const name = $derived(countries.find((item) => item.code === code)?.name ?? code);
  const rows = $derived.by(() => {
    if (range === 'all') return data.rows;
    const weeks = range === '1' ? 53 : 157;
    return data.rows.slice(-weeks);
  });

  const W = 800;
  const H = 300;
  const PAD = { left: 56, right: 16, top: 16, bottom: 32 };

  const chart = $derived.by(() => {
    const values = rows.flatMap((row) => [row[1], row[2]]).filter((v): v is number => v !== null);
    if (values.length === 0) return null;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const lo = min - span * 0.08;
    const hi = max + span * 0.08;
    const x = (index: number) =>
      PAD.left + (index / Math.max(1, rows.length - 1)) * (W - PAD.left - PAD.right);
    const y = (value: number) =>
      PAD.top + (1 - (value - lo) / (hi - lo)) * (H - PAD.top - PAD.bottom);
    const line = (column: 1 | 2) =>
      rows
        .map((row, index) =>
          row[column] === null ? null : `${x(index).toFixed(1)},${y(row[column]!).toFixed(1)}`,
        )
        .filter(Boolean)
        .join(' ');
    const ticks = [0, 1, 2, 3].map((step) => lo + ((hi - lo) * step) / 3);
    return { petrol: line(1), diesel: line(2), ticks, y };
  });

  const power = $derived(electricity[code]);
  const powerMax = $derived(
    Math.max(1e-9, ...(power?.series ?? []).map((row) => row[2] ?? row[1])),
  );
  const latest = $derived(rows[rows.length - 1]);
  const fmt = (value: number | null, currency: string) =>
    value === null ? '–' : money(locale, value, currency, 2);
</script>

<div class="history">
  <div class="controls fields">
    <div class="field">
      <label for="history-country">{s('history.country')}</label>
      <select id="history-country" bind:value={code} onchange={() => load(code)}>
        {#each countries as item (item.code)}
          <option value={item.code}>{item.name}</option>
        {/each}
      </select>
    </div>
    <div class="field">
      <label for="history-range">{s('history.range')}</label>
      <select id="history-range" bind:value={range}>
        <option value="1">{s('history.range1')}</option>
        <option value="3">{s('history.range3')}</option>
        <option value="all">{s('history.rangeAll')}</option>
      </select>
    </div>
  </div>
  {#if failed}<p class="warn" role="alert">{s('common.loadError')}</p>{/if}

  <section aria-labelledby="fuel-history-title">
    <h2 id="fuel-history-title">{s('history.fuelTitle')}</h2>
    {#if chart && rows.length > 1}
      <p aria-live="polite">
        {s('history.latest', {
          petrol: fmt(latest[1], data.currency),
          diesel: fmt(latest[2], data.currency),
        })}
      </p>
      <figure class="chart">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={s('history.chartLabel', {
            country: name,
            from: date(locale, rows[0][0]),
            to: date(locale, latest[0]),
            currency: data.currency,
          })}
        >
          {#each chart.ticks as tick (tick)}
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={chart.y(tick)}
              y2={chart.y(tick)}
              class="grid"
            />
            <text x={PAD.left - 8} y={chart.y(tick) + 4} text-anchor="end" class="axis">
              {tick.toFixed(2)}
            </text>
          {/each}
          <text x={PAD.left} y={H - 8} class="axis">{date(locale, rows[0][0])}</text>
          <text x={W - PAD.right} y={H - 8} text-anchor="end" class="axis">
            {date(locale, latest[0])}
          </text>
          <polyline points={chart.diesel} class="line diesel" />
          <polyline points={chart.petrol} class="line petrol" />
        </svg>
        <figcaption class="legend">
          <span class="key petrol-key">{s('history.colPetrol')}</span>
          <span class="key diesel-key">{s('history.colDiesel')}</span>
          <span>{currencySymbol(locale, data.currency)}/l</span>
        </figcaption>
      </figure>
      <details>
        <summary>{s('history.showTable')}</summary>
        <div class="table-scroll" tabindex="0" role="region" aria-label={s('history.fuelTitle')}>
          <table>
            <thead>
              <tr>
                <th scope="col">{s('history.colWeek')}</th>
                <th scope="col" class="num">{s('history.colPetrol')}</th>
                <th scope="col" class="num">{s('history.colDiesel')}</th>
              </tr>
            </thead>
            <tbody>
              {#each rows.toReversed() as row (row[0])}
                <tr>
                  <th scope="row">{date(locale, row[0])}</th>
                  <td class="num">{fmt(row[1], data.currency)}</td>
                  <td class="num">{fmt(row[2], data.currency)}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    {/if}
  </section>

  {#if power}
    <section aria-labelledby="power-history-title">
      <h2 id="power-history-title">{s('history.electricityTitle')}</h2>
      <figure class="chart">
        <div
          class="columns"
          role="img"
          aria-label={s('history.electricityLabel', { country: name, currency: power.currency })}
        >
          {#each power.series as row (row[0])}
            <div class="column">
              <svg class="col-bar" viewBox="0 0 1 100" preserveAspectRatio="none" focusable="false">
                <rect
                  y={100 - ((row[2] ?? row[1]) / powerMax) * 100}
                  width="1"
                  height={((row[2] ?? row[1]) / powerMax) * 100}
                />
              </svg>
              <span class="col-label">{row[0].replace('-S', ' H')}</span>
            </div>
          {/each}
        </div>
      </figure>
      <details>
        <summary>{s('history.showTable')}</summary>
        <div
          class="table-scroll"
          tabindex="0"
          role="region"
          aria-label={s('history.electricityTitle')}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{s('history.colPeriod')}</th>
                <th scope="col" class="num">{s('history.colPrice')}</th>
              </tr>
            </thead>
            <tbody>
              {#each power.series.toReversed() as row (row[0])}
                <tr>
                  <th scope="row">{halfYear(row[0], s('common.halfYear'))}</th>
                  <td class="num">
                    {row[2] === null ? fmt(row[1], 'EUR') : fmt(row[2], power.currency)}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  {/if}
</div>

<style>
  .controls {
    max-width: 560px;
    margin-bottom: 32px;
  }

  .chart {
    margin: 0 0 12px;
    background: var(--paper);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    padding: 12px;
  }

  svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .grid {
    stroke: var(--line);
    stroke-width: 1;
  }

  .axis {
    fill: var(--muted);
    font-size: 13px;
  }

  .line {
    fill: none;
    stroke-width: 2.5;
    stroke-linejoin: round;
  }

  .petrol {
    stroke: var(--ink);
  }

  .diesel {
    stroke: var(--volt-ink);
    stroke-dasharray: 7 4;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    font-size: 0.9rem;
    color: var(--muted);
    padding-top: 8px;
  }

  .key {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
  }

  .key::before {
    content: '';
    width: 24px;
    border-top: 3px solid var(--ink);
  }

  .diesel-key::before {
    border-top: 3px dashed var(--volt-ink);
  }

  .columns {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    align-items: flex-end;
    gap: 4px;
    height: 220px;
  }

  .column {
    flex: 1;
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    gap: 4px;
    min-width: 0;
  }

  .col-bar {
    display: block;
    width: 100%;
    flex: 1;
    min-height: 0;
  }

  .col-bar rect {
    fill: var(--volt);
    stroke: var(--volt-ink);
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
  }

  .col-label {
    font-size: 0.68rem;
    color: var(--muted);
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    height: 52px;
    flex: none;
  }

  details {
    margin-bottom: 12px;
  }

  summary {
    cursor: pointer;
    font-weight: 600;
    min-height: 44px;
    display: flex;
    align-items: center;
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  section + section {
    margin-top: 48px;
  }
</style>
