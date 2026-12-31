<!--
  Price history: weekly petrol and diesel prices as a line chart and the
  home electricity price per half-year as bars, for the country the visitor
  picks. Both charts are drawn as SVG at the width of their box, so the axis
  texts keep their size on a phone, and each switches to a table with the same
  numbers through two tabs. The first country's data is rendered on the
  server; other countries load from /data/oil/<code>.json. Hovering or
  focusing the line chart shows the values of one week in a readout that
  stays inside the chart (arrow keys move it); the tables are paginated.
-->
<script lang="ts">
  import { Tabs } from 'bits-ui';
  import PagedTable from './PagedTable.svelte';
  import SearchField from './ui/SearchField.svelte';
  import SegmentField from './ui/SegmentField.svelte';
  import type { FuelHistory } from '../../lib/history';
  import { currencySymbol, date, halfYear, money, number, type Lang } from '../../lib/format';
  import { reader } from '../../lib/strings';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    countries: { code: string; name: string; aliases: string[] }[];
    initial: FuelHistory;
    electricity: Record<string, { currency: string; series: [string, number, number | null][] }>;
  }

  let { locale, strings, countries, initial, electricity }: Props = $props();

  const s = $derived(reader(strings));

  const first = () => initial;
  let code = $state(first().code);
  let data = $state<FuelHistory>(first());
  let range = $state('3');
  let plotWidth = $state(800);
  let failed = $state(false);
  let probe = $state<number | null>(null);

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

  const W = $derived(Math.max(260, Math.round(plotWidth)));
  const H = $derived(W < 560 ? 240 : 320);
  const PAD = { left: 44, right: 10, top: 16, bottom: 30 };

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
    const years = rows.flatMap((row, index) =>
      index > 0 && row[0].slice(0, 4) !== rows[index - 1][0].slice(0, 4)
        ? [{ year: row[0].slice(0, 4), at: x(index) }]
        : [],
    );
    return { petrol: line(1), diesel: line(2), ticks, years, x, y };
  });

  const power = $derived(electricity[code]);
  const powerLast = $derived<[string, number, number | null]>(
    power?.series.at(-1) ?? ['', 0, null],
  );
  const powerMax = $derived(
    Math.max(1e-9, ...(power?.series ?? []).map((row) => row[2] ?? row[1])),
  );
  const latest = $derived(rows[rows.length - 1]);
  const probed = $derived(probe === null ? null : (rows[Math.min(probe, rows.length - 1)] ?? null));

  function moveProbe(event: PointerEvent) {
    const box = (event.currentTarget as SVGElement).getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    const inner = (ratio * W - PAD.left) / (W - PAD.left - PAD.right);
    probe = Math.max(0, Math.min(rows.length - 1, Math.round(inner * (rows.length - 1))));
  }

  function keyProbe(event: KeyboardEvent) {
    const last = rows.length - 1;
    const now = probe ?? last;
    const next =
      event.key === 'ArrowLeft'
        ? now - 1
        : event.key === 'ArrowRight'
          ? now + 1
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    probe = Math.max(0, Math.min(last, next));
  }
  const fmt = (value: number | null, currency: string) =>
    value === null ? '–' : money(locale, value, currency, 2);
</script>

{#snippet switcher(label: string)}
  <Tabs.List class="ui-tabs" aria-label={label}>
    <Tabs.Trigger class="ui-tab" value="chart">{s('history.viewChart')}</Tabs.Trigger>
    <Tabs.Trigger class="ui-tab" value="table">{s('history.viewTable')}</Tabs.Trigger>
  </Tabs.List>
{/snippet}

<div class="history">
  <div class="controls">
    <SearchField
      id="history-country"
      label={s('history.country')}
      options={countries.map((item) => ({
        value: item.code,
        label: item.name,
        keywords: item.aliases,
      }))}
      bind:value={code}
      emptyText={s('calc.noCountry')}
      openLabel={s('calc.openCountries')}
      onchange={load}
    />
    <SegmentField
      id="history-range"
      label={s('history.range')}
      options={[
        { value: '1', label: s('history.range1') },
        { value: '3', label: s('history.range3') },
        { value: 'all', label: s('history.rangeAll') },
      ]}
      bind:value={range}
    />
  </div>
  {#if failed}<p class="warn" role="alert">{s('common.loadError')}</p>{/if}

  <section class="page-section" id="fuel" aria-labelledby="fuel-history-title">
    <h2 id="fuel-history-title">{s('history.fuelTitle')}</h2>
    {#if chart && rows.length > 1}
      <Tabs.Root value="chart">
        <div class="chart-head">
          <p aria-live="polite">
            {s('history.latest', {
              petrol: fmt(latest[1], data.currency),
              diesel: fmt(latest[2], data.currency),
            })}
          </p>
          {@render switcher(s('history.fuelTitle'))}
        </div>
        <Tabs.Content value="chart">
          <figure class="chart">
            <div
              class="plot"
              bind:clientWidth={plotWidth}
              role="group"
              tabindex="0"
              aria-label={s('history.probeLabel')}
              onkeydown={keyProbe}
              onfocus={() => (probe ??= rows.length - 1)}
              onblur={() => (probe = null)}
            >
              <svg
                viewBox={`0 0 ${W} ${H}`}
                role="img"
                aria-label={s('history.chartLabel', {
                  country: name,
                  from: date(locale, rows[0][0]),
                  to: date(locale, latest[0]),
                  currency: data.currency,
                })}
                onpointermove={moveProbe}
                onpointerleave={() => (probe = null)}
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
                    {number(locale, tick, 2)}
                  </text>
                {/each}
                {#each chart.years as mark (mark.year)}
                  <line x1={mark.at} x2={mark.at} y1={PAD.top} y2={H - PAD.bottom} class="grid" />
                  <text x={mark.at + 5} y={PAD.top + 10} class="axis">{mark.year}</text>
                {/each}
                <text x={PAD.left} y={H - 8} class="axis">{date(locale, rows[0][0])}</text>
                <text x={W - PAD.right} y={H - 8} text-anchor="end" class="axis">
                  {date(locale, latest[0])}
                </text>
                <polyline points={chart.diesel} class="line diesel" />
                <polyline points={chart.petrol} class="line petrol" />
                {#if probed && probe !== null}
                  <line
                    class="probe-line"
                    x1={chart.x(probe)}
                    x2={chart.x(probe)}
                    y1={PAD.top}
                    y2={H - PAD.bottom}
                  />
                  {#if probed[1] !== null}
                    <circle
                      class="probe-dot petrol-dot"
                      cx={chart.x(probe)}
                      cy={chart.y(probed[1])}
                      r="5"
                    />
                  {/if}
                  {#if probed[2] !== null}
                    <circle
                      class="probe-dot diesel-dot"
                      cx={chart.x(probe)}
                      cy={chart.y(probed[2])}
                      r="5"
                    />
                  {/if}
                {/if}
              </svg>
              {#if probed && probe !== null}
                <div
                  class="readout"
                  role="status"
                  style={`left: ${Math.min(82, Math.max(18, (chart.x(probe) / W) * 100))}%`}
                >
                  <strong>{date(locale, probed[0])}</strong>
                  <span>{s('history.colPetrol')}: {fmt(probed[1], data.currency)}</span>
                  <span>{s('history.colDiesel')}: {fmt(probed[2], data.currency)}</span>
                </div>
              {/if}
            </div>
            <figcaption class="legend">
              <span class="key petrol-key">{s('history.colPetrol')}</span>
              <span class="key diesel-key">{s('history.colDiesel')}</span>
              <span>{currencySymbol(locale, data.currency)}/l</span>
            </figcaption>
          </figure>
        </Tabs.Content>
        <Tabs.Content value="table">
          <PagedTable
            id="fuel-table"
            {locale}
            label={s('history.fuelTitle')}
            {strings}
            searchable={false}
            defaultSize={10}
            columns={[
              { label: s('history.colWeek'), sortable: true, rowHeader: true },
              { label: s('history.colPetrol'), sortable: true, numeric: true },
              { label: s('history.colDiesel'), sortable: true, numeric: true },
            ]}
            rows={rows.toReversed().map((row) => [
              { t: date(locale, row[0]), v: row[0] },
              { t: fmt(row[1], data.currency), v: row[1] ?? 0 },
              { t: fmt(row[2], data.currency), v: row[2] ?? 0 },
            ])}
            defaultSort={0}
            defaultDir="desc"
          />
        </Tabs.Content>
      </Tabs.Root>
    {/if}
  </section>

  {#if power}
    <section class="page-section" id="electricity" aria-labelledby="power-history-title">
      <h2 id="power-history-title">{s('history.electricityTitle')}</h2>
      <Tabs.Root value="chart">
        <div class="chart-head">
          <p>
            {s('history.latestPower', {
              period: halfYear(powerLast[0], s('common.halfYear')),
              price:
                powerLast[2] === null
                  ? fmt(powerLast[1], 'EUR')
                  : fmt(powerLast[2], power.currency),
            })}
          </p>
          {@render switcher(s('history.electricityTitle'))}
        </div>
        <Tabs.Content value="chart">
          <figure class="chart">
            <div
              class="columns"
              role="img"
              aria-label={s('history.electricityLabel', {
                country: name,
                currency: power.currency,
              })}
            >
              {#each power.series as row (row[0])}
                <div
                  class="column"
                  title={`${halfYear(row[0], s('common.halfYear'))}: ${row[2] === null ? fmt(row[1], 'EUR') : fmt(row[2], power.currency)}`}
                >
                  <span class="col-value" aria-hidden="true">
                    {number(locale, row[2] ?? row[1], 2)}
                  </span>
                  <svg
                    class="col-bar"
                    viewBox="0 0 1 100"
                    preserveAspectRatio="none"
                    focusable="false"
                  >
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
        </Tabs.Content>
        <Tabs.Content value="table">
          <PagedTable
            id="power-table"
            {locale}
            label={s('history.electricityTitle')}
            {strings}
            searchable={false}
            defaultSize={10}
            columns={[
              { label: s('history.colPeriod'), sortable: true, rowHeader: true },
              { label: s('history.colPrice'), sortable: true, numeric: true },
            ]}
            rows={power.series.toReversed().map((row) => [
              { t: halfYear(row[0], s('common.halfYear')), v: row[0] },
              {
                t: row[2] === null ? fmt(row[1], 'EUR') : fmt(row[2], power.currency),
                v: row[2] ?? row[1],
              },
            ])}
            defaultSort={0}
            defaultDir="desc"
          />
        </Tabs.Content>
      </Tabs.Root>
    </section>
  {/if}
</div>

<style>
  .controls {
    display: grid;
    grid-template-columns: minmax(0, 260px) minmax(0, 380px);
    gap: var(--s-3) var(--s-4);
    margin-bottom: 28px;
  }

  .chart-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 20px;
    margin-bottom: 14px;
  }

  .chart-head p {
    margin: 0;
  }

  @media (max-width: 640px) {
    .controls {
      grid-template-columns: minmax(0, 1fr);
    }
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
    font-size: var(--t-xs);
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

  .plot {
    position: relative;
    border-radius: var(--radius);
  }

  .probe-line {
    stroke: var(--ink);
    stroke-width: 1.5;
    stroke-dasharray: 3 3;
  }

  .probe-dot {
    stroke: var(--page);
    stroke-width: 2;
  }

  .petrol-dot {
    fill: var(--ink);
  }

  .diesel-dot {
    fill: var(--volt-ink);
  }

  .readout {
    position: absolute;
    top: 8px;
    transform: translateX(-50%);
    display: grid;
    gap: 2px;
    padding: 8px 12px;
    background: var(--ink);
    color: var(--page);
    border-radius: 8px;
    font-size: var(--t-sm);
    white-space: nowrap;
    pointer-events: none;
    box-shadow: 0 6px 18px rgb(0 0 0 / 0.3);
  }

  .col-value {
    font-size: var(--t-xs);
    font-weight: 700;
    color: var(--ink);
  }

  @media (max-width: 640px) {
    .col-value {
      display: none;
    }
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    font-size: var(--t-sm);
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
    font-size: var(--t-xs);
    color: var(--muted);
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    height: 52px;
    flex: none;
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  section + section {
    margin-top: 48px;
  }
</style>
