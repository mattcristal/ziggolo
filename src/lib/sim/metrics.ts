/**
 * Derived meteorological & ergonomic metrics from BME280 + BH1750 sensor readings.
 */

export function computeDewPointC(tempC: number, humPct: number): number {
  const rh = Math.max(1, Math.min(100, humPct));
  const a = 17.625;
  const b = 243.04;
  const gamma = Math.log(rh / 100) + (a * tempC) / (b + tempC);
  return Number(((b * gamma) / (a - gamma)).toFixed(1));
}

export function computeAltitudeMeters(pressHpa: number, seaLevelHpa = 1013.25): number {
  const ratio = Math.max(0.1, pressHpa / seaLevelHpa);
  return Number((44330 * (1 - Math.pow(ratio, 0.1903))).toFixed(1));
}

export function classifyLight(lux: number): { label: string; color: string } {
  if (lux < 10) return { label: 'Pitch Dark', color: '#818cf8' };
  if (lux < 80) return { label: 'Dim / Night', color: '#6366f1' };
  if (lux < 300) return { label: 'Indoor Ambient', color: '#38bdf8' };
  if (lux < 1000) return { label: 'Bright Desk', color: '#10d694' };
  if (lux < 10000) return { label: 'Overcast / Window', color: '#f7a41d' };
  return { label: 'Direct Sunlight', color: '#fb7185' };
}

export function classifyPressure(pressHpa: number): string {
  if (pressHpa < 995) return 'Storm / Low';
  if (pressHpa < 1009) return 'Unsettled';
  if (pressHpa <= 1022) return 'Fair / Stable';
  return 'High Pressure';
}

export interface ComfortReport {
  score: number; // 0..100
  label: string;
  color: string;
  rgb: { r: number; g: number; b: number };
  reasons: string[];
}

export function computeWorkspaceComfort(tempC: number, humPct: number, lux: number): ComfortReport;
export function computeWorkspaceComfort(tempC: number | null, humPct: number | null, lux: number | null): ComfortReport | null;
export function computeWorkspaceComfort(
  tempC: number | null,
  humPct: number | null,
  lux: number | null
): ComfortReport | null {
  if (tempC === null || humPct === null || lux === null) return null;
  let score = 100;
  const reasons: string[] = [];

  if (tempC < 19) {
    const pen = Math.min(35, (19 - tempC) * 4.5);
    score -= pen;
    reasons.push(`Chilly (${tempC.toFixed(1)}°C)`);
  } else if (tempC > 25) {
    const pen = Math.min(40, (tempC - 25) * 5.0);
    score -= pen;
    reasons.push(`Warm (${tempC.toFixed(1)}°C)`);
  }

  if (humPct < 35) {
    score -= Math.min(25, (35 - humPct) * 0.9);
    reasons.push(`Dry air (${humPct.toFixed(0)}%)`);
  } else if (humPct > 65) {
    score -= Math.min(30, (humPct - 65) * 1.1);
    reasons.push(`Humid (${humPct.toFixed(0)}%)`);
  }

  if (lux < 120) {
    score -= Math.min(22, ((120 - lux) / 120) * 22);
    reasons.push(`Low desk light (${Math.round(lux)} lx)`);
  } else if (lux > 5000) {
    score -= Math.min(20, ((lux - 5000) / 15000) * 20);
    reasons.push(`High glare (${Math.round(lux)} lx)`);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  if (reasons.length === 0) reasons.push('Readings are within the suggested ranges');

  if (score >= 80) {
    return {
      score,
      label: 'Optimal',
      color: '#10d694',
      rgb: { r: 16, g: 214, b: 148 },
      reasons,
    };
  }
  if (score >= 55) {
    return {
      score,
      label: 'Moderate',
      color: '#f7a41d',
      rgb: { r: 247, g: 164, b: 29 },
      reasons,
    };
  }
  return {
    score,
    label: 'Alert',
    color: '#fb4e6a',
    rgb: { r: 251, g: 78, b: 106 },
    reasons,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const h = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  const n = parseInt(match[1], 16);
  return {
    r: (n >> 16) & 0xff,
    g: (n >> 8) & 0xff,
    b: n & 0xff,
  };
}

export function formatHexBytes(bytes: number[]): string {
  if (bytes.length === 0) return '—';
  return bytes.map((b) => '0x' + (b & 0xff).toString(16).toUpperCase().padStart(2, '0')).join(' ');
}
