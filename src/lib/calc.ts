/*
 * The cost formulas behind the calculators, kept free of any UI so they can
 * be tested directly.
 *
 * Electric cost per 100 km is the car's consumption times the price per kWh,
 * raised by the charging losses: the meter at the charger or at home counts
 * energy before the losses in the cable and the car's charger. Petrol cost is
 * consumption times the pump price. The trip plan drives until the battery
 * reaches the reserve, charges back to the chosen level, and on the last stop
 * buys only what is needed to arrive with the reserve intact.
 */

export function evCostPer100(consumptionKwh: number, pricePerKwh: number, lossesPercent: number) {
  return consumptionKwh * (1 + lossesPercent / 100) * pricePerKwh;
}

export function fuelCostPer100(litres: number, pricePerLitre: number) {
  return litres * pricePerLitre;
}

export function yearly(costPer100: number, kmPerYear: number) {
  return (costPer100 * kmPerYear) / 100;
}

export interface TripInput {
  distanceKm: number;
  batteryKwh: number;
  consumptionKwh: number;
  startPercent: number;
  chargeToPercent: number;
  reservePercent: number;
  lossesPercent: number;
  stopPrice: number | null;
  homePrice: number | null;
}

export interface TripStop {
  atKm: number;
  energyKwh: number;
  cost: number | null;
}

export interface TripPlan {
  feasible: boolean;
  energyKwh: number;
  startEnergyKwh: number;
  stops: TripStop[];
  stopsCost: number | null;
  homeCost: number | null;
  totalCost: number | null;
}

export function planTrip(input: TripInput): TripPlan {
  const perKm = input.consumptionKwh / 100;
  const usable = (percent: number) => (input.batteryKwh * percent) / 100;
  const lossFactor = 1 + input.lossesPercent / 100;
  const energyKwh = input.distanceKm * perKm;
  const startEnergyKwh = Math.max(0, usable(input.startPercent) - usable(input.reservePercent));
  const legEnergy = usable(input.chargeToPercent) - usable(input.reservePercent);
  const empty = {
    energyKwh,
    startEnergyKwh,
    stops: [],
    stopsCost: null,
    homeCost: null,
    totalCost: null,
  };
  if (perKm <= 0 || input.distanceKm <= 0 || input.batteryKwh <= 0) {
    return { feasible: false, ...empty };
  }
  if (legEnergy <= 0 && energyKwh > startEnergyKwh) {
    return { feasible: false, ...empty };
  }

  const stops: TripStop[] = [];
  let travelled = Math.min(input.distanceKm, startEnergyKwh / perKm);
  while (input.distanceKm - travelled > 1e-9 && stops.length < 100) {
    const remainingKwh = (input.distanceKm - travelled) * perKm;
    const bought = Math.min(legEnergy, remainingKwh);
    stops.push({
      atKm: travelled,
      energyKwh: bought,
      cost: input.stopPrice === null ? null : bought * lossFactor * input.stopPrice,
    });
    travelled += bought / perKm;
  }

  const stopsCost =
    input.stopPrice === null
      ? stops.length === 0
        ? 0
        : null
      : stops.reduce((sum, stop) => sum + (stop.cost ?? 0), 0);
  const homeEnergy = Math.min(startEnergyKwh, energyKwh);
  const homeCost = input.homePrice === null ? null : homeEnergy * lossFactor * input.homePrice;
  const totalCost = stopsCost === null || homeCost === null ? null : stopsCost + homeCost;
  return { feasible: true, energyKwh, startEnergyKwh, stops, stopsCost, homeCost, totalCost };
}
