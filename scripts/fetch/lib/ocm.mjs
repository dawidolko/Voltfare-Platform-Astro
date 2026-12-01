/*
 * Normaliser for Open Charge Map POI answers (compact form) and its reference
 * data. It keeps what the map and the list need: position, title, town,
 * operator, connector types, maximum power, the operator's own cost text and
 * the data provider, whose attribution has to stay visible to the user.
 * Open Charge Map has no structured prices, so acPrice and dcPrice stay empty.
 */
import { round } from './snapshot.mjs';
import { slugify } from './stations.mjs';

function titles(list) {
  return new Map((list ?? []).map((item) => [item.ID, item.Title]));
}

export function providerLicences(reference) {
  return (reference.DataProviders ?? []).map((provider) => ({
    id: provider.ID,
    title: provider.Title,
    licence: provider.License ?? '',
    url: provider.WebsiteURL ?? '',
  }));
}

export function normaliseOcm(pois, reference) {
  const operators = titles(reference.Operators);
  const connections = titles(reference.ConnectionTypes);
  const providers = titles(reference.DataProviders);
  const stations = [];
  for (const poi of pois ?? []) {
    const address = poi.AddressInfo ?? {};
    if (!Number.isFinite(address.Latitude) || !Number.isFinite(address.Longitude)) continue;
    const connectors = new Set();
    let maxPower = 0;
    for (const connection of poi.Connections ?? []) {
      maxPower = Math.max(maxPower, Number(connection.PowerKW) || 0);
      const name = connections.get(connection.ConnectionTypeID);
      if (name) connectors.add(name);
    }
    const city = address.Town ?? '';
    stations.push({
      id: `ocm-${poi.ID}`,
      name: address.Title ?? '',
      operator: operators.get(poi.OperatorID) ?? '',
      address: address.AddressLine1 ?? '',
      city,
      citySlug: slugify(city),
      province: address.StateOrProvince ?? '',
      lat: round(address.Latitude, 5),
      lon: round(address.Longitude, 5),
      points: poi.NumberOfPoints ?? (poi.Connections ?? []).length,
      available: null,
      maxPower: maxPower || null,
      connectors: [...connectors].sort(),
      acPrice: null,
      dcPrice: null,
      costText: poi.UsageCost ?? '',
      provider: providers.get(poi.DataProviderID) ?? '',
      updated: poi.DateLastStatusUpdate ?? poi.DateLastVerified ?? null,
    });
  }
  stations.sort((a, b) => (a.id < b.id ? -1 : 1));
  return stations;
}
