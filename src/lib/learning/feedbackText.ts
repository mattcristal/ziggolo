import type { Goal } from './types';
import type { ParsedFirmwareConfig } from '../sim/types';

export type Kind = 'discovery' | 'explanation' | 'success' | 'hint' | 'warning' | 'problem';
export function note(kind: Kind, title: string, text: string, more?: string) {
	return { kind, title, text, more };
}
export type Feedback = ReturnType<typeof note>;

export const running = note('discovery', 'Your board is running', 'USB supplies electricity so the chip can follow its program. Watch the lights on the board.', 'The chip stores the program even when you unplug the board.');
export const scan = note('explanation', 'Looking for sensors', 'This program checks which addresses reply. Run a measuring program to see sensor readings.');
export const wave = note('explanation', 'Conditions vary automatically', 'The simulator changes the air and light between readings. Switch off the wave to isolate your changes.');
export const noise = note('explanation', 'Small variations are on', 'Readings can vary a little even when the controls stay still. Try comparing several readings.');
export const near = note('hint', 'Close to a limit', 'Small variations can change which rule the program follows. Move the control farther from the limit to see a steady result.');
export const waiting = note('hint', 'Cable connected', 'Watch for the next measurement to check the connection.');
export const stopped = {
	unpowered: note('warning', 'Power is off', 'The chip needs electricity to run. Connect USB power to start it.'),
	paused: note('warning', 'Program paused', 'The board has stopped taking measurements. Resume the program to see new readings.'),
	bootloader: note('hint', 'Ready for a program', 'The board is waiting for new instructions. Run the program to resume the experiment.'),
	flashing: note('explanation', 'Loading the program', 'The board will restart when the transfer finishes.')
};

export type Sensor = 'light' | 'weather';
export function disconnected(sensor: Sensor, chained: boolean) {
	return note('problem', 'Sensor disconnected', chained
		? 'Both sensors lost power because the first cable feeds the whole chain. Reconnect it to restore power.'
		: `The ${sensor} sensor needs its cable for power and messages. Reconnect it to get readings.`);
}
export function mismatch(sensor: Sensor) {
	return note('problem', 'No matching address', `The program is asking for the ${sensor} sensor at a different address. Match the sensor setting to the program.`, 'Each sensor listens for its own number, called an address. The board sends that number before asking for data.');
}
export function connected(sensor: Sensor, restored: boolean) {
	if (restored) return note('success', 'Readings are back', `The board received a new reply from the ${sensor} sensor. Try changing the environment again.`);
	return sensor === 'light'
		? note('discovery', 'The board can measure light', 'The sensor reports brightness in lux. Try dimming the room and watch the number.', 'Lux measures how much light reaches a surface. Shade the sensor and less light reaches it.')
		: note('discovery', 'Three readings from one sensor', 'The weather sensor reports temperature, relative humidity and air pressure. Change one and watch its reading.');
}

const changes = {
	lux: ['Light', 'more light reached the sensor', 'less light reached the sensor', 'Try changing the brightness in the opposite direction.'],
	tempC: ['Temperature', 'the air got warmer', 'the air got cooler', 'Look for the change on the temperature chart.'],
	humPct: ['Relative humidity', 'the air moved closer to saturation', 'the air moved farther from saturation', 'At 100% relative humidity, water can start forming droplets.'],
	pressHpa: ['Air pressure', 'the air pushed harder on the sensor', 'the air pushed less on the sensor', 'Air pressure is measured in hectopascals (hPa).']
};
export function changed(field: keyof typeof changes, up: boolean) {
	const [label, higher, lower, more] = changes[field];
	return note('explanation', `${label} ${up ? 'rose' : 'fell'}`, `The reading went ${up ? 'up' : 'down'} because ${up ? higher : lower}.`, more);
}
export function lightRule(limit: number, below: boolean) {
	return note('explanation', below ? 'Below the light limit' : 'At or above the light limit',
		`The sensor measured ${below ? 'less than' : 'at least'} ${limit} lux. The program chose ${below ? 'purple' : 'green'} for that reading.`,
		'The limit is called a threshold. Try moving the brightness across it in the other direction.');
}
export function heatRule(limit: number) {
	return note('warning', 'Heat takes priority', `The sensor measured at least ${limit} °C. The program chose red because it checks heat before light.`, 'Cool the air below the warning level to test the light rule.');
}
export function program(c: ParsedFirmwareConfig) {
	if (c.mode === 'scan') return scan;
	if (c.mode === 'comfort') return note('explanation', 'Comfort program running', 'The LED reflects a comfort score. Try changing the temperature and check the score in the console.');
	return note('discovery', 'Program running', `The light limit is ${c.luxDarkThreshold} lux. A temperature reading of ${c.tempWarnC} °C or higher takes priority.`);
}

export function achieved(goal: Goal, c: ParsedFirmwareConfig) {
	const results: Record<Goal, string> = {
		power: running.text,
		lamp: `The lamp stays green in daylight. Below ${c.luxDarkThreshold} lux it turns purple.`,
		daylight: lightRule(c.luxDarkThreshold, false).text,
		warning: `The LED is green now. At ${c.tempWarnC} °C or warmer it turns red.`,
		normal: `The reading is below ${c.tempWarnC} °C, so the warning stays off.`,
		hot: heatRule(c.tempWarnC).text,
		inspect: heatRule(c.tempWarnC).text,
		dark: lightRule(c.luxDarkThreshold, true).text,
		bright: lightRule(c.luxDarkThreshold, false).text,
		pressure: 'The air pushes less on the sensor. Its pressure reading dropped below 1000 hPa.',
		station: 'The station now reports low pressure, warm air and high humidity together.',
		tropical: 'The weather sensor detected both warmth and high humidity. Together they describe a greenhouse.',
		messages: 'Both sensors replied on the same wires. Their addresses tell the board which reading came from each one.',
		edit: `The program now uses ${c.luxDarkThreshold} lux. The office is still bright enough for green.`,
		office: `Raising the limit to ${c.luxDarkThreshold} lux made the same office light count as dark. The LED turned purple.`,
		rise: 'The sensor measured warmer air. The higher points on the chart record that change.',
		missing: 'The weather cable is unplugged, so those readings stopped. Light still arrives through the first cable.',
		repair: 'The readings are back! Both sensors replied, confirming the connection works again.',
		configure: `Your program uses ${c.luxDarkThreshold} lux as its limit. The bright office triggered green.`,
		night: lightRule(c.luxDarkThreshold, true).text,
		heat: heatRule(c.tempWarnC).text
	};
	return note('success', goal === 'power' ? running.title : 'Target reached', results[goal]);
}
