import { FIRMWARE_EXAMPLES } from './presets';
import type { FirmwareMode, ParsedFirmwareConfig } from './types';

function parseFiniteFloat(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

function parseFiniteInt(
  raw: string | undefined,
  radix: number,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, radix);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, Math.min(max, parsed));
}

export function parseFirmwareSource(
  source: string,
  fallbackMode: FirmwareMode = 'dashboard'
): ParsedFirmwareConfig {
  let mode: FirmwareMode = fallbackMode;
  if (/for\s*\(\s*0x08\.\.0x78\s*\)|i2c_scan|Bus Scanner/i.test(source)) {
    mode = 'scan';
  } else if (/Register Inspector|0xD0 == 0x60|register_dump/i.test(source)) {
    mode = 'raw';
  } else if (/Comfort Beacon|comfort score/i.test(source)) {
    mode = 'comfort';
  } else if (/BH1750_ADDR|BME280_ADDR|usb_cdc|usbWriteAll/i.test(source)) {
    mode = 'dashboard';
  }

  const pollMatch =
    source.match(/POLL_INTERVAL_MS[^=]*=\s*(\d+)/) ??
    source.match(/sleepWhileServicingUsb\((\d+)\)/) ??
    source.match(/sleep_ms\((\d+)\)/);
  const pollIntervalMs = parseFiniteInt(pollMatch?.[1], 10, 800, 200, 5000);

  const bhMatch = source.match(/BH1750_ADDR[^=]*=\s*0x([0-9a-fA-F]+)/);
  const bh1750Addr = parseFiniteInt(bhMatch?.[1], 16, 0x23, 0x08, 0x77);

  const bmeMatch = source.match(/BME280_ADDR[^=]*=\s*0x([0-9a-fA-F]+)/);
  const bme280Addr = parseFiniteInt(bmeMatch?.[1], 16, 0x76, 0x08, 0x77);

  const tempWarnMatch = source.match(/TEMP_WARN_C[^=]*=\s*(-?\d+(?:\.\d+)?)/);
  const tempWarnC = parseFiniteFloat(tempWarnMatch?.[1], 28.0, -40, 85);

  const luxDarkMatch = source.match(/LUX_DARK_THRESHOLD[^=]*=\s*(\d+(?:\.\d+)?)/);
  const luxDarkThreshold = parseFiniteFloat(luxDarkMatch?.[1], 80.0, 0, 65535);

  return {
    mode,
    pollIntervalMs,
    bh1750Addr,
    bme280Addr,
    tempWarnC,
    luxDarkThreshold,
  };
}


const limits = {
  POLL_INTERVAL_MS: [200, 5000],
  LUX_DARK_THRESHOLD: [0, 65535],
  TEMP_WARN_C: [-40, 85],
  BH1750_ADDR: [8, 119],
  BME280_ADDR: [8, 119],
} as const;
export type SymbolName = keyof typeof limits;

export function valueError(name: SymbolName, raw: string) {
  const [min, max] = limits[name];
  const address = name.endsWith('_ADDR');
  raw = raw.trim();
  const pattern = address ? /^0x[\da-f]+$/i : name === 'POLL_INTERVAL_MS' ? /^\d+$/ : /^-?\d+(?:\.\d+)?$/;
  if (!pattern.test(raw) || Number(raw) < min || Number(raw) > max) {
    const message = address ? 'Use a sensor address from 0x08 to 0x77. Try 0x23 for light or 0x76 for weather.'
      : name === 'POLL_INTERVAL_MS' ? 'Enter a whole number from 200 to 5000. Try 400.'
      : `This value needs to be a number from ${min} to ${max}. Try ${name === 'TEMP_WARN_C' ? 30 : 700}.`;
    return { message, detail: `${name} = ${raw || '(empty)'} • expected ${address ? 'hexadecimal u7' : name === 'POLL_INTERVAL_MS' ? 'u32' : 'f32'} in [${min}, ${max}]` };
  }
}

// Compare against the actual sketches. Ignore line comments and indentation,
// preserving strings, operators, and statement boundaries.
function sketch(source: string) {
  const values = new Map<SymbolName, string>();
  const body = source.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*/g, match => match.startsWith('//') ? '' : match)
    .split('\n').map(line => line.trim()).filter(Boolean).join('\n')
    .replace(/^pub const (\w+): (u7|u32|f32)\s*=\s*([^;\n]*);/gm,
      (line, key: SymbolName, type, raw) => {
        if (!Object.hasOwn(limits, key)) return line;
        values.set(key, raw.trim());
        return `pub const ${key}: ${type} = ?;`;
      });
  return { body, values };
}
const templates = FIRMWARE_EXAMPLES.map(example => ({ example, ...sketch(example.code) }));

export function inspectFirmware(source: string) {
  const { body, values } = sketch(source);
  const template = templates.find(item => item.body === body);
  if (!template) return { error: {
    message: 'The simulator understands the four examples and their named settings. Keep the example instructions intact and change only the values. Check for missing semicolons.',
    detail: 'Unsupported sketch or declaration. Source differs from all supported MicroZig templates.'
  }};
  for (const [name, raw] of values) {
    const error = valueError(name, raw);
    if (error) return { error };
    if (template.example.mode === 'comfort' && (name === 'TEMP_WARN_C' || name === 'LUX_DARK_THRESHOLD')
      && Number(raw) !== Number(template.values.get(name))) {
      return { error: { message: 'The comfort score uses fixed rules. Choose Sensor Telemetry to change the warning limits.',
        detail: `${name} is ignored by computeWorkspaceComfort.` } };
    }
  }
  // Parse only verified declarations. Comments must never select a mode or supply a value.
  const declarations = Array.from(values, ([name, raw]) => `const ${name} = ${raw.replace(/^0X/, '0x')};`).join('\n');
  const config = parseFirmwareSource(declarations, template.example.mode);
  config.mode = template.example.mode;
  return { config, example: template.example };
}
