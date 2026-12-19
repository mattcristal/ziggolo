import { VirtualI2CBoard, type CycleRecording, type SampledEnvironment } from '../sim/virtualBus';
import type { PartId } from '../data/rp2350';
import { rgbToHex } from '../sim/metrics';

export type Topic = 'system' | 'light' | 'weather' | 'bus' | 'processor';
export interface Stage {
	part?: PartId;
	focus: Topic | 'room' | 'led' | 'board';
	title: string;
	caption: string;
	missing?: 'light' | 'weather';
	transfer?: { sensor: 'light' | 'weather'; direction: 'request' | 'reply' };
}

export function trySettings(base: CycleRecording, lux: number, threshold: number, tempC = base.result.sampled.tempC, wiring = base.wiring): CycleRecording {
	return trialCycle(base, { lux, tempC }, threshold, wiring);
}

export function trialCycle(base: CycleRecording, changes: Partial<SampledEnvironment>, threshold = base.config.luxDarkThreshold, wiring = base.wiring, currentRedLedOn = !base.result.redLedOn): CycleRecording {
	const { lightOnly, result } = base;
	const config = { ...base.config, luxDarkThreshold: threshold };
	// Hold the other sampled inputs still, including any noise already captured.
	const trial = new VirtualI2CBoard().runCycle({
		config, wiring, lightOnly, currentRedLedOn,
		env: { ...result.sampled, ...changes, noiseEnabled: false, dynamicWave: false },
		uptimeMs: 0, nowMs: Date.now()
	});
	return { config, wiring, lightOnly, result: trial };
}

export const address = (n: number) => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
const colors: Record<string, string> = {
	'#6c63ff': 'Purple', '#10d694': 'Green', '#ff4444': 'Red',
	'#f43f5e': 'Pink', '#f7a41d': 'Amber', '#fb4e6a': 'Pink'
};

export function ledColor({ result: { neoPixel: rgb } }: CycleRecording) {
	const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
	return { hex, name: colors[hex] ?? hex };
}

export function roomValue(n: number) {
	return Number.isInteger(n) ? String(n) : '≈ ' + n.toFixed(2);
}

export function explain(cycle: CycleRecording, topic: Topic, originalLux = cycle.result.sampled.lux): Stage[] {
	if (topic === 'processor') return processorReplay(cycle).steps;
	if (topic === 'system') return signalJourney(cycle);
	const { config, result, wiring, lightOnly } = cycle;
	const { sample, sampled, decision, transactions } = result;
	const steps: Stage[] = [];
	const add = (focus: Stage['focus'], title: string, caption: string, transfer?: Stage['transfer'], missing?: Stage['missing']) =>
		steps.push({ focus, title, caption, transfer, missing });
	const shared = 'Both sensors use the same two signal wires. Each has its own number, called an address. Only the device at that address should answer.';
	if (decision.rule === 'scan') {
		add('bus', 'Who is connected?', shared + ' This program checks addresses without measuring the room.');
		for (const tx of transactions) {
			const sensor = tx.deviceName === 'BH1750' ? 'light' : 'weather';
			add(tx.ack ? sensor : 'board', address(tx.address) + (tx.ack ? ' · Reply' : ' · No reply'),
				tx.ack ? 'The board received a reply from the ' + sensor + ' sensor.' : 'The board checked this address. An unused address normally stays silent.',
				tx.ack ? { sensor, direction: 'reply' } : undefined);
		}
		add('processor', 'Devices found · ' + decision.count, 'The program counts replies and chooses a color for that count.');
	} else if (sample) {
		const { lux, temp_c, hum_pct, press_hpa } = sample;
		if (topic === 'bus') add('bus', 'One pair of wires', shared);
		else if (topic === 'weather') add('room', 'Air temperature · ' + roomValue(sampled.tempC) + ' °C',
			'The air around the sensor has a temperature, a moisture level and a pressure. One chip can measure all three.');
		else {
			const change = sampled.lux === originalLux ? 'Room brightness'
				: sampled.lux < originalLux ? 'The room gets darker' : 'The room gets brighter';
			add('room', change + ' · ' + roomValue(sampled.lux) + ' lux',
				'Lux measures how much light reaches a surface. ' + (sampled.lux === originalLux
					? 'A darker room means fewer lux. Try a different brightness below.'
					: 'The original recording had ' + roomValue(originalLux) + ' lux. Watch how the sensor responds.'));
		}
		function read(sensor: 'light' | 'weather', target: number, actual: number, value: string | null) {
			const light = sensor === 'light';
			const powered = light ? VirtualI2CBoard.isBH1750Powered(wiring) : VirtualI2CBoard.isBME280Powered(wiring);
			const matched = actual === target;
			add('board', 'Ask the ' + sensor + ' sensor', 'The board requests a reading at address ' + address(target) +
				'. This is how the board selects which device should reply.',
				powered && matched ? { sensor, direction: 'request' } : undefined);
			if (!value) {
				add(sensor, 'No ' + sensor + ' reply', !powered
					? 'Cable ' + (!wiring.cable1Connected ? '1' : '2') + ' is disconnected. Without power the sensor cannot answer. A missing reading is different from zero.'
					: 'The sensor listens at ' + address(actual) + '. Check the program address and the sensor jumper.', undefined, sensor);
				return;
			}
			if (!matched) {
				add('board', 'Unexpected reply at ' + address(target), 'Another device answered. The program interpreted its bytes as ' + value + '. Check the addresses before trusting this value.');
				return;
			}
			add(sensor, light ? 'Light sensor · ' + value : 'Weather sensor · ' + temp_c + ' °C',
				light ? 'The sensor turns light into a number. Its measuring range and resolution limit how closely it can match the room.'
					: 'Relative humidity is ' + hum_pct + '%. Air pressure is ' + press_hpa + ' hPa (hectopascals).');
			add('board', light ? 'Board receives ' + value : 'Board receives three readings', 'The sensor sends back bytes, small groups of bits. The board converts them to ' + value + '.', { sensor, direction: 'reply' });
		}
		if (topic !== 'weather') read('light', config.bh1750Addr, VirtualI2CBoard.getBH1750Address(wiring), lux === null ? null : lux + ' lux');
		if (topic !== 'light') read('weather', config.bme280Addr, VirtualI2CBoard.getBME280Address(wiring),
			temp_c === null ? null : temp_c + ' °C, ' + hum_pct + '% humidity and ' + press_hpa + ' hPa');
		if (topic === 'light' && lux !== null && config.mode === 'dashboard') {
			steps.push({ focus: 'processor', part: 'sram', title: 'Remember ' + lux + ' lux',
				caption: 'Imagine a space in working memory called brightness. It holds this reading until the next check replaces it. The chip map illustrates the idea.' });
		}
		const limit = config.luxDarkThreshold;
		switch (decision.rule) {
			case 'missing':
				if (config.mode === 'comfort') {
					add('processor', 'Missing readings', 'The comfort score needs light, temperature and humidity. The board shows pink until both sensors reply.');
				} else {
					add('processor', 'Neither sensor answered', 'The program chooses its error color because it received no measurements.');
				}
				break;
			case 'comfort': {
				const inputs = [
					temp_c === null ? null : temp_c + ' °C',
					hum_pct === null ? null : hum_pct + '% humidity',
					lux === null ? null : lux + ' lux'
				].filter(Boolean);
				add('processor', decision.label + ' · ' + decision.score + '/100',
					'The program scores comfort from ' + inputs.join(', ') + '. The score selects the color.');
				break;
			}
			case 'heat':
				add('processor', temp_c + ' °C reaches the warning limit', 'The program checks for ' + config.tempWarnC + ' °C or warmer first. It skips the brightness test.');
				break;
			default:
				if (topic !== 'light' && !lightOnly && temp_c !== null)
					add('processor', temp_c + ' °C is below ' + config.tempWarnC + ' °C', 'There is no heat warning. Next the program checks for a light reading.');
				if (lux === null) add('processor', 'Skip the brightness test', 'There is no light reading. With no heat warning, the program uses its default color.');
				else {
					add('processor', 'Is ' + lux + ' less than ' + limit + ' lux?', 'The processor runs the program. It compares the measured brightness with a dividing line called the threshold.');
					add('processor', decision.rule === 'dark' ? 'Yes · Below the threshold' : 'No · At or above the threshold',
						decision.rule === 'dark' ? 'The program chooses its dark-room color.' : 'The program chooses its usual color. Even an exact match counts as a no.');
				}
		}
	}
	if (topic === 'light' && config.mode === 'dashboard') {
		for (const step of steps) {
			if (step.focus === 'processor' && !step.part) step.part = 'core0';
		}
	}
	add('led', ledColor(cycle).name + ' LED', 'The board sends the program’s color to the multicolor LED, called a NeoPixel. The sensor supplies information. The program makes the choice.');
	return steps;
}

// Combine the recorded sensor exchange with the teaching model of the chip.
function signalJourney(cycle: CycleRecording): Stage[] {
	const { sample, decision, sampled } = cycle.result;
	const exchange = explain(cycle, 'bus').filter(step => step.focus !== 'processor' && step.focus !== 'led');
	if (decision.rule !== 'scan') {
		exchange.unshift({ focus: 'room', title: 'Measure the room',
			caption: 'The room has ' + roomValue(sampled.lux) + ' lux of light. The air is ' + roomValue(sampled.tempC) +
				' °C with ' + roomValue(sampled.humPct) + '% humidity and ' + roomValue(sampled.pressHpa) +
				' hPa of pressure. Which readings will reach the board?' });
	}
	const { steps } = processorReplay(cycle);
	const [memory, compare, choose, output, repeat] = steps.slice(2);
	if (sample) {
		const values = [
			sample.lux != null && sample.lux + ' lux',
			sample.temp_c != null && sample.temp_c + ' °C',
			sample.hum_pct != null && sample.hum_pct + '% humidity',
			sample.press_hpa != null && sample.press_hpa + ' hPa'
		].filter(Boolean);
		memory.caption = values.length
			? 'Imagine working memory holding ' + values.join(', ') + '. A new check replaces these values.'
			: 'Both readings are missing. The program can remember that a sensor did not answer. A missing reading is different from zero.';
	}
	return [...exchange, memory, compare, choose, { ...output, part: undefined, title: ledColor(cycle).name + ' LED' }, repeat];
}

export function processorReplay(cycle: CycleRecording) {
	const { config, wiring, result, lightOnly } = cycle;
	const { decision, sample, transactions } = result;
	const lux = sample?.lux ?? null;
	const temp = sample?.temp_c ?? null;
	const color = ledColor(cycle).name;
	const scan = decision.rule === 'scan';
	const hasReply = scan ? decision.count > 0 : lux !== null || temp !== null;
	const steps: Stage[] = [];
	const facts: { label: string; value: string; from: number }[] = [];
	function add(part: PartId, title: string, caption: string) {
		steps.push({ part, title, caption, focus: part === 'gpio' ? 'led' : 'processor' });
	}
	function fact(label: string, value: string, from = 1) {
		facts.push({ label, value, from });
	}

	let reason: string;
	if (decision.rule === 'scan') {
		const replies = transactions.filter(tx => tx.ack).map(tx => address(tx.address));
		add('i2c', 'Check the addresses', 'The board asks which devices are connected over two shared wires called I²C. This program checks for replies without measuring the room.');
		add('i2c', 'Listen for replies', replies.length ? 'Devices answered at ' + replies.join(' and ') + '.' + (!wiring.cable2Connected ? ' Cable 2 is disconnected, so the weather sensor cannot answer.' : '') : 'No device answered. Check the first cable, which powers both sensors.');
		add('sram', 'Remember the replies', 'Working memory can keep a list of the addresses that answered.');
		add('core0', 'Count the devices', 'The processor counts each reply once. The program distinguishes between no devices, one device and two devices.');
		fact('Devices found', String(decision.count));
		reason = 'The scan found ' + decision.count + (decision.count === 1 ? ' device.' : ' devices.');
	} else {
		const replies: string[] = [];
		function describe(sensor: string, powered: boolean, target: number, actual: number, value: string | null) {
			fact(sensor, value ?? 'No reading');
			if (!powered) replies.push(sensor + ' is missing because cable ' + (wiring.cable1Connected ? '2' : '1') + ' is disconnected.');
			else if (target !== actual) replies.push('The program asked at ' + address(target) + ', but the sensor uses ' + address(actual) + '. ' +
				(value === null ? 'No reply arrived.' : 'Another device answered. Treat ' + value + ' as unreliable.'));
			else if (value !== null) replies.push('The board decodes ' + value + ' from the reply.');
		}
		describe('Brightness', VirtualI2CBoard.isBH1750Powered(wiring), config.bh1750Addr, VirtualI2CBoard.getBH1750Address(wiring), lux === null ? null : lux + ' lux');
		describe('Temperature', VirtualI2CBoard.isBME280Powered(wiring), config.bme280Addr, VirtualI2CBoard.getBME280Address(wiring), temp === null ? null : temp + ' °C');
		add('i2c', 'Request a measurement', 'The board asks for the latest readings over two shared wires called I²C. Each sensor has its own address. ' +
			'The program uses ' + address(config.bh1750Addr) + ' for light and ' + address(config.bme280Addr) + ' for weather.');
		add('i2c', 'Check the replies', replies.join(' '));
		add('sram', 'Hold the readings', 'The program needs to remember what came back. Imagine working memory (SRAM) holding each value or a missing marker. A missing reading is different from zero.');
		switch (decision.rule) {
			case 'missing':
				reason = config.mode === 'comfort' && !lightOnly
					? 'The comfort score needs light, temperature and humidity. Some information is missing.'
					: 'Neither sensor returned a reading. The program uses its error color.';
				add('core0', 'Check for missing data', reason);
				break;
			case 'comfort':
				fact('Humidity', sample?.hum_pct + '%');
				fact('Comfort score', decision.score + '/100', 3);
				reason = 'A score of ' + decision.score + ' out of 100 falls in the ' + decision.label + ' range.';
				add('core0', 'Calculate comfort', 'The processor starts at 100 and takes off points for light, temperature and humidity outside the suggested ranges. ' + reason);
				break;
			case 'heat':
				fact('Warning limit', config.tempWarnC + ' °C');
				fact('Comparison', temp + ' ≥ ' + config.tempWarnC, 3);
				fact('Result', 'True', 3);
				reason = temp + ' °C reaches the warning limit of ' + config.tempWarnC + ' °C. The warning comes first, so the program skips the brightness test.';
				add('core0', 'Check for heat', reason);
				break;
			default: {
				const priority = lightOnly ? 'This light experiment ignores temperature. '
					: temp === null ? 'Without a temperature reading there is no heat warning. '
					: temp + ' °C is below the warning limit of ' + config.tempWarnC + ' °C. ';
				if (lux === null) {
					reason = priority + 'There is no light reading to compare, so the program uses its default color.';
					add('core0', 'Check the available data', reason);
				} else {
					const limit = config.luxDarkThreshold;
					const dark = decision.rule === 'dark';
					fact('Darkness threshold', limit + ' lux');
					fact('Comparison', lux + ' < ' + limit, 3);
					fact('Result', dark ? 'True' : 'False', 3);
					reason = lux + ' lux is ' + (dark ? 'below' : lux === limit ? 'equal to' : 'above') + ' the threshold of ' + limit + ' lux. ' +
						(dark ? 'The dark-room rule applies.' : 'Only a lower reading counts as dark.');
					add('core0', 'Compare the numbers', priority + 'Core 0 follows the program’s instructions. Is the measured brightness less than the limit called the darkness threshold? ' + reason);
				}
			}
		}
	}
	add('core0', 'Choose the output', reason + ' The program selects ' + color.toLowerCase() + '.');
	add('gpio', 'Update the LED', 'The board sends the chosen color through an output pin. The multicolor LED, called a NeoPixel, now shows ' + color.toLowerCase() + '.');
	add('timers', 'Wait and repeat', 'A timer can tell the program when to start again. The configured interval is ' + config.pollIntervalMs + ' milliseconds. New readings or replies can change the next decision.');
	fact('LED color', color, 4);
	return { steps, facts, hasReply };
}
