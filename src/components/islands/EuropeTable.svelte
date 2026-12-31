<!--
  Fuel and home electricity prices of every EU country on the home page. The
  table opens with the five cheapest countries of the chosen column, and with
  Poland whatever its place; one button shows them all. Each column sorts from
  its header, cheapest first, and the bar beside the name follows that column.
  Every country is in the prerendered HTML, so the browser's search finds it
  once the list is open.
-->
<script lang="ts">
  import { number, type Lang } from '../../lib/format';
  import { reader } from '../../lib/strings';
  import SortButton from './ui/SortButton.svelte';

  type Column = 'petrol' | 'diesel' | 'power';
  interface Row {
    code: string;
    name: string;
    petrol: number | null;
    diesel: number | null;
    power: number | null;
  }
  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    rows: Row[];
    label: string;
  }

  let { locale, strings, rows, label }: Props = $props();
  const s = $derived(reader(strings));
  const SHORT = 5;
  const COLUMNS: { key: Column; text: string }[] = [
    { key: 'petrol', text: 'pylon.petrol' },
    { key: 'diesel', text: 'pylon.diesel' },
    { key: 'power', text: 'pylon.home' },
  ];
  let column = $state<Column>('petrol');
  let all = $state(false);

  const sorted = $derived(
    rows.toSorted(
      (a, b) =>
        (a[column] ?? Infinity) - (b[column] ?? Infinity) || a.name.localeCompare(b.name, locale),
    ),
  );
  const max = $derived(Math.max(...rows.map((row) => row[column] ?? 0), 0.001));
</script>

<div class="europe">
  <table>
    <caption class="visually-hidden">{label}</caption>
    <thead>
      <tr>
        <th scope="col">{s('home.euCountry')}</th>
        <td class="bar-cell"></td>
        {#each COLUMNS as item (item.key)}
          <th scope="col" class="num" aria-sort={column === item.key ? 'ascending' : 'none'}>
            <SortButton
              label={s(item.text)}
              direction={column === item.key ? 'asc' : null}
              title={s('home.euSort', { column: s(item.text) })}
              onclick={() => (column = item.key)}
            />
            <span class="unit">{item.key === 'power' ? '€/kWh' : '€/l'}</span>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each sorted as row, index (row.code)}
        <tr class:home={row.code === 'PL'} hidden={!all && index >= SHORT && row.code !== 'PL'}>
          <th scope="row"><span class="place">{index + 1}</span>{row.name}</th>
          <td class="bar-cell" aria-hidden="true">
            <svg viewBox="0 0 100 1" preserveAspectRatio="none" focusable="false">
              <rect width={((row[column] ?? 0) / max) * 100} height="1" />
            </svg>
          </td>
          {#each COLUMNS as item (item.key)}
            <td class="num" class:active={column === item.key}>
              {number(locale, row[item.key], 3)}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  <button class="button secondary" type="button" aria-expanded={all} onclick={() => (all = !all)}>
    {all ? s('home.euLess') : s('home.euAll', { count: rows.length })}
  </button>
</div>

<style>
  th,
  td {
    padding: 9px 10px;
    vertical-align: middle;
  }

  thead th {
    vertical-align: bottom;
  }

  th[scope='row'] {
    color: var(--ink);
    font-weight: 600;
  }

  .place {
    display: inline-block;
    min-width: 2.1em;
    color: var(--muted);
    font-weight: 400;
  }

  .unit {
    display: block;
    font-size: var(--t-xs);
    font-weight: 400;
  }

  .bar-cell {
    width: 28%;
  }

  .bar-cell svg {
    display: block;
    width: 100%;
    height: 10px;
    background: var(--line);
    border-radius: 2px;
  }

  rect {
    fill: var(--volt-ink);
  }

  .active {
    font-weight: 700;
  }

  .home {
    background: var(--volt-soft);
  }

  .button {
    margin-top: 14px;
  }

  @media (max-width: 1100px) {
    .bar-cell {
      display: none;
    }
  }

  @media (max-width: 480px) {
    th,
    td {
      padding-inline: 4px;
    }

    thead th {
      white-space: normal;
    }

    .place {
      display: none;
    }
  }
</style>
