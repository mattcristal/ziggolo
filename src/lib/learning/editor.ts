import { startupLines } from './blink';
import type { SymbolName } from '../sim/firmwareParser';
import type { CycleRecording } from '../sim/virtualBus';
import type { ParsedFirmwareConfig } from '../sim/types';

export const templateGuides = {
	dashboard: {
		title: 'Make a night light',
		intro: 'The board reads the room and changes the light color. It sends readings (telemetry) as labeled values in a format called JSON.',
		tryIt: 'Set the darkness limit above the room’s brightness. Run it and look for purple unless the heat warning is on.'
	},
	scan: {
		title: 'Find connected sensors',
		intro: 'The board calls out numbers called addresses. Each sensor on the shared wires (I2C) replies to its own number.',
		tryIt: 'Run the scan, then unplug a virtual sensor on My Board. Which address disappears?'
	},
	comfort: {
		title: 'Check room comfort',
		intro: 'The simulator combines light, temperature and humidity into a score out of 100. The light changes color with the score.',
		tryIt: 'Run it and compare the score in a bright office and a warm room.'
	},
	raw: {
		title: 'Look inside a sensor',
		intro: 'Sensors store numbers in small spaces called registers. The board reads groups of eight bits (bytes) before converting them to measurements.',
		tryIt: 'Run it and change the temperature. Look for changes in the bytes in the I2C monitor.'
	}
} satisfies Record<ParsedFirmwareConfig['mode'], { title: string; intro: string; tryIt: string }>;

export const settingsInfo = {
	LUX_DARK_THRESHOLD: { title: 'Darkness limit', unit: 'lux', key: 'luxDarkThreshold',
		description: 'Below this brightness the LED turns purple. Try 700 lux in the office.' },
	TEMP_WARN_C: { title: 'Heat warning', unit: '°C', key: 'tempWarnC',
		description: 'At or above this temperature the LED turns red, even in the dark.' },
	POLL_INTERVAL_MS: { title: 'Time between checks', unit: 'ms', key: 'pollIntervalMs',
		description: 'A shorter wait means more checks each second. Try halving the wait.' },
	BH1750_ADDR: { title: 'Light sensor address', unit: '', key: 'bh1750Addr',
		description: 'The board asks for light at this address. It must match the light sensor’s ADDR jumper.' },
	BME280_ADDR: { title: 'Weather sensor address', unit: '', key: 'bme280Addr',
		description: 'The board asks for temperature, humidity and pressure here. Match the weather sensor’s SDO jumper.' }
} satisfies Record<SymbolName, { title: string; unit: string; key: keyof ParsedFirmwareConfig; description: string }>;

export const hex = (n: number) => '0x' + n.toString(16).toUpperCase().padStart(2, '0');

export function explainCycle({ config, result }: CycleRecording) {
	const { sample, decision } = result;
	switch (decision.rule) {
		case 'scan': {
			const replies = result.transactions.filter(t => t.ack).map(t => hex(t.address));
			return replies.length ? 'Sensors replied at ' + replies.join(' and ') + '. Try unplugging a sensor on My Board.' : 'No sensors replied. Check the cables on My Board.';
		}
		case 'missing': return 'The program needs more sensor readings. Check the cables and addresses.';
		case 'comfort': return `Comfort score ${decision.score}/100 · ${decision.label}. The LED follows this score.`;
		case 'heat': return `${sample?.temp_c} °C reaches the ${config.tempWarnC} °C limit. The red warning takes priority over darkness.`;
		case 'dark': return `${sample?.lux} lux is below ${config.luxDarkThreshold} lux, so the LED turns purple.`;
		case 'default': return sample?.lux == null ? 'No heat warning. There’s no light reading to check, so the LED stays green.'
			: `${sample.lux} lux is at or above ${config.luxDarkThreshold} lux. With no heat warning, the LED is green.`;
	}
}

const instructions: [RegExp, string][] = [
	[/^\/\//, 'This is a comment. It explains the program to people and has no effect on the board.'],
	[/@import\(/, 'This brings code from another file into the program. The name to the left of the equals sign lets the rest of the program use it.'],
	[/^pub fn main\(/, 'The board starts the main part of your program here. It sets up the hardware before taking readings.'],
	[/^while \(true\)/, 'The board repeats the instructions inside these braces until it stops. Each trip through this loop is one cycle.'],
	[/^for \(0x08/, 'The scanner tries one address at a time. The example visits 0x08 through 0x77. The simulator checks the four possible addresses for this kit.'],
	[/^time\.sleep_ms/, 'The board waits before starting another cycle. The polling interval sets this wait in milliseconds.'],
	[/TEMP_WARN_C/, 'The program checks the temperature first. A reading equal to the limit already counts as hot.'],
	[/LUX_DARK_THRESHOLD/, 'The less-than sign means the light reading must be strictly below the limit for the LED to turn purple.'],
	[/\.GPIO\d+ =/, 'This assigns a job to a physical pin on the board. The program can then refer to that pin by name.'],
	[/\.readLux\(/, 'The light sensor reports brightness in lux. If it cannot reply, the program uses the fallback after catch.'],
	[/write_then_read_blocking/, 'The board sends the number of a storage location inside the sensor, then waits for the bytes stored there.'],
	[/\.read_blocking\(/, 'The board asks a sensor for bytes and waits for a reply. Open I2C to see the messages.'],
	[/\.write_blocking\(/, 'The board sends a command to a sensor. Open I2C to see the message.'],
	[/pins\.led\./, 'This controls the small red LED on the board. The multicolor LED is a separate light.'],
	[/^const /, 'This gives a value a name. The program can use that name again, but it cannot assign a different value to it.'],
	[/^var /, 'This gives a value a name. The program can change its value while it runs.'],
	[/^}/, 'This closing brace ends a group of instructions. Place the cursor next to it to highlight the matching opening brace.']
];

export function explainLine(text: string, mode: ParsedFirmwareConfig['mode']) {
	const line = text.trim();
	if (!line) return 'This blank line separates parts of the program. Select a line of code to explore it.';
	if (mode === 'comfort' && !line.startsWith('//') && /TEMP_WARN_C|LUX_DARK_THRESHOLD|score/.test(line)) {
		return 'This example illustrates a comfort score. The simulator uses a fixed formula based on temperature, humidity and light.';
	}
	const startup = startupLines.find(([code]) => code.trim() === line && line !== '}');
	if (startup) return startup[2];
	return instructions.find(([pattern]) => pattern.test(line))?.[1]
		?? 'This line is part of the example. Choose a highlighted number to explore a setting the simulator can change.';
}
