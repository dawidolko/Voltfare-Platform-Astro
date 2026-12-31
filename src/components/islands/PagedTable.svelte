<!--
  A sortable, searchable, paginated table for lists that grow: the city list,
  the stations of one city and the charger price history. The first page is
  rendered into the HTML so the list exists without JavaScript; the page,
  page size, sort and search live in the URL query string, so any view is a
  link. Headers that sort are buttons that set aria-sort on their column; rows
  without a value stay at the end in both directions. The search ignores
  accents and case. With `stack` the rows fold into blocks on a phone, where a
  select takes the place of the sortable headers. Cells are plain text or a
  link; nothing is inserted as HTML.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PAGE_SIZES, readState, type TableState, writeState } from '../../lib/paging';
  import { fold, reader } from '../../lib/strings';
  import Pagination from './Pagination.svelte';
  import SelectField from './ui/SelectField.svelte';
  import SortButton from './ui/SortButton.svelte';

  interface Cell {
    t: string;
    v?: number | string;
    href?: string;
    sub?: string;
    extra?: string;
  }
  interface Column {
    label: string;
    numeric?: boolean;
    sortable?: boolean;
    rowHeader?: boolean;
    first?: 'asc' | 'desc';
  }
  interface Props {
    id: string;
    label: string;
    columns: Column[];
    rows: Cell[][];
    strings: Record<string, string>;
    locale: string;
    defaultSort?: number;
    defaultDir?: 'asc' | 'desc';
    defaultSize?: number;
    searchable?: boolean;
    searchLabel?: string;
    stack?: boolean;
  }

  let {
    id,
    label,
    columns,
    rows,
    strings,
    locale,
    defaultSort = -1,
    defaultDir = 'asc',
    defaultSize = 25,
    searchable = true,
    searchLabel,
    stack = false,
  }: Props = $props();

  const s = $derived(reader(strings));

  const defaults = (): TableState => ({
    page: 1,
    size: PAGE_SIZES.includes(defaultSize) ? defaultSize : 25,
    sort: defaultSort,
    dir: defaultDir,
    query: '',
  });

  let state = $state<TableState>(defaults());

  onMount(() => {
    state = readState(`${id}-`, defaults());
  });

  function update(patch: Partial<TableState>) {
    state = { ...state, ...patch };
    writeState(`${id}-`, state, defaults());
  }

  const needle = $derived(fold(state.query));
  const filtered = $derived(
    needle
      ? rows.filter((row) =>
          row.some((cell) => fold(`${cell.t} ${cell.sub ?? ''}`).includes(needle)),
        )
      : rows,
  );
  const missing = (value: number | string) => typeof value === 'number' && !Number.isFinite(value);
  const sorted = $derived.by(() => {
    if (state.sort < 0 || state.sort >= columns.length) return filtered;
    const column = state.sort;
    const factor = state.dir === 'asc' ? 1 : -1;
    return filtered.toSorted((a, b) => {
      const x = a[column].v ?? a[column].t;
      const y = b[column].v ?? b[column].t;
      if (missing(x) || missing(y)) return Number(missing(x)) - Number(missing(y));
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * factor;
      return String(x).localeCompare(String(y), locale, { numeric: true }) * factor;
    });
  });
  const pages = $derived(Math.max(1, Math.ceil(sorted.length / state.size)));
  const page = $derived(Math.min(state.page, pages));
  const visible = $derived(sorted.slice((page - 1) * state.size, page * state.size));

  const firstDir = (column: Column) => column.first ?? (column.numeric ? 'desc' : 'asc');
  const orders = $derived(
    columns.flatMap((column, index) =>
      column.sortable ? [{ value: String(index), label: column.label }] : [],
    ),
  );

  function sortBy(index: number) {
    update(
      state.sort === index
        ? { dir: state.dir === 'asc' ? 'desc' : 'asc', page: 1 }
        : { sort: index, dir: firstDir(columns[index]), page: 1 },
    );
  }
</script>

<div class="paged" class:stack {id}>
  {#if searchable || stack}
    <div class="tools">
      {#if searchable}
        <div class="search field">
          <label for={`${id}-q`}>{searchLabel ?? s('pager.filter')}</label>
          <div class="search-row">
            <input
              id={`${id}-q`}
              type="search"
              value={state.query}
              autocomplete="off"
              oninput={(event) => update({ query: event.currentTarget.value, page: 1 })}
            />
            {#if state.query}
              <button class="clear" type="button" onclick={() => update({ query: '', page: 1 })}>
                {s('pager.reset')}
              </button>
            {/if}
          </div>
        </div>
      {/if}
      {#if stack}
        <div class="order">
          <SelectField
            id={`${id}-order`}
            label={s('pager.order')}
            options={orders}
            value={String(state.sort)}
            onchange={(value) =>
              update({ sort: Number(value), dir: firstDir(columns[Number(value)]), page: 1 })}
          />
        </div>
      {/if}
    </div>
  {/if}
  {#if visible.length === 0}
    <p class="empty" role="status">{s('pager.none')}</p>
  {:else}
    <div class="table-scroll" tabindex="0" role="region" aria-label={label}>
      <table role="table">
        <caption class="visually-hidden">{label}</caption>
        <thead role="rowgroup">
          <tr role="row">
            {#each columns as column, index (index)}
              <th
                scope="col"
                role="columnheader"
                class:num={column.numeric}
                aria-sort={state.sort === index
                  ? state.dir === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : column.sortable
                    ? 'none'
                    : undefined}
              >
                {#if column.sortable}
                  <SortButton
                    label={column.label}
                    direction={state.sort === index ? state.dir : null}
                    title={s('pager.sort', { column: column.label })}
                    onclick={() => sortBy(index)}
                  />
                {:else}
                  {column.label}
                {/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {#each visible as row, rowIndex (rowIndex)}
            <tr role="row">
              {#each row as cell, index (index)}
                {#if columns[index].rowHeader}
                  <th scope="row" role="rowheader">
                    {#if cell.href}<a href={cell.href}>{cell.t}</a>{:else}{cell.t}{/if}
                    {#if cell.sub}<span class="sub">{cell.sub}</span>{/if}
                    {#if cell.extra}<span class="sub">{cell.extra}</span>{/if}
                  </th>
                {:else}
                  <td
                    role="cell"
                    class:num={columns[index].numeric}
                    class:none={cell.v !== undefined && missing(cell.v)}
                    data-label={columns[index].label}
                  >
                    {cell.t}
                  </td>
                {/if}
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
  <Pagination
    total={sorted.length}
    {page}
    size={state.size}
    {strings}
    idPrefix={id}
    onpage={(value) => update({ page: value })}
    onsize={(value) => update({ size: value, page: 1 })}
  />
</div>

<style>
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3) var(--s-4);
    margin-bottom: 12px;
  }

  .search {
    flex: 0 1 420px;
  }

  .order {
    display: none;
  }

  .search-row {
    display: flex;
    gap: 8px;
  }

  .clear {
    min-height: 44px;
    padding: 6px 14px;
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .clear:hover {
    background: var(--volt-soft);
  }

  .sub {
    display: block;
    font-weight: 400;
    color: var(--muted);
    font-size: var(--t-sm);
  }

  th[scope='row'] {
    color: var(--ink);
  }

  .none {
    color: var(--muted);
  }

  .empty {
    color: var(--warn);
    font-weight: 600;
  }

  @media (max-width: 640px) {
    th,
    td {
      padding-inline: 4px;
    }

    thead th {
      font-size: var(--t-xs);
      white-space: normal;
    }

    .paged:not(.stack) th[scope='row']:not(:has(a)) {
      white-space: nowrap;
    }

    .paged:not(.stack) th[aria-sort='none'] :global(svg) {
      display: none;
    }

    .stack .search {
      flex: 1 1 100%;
    }

    .stack .order {
      display: block;
      flex: 1 1 100%;
    }

    .stack thead {
      display: none;
    }

    .stack table,
    .stack tbody {
      display: block;
    }

    .stack tbody tr {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px 12px;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
    }

    .stack th[scope='row'],
    .stack td {
      padding: 0;
      border: 0;
      text-align: left;
      overflow-wrap: anywhere;
    }

    .stack th[scope='row'],
    .stack td:last-child:not(.num) {
      grid-column: 1 / -1;
    }

    .stack td.num {
      font-family: var(--display);
      font-size: var(--t-md);
      font-weight: 600;
    }

    .stack td.none {
      font-family: var(--body);
      font-size: var(--t-sm);
      font-weight: 400;
    }

    .stack td.num::before {
      content: attr(data-label);
      display: block;
      font-family: var(--body);
      font-size: var(--t-xs);
      font-weight: 400;
      color: var(--muted);
    }
  }

  @media (max-width: 359px) {
    .paged:not(.stack) th,
    .paged:not(.stack) td {
      padding-inline: 2px;
      font-size: var(--t-xs);
    }
  }
</style>
