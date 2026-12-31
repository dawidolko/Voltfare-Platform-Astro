/*
 * Table state kept in the URL query string so a page of a list can be linked
 * and survives a reload: page, size, sort column, direction and search text,
 * each under an optional prefix so two lists on one page do not collide.
 * Reading is defensive: anything missing or invalid falls back to a default.
 * readParams and writeParams do the same for the filters of a list.
 */

export interface TableState {
  page: number;
  size: number;
  sort: number;
  dir: 'asc' | 'desc';
  query: string;
}

export const PAGE_SIZES = [10, 25, 50];

export function readState(prefix: string, defaults: TableState): TableState {
  const params = new URLSearchParams(location.search);
  const number = (name: string) => Number.parseInt(params.get(prefix + name) ?? '', 10);
  const page = number('page');
  const size = number('size');
  const sort = number('sort');
  return {
    page: page >= 1 ? page : defaults.page,
    size: PAGE_SIZES.includes(size) ? size : defaults.size,
    sort: sort >= 0 && sort < 20 ? sort : defaults.sort,
    dir:
      params.get(prefix + 'dir') === 'desc'
        ? 'desc'
        : params.get(prefix + 'dir') === 'asc'
          ? 'asc'
          : defaults.dir,
    query: (params.get(prefix + 'q') ?? '').slice(0, 80),
  };
}

export function writeState(prefix: string, state: TableState, defaults: TableState) {
  const params = new URLSearchParams(location.search);
  const set = (name: string, value: string | number, fallback: string | number) => {
    if (value === fallback || value === '') params.delete(prefix + name);
    else params.set(prefix + name, String(value));
  };
  set('page', state.page, 1);
  set('size', state.size, defaults.size);
  set('sort', state.sort, defaults.sort);
  set('dir', state.dir, defaults.dir);
  set('q', state.query, '');
  const text = params.toString();
  const url = `${location.pathname}${text ? `?${text}` : ''}${location.hash}`;
  history.replaceState(null, '', url);
}

export function readParams<K extends string>(prefix: string, names: readonly K[]) {
  const params = new URLSearchParams(location.search);
  return Object.fromEntries(
    names.map((name) => [name, (params.get(prefix + name) ?? '').slice(0, 80)]),
  ) as Record<K, string>;
}

export function writeParams(prefix: string, values: Record<string, string>) {
  const params = new URLSearchParams(location.search);
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(prefix + name, value);
    else params.delete(prefix + name);
  }
  const text = params.toString();
  history.replaceState(null, '', `${location.pathname}${text ? `?${text}` : ''}${location.hash}`);
}
