/*
 * A small EIPA file set shaped like the examples in the register's reader
 * documentation (https://eipa.udt.gov.pl/reader/docs). The values are test
 * values only and never reach the published site.
 */

export const eipaFiles = {
  dictionary: {
    charging_mode: [
      { id: 3, name: 'Mode3-AC-3p' },
      { id: 4, name: 'Mode4-DC' },
    ],
    connector_interface: [
      { id: 2, name: 'CHADEMO' },
      { id: 5, name: 'IEC-62196-T2-COMBO' },
      { id: 6, name: 'IEC-62196-T2-F-NOCABLE' },
    ],
  },
  operator: { data: [{ id: 1, code: 'PL-AAA', name: 'Test Operator', short_name: 'Test' }] },
  pool: {
    data: [
      {
        id: 10,
        operator_id: 1,
        name: 'Test Pool',
        street: 'Testowa',
        house_number: '1',
        city: 'Łódź',
        latitude: 51.75,
        longitude: 19.45,
        operator_name: '',
      },
    ],
  },
  station: {
    data: [
      { id: 100, pool_id: 10, type: 'E', location: { city: 'Łódź', province: 'łódzkie' } },
      { id: 101, pool_id: 10, type: 'G', location: { city: 'Łódź' } },
    ],
  },
  point: {
    data: [
      {
        id: 1000,
        station_id: 100,
        charging_solutions: [{ mode: 3, power: 22 }],
        connectors: [{ interfaces: [6], power: 22 }],
      },
      {
        id: 1001,
        station_id: 100,
        charging_solutions: [{ mode: 4, power: 150 }],
        connectors: [{ interfaces: [5, 2], power: 150 }],
      },
    ],
  },
  dynamic: {
    data: [
      {
        point_id: 1000,
        prices: [
          { price: '1.89', unit: 'kWh', ts: '2026-11-30T10:00:00+01:00' },
          { price: '0.50', unit: 'min', ts: '2026-11-30T10:00:00+01:00' },
        ],
        status: { availability: 1, status: 1 },
      },
      {
        point_id: 1001,
        prices: [
          { price: '2.79', unit: 'kWh', ts: '2026-11-30T11:00:00+01:00' },
          { price: '2.59', unit: 'kWh', literal: 'promo', ts: '2026-11-30T09:00:00+01:00' },
        ],
        status: { availability: 1, status: 0 },
      },
    ],
    generated: '2026-11-30T12:00:00+01:00',
  },
};
