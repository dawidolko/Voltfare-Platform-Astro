# scripts/fetch

One job per data source. Each job writes only into `data/`, sends a descriptive User-Agent and stays inside the source's free limits. `run-all.mjs` runs them in turn; the scheduled workflow `.github/workflows/update-data.yml` runs it every three hours and commits a snapshot only when its data changed.

| Job                        | Source                 | Key                       | Snapshot                                   |
| -------------------------- | ---------------------- | ------------------------- | ------------------------------------------ |
| `oil-bulletin.mjs`         | EU Weekly Oil Bulletin | none                      | `data/oil-bulletin.json`                   |
| `eurostat-electricity.mjs` | Eurostat `nrg_pc_204`  | none                      | `data/electricity.json`                    |
| `eipa.mjs`                 | EIPA (UDT)             | `EIPA_DATA_URL`           | `data/eipa.json`, `data/eipa-history.json` |
| `open-charge-map.mjs`      | Open Charge Map        | `OPEN_CHARGE_MAP_API_KEY` | `data/open-charge-map.json`                |

A job whose key is missing logs one line, writes a `not-connected` snapshot once and exits cleanly. The parsers live in `lib/` and are covered by `tests/unit/fetch.test.mjs`.
