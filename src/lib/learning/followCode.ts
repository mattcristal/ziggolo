import type { PartId } from '../data/rp2350';
import { inspectFirmware, type SourceRange } from '../sim/firmwareParser';
import { formatHexBytes } from '../sim/metrics';
import type { NumberType } from './values';
import type { CycleRecording, NewI2CTransaction, SampledEnvironment } from '../sim/virtualBus';
import { address, ledColor, trialCycle } from './howItWorks';

interface Value {
	name: string;
	value: string;
	kind: 'Constant' | 'Measurement' | 'Derived';
	description: string;
	changed: boolean;
	number?: { type: NumberType; value: number };
}

interface Operation {
	range: SourceRange;
	part: PartId;
	title: string;
	explanation: string;
	focus: string[];
	values: Value[];
	led?: string;
	reply?: boolean;
	messages?: NewI2CTransaction[];
}

export interface Walkthrough {
	program: string;
	source: string;
	steps: Operation[];
	cycle: CycleRecording;
	loopStart: number;
}

export function nextPass(previous: Walkthrough, changes: Partial<SampledEnvironment>, cable: 'same' | 'none' | 'light' | 'both') {
	const { source, cycle } = previous;
	const wiring = { ...cycle.wiring };
	if (cable !== 'same') {
		wiring.cable1Connected = cable !== 'none';
		wiring.cable2Connected = cable === 'both';
	}
	const trial = trialCycle(cycle, changes, cycle.config.luxDarkThreshold, wiring, cycle.result.redLedOn);
	const checked = inspectFirmware(source);
	if (checked.error) return 'This source is no longer available.';
	return walkthrough(source, trial, checked);
}

export function followCode(source: string, cycle: CycleRecording | null): Walkthrough | string {
	// CodeMirror represents every line break as one character.
	source = source.replaceAll('\r\n', '\n');
	const checked = inspectFirmware(source);
	if (checked.error) return 'Fix the highlighted code first. Only the example instructions can be matched to a recording.';
	const { example, config } = checked;
	if (example.mode === 'comfort') return 'The simulator scores comfort differently from this example. Choose Sensor Telemetry to follow a comparison.';
	if (!cycle || cycle.lightOnly || cycle.flashedCode?.replaceAll('\r\n', '\n') !== source ||
		Object.entries(config).some(([key, value]) => cycle.config[key as keyof typeof config] !== value)) {
		return 'Flash & Run this draft and wait for a matching virtual board reading.';
	}

	return walkthrough(source, cycle, checked);
}

function walkthrough(source: string, cycle: CycleRecording, checked: Extract<ReturnType<typeof inspectFirmware>, { config: unknown }>): Walkthrough | string {
	const { example, config, lines } = checked;
	const { decision, sample, transactions, redLedOn } = cycle.result;
	const color = ledColor(cycle);
	const steps: Operation[] = [];
	const values: Value[] = [];
	let led: string | undefined;
	let mapped = true;
	function add(name: string, value: string, description: string, kind: Value['kind'] = 'Derived', number?: Value['number']) {
		values.push({ name, value, description, kind, number, changed: kind !== 'Constant' });
	}
	function step(prefix: string, target: PartId | { reply: boolean }, title: string, explanation: string, ...focus: string[]) {
		// Parser ranges exclude comments, including commented copies of a real operation.
		const matches = lines.filter(r => source.slice(r.from, r.to).startsWith(prefix));
		if (matches.length !== 1) {
			mapped = false;
			return;
		}
		const hardware = typeof target === 'string' ? { part: target } : { part: 'i2c' as const, reply: target.reply };
		steps.push({ range: matches[0], title, explanation, ...hardware, focus, led, values: values.map(v => ({ ...v })) });
		for (const v of values) v.changed = false;
	}
	function attachMessages(messages: NewI2CTransaction[]) {
		if (mapped && messages.length) steps[steps.length - 1].messages = messages;
	}
	function pixel() {
		led = color.hex;
		add('NeoPixel', color.name + ' ' + led, 'Color on the virtual board');
	}
	add('POLL_INTERVAL_MS', config.pollIntervalMs + ' ms', 'Time between polls', 'Constant', { type: 'u32', value: config.pollIntervalMs });
	if (example.mode === 'dashboard') {
		add('TEMP_WARN_C', config.tempWarnC + ' °C', 'At or above this limit, heat wins', 'Constant', { type: 'f32', value: config.tempWarnC });
		add('LUX_DARK_THRESHOLD', config.luxDarkThreshold + ' lux', 'Below this limit, the room is dark', 'Constant', { type: 'f32', value: config.luxDarkThreshold });
	}
	step('pub const POLL_INTERVAL_MS', 'flash', 'Read the settings', 'Flash memory holds the program. Its fixed settings are called constants. This one sets the delay between readings.', 'POLL_INTERVAL_MS');
	let loopStart = steps.length;
	if (example.mode === 'dashboard') {
		step('pub fn main()', 'core0', 'Enter the main function', 'A function groups instructions under one name. At startup, main sets up the pins and sensors before the loop begins.');
		loopStart = steps.length;
		step('while (true)', 'core0', 'Start a pass through the loop', 'A loop repeats a group of instructions. This one keeps running while the board has power and the program is active.');
	}
	add('LED state', decision.rule === 'scan' ? 'Pulse (' + cycle.result.turnOffLedAfterMs + ' ms)' : redLedOn ? 'On' : 'Off', 'Small red light on the board');
	if (decision.rule === 'scan') {
		step('pins.led.put(1)', 'gpio', 'Signal a scan', 'The red LED flashes briefly while the board looks for devices.', 'LED state');
		const replies = transactions.filter(t => t.ack).map(t => address(t.address));
		step('if (i2c1.read_blocking', { reply: decision.count > 0 }, 'Listen for replies', 'The simulator checks four possible sensor addresses over the shared I²C wires. ' +
			(replies.length ? 'Replies came from ' + replies.join(' and ') + '.' : 'No device replied.'));
		attachMessages(transactions);
		add('found', String(decision.count), 'Number of devices that replied', 'Derived', { type: 'u8', value: decision.count });
		pixel();
		step('uart_writer.interface.print("Found', 'core0', 'Report the count', `The program reports ${decision.count} ${decision.count === 1 ? 'device' : 'devices'}. The simulator shows this count in ${color.name.toLowerCase()} on the NeoPixel.`, 'found', 'NeoPixel');
	} else if (sample && example.mode === 'raw') {
		step('pins.led.toggle()', 'gpio', 'Toggle the LED', 'The small red light switches state on each pass through the loop.', 'LED state');
		for (const [name, prefix, register, sensor] of [
			['bme_raw', '_ = i2c1.write_then_read_blocking', 0xf7, 'weather'],
			['bh_raw', '_ = i2c1.read_blocking', undefined, 'light']
		] as const) {
			const tx = transactions.find(t => register === undefined ? t.direction === 'R' : t.txBytes[0] === register);
			if (!tx) return 'This recording lacks the sensor transaction needed for this line.';
			add(name, tx.ack ? formatHexBytes(tx.rxBytes) : 'No reply', 'Raw ' + sensor + ' bytes', 'Measurement');
			step(prefix, { reply: tx.ack }, 'Read the ' + sensor + ' sensor', tx.ack
				? `The board received ${tx.rxBytes.length} bytes. These numbers are the sensor’s reply before conversion into familiar units.`
				: 'The sensor did not answer. Check the cable and the address.', name);
			attachMessages([tx]);
		}
	} else if (sample && example.mode === 'dashboard') {
		const { lux, temp_c: temp, hum_pct, press_hpa } = sample;
		const { tempWarnC, luxDarkThreshold } = config;
		step('pins.led.put(', 'gpio', 'Toggle the red LED', 'The ! operator flips the previous on/off value. The program switches the small red LED ' + (redLedOn ? 'on' : 'off') + '. This shows that the loop is running.', 'LED state');
		function read(name: string, n: number | null, unit: string, description: string) {
			add(name, n === null ? 'No reading' : n + ' ' + unit, description, 'Measurement', n === null ? undefined : { type: 'f32', value: n });
		}
		read('lux', lux, 'lux', 'Brightness in lux_opt');
		step('const lux_opt', { reply: lux !== null }, 'Measure light', lux === null ? 'No light reading arrived. If readLux fails, catch null turns the error into a missing value. A missing sensor also gives null.' :
			`The readLux function gets a reading over two shared wires called I²C. The board decoded ${lux} lux.`, 'lux');
		attachMessages(transactions.filter(t => t.direction === 'R'));
		read('temperature', temp, '°C', 'Air temperature in env_opt');
		read('humidity', hum_pct, '%', 'Relative humidity in env_opt');
		read('pressure', press_hpa, 'hPa', 'Air pressure in env_opt');
		step('const env_opt', 'sram', 'Remember the weather', temp === null ? 'No weather reading arrived. The program uses null for missing data, so it can still check light.' :
			'The weather sensor returned three measurements. Working memory can hold them while the processor checks the room.', 'temperature', 'humidity', 'pressure');
		attachMessages(transactions.filter(t => t.direction === 'W+R' && t.txBytes[0] === 0xf7));
		if (decision.rule === 'missing') {
			pixel();
			step('const neo_hex', { reply: false }, 'Both readings are missing', 'Both the simulation and the board choose pink when neither sensor answers. Check the first cable.', 'NeoPixel');
		} else {
			const hot = decision.rule === 'heat';
			add('Heat check', hot ? 'True' : 'False', 'Has a reading at or above the warning limit');
			step('else if (env_opt', 'core0', 'Is the room hot?', temp === null ? 'No temperature is available, so the heat check is false.' :
				`${temp} °C is ${hot ? 'at or above' : 'below'} your limit of ${tempWarnC} °C. ${hot ? 'The program chooses red and skips the light check.' : 'The processor checks light next.'}`, 'temperature', 'TEMP_WARN_C', 'Heat check');
			if (!hot) {
				const dark = decision.rule === 'dark';
				add('Dark check', dark ? 'True' : 'False', 'Has a reading below the light limit');
				step('else if (lux_opt', 'core0', 'Is the room dark?', lux === null ? 'No brightness reading is available. The check is false, so the program chooses green.' :
					`The sensor measured ${lux} lux. Your limit is ${luxDarkThreshold} lux. Because ${lux} is ${dark ? 'smaller than' : 'at least'} ${luxDarkThreshold}, the program chooses ${color.name.toLowerCase()}.`, 'lux', 'LUX_DARK_THRESHOLD', 'Dark check');
			}
			pixel();
			step('"' + color.hex + '"', 'gpio', 'Show ' + color.name.toLowerCase(), `The program selects ${color.hex}. The simulator uses this color for the multicolor LED, called a NeoPixel.`, 'NeoPixel');
		}
	} else return 'This recording does not match the example.';
	step('time.sleep_ms(', 'timers', 'Wait before repeating', `The program waits ${config.pollIntervalMs} milliseconds. The next pass can respond to a different room. Try changing a setting and recording again.`, 'POLL_INTERVAL_MS');
	return mapped ? { program: example.name, source, steps, cycle, loopStart } : 'A recorded operation could not be matched to a unique source line.';
}
