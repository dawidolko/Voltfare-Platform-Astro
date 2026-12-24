# Voltfare

EV charging prices on a map: the cheapest kWh near you, the cost of 100 km on electricity against petrol, from Poland's EIPA register and Open Charge Map.

## Rules

- English code, commit messages and docs; every visible string in `lang/pl.json` and `lang/en.json`.
- One header comment at the top of each source file, no comments inside function bodies.
- Data jobs live in `scripts/fetch/`, one file per source, and write only into `data/`. They never call a keyed API from the browser.
- API keys come from the environment (GitHub Actions secrets); never commit a value, never print one in a log.
- Every screen shows its data source and the time of the last update.
- Respect each source's terms in `.docs/data-sources.md`; headlines and links only where a source is editorial.
- Commits: Conventional Commits, no AI trailers.

## Work list

Start with `.docs/TODO.md`.

<!-- standard:start -->

## Shared rules

The same in every repository of the owner. Their source is `standard/` in [dawidolko/dawidolko](https://github.com/dawidolko/dawidolko/tree/main/standard).

- Code, file names, commits and docs are in English. Visible texts live in the language files, with the same keys in every language, where the project has them.
- A source file opens with one block comment that says what it is for. No other comments unless the reason cannot be read from the code, and then as a block.
- Never invent a number, a review, a client or a source. An unknown value stays empty.
- Never commit a secret. Keys come from the environment.
- A change that a user can see updates `README.md`, `CHANGELOG.md` and the docs in the same commit.
- Interface: WCAG 2.2 AA, no sideways scroll at 320 px, reduced motion respected. Look at real pictures before calling it done (skill `ui-review`).
- Commits are short, in the imperative, and carry no trailers of tools.
- Skills for this repository: `release`, `repo-standard`, `ui-review`.

<!-- standard:end -->
