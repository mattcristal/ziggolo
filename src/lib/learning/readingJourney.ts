import type { ZiggoloEngine } from '../sim/engine.svelte';

export const stages = [
	['Sensor', 'Light becomes a number', 'The light sensor measures how much light reaches it. The unit is called lux. Covering the sensor blocks light, so the number falls.', 'The BH1750 converts light into a digital reading. A separate chip, the BME280, measures temperature, humidity and air pressure.'],
	['I²C', 'The board asks for a reading', 'Two shared wires let the board talk to different sensors. This way of exchanging messages is called I²C.', 'One wire carries timing pulses and the other carries data. The board uses an address to choose which sensor should answer.'],
	['Board', 'A tiny computer collects the answers', 'The board’s main chip, a microcontroller, runs a program that gathers the latest measurements.', 'The RP2350 runs a program written in Zig. It can also use those readings to choose a light color without help from the browser.'],
	['JSON', 'Each number gets a name', 'The program pairs each value with a label like “lux”. This way of organizing text is called JSON.', 'The room monitor sends one line per update. A missing measurement is written as null. Zero means the sensor measured zero.'],
	['USB', 'The message travels through the cable', 'A USB data cable carries the text straight to your computer. The board needs no Wi-Fi or cloud service.', 'Separate wires carry power and data. A charging-only cable can power the board while leaving the browser waiting.'],
	['Browser', 'You decide which device can talk', 'When you choose a device, you give the website permission to read its messages. This browser feature is called Web Serial.', 'In desktop Chrome or Edge, choose Connect a real board. Ziggolo joins incoming pieces of text until it finds the end of a line.'],
	['Chart', 'One message becomes one point', 'Ziggolo reads the labels, checks the values and updates the dashboard. A series of readings shows how the room changes over time.', 'The browser keeps recent measurements for the chart. If a reading is missing, it leaves a gap instead of plotting zero.']
];

export const fields = [
	{ key: 'lux', label: 'Light', unit: 'lx' },
	{ key: 'temp_c', label: 'Temperature', unit: '°C' },
	{ key: 'hum_pct', label: 'Humidity', unit: '%' },
	{ key: 'press_hpa', label: 'Pressure', unit: 'hPa' }
] as const;

// The independently powered board kept sampling while the browser was offline.
export function reconnectPracticeUsb(board: ZiggoloEngine) {
	board.clearHistory();
	board.sampleEnvironment();
}
