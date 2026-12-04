<!--
  Trip cost planner. From the trip length, the car's battery and consumption
  and the chosen charging levels it lists the charging stops in order, with
  the energy to add and the cost of each, then the total against the same trip
  in a petrol car. The stop price comes from the EIPA DC median when that
  source is connected and is otherwise entered by the visitor.
-->
<script lang="ts">
  import { fuelCostPer100, planTrip } from '../../lib/calc';
  import { DEFAULTS } from '../../lib/defaults';
  import { currencySymbol, integer, money, number, type Lang } from '../../lib/format';

  interface Props {
    locale: Lang;
    strings: Record<string, string>;
    currency: string;
    homePrice: number | null;
    stopPrice: number | null;
    petrolPrice: number | null;
  }

  let { locale, strings, currency, homePrice, stopPrice, petrolPrice }: Props = $props();

  const s = (key: string, params: Record<string, string | number> = {}) =>
    (strings[key] ?? key).replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );

  const initialHome = () => homePrice;
  const initialStop = () => stopPrice;
  let distance = $state(DEFAULTS.tripDistance);
  let battery = $state(DEFAULTS.tripBattery);
  let consumption = $state(DEFAULTS.tripConsumption);
  let start = $state(DEFAULTS.tripStart);
  let chargeTo = $state(DEFAULTS.tripChargeTo);
  let reserve = $state(DEFAULTS.tripReserve);
  let home = $state<number | null>(initialHome());
  let stop = $state<number | null>(initialStop());
  let litres = $state(DEFAULTS.fuelLitres);

  const symbol = currencySymbol(locale, currency);
  const positive = (value: number | null) =>
    value !== null && Number.isFinite(value) && value > 0 ? value : null;

  const plan = $derived(
    planTrip({
      distanceKm: Number(distance) || 0,
      batteryKwh: Number(battery) || 0,
      consumptionKwh: Number(consumption) || 0,
      startPercent: Number(start) || 0,
      chargeToPercent: Number(chargeTo) || 0,
      reservePercent: Number(reserve) || 0,
      lossesPercent: DEFAULTS.lossesPercent,
      stopPrice: positive(stop),
      homePrice: positive(home),
    }),
  );

  const petrolCost = $derived(
    petrolPrice !== null && positive(litres) !== null
      ? (fuelCostPer100(litres, petrolPrice) * (Number(distance) || 0)) / 100
      : null,
  );
  const kwh = (value: number) => s('common.kwh', { value: number(locale, value, 1) });
</script>

<form class="trip" onsubmit={(event) => event.preventDefault()}>
  <div id="inputs">
    <fieldset>
      <legend>{s('trip.route')}</legend>
      <div class="fields">
        <div class="field">
          <label for="trip-distance">{s('trip.distance')}</label>
          <input
            id="trip-distance"
            type="number"
            inputmode="numeric"
            min="1"
            step="10"
            bind:value={distance}
          />
        </div>
        <div class="field">
          <label for="trip-battery">{s('trip.battery')}</label>
          <input
            id="trip-battery"
            type="number"
            inputmode="decimal"
            min="5"
            max="250"
            step="1"
            bind:value={battery}
          />
        </div>
        <div class="field">
          <label for="trip-consumption">{s('trip.consumption')}</label>
          <input
            id="trip-consumption"
            type="number"
            inputmode="decimal"
            min="5"
            max="60"
            step="0.5"
            bind:value={consumption}
          />
        </div>
        <div class="field">
          <label for="trip-litres">{s('trip.fuelLitres')}</label>
          <input
            id="trip-litres"
            type="number"
            inputmode="decimal"
            min="1"
            max="40"
            step="0.1"
            bind:value={litres}
          />
        </div>
      </div>
    </fieldset>
    <fieldset>
      <legend>{s('trip.charging')}</legend>
      <div class="fields">
        <div class="field">
          <label for="trip-start">{s('trip.start')}</label>
          <input
            id="trip-start"
            type="number"
            inputmode="numeric"
            min="1"
            max="100"
            step="5"
            bind:value={start}
          />
        </div>
        <div class="field">
          <label for="trip-charge">{s('trip.chargeTo')}</label>
          <input
            id="trip-charge"
            type="number"
            inputmode="numeric"
            min="1"
            max="100"
            step="5"
            bind:value={chargeTo}
          />
        </div>
        <div class="field">
          <label for="trip-reserve">{s('trip.reserve')}</label>
          <input
            id="trip-reserve"
            type="number"
            inputmode="numeric"
            min="0"
            max="50"
            step="5"
            bind:value={reserve}
          />
        </div>
        <div class="field">
          <label for="trip-stop-price">{s('trip.stopPrice', { unit: `${symbol}/kWh` })}</label>
          <input
            id="trip-stop-price"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            bind:value={stop}
            aria-describedby="trip-stop-hint"
          />
          <span class="hint" id="trip-stop-hint">
            {stopPrice === null ? s('calc.publicHintWaiting') : ''}
          </span>
        </div>
        <div class="field">
          <label for="trip-home-price">{s('trip.homePrice', { unit: `${symbol}/kWh` })}</label>
          <input
            id="trip-home-price"
            type="number"
            inputmode="decimal"
            min="0"
            step="0.01"
            bind:value={home}
          />
        </div>
      </div>
    </fieldset>
    <p class="hint">{s('trip.note')}</p>
  </div>

  <section class="trip-result page-section" id="plan" aria-labelledby="trip-plan-title">
    <h2 id="trip-plan-title">{s('trip.planTitle')}</h2>
    <div aria-live="polite">
      {#if !plan.feasible}
        <p class="warn">{s('trip.infeasible')}</p>
      {:else}
        <p class="muted">{s('trip.energy', { kwh: kwh(plan.energyKwh) })}</p>
        {#if plan.stops.length === 0}
          <p class="nostop">{s('trip.noStops')}</p>
        {:else}
          <ol class="stops">
            {#each plan.stops as item, index (index)}
              <li>
                <span class="stop-text">
                  {s('trip.stop', { km: integer(locale, item.atKm), kwh: kwh(item.energyKwh) })}
                </span>
                <span class="stop-cost">
                  {item.cost === null ? s('trip.unknownCost') : money(locale, item.cost, currency)}
                </span>
              </li>
            {/each}
          </ol>
        {/if}
        <dl class="totals">
          <div>
            <dt>{s('trip.homeCost')}</dt>
            <dd>{plan.homeCost === null ? '–' : money(locale, plan.homeCost, currency)}</dd>
          </div>
          <div>
            <dt>{s('trip.stopsCost')}</dt>
            <dd>
              {plan.stopsCost === null
                ? s('trip.unknownCost')
                : money(locale, plan.stopsCost, currency)}
            </dd>
          </div>
          <div class="total">
            <dt>{s('trip.total')}</dt>
            <dd>{plan.totalCost === null ? '–' : money(locale, plan.totalCost, currency)}</dd>
          </div>
        </dl>
        {#if petrolCost !== null}
          <p class="compare">
            {s('trip.fuelCompare', { cost: money(locale, petrolCost, currency) })}
          </p>
        {/if}
      {/if}
    </div>
  </section>
</form>

<style>
  .trip {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 1fr);
    gap: var(--s-6);
    align-items: start;
  }

  .hint {
    color: var(--muted);
    font-size: var(--t-sm);
  }

  .trip-result {
    position: sticky;
    top: 136px;
    background: var(--asphalt);
    color: var(--sign-text);
    border: 1px solid var(--asphalt-line);
    border-radius: var(--radius-card);
    padding: var(--s-5);
    box-shadow: var(--shadow-float);
    --muted: var(--sign-dim);
    --line: var(--asphalt-line);
    --warn: #ffc46b;
  }

  .trip-result :global(h2) {
    color: #ffffff;
    border-bottom: 1px solid var(--asphalt-line);
  }

  .stops {
    margin: 0 0 var(--s-4);
    padding: 0;
    list-style: none;
    counter-reset: stop;
    border-left: 2px dashed var(--lcd);
  }

  .stops li {
    counter-increment: stop;
    display: grid;
    gap: 2px;
    padding: var(--s-2) 0 var(--s-2) var(--s-5);
    position: relative;
  }

  .stops li::before {
    content: counter(stop);
    position: absolute;
    left: -13px;
    top: 10px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--lcd);
    color: var(--asphalt);
    font-family: var(--display);
    font-weight: 700;
    font-size: var(--t-xs);
    display: grid;
    place-items: center;
  }

  .stop-text {
    font-weight: 600;
  }

  .stop-cost {
    font-family: var(--display);
    font-weight: 700;
    font-size: var(--t-lg);
    color: var(--lcd);
  }

  .totals {
    margin: 0;
    display: grid;
    gap: var(--s-2);
    border-top: 1px solid var(--line);
    padding-top: var(--s-3);
  }

  .totals div {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: var(--s-3);
  }

  .totals dt {
    color: var(--sign-dim);
  }

  .totals dd {
    margin: 0;
    text-align: right;
    font-weight: 600;
  }

  .totals .total dt {
    color: #ffffff;
    font-weight: 700;
  }

  .totals .total dd {
    font-family: var(--display);
    font-weight: 700;
    font-size: var(--t-xl);
    line-height: 1;
    color: var(--lcd);
  }

  .compare {
    margin: var(--s-4) 0 0;
    padding-top: var(--s-3);
    border-top: 1px solid var(--line);
  }

  .warn {
    color: var(--warn);
    font-weight: 600;
  }

  .nostop {
    font-weight: 600;
  }

  @media (max-width: 900px) {
    .trip {
      grid-template-columns: 1fr;
    }

    .trip-result {
      position: static;
    }
  }
</style>
