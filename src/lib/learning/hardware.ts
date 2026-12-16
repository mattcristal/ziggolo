import type { HardwareDocTopicId } from '../data/hardwareDocs';
import { ZiggoloEngine } from '../sim/engine.svelte';
import type { Topic } from './howItWorks';

interface Discovery {
	name: string;
	purpose: string;
	failure: string;
	task: string;
	topic: Topic;
}

export const discoveries = {
	rp2350: {
		name: 'Microcontroller',
		purpose: 'This tiny computer follows a program. Each time around its loop, it reads the sensors, chooses a color and switches the red light.',
		failure: 'If the program stops, the lights can stay on, but they stop changing when the room changes.',
		task: 'Pause the program, dim the room and resume it. When does the light change?',
		topic: 'processor'
	},
	bh1750: {
		name: 'Light sensor',
		purpose: 'This part measures how much light reaches it. The board uses the reading, in lux, to decide when a hallway needs a light.',
		failure: 'A dark sensor can report zero. An unplugged sensor cannot report anything. Here its cable also powers the weather sensor.',
		task: 'Dim the room below 80 lux. Then unplug the first cable and compare the readings.',
		topic: 'light'
	},
	bme280: {
		name: 'Weather sensor',
		purpose: 'This chip measures warmth, moisture and air pressure. A greenhouse can use these readings to decide when to open a vent.',
		failure: 'When the last cable comes loose, all three weather readings disappear. The light sensor can still answer.',
		task: 'Warm the air to 30 °C. Change the humidity and pressure. Which reading triggers the red warning?',
		topic: 'weather'
	},
	i2c: {
		name: 'Sensor cables',
		purpose: 'The cables carry power and two shared signal wires. The board asks one sensor at a time for data using a number called an address.',
		failure: 'If the board asks at the wrong address, a powered sensor can stay silent. A broken cable can also cut power to every sensor beyond it.',
		task: 'Unplug each cable in turn. Then change the light sensor’s address with both cables connected.',
		topic: 'bus'
	},
	gpio: {
		name: 'Lights and pins',
		purpose: 'The board can change the voltage on a pin to switch a red light. A separate pin sends a color to the multicolor light, called a NeoPixel.',
		failure: 'A light that stays off may have no power or may simply be following a low signal. Check power and the program separately.',
		task: 'Switch the red light on and off. Then vary its on-time to change its apparent brightness.',
		topic: 'processor'
	},
	usb_hstx: {
		name: 'USB and power',
		purpose: 'A USB cable can supply energy and carry messages on separate wires. Your computer can read measurements or send a new program to a board in setup mode.',
		failure: 'A charging cable can power the board without carrying messages. Removing the only power source stops the board and both sensors.',
		task: 'Try a power-only cable, then unplug it. Watch what reaches the computer and what stays on.',
		topic: 'system'
	}
} satisfies Record<HardwareDocTopicId, Discovery>;

export const lessonParts: Partial<Record<string, HardwareDocTopicId>> = {
	board: 'usb_hstx', light: 'bh1750', weather: 'bme280', bus: 'i2c', repair: 'i2c', decision: 'gpio'
};

export function practiceBoard() {
	const board = new ZiggoloEngine(true);
	board.env.noiseEnabled = false;
	board.env.dynamicWave = false;
	board.start();
	return board;
}

export function changeCable(board: ZiggoloEngine, target: 'first' | 'second' | 'address') {
	if (target === 'first') board.toggleCable1();
	if (target === 'second') board.toggleCable2();
	if (target === 'address') board.toggleBH1750Address();
	board.sampleEnvironment();
}
