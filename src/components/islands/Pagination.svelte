<!--
  Pagination controls for a long list: "showing x-y of n", a page size choice
  (10, 25 or 50), previous and next buttons and numbered pages with ellipses;
  on a phone the two buttons show only their arrows, so the row stays on one line.
  It is a nav landmark with a label, the current page carries
  aria-current="page", every control is a real button and at least 44 px
  high. The parent owns the state and the URL; this only reports choices.
-->
<script lang="ts">
  import { PAGE_SIZES } from '../../lib/paging';
  import { reader } from '../../lib/strings';
  import SelectField from './ui/SelectField.svelte';

  interface Props {
    total: number;
    page: number;
    size: number;
    sizes?: number[];
    strings: Record<string, string>;
    idPrefix: string;
    onpage: (page: number) => void;
    onsize: (size: number) => void;
  }

  let {
    total,
    page,
    size,
    sizes = PAGE_SIZES,
    strings,
    idPrefix,
    onpage,
    onsize,
  }: Props = $props();

  const s = $derived(reader(strings));

  const pages = $derived(Math.max(1, Math.ceil(total / size)));
  const from = $derived(total === 0 ? 0 : (page - 1) * size + 1);
  const to = $derived(Math.min(total, page * size));
  const numbers = $derived.by(() => {
    const keep = new Set([1, pages, page - 1, page, page + 1]);
    const list: (number | null)[] = [];
    let last = 0;
    for (const n of [...keep].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)) {
      if (n - last > 1) list.push(null);
      list.push(n);
      last = n;
    }
    return list;
  });
</script>

<div class="pager">
  <p class="range" aria-live="polite">{s('pager.showing', { from, to, total })}</p>
  <div class="size">
    <SelectField
      id={`${idPrefix}-size`}
      label={s('pager.size')}
      inline
      options={sizes.map((option) => ({ value: String(option), label: String(option) }))}
      value={String(size)}
      onchange={(value) => onsize(Number(value))}
    />
  </div>
  {#if pages > 1}
    <nav aria-label={s('pager.label')}>
      <ul>
        <li>
          <button type="button" disabled={page <= 1} onclick={() => onpage(page - 1)}>
            <span aria-hidden="true">&larr;</span>
            <span class="step">{s('pager.prev')}</span>
          </button>
        </li>
        {#each numbers as n, index (index)}
          <li>
            {#if n === null}
              <span class="gap" aria-hidden="true">…</span>
            {:else}
              <button
                type="button"
                class:current={n === page}
                aria-current={n === page ? 'page' : undefined}
                aria-label={s('pager.page', { n })}
                onclick={() => onpage(n)}
              >
                {n}
              </button>
            {/if}
          </li>
        {/each}
        <li>
          <button type="button" disabled={page >= pages} onclick={() => onpage(page + 1)}>
            <span class="step">{s('pager.next')}</span>
            <span aria-hidden="true">&rarr;</span>
          </button>
        </li>
      </ul>
    </nav>
  {/if}
</div>

<style>
  .pager {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 24px;
    margin-top: 16px;
  }

  .range {
    margin: 0;
    font-weight: 600;
    flex: 1 1 200px;
  }

  .size {
    flex: none;
    min-width: 170px;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  button {
    min-width: 44px;
    min-height: 44px;
    padding: 6px 14px;
    border: 1.5px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--paper);
    color: var(--ink);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
    transition:
      background-color 150ms ease,
      border-color 150ms ease;
  }

  button:hover:not(:disabled) {
    background: var(--volt-soft);
    border-color: var(--volt-ink);
  }

  button.current {
    background: var(--ink);
    color: var(--page);
    border-color: var(--ink);
  }

  button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .gap {
    display: inline-block;
    min-width: 16px;
    text-align: center;
    color: var(--muted);
  }

  @media (max-width: 559px) {
    .pager {
      justify-content: space-between;
    }

    .range {
      flex-basis: 150px;
    }

    nav {
      flex: 1 1 100%;
    }

    button {
      padding-inline: 10px;
    }

    .step {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  }
</style>
