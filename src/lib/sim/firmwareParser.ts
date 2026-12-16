import { FIRMWARE_EXAMPLES } from './presets';
import type { FirmwareExample, FirmwareMode, ParsedFirmwareConfig } from './types';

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


export const limits = {
  POLL_INTERVAL_MS: [200, 5000],
  LUX_DARK_THRESHOLD: [0, 65535],
  TEMP_WARN_C: [-40, 85],
  BH1750_ADDR: [8, 119],
  BME280_ADDR: [8, 119],
} as const;
export type SymbolName = keyof typeof limits;

const suggestedValues: Record<SymbolName, string> = {
  BH1750_ADDR: '0x23', BME280_ADDR: '0x76', POLL_INTERVAL_MS: '400', TEMP_WARN_C: '30', LUX_DARK_THRESHOLD: '700',
};

export function valueError(name: SymbolName, raw: string) {
  const [min, max] = limits[name];
  const address = name.endsWith('_ADDR');
  raw = raw.trim();
  const pattern = address ? /^0x[\da-f]+$/i : name === 'POLL_INTERVAL_MS' ? /^\d+$/ : /^-?\d+(?:\.\d+)?$/;
  if (!pattern.test(raw) || Number(raw) < min || Number(raw) > max) {
    const fix = suggestedValues[name];
    const message = address ? `Use a sensor address from 0x08 to 0x77. Try ${fix}.`
      : name === 'POLL_INTERVAL_MS' ? `Enter a whole number from 200 to 5000 milliseconds. Try ${fix} for 2.5 checks per second.`
      : `This value needs to be a number from ${min} to ${max}. Try ${fix}.`;
    return { message, fix, detail: `${name} = ${raw || '(empty)'} • expected ${address ? 'hexadecimal u7' : name === 'POLL_INTERVAL_MS' ? 'u32' : 'f32'} in [${min}, ${max}]` };
  }
}

export interface SourceRange {
  from: number;
  to: number;
  line: number;
}

export interface Setting extends SourceRange {
  name: SymbolName;
  raw: string;
}

export interface FirmwareIssue extends SourceRange {
  message: string;
  detail: string;
  fix?: string;
  action?: string;
}

export function fixedSetting(mode: FirmwareMode, name: SymbolName) {
  return mode === 'comfort' && (name === 'TEMP_WARN_C' || name === 'LUX_DARK_THRESHOLD');
}

// Preserve source offsets for navigation, lint marks and edits. Skip comments,
// but keep // inside strings and keep every instruction in the comparison.
function sketch(source: string) {
  const values = new Map<SymbolName, Setting>();
  const lines: (SourceRange & { text: string; signature: string })[] = [];
  let offset = 0;
  for (const [index, original] of source.split('\n').entries()) {
    const start = offset;
    offset += original.length + 1;
    const text = original.replace(/"(?:\\.|[^"\\])*"|\/\/.*/g, part => part.startsWith('//') ? '' : part).trim();
    if (!text) continue;
    const from = start + original.indexOf(text);
    const line = index + 1;
    const signature = text.replace(/^(pub const (\w+): (u7|u32|f32)\s*=\s*)([^;]*);/,
      (match, prefix, name: SymbolName, type, value: string) => {
        if (!Object.hasOwn(limits, name)) return match;
        const raw = value.trim();
        const pos = from + prefix.length;
        values.set(name, { name, raw, line, from: pos, to: pos + raw.length });
        return `pub const ${name}: ${type} = ?;`;
      });
    lines.push({ from, to: from + text.length, line, text, signature });
  }
  return { body: lines.map(l => l.signature).join('\n'), values, lines };
}

const templates = FIRMWARE_EXAMPLES.map(example => ({ example, ...sketch(example.code) }));

function mismatch(source: string, lines: ReturnType<typeof sketch>['lines'], template: typeof templates[number]): FirmwareIssue {
  const expected = template.lines;
  let i = 0;
  while (lines[i] && lines[i].signature === expected[i]?.signature) i++;
  const actual = lines[i];
  const wanted = expected[i];
  const end = { line: source.split('\n').length, from: source.length, to: source.length };
  if (actual && wanted && (actual.text + ';' === wanted.text ||
    (wanted.signature.endsWith(' = ?;') && actual.text.startsWith(wanted.text.split('=')[0]) && !actual.text.includes(';')))) {
    return { line: actual.line, from: actual.to, to: actual.to, fix: ';', action: 'Add semicolon',
      message: 'Add a semicolon at the end of this instruction.', detail: wanted.text };
  }
  if (wanted && (!actual || actual.signature === expected[i + 1]?.signature)) {
    const at = actual ?? end;
    return { line: at.line, from: at.from, to: at.from, action: 'Insert line',
      fix: actual ? wanted.text + '\n' : '\n' + wanted.text,
      message: 'This example needs a missing instruction. Insert it here.', detail: wanted.text };
  }
  const extra = !wanted || lines[i + 1]?.signature === wanted.signature;
  return { ...(actual ?? end), message: 'This instruction is outside the simulated example. You can change the highlighted values or build custom Zig separately.',
    detail: extra ? 'Extra instruction in ' + template.example.filename : wanted.text,
    fix: extra ? '' : wanted.text, action: extra ? 'Remove instruction' : 'Restore line' };
}

type Inspection = { settings: Setting[] } & (
  | { lines: SourceRange[]; config: ParsedFirmwareConfig; example: FirmwareExample; error?: never }
  | { config?: never; example?: never; error: FirmwareIssue }
);

export function inspectFirmware(source: string, preferredId?: string): Inspection {
  const { body, values, lines } = sketch(source);
  const template = templates.find(item => item.body === body);
  const settings = Array.from(values.values());
  if (!template) {
    const preferred = templates.find(item => item.example.id === preferredId) ?? templates[0];
    return { settings, error: mismatch(source, lines, preferred) };
  }
  for (const setting of settings) {
    const { name, raw } = setting;
    const error = valueError(name, raw);
    if (error) return { settings, error: { ...setting, ...error, action: 'Use ' + error.fix } };
    const original = template.values.get(name)!.raw;
    if (fixedSetting(template.example.mode, name) && Number(raw) !== Number(original)) {
      return { settings, error: { ...setting, message: 'The comfort score uses fixed rules. Choose Sensor Telemetry to change the warning limits.',
        detail: `${name} is ignored by computeWorkspaceComfort.`, fix: original, action: 'Restore value' } };
    }
  }
  const read = (key: SymbolName, fallback: number) => Number(values.get(key)?.raw ?? fallback);
  const config: ParsedFirmwareConfig = {
    mode: template.example.mode,
    pollIntervalMs: read('POLL_INTERVAL_MS', 800),
    tempWarnC: read('TEMP_WARN_C', 28),
    luxDarkThreshold: read('LUX_DARK_THRESHOLD', 80),
    bh1750Addr: read('BH1750_ADDR', 0x23),
    bme280Addr: read('BME280_ADDR', 0x76),
  };
  return { lines, config, settings, example: template.example };
}
