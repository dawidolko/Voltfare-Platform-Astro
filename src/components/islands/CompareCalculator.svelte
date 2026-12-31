<!--
  Electric or petrol calculator. The visitor picks a country and enters what
  their cars use; fuel and home electricity prices are filled in from the
  snapshots for that country and can be overwritten. The public charger price
  comes from the EIPA median for Poland when that source is connected, and is
  otherwise left for the visitor to enter. The button that restores the source
  prices appears once a price differs from them. Results update as the fields
  change and are announced politely to screen readers; on a phone a bar at the
  bottom repeats the two main figures while the result is off the screen.
-->
<script lang="ts">
  import { evCostPer100, fuelCostPer100, yearly } from '../../lib/calc';
  import { DEFAULTS } from '../../lib/defaults';
  import { currencySymbol, halfYear, money, type Lang } from '../../lib/format';
  import { reader } from '../../lib/strings';
  import type { CountryPrices } from '../../lib/types';
  import InfoTip from './ui/InfoTip.svelte';
  import NumberField from './ui/NumberField.svelte';
  import ResultBar from './ui/ResultBar.svelte';
  import SearchField from './ui/SearchField.svelte';
  import SegmentField from './ui/SegmentField.svelte';
  import SliderField from './ui/SliderField.svelte';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    countries: (CountryPrices & { name: string; aliases: string[]; fuelDateText: string })[];
    publicPrice: { country: string; price: number; dateText: string } | null;
  }

  let { locale, strings, countries, publicPrice }: Props = $props();

  const s = $derived(reader(strings));

  type Fuel = 'euro95' | 'diesel' | 'lpg';
  let code = $state('PL');
  let evConsumption = $state<number | null>(DEFAULTS.evConsumption);
  let losses = $state(DEFAULTS.lossesPercent);
  let fuelLitres = $state<number | null>(DEFAULTS.fuelLitres);
  let fuel = $state<Fuel>('euro95');
  let km = $state<number | null>(DEFAULTS.kmPerYear);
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

  const changed = $derived(
    homePrice !== country.electricity ||
      fuelPrice !== country[fuel] ||
      publicKwh !== (sourcePublic?.price ?? null),
  );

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
    const home = ok && valid(homePrice) ? evCostPer100(evConsumption!, homePrice!, losses) : null;
    const pub = ok && valid(publicKwh) ? evCostPer100(evConsumption!, publicKwh!, losses) : null;
    const combustion = ok && valid(fuelPrice) ? fuelCostPer100(fuelLitres!, fuelPrice!) : null;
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

  const invalid = (value: number | null) => (valid(value) ? '' : s('calc.invalid'));
  const perKwh = $derived(s('common.perKwh', { currency: symbol }));
  const barItems = $derived(
    [
      { label: s('calc.barHome'), value: rows[0].value },
      { label: fuelLabel, value: rows[2].value },
    ].map((item) => ({
      label: item.label,
      value: money(locale, item.value, country.currency),
    })),
  );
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
      <div class="fields cars">
        <SearchField
          id="calc-country"
          label={s('calc.country')}
          options={countries.map((item) => ({
            value: item.code,
            label: item.name,
            note: item.currency,
            keywords: item.aliases,
          }))}
          bind:value={code}
          emptyText={s('calc.noCountry')}
          openLabel={s('calc.openCountries')}
        />
        <SegmentField
          id="calc-fuel"
          label={s('calc.fuel')}
          options={[
            { value: 'euro95', label: s('calc.petrol') },
            { value: 'diesel', label: s('calc.diesel') },
            { value: 'lpg', label: s('calc.lpg') },
          ]}
          bind:value={() => fuel, (next) => (fuel = next as Fuel)}
        />
        <NumberField
          id="calc-ev"
          label={s('calc.ev')}
          unit={s('unit.kwh100')}
          min={1}
          max={60}
          step={0.1}
          error={invalid(evConsumption)}
          bind:value={evConsumption}
        />
        <NumberField
          id="calc-litres"
          label={s('calc.fuelCar')}
          unit={s('unit.l100')}
          min={1}
          max={40}
          step={0.1}
          error={invalid(fuelLitres)}
          bind:value={fuelLitres}
        />
        <NumberField
          id="calc-km"
          label={s('calc.km')}
          unit={s('unit.km')}
          whole
          step={500}
          bind:value={km}
        />
        <SliderField
          id="calc-losses"
          label={s('calc.losses')}
          max={40}
          step={1}
          format={(value) => `${value}%`}
          bind:value={losses}
        >
          {#snippet info()}
            <InfoTip label={s('calc.lossesInfo')} text={s('calc.lossesHint')} />
          {/snippet}
        </SliderField>
      </div>
    </fieldset>

    <fieldset>
      <legend>{s('calc.prices')}</legend>
      <div class="fields prices">
        <NumberField
          id="calc-home"
          label={s('calc.homePrice')}
          unit={perKwh}
          step={0.01}
          hint={country.electricity === null
            ? s('calc.noData')
            : s('calc.homeHint', {
                period: halfYear(country.electricityPeriod, s('common.halfYear')),
              })}
          bind:value={homePrice}
        />
        <NumberField
          id="calc-public"
          label={s('calc.publicPrice')}
          unit={perKwh}
          step={0.01}
          hint={sourcePublic
            ? s('calc.publicHintEipa', { date: sourcePublic.dateText })
            : s('calc.publicHintWaiting')}
          bind:value={publicKwh}
        />
        <NumberField
          id="calc-fuel-price"
          label={fuelLabel}
          unit={s('common.perLitre', { currency: symbol })}
          step={0.01}
          hint={country[fuel] === null
            ? s('calc.noData')
            : s('calc.fuelHint', { date: country.fuelDateText })}
          bind:value={fuelPrice}
        />
      </div>
      {#if changed}
        <button class="button secondary reset" type="button" onclick={fillFromSources}>
          {s('calc.reset')}
        </button>
      {/if}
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
<ResultBar target="result" items={barItems} linkLabel={s('calc.toResult')} />

<style>
  .calc {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
    gap: var(--s-6);
    align-items: start;
  }

  @media (max-width: 640px) {
    .cars {
      --field-min: 120px;
    }

    .cars > :global(.field:nth-child(-n + 2)),
    .cars > :global(.field:last-child) {
      grid-column: 1 / -1;
    }
  }

  @media (min-width: 1000px) {
    .prices {
      grid-template-columns: repeat(3, minmax(0, 1fr));
      column-gap: var(--s-4);
    }
  }

  .calc-result {
    position: sticky;
    top: 92px;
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

  @media (max-width: 900px) {
    .calc {
      grid-template-columns: 1fr;
    }

    .calc-result {
      position: static;
    }
  }
</style>
