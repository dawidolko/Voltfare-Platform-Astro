/*
 * Plug names for the connector codes the station registers use. EIPA sends
 * OCPI codes such as IEC-62196-T2-COMBO and Open Charge Map sends titles such
 * as "CCS (Type 2)"; both map to one short name a driver knows, the current
 * it carries and the outline drawn by ConnectorIcon; a socket and a tethered
 * cable of the same plug count as one. A code that matches nothing keeps its
 * original text and the generic plug outline.
 */

export type ConnectorShape = 'type2' | 'ccs2' | 'chademo' | 'type1' | 'ccs1' | 'tesla' | 'plug';

export interface ConnectorInfo {
  code: string;
  name: string;
  current: 'ac' | 'dc';
  shape: ConnectorShape;
}

const RULES: [RegExp, Omit<ConnectorInfo, 'code'>][] = [
  [/T2-COMBO|CCS \(Type 2\)/i, { name: 'CCS2', current: 'dc', shape: 'ccs2' }],
  [/T1-COMBO|CCS \(Type 1\)/i, { name: 'CCS1', current: 'dc', shape: 'ccs1' }],
  [/CHADEMO/i, { name: 'CHAdeMO', current: 'dc', shape: 'chademo' }],
  [/NACS|Tesla Supercharger/i, { name: 'NACS', current: 'dc', shape: 'tesla' }],
  [/Tesla \(Model S\/X\)/i, { name: 'Tesla', current: 'ac', shape: 'tesla' }],
  [/IEC-62196-T2|Type 2/i, { name: 'Type 2', current: 'ac', shape: 'type2' }],
  [/IEC-62196-T1|Type 1|J1772/i, { name: 'Type 1', current: 'ac', shape: 'type1' }],
  [/IEC-62196-T3/i, { name: 'Type 3', current: 'ac', shape: 'plug' }],
  [/IEC-309-2-DC/i, { name: 'CEE DC', current: 'dc', shape: 'plug' }],
  [/IEC-309|CEE 5 Pin|CEE 3 Pin/i, { name: 'CEE', current: 'ac', shape: 'plug' }],
  [/DOMESTIC-F|DOMESTIC-E|Schuko|CEE 7\/[45]/i, { name: 'Schuko', current: 'ac', shape: 'plug' }],
  [/CHINA-PART2/i, { name: 'GB/T', current: 'ac', shape: 'plug' }],
  [/CHINA-PART3/i, { name: 'GB/T DC', current: 'dc', shape: 'plug' }],
  [/Europlug|DOMESTIC-C/i, { name: 'Europlug', current: 'ac', shape: 'plug' }],
];

export function connector(code: string): ConnectorInfo {
  const trimmed = code.trim();
  for (const [pattern, info] of RULES) {
    if (pattern.test(trimmed)) return { code: trimmed, ...info };
  }
  return { code: trimmed, name: trimmed, current: 'ac', shape: 'plug' };
}

export function connectorList(codes: string[]): ConnectorInfo[] {
  const seen = new Map<string, ConnectorInfo>();
  for (const code of codes) {
    const info = connector(code);
    if (!seen.has(info.name)) seen.set(info.name, info);
  }
  return [...seen.values()].sort(
    (a, b) =>
      Number(a.current === 'ac') - Number(b.current === 'ac') || a.name.localeCompare(b.name),
  );
}
