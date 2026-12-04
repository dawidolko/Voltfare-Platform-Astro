<!--
  Electric or petrol calculator. The visitor picks a country and enters what
  their cars use; fuel and home electricity prices are filled in from the
  snapshots for that country and can be overwritten. The public charger price
  comes from the EIPA median for Poland when that source is connected, and is
  otherwise left for the visitor to enter. Results update as the fields change
  and are announced politely to screen readers.
-->
<script lang="ts">
  import { evCostPer100, fuelCostPer100, yearly } from '../../lib/calc';
  import { DEFAULTS } from '../../lib/defaults';
  import { currencySymbol, halfYear, money, type Lang } from '../../lib/format';
  import type { CountryPrices } from '../../lib/types';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    countries: (CountryPrices & { name: string; fuelDateText: string })[];
    publicPrice: { country: string; price: number; dateText: string } | null;
  }

  let { locale, strings, countries, publicPrice }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

  type Fuel = 'euro95' | 'diesel' | 'lpg';
  let code = $state('PL');
  let evConsumption = $state(DEFAULTS.evConsumption);
  let losses = $state(DEFAULTS.lossesPercent);
  let fuelLitres = $state(DEFAULTS.fuelLitres);
  let fuel = $state<Fuel>('euro95');
  let km = $state(DEFAULTS.kmPerYear);
  const initial = () => countries.find((item) => item.code === 'PL') ?? countries[0];
  let homePrice = $state<number | null>(initial().electricity);
  let publicKwh = $state<number | null>(publicPrice?.country === 'PL' ? publicPrice.price : null);
  let fuelPrice = $state<number | null>(initial().euro95);

  const country = $derived(countries.find((item) => item.code === code) ?? countries[0]);
  const symbol = $derived(currencySymbol(locale, country.currency));
  const sourcePublic = $derived(publicPrice && publicPrice.country === code ? publicPrice : null);

  function fillFromSources() {
    homePrice = country.electricity;
    fuelPrice = country[fuel];
    publicKwh = sourcePublic ? sourcePublic.price : null;
  }

  $effect.pre(() => {
    void code;
    void fuel;
    fillFromSources();
  });

  const valid = (value: number | null) => value !== null && Number.isFinite(value) && value > 0;
  const fuelLabel = $derived(
    s(fuel === 'euro95' ? 'calc.petrol' : fuel === 'diesel' ? 'calc.diesel' : 'calc.lpg'),
  );

  const rows = $derived.by(() => {
    const ok = valid(evConsumption) && losses >= 0 && valid(fuelLitres);
    const home = ok && valid(homePrice) ? evCostPer100(evConsumption, homePrice!, losses) : null;
    const pub = ok && valid(publicKwh) ? evCostPer100(evConsumption, publicKwh!, losses) : null;
    const combustion = ok && valid(fuelPrice) ? fuelCostPer100(fuelLitres, fuelPrice!) : null;
    return [
      { id: 'home', label: s('calc.rowHome'), value: home, kind: 'power' },
      { id: 'public', label: s('calc.rowPublic'), value: pub, kind: 'power' },
      {
        id: 'fuel',
        label: s('calc.rowFuel', { fuel: fuelLabel }),
        value: combustion,
        kind: 'fuel',
      },
    ];
  });

  const max = $derived(Math.max(1, ...rows.map((row) => row.value ?? 0)));
  const verdict = $derived.by(() => {
    const home = rows[0].value;
    const combustion = rows[2].value;
    if (home === null || combustion === null) return '';
    const difference = money(locale, Math.abs(combustion - home), country.currency);
    return s(home <= combustion ? 'calc.cheaper' : 'calc.dearer', { value: difference });
  });
</script>

<form class="calc" onsubmit={(event) => event.preventDefault()}>
  <div class="calc-inputs" id="inputs">
    <fieldset>
      <legend>{s('calc.cars')}</legend>
      <div class="fields">
        <div class="field">
          <label for="calc-country">{s('calc.country')}</label>
          <select id="calc-country" bind:value={code}>
            {#each countries as item (item.code)}
              <option value={item.code}>{item.name}</option>
            {/each}
          </select>
        </div>
        <div class="field">
          <label for="calc-ev">{s('calc.ev')}</label>
          <input
            id="calc-ev"
            type="number"
            inputmode="decimal"
            min="1"
            max="60"
            step="0.1"
            bind:value={evConsumption}
          />
        </div>
        <div class="field">
          <label for="calc-losses">{s('calc.losses')}</label>
          <input
            id="calc-losses"
            type="number"
            inputmode="decimal"
            min="0"
            max="40"
            step="1"
            bind:value={losses}
            aria-describedby="calc-losses-hint"
          />
          <span class="hint" id="calc-losses-hint">{s('calc.lossesHint')}</span>
        </div>
        <div class="field">
          <label for="calc-fuel">{s('calc.fuel')}</label>
          <select id="calc-fuel" bind:value={fuel}>
            <option value="euro95">{s('calc.petrol')}</option>
            <option value="diesel">{s('calc.diesel')}</option>
            <option value="lpg">{s('calc.lpg')}</option>
          </select>
        </div>
        <div class="field">
          <label for="calc-litres">{s('calc.fuelCar')}</label>
          <input
            id="calc-litres"
            type="number"
            inputmode="decimal"
            min="1"
            max="40"
            step="0.1"
            bind:value={fuelLitres}
          />
        </div>
        <div class="field">
          <label for="calc-km">{s('calc.km')}</label>
          <input
            id="calc-km"
            type="number"
            inputmode="numeric"
            min="0"
            step="500"
            bind:value={km}
          />
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend>{s('calc.prices')}</legend>
      <div class="fields">
        <div class="field">
          <label for="calc-home">{s('calc.homePrice', { unit: `${symbol}/kWh` })}</label>
          <input
            id="calc-home"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            bind:value={homePrice}
            aria-describedby="calc-home-hint"
          />
          <span class="hint" id="calc-home-hint">
            {country.electricity === null
              ? s('calc.noData')
              : s('calc.homeHint', {
                  period: halfYear(country.electricityPeriod, s('common.halfYear')),
                })}
          </span>
        </div>
        <div class="field">
          <label for="calc-public">{s('calc.publicPrice', { unit: `${symbol}/kWh` })}</label>
          <input
            id="calc-public"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            bind:value={publicKwh}
            aria-describedby="calc-public-hint"
          />
          <span class="hint" id="calc-public-hint">
            {sourcePublic
              ? s('calc.publicHintEipa', { date: sourcePublic.dateText })
              : s('calc.publicHintWaiting')}
          </span>
        </div>
        <div class="field">
          <label for="calc-fuel-price">{s('calc.fuelPrice', { unit: `${symbol}/l` })}</label>
          <input
            id="calc-fuel-price"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            bind:value={fuelPrice}
            aria-describedby="calc-fuel-hint"
          />
          <span class="hint" id="calc-fuel-hint">
            {country[fuel] === null
              ? s('calc.noData')
              : s('calc.fuelHint', { date: country.fuelDateText })}
          </span>
        </div>
      </div>
      <button class="button secondary reset" type="button" onclick={fillFromSources}>
        {s('calc.reset')}
      </button>
    </fieldset>
  </div>

  <section class="calc-result page-section" id="result" aria-labelledby="calc-result-title">
    <h2 id="calc-result-title">{s('calc.result')}</h2>
    <div aria-live="polite">
      <ul class="result-list">
        {#each rows as row (row.id)}
          <li class={row.kind} class:empty={row.value === null}>
            <span class="result-label">{row.label}</span>
            {#if row.value === null}
              <span class="result-missing">{s('calc.missing')}</span>
            {:else}
              <span class="result-value">{money(locale, row.value, country.currency)}</span>
              <span class="result-unit">{s('calc.per100')}</span>
              <span class="result-year">
                {s('calc.perYear', {
                  value: money(locale, yearly(row.value, km || 0), country.currency, 0),
                })}
              </span>
            {/if}
            <span class="result-bar" aria-hidden="true">
              <svg viewBox="0 0 100 1" preserveAspectRatio="none" focusable="false">
                <rect width={((row.value ?? 0) / max) * 100} height="1" />
              </svg>
            </span>
          </li>
        {/each}
      </ul>
      {#if verdict}<p class="verdict">{verdict}</p>{/if}
    </div>
  </section>
</form>

<style>
  .calc {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
    gap: var(--s-6);
    align-items: start;
  }

  .reset {
    margin-top: var(--s-1);
  }

  .calc-result {
    position: sticky;
    top: 136px;
    background: var(--asphalt);
    color: var(--sign-text);
    border: 1px solid var(--asphalt-line);
    border-radius: var(--radius-card);
    padding: var(--s-5);
    box-shadow: var(--shadow-float);
  }

  .calc-result h2 {
    color: #ffffff;
    border-bottom: 1px solid var(--asphalt-line);
  }

  .result-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--s-5);
  }

  .result-list li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--s-1) var(--s-3);
    align-items: baseline;
  }

  .result-label {
    grid-column: 1 / -1;
    font-weight: 600;
    font-size: var(--t-sm);
  }

  .result-value {
    font-family: var(--display);
    font-weight: 700;
    font-size: var(--t-xl);
    line-height: 1;
    color: var(--lcd);
  }

  .result-unit {
    color: var(--sign-dim);
    font-size: var(--t-sm);
  }

  .result-year {
    grid-column: 1 / -1;
    color: var(--sign-dim);
    font-size: var(--t-sm);
  }

  .result-missing {
    grid-column: 1 / -1;
    color: #ffc46b;
    font-weight: 600;
  }

  .result-bar {
    grid-column: 1 / -1;
    height: 8px;
    margin-top: var(--s-1);
    background: #16244a;
    border-radius: 2px;
    overflow: hidden;
  }

  .result-bar svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  .power .result-bar rect {
    fill: var(--lcd);
  }

  .fuel .result-bar rect {
    fill: var(--sign-dim);
  }

  .verdict {
    margin: var(--s-5) 0 0;
    padding-top: var(--s-4);
    border-top: 1px solid var(--asphalt-line);
    font-weight: 600;
    color: #ffffff;
  }

  .hint {
    color: var(--muted);
  }

  @media (max-width: 900px) {
    .calc {
      grid-template-columns: 1fr;
    }

    .calc-result {
      position: static;
    }
  }
</style>
