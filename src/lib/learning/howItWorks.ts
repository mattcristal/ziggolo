import { VirtualI2CBoard, type CycleRecording } from '../sim/virtualBus';
import { rgbToHex } from '../sim/metrics';

export type Topic = 'light' | 'weather' | 'bus';
export interface Stage {
	focus: Topic | 'room' | 'processor' | 'led' | 'board';
	title: string;
	caption: string;
	missing?: 'light' | 'weather';
	transfer?: { sensor: 'light' | 'weather'; direction: 'request' | 'reply' };
}

export function trySettings(base: CycleRecording, lux: number, threshold: number): CycleRecording {
	const { wiring, lightOnly, result } = base;
	const config = { ...base.config, luxDarkThreshold: threshold };
	// Hold the other sampled inputs still, including any noise already captured.
	const trial = new VirtualI2CBoard().runCycle({
		config, wiring, lightOnly, currentRedLedOn: !result.redLedOn,
		env: { ...result.sampled, lux, noiseEnabled: false, dynamicWave: false },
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
			const powered = wiring.cable1Connected && (light || wiring.cable2Connected);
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
		const limit = config.luxDarkThreshold;
		switch (decision.rule) {
			case 'missing':
				if (config.mode === 'comfort') {
					add('processor', 'Missing readings', 'The comfort score needs light, temperature and humidity. The board shows pink until both sensors reply.');
				} else {
					add('processor', 'Neither sensor answered', 'The program chooses its error color because it received no measurements.');
				}
				break;
			case 'comfort':
				const inputs = [
					temp_c === null ? null : temp_c + ' °C',
					hum_pct === null ? null : hum_pct + '% humidity',
					lux === null ? null : lux + ' lux'
				].filter(Boolean);
				add('processor', decision.label + ' · ' + decision.score + '/100',
					'The program scores comfort from ' + inputs.join(', ') + '. The score selects the color.');
				break;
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
	add('led', ledColor(cycle).name + ' LED', 'The board sends the program’s color to the multicolor LED, called a NeoPixel. The sensor supplies information. The program makes the choice.');
	return steps;
}
