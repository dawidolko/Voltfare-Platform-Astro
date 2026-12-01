<!--
  Trip cost planner. From the trip length, the usable battery, consumption and
  the charging habits it lists each charging stop with the kilometre to stop
  at, the energy to add and its cost, then totals the trip and compares it with
  a petrol car on this week's Polish petrol price. The stop price is filled
  from the EIPA DC median when that source is connected and is otherwise left
  for the visitor to enter, so no cost is shown that the data cannot support.
-->
<script lang="ts">
  import { fuelCostPer100, planTrip } from '../../lib/calc';
  import { DEFAULTS } from '../../lib/defaults';
  import { currencySymbol, money, number, type Lang } from '../../lib/format';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    currency: string;
    homePrice: number | null;
    stopPrice: number | null;
    petrolPrice: number | null;
    stopHint: string;
  }

  let { locale, strings, currency, homePrice, stopPrice, petrolPrice, stopHint }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

  const startValues = () => ({ home: homePrice, stop: stopPrice });
  let distance = $state(DEFAULTS.tripDistance);
  let battery = $state(DEFAULTS.tripBattery);
  let consumption = $state(DEFAULTS.tripConsumption);
  let start = $state(DEFAULTS.tripStart);
  let chargeTo = $state(DEFAULTS.tripChargeTo);
  let reserve = $state(DEFAULTS.tripReserve);
  let losses = $state(DEFAULTS.lossesPercent);
  let home = $state<number | null>(startValues().home);
  let stop = $state<number | null>(startValues().stop);
  let litres = $state(DEFAULTS.fuelLitres);

  const symbol = $derived(currencySymbol(locale, currency));
  const price = (value: number | null) =>
    value !== null && Number.isFinite(value) && value > 0 ? value : null;
  const plan = $derived(
    planTrip({
      distanceKm: Number(distance) || 0,
      batteryKwh: Number(battery) || 0,
      consumptionKwh: Number(consumption) || 0,
      startPercent: Math.min(100, Number(start) || 0),
      chargeToPercent: Math.min(100, Number(chargeTo) || 0),
      reservePercent: Math.max(0, Number(reserve) || 0),
      lossesPercent: Math.max(0, Number(losses) || 0),
      stopPrice: price(stop),
      homePrice: price(home),
    }),
  );
  const petrolCost = $derived(
    petrolPrice === null || !(litres > 0)
      ? null
      : (fuelCostPer100(litres, petrolPrice) * (Number(distance) || 0)) / 100,
  );
  const kwh = (value: number) => s('common.kwh', { value: number(locale, value, 1) });
</script>

<form class="trip" onsubmit={(event) => event.preventDefault()}>
  <div>
    <fieldset>
      <legend>{s('trip.route')}</legend>
      <div class="fields">
        <div class="field">
          <label for="trip-distance">{s('trip.distance')}</label>
          <input id="trip-distance" type="number" inputmode="numeric" min="1" max="5000" step="10" bind:value={distance} />
        </div>
        <div class="field">
          <label for="trip-battery">{s('trip.battery')}</label>
          <input id="trip-battery" type="number" inputmode="decimal" min="5" max="250" step="1" bind:value={battery} />
        </div>
        <div class="field">
          <label for="trip-consumption">{s('trip.consumption')}</label>
          <input id="trip-consumption" type="number" inputmode="decimal" min="5" max="60" step="0.5" bind:value={consumption} />
        </div>
        <div class="field">
          <label for="trip-litres">{s('trip.fuelLitres')}</label>
          <input id="trip-litres" type="number" inputmode="decimal" min="1" max="40" step="0.1" bind:value={litres} />
        </div>
      </div>
    </fieldset>
    <fieldset>
      <legend>{s('trip.charging')}</legend>
      <div class="fields">
        <div class="field">
          <label for="trip-start">{s('trip.start')}</label>
          <input id="trip-start" type="number" inputmode="numeric" min="0" max="100" step="5" bind:value={start} />
        </div>
        <div class="field">
          <label for="trip-charge">{s('trip.chargeTo')}</label>
          <input id="trip-charge" type="number" inputmode="numeric" min="0" max="100" step="5" bind:value={chargeTo} />
        </div>
        <div class="field">
          <label for="trip-reserve">{s('trip.reserve')}</label>
          <input id="trip-reserve" type="number" inputmode="numeric" min="0" max="50" step="5" bind:value={reserve} />
        </div>
        <div class="field">
          <label for="trip-losses">{s('calc.losses')}</label>
          <input id="trip-losses" type="number" inputmode="numeric" min="0" max="40" step="1" bind:value={losses} />
        </div>
        <div class="field">
          <label for="trip-stop-price">{s('trip.stopPrice', { unit: `${symbol}/kWh` })}</label>
          <input id="trip-stop-price" type="number" inputmode="decimal" min="0" step="0.01" bind:value={stop} aria-describedby="trip-stop-hint" />
          <span class="hint" id="trip-stop-hint">{stopHint}</span>
        </div>
        <div class="field">
          <label for="trip-home-price">{s('trip.homePrice', { unit: `${symbol}/kWh` })}</label>
          <input id="trip-home-price" type="number" inputmode="decimal" min="0" step="0.01" bind:value={home} />
        </div>
      </div>
    </fieldset>
  </div>

  <section class="trip-plan" aria-labelledby="trip-plan-title">
    <h2 id="trip-plan-title">{s('trip.planTitle')}</h2>
    <div aria-live="polite">
      {#if !plan.feasible}
        <p class="warn">{s('trip.infeasible')}</p>
      {:else}
        <p class="muted">{s('trip.energy', { kwh: kwh(plan.energyKwh) })}</p>
        {#if plan.stops.length === 0}
          <p class="strong">{s('trip.noStops')}</p>
        {:else}
          <ol class="stops">
            {#each plan.stops as item, index (index)}
              <li>
                <span class="stop-km">{s('common.km', { value: number(locale, item.atKm, 0) })}</span>
                <span class="stop-text">{s('trip.stop', { km: number(locale, item.atKm, 0), kwh: kwh(item.energyKwh) })}</span>
                <span class="stop-cost">{item.cost === null ? s('trip.unknownCost') : money(locale, item.cost, currency)}</span>
              </li>
            {/each}
          </ol>
        {/if}
        <dl class="totals">
          <div><dt>{s('trip.homeCost')}</dt><dd>{plan.homeCost === null ? '–' : money(locale, plan.homeCost, currency)}</dd></div>
          <div><dt>{s('trip.stopsCost')}</dt><dd>{plan.stopsCost === null ? '–' : money(locale, plan.stopsCost, currency)}</dd></div>
          <div class="total"><dt>{s('trip.total')}</dt><dd>{plan.totalCost === null ? '–' : money(locale, plan.totalCost, currency)}</dd></div>
        </dl>
        {#if petrolCost !== null}
          <p class="compare">{s('trip.fuelCompare', { cost: money(locale, petrolCost, currency) })}</p>
        {/if}
      {/if}
    </div>
    <p class="hint small">{s('trip.note')}</p>
  </section>
</form>

<style>
  .trip {
    display: grid;
    grid-template-columns: minmax(0, 1.3fr) minmax(280px, 1fr);
    gap: 32px;
    align-items: start;
  }

  .trip-plan {
    background: var(--paper);
    border: 2px solid var(--ink);
    border-radius: var(--radius);
    padding: 20px;
    position: sticky;
    top: 16px;
  }

  .stops {
    list-style: none;
    margin: 0 0 18px;
    padding: 0 0 0 18px;
    border-left: 4px solid var(--volt);
    display: grid;
    gap: 14px;
  }

  .stops li {
    display: grid;
    gap: 2px;
    position: relative;
  }

  .stops li::before {
    content: '';
    position: absolute;
    left: -27px;
    top: 6px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--paper);
    border: 3px solid var(--ink);
  }

  .stop-km {
    font-family: var(--display);
    font-weight: 800;
    font-size: 1.6rem;
    line-height: 1;
  }

  .stop-cost {
    font-weight: 700;
  }

  .totals {
    margin: 0;
    display: grid;
    gap: 6px;
    border-top: 1px solid var(--line);
    padding-top: 12px;
  }

  .totals div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }

  .totals dd {
    margin: 0;
    font-weight: 700;
  }

  .totals .total {
    font-size: 1.25rem;
    border-top: 2px solid var(--ink);
    padding-top: 8px;
  }

  .compare {
    margin-top: 14px;
    font-weight: 600;
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  .strong {
    font-weight: 700;
  }

  .hint,
  .muted {
    color: var(--muted);
  }

  @media (max-width: 900px) {
    .trip {
      grid-template-columns: 1fr;
    }

    .trip-plan {
      position: static;
    }
  }
</style>
