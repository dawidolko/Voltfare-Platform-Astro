<!--
  A sortable, searchable, paginated table for lists that grow: the city list,
  the stations of one city and the charger price history. The first page is
  rendered into the HTML so the list exists without JavaScript; the page,
  page size, sort and search live in the URL query string, so any view is a
  link. Headers that sort are buttons that set aria-sort on their column.
  Cells are plain text or a link; nothing is inserted as HTML.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { PAGE_SIZES, readState, type TableState, writeState } from '../../lib/paging';
  import Pagination from './Pagination.svelte';

  interface Cell {
    t: string;
    v?: number | string;
    href?: string;
    sub?: string;
  }
  interface Column {
    label: string;
    numeric?: boolean;
    sortable?: boolean;
    rowHeader?: boolean;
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
  }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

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

  const needle = $derived(state.query.trim().toLocaleLowerCase(locale));
  const filtered = $derived(
    needle
      ? rows.filter((row) => row.some((cell) => cell.t.toLocaleLowerCase(locale).includes(needle)))
      : rows,
  );
  const sorted = $derived.by(() => {
    if (state.sort < 0 || state.sort >= columns.length) return filtered;
    const column = state.sort;
    const factor = state.dir === 'asc' ? 1 : -1;
    return filtered.toSorted((a, b) => {
      const x = a[column].v ?? a[column].t;
      const y = b[column].v ?? b[column].t;
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * factor;
      return String(x).localeCompare(String(y), locale, { numeric: true }) * factor;
    });
  });
  const pages = $derived(Math.max(1, Math.ceil(sorted.length / state.size)));
  const page = $derived(Math.min(state.page, pages));
  const visible = $derived(sorted.slice((page - 1) * state.size, page * state.size));

  function sortBy(index: number) {
    update(
      state.sort === index
        ? { dir: state.dir === 'asc' ? 'desc' : 'asc', page: 1 }
        : { sort: index, dir: columns[index].numeric ? 'desc' : 'asc', page: 1 },
    );
  }
</script>

<div class="paged" {id}>
  {#if searchable}
    <div class="search field">
      <label for={`${id}-q`}>{s('pager.filter')}</label>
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
  {#if visible.length === 0}
    <p class="empty" role="status">{s('pager.none')}</p>
  {:else}
    <div class="table-scroll" tabindex="0" role="region" aria-label={label}>
      <table>
        <caption class="visually-hidden">{label}</caption>
        <thead>
          <tr>
            {#each columns as column, index (index)}
              <th
                scope="col"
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
                  <button
                    class="sort"
                    type="button"
                    title={s('pager.sort', { column: column.label })}
                    onclick={() => sortBy(index)}
                  >
                    {column.label}
                    <span class="arrow" aria-hidden="true">
                      {state.sort === index ? (state.dir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                {:else}
                  {column.label}
                {/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each visible as row, rowIndex (rowIndex)}
            <tr>
              {#each row as cell, index (index)}
                {#if columns[index].rowHeader}
                  <th scope="row">
                    {#if cell.href}<a href={cell.href}>{cell.t}</a>{:else}{cell.t}{/if}
                    {#if cell.sub}<span class="sub">{cell.sub}</span>{/if}
                  </th>
                {:else}
                  <td class:num={columns[index].numeric}>{cell.t}</td>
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
  .search {
    max-width: 420px;
    margin-bottom: 16px;
  }

  .search-row {
    display: flex;
    gap: 8px;
  }

  .clear,
  .sort {
    font: inherit;
    cursor: pointer;
  }

  .clear {
    min-height: 44px;
    padding: 6px 14px;
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    font-weight: 700;
  }

  .sort {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 2px 0;
    border: 0;
    background: transparent;
    color: inherit;
    font-weight: 700;
    text-align: inherit;
  }

  .sort:hover {
    color: var(--ink);
  }

  .arrow {
    font-size: 0.75em;
    color: var(--volt-ink);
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

  .empty {
    color: var(--warn);
    font-weight: 600;
  }
</style>
