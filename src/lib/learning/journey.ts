import { OFFICE_LUX } from '../sim/presets';
import { chapter, smartLight } from './microcontroller';
import { lessons } from './lessons';
import type { Lesson, Step } from './types';

const setup = { power: true, light: false, weather: false };
const components = 'Powered board, light sensor, weather sensor and two cables';
const test = (text: string, panel: Step['panel'], goal: Step['goal'], hint: string): Step =>
	({ phase: 'Experiment', text, panel, goal, hint });

export const projects: Lesson[] = [
	{
		id: 'night-light', title: 'Automatic night light', minutes: 5, setup, prerequisites: [],
		description: 'A hallway needs light after sunset. Use purple for the night light and green for standby.',
		objectives: ['Choose a light limit', 'Verify both colors as daylight changes'],
		project: { components: 'Powered board, light sensor and one cable',
			extension: 'Replay with the other limit. At 250 lux, which setting turns the night light on?' },
		steps: [
			test('Connect the light sensor and choose the brightness below which the lamp should turn on.', 'lamp', 'lamp',
				'A larger limit turns the lamp on earlier as daylight fades. The limit is called a threshold.'),
			test(`Make the hallway brighter than the starting office light of ${OFFICE_LUX} lux. Check for green.`, 'lamp', 'daylight',
				'Move brightness to the right. Green means the sensor sees enough daylight.'),
			test('Simulate night. Find the point where the LED turns purple.', 'lamp', 'dark',
				'Lower brightness past the limit you chose. Compare the measured lux with that limit.'),
		],
		summary: 'You built an automatic night light! The sensor measured brightness. The program chose green in bright light and switched to purple below your limit.',
	},
	{
		id: 'temperature-warning', title: 'Temperature warning system', minutes: 5, setup, prerequisites: [],
		description: 'A greenhouse gets hot in the afternoon. Give the gardener a visible warning to open a window.',
		objectives: ['Set a temperature limit', 'Test normal air and a heat warning'],
		project: { components, extension: 'Try the other limit. Does the same 29 °C afternoon still trigger a warning?' },
		steps: [
			test('Connect the weather sensor through the light sensor, which carries power and messages. Choose a warning temperature.', 'thermometer', 'warning',
				'Connect the light sensor first. A lower limit gives the gardener an earlier warning.'),
			test('Cool the greenhouse to 18–21 °C. Check that the warning stays off and the LED is green.', 'thermometer', 'normal',
				'Move the temperature slider left. Watch the measured temperature settle.'),
			test('Warm the air until the warning appears. Check the temperature when the colored LED turns red.', 'thermometer', 'hot',
				'Increase the temperature until the measured value reaches or passes the warning limit.'),
		],
		summary: 'Your heat warning works! The LED stayed green in cool air and turned red when the measured temperature reached your warning limit.',
	},
	{
		id: 'monitor', title: 'Smart room monitor', minutes: 7, setup, prerequisites: [],
		description: 'Help a caretaker spot a dark or overheated room from one colored light.',
		objectives: ['Combine two measurements', 'Check which warning wins', 'Read the charts'],
		project: { components, extension: 'Cool the dark room again. Predict the next color, then test it in the Playground.' },
		steps: [
			test('Connect both sensors. Choose the light level that counts as dusk. Check that the LED is green in daylight.', 'room', 'configure',
				'Both programs warn at 28 °C. A higher light limit detects dusk sooner.'),
			test('Keep the room cool and simulate dusk. Find the purple signal.', 'room', 'night',
				'Move brightness below the light limit while keeping the air below 28 °C.'),
			test('Leave the room dark. Warm the air until the heat warning takes over.', 'room', 'heat',
				'Raise temperature above 28 °C. Watch which color replaces purple.'),
			{ phase: 'Observe', panel: 'dashboard', goal: 'inspect',
				text: 'Inspect the light and temperature charts. Which explanation fits the latest readings and the red LED?',
				question: { choices: ['Light rose above the limit, so the lamp turned red.', 'It is still dark, but the heat warning takes priority.'],
					answer: 1, feedback: 'Compare the latest lux with your light limit and the temperature with 28 °C.' } },
		],
		summary: 'Your room monitor works! Both sensors kept reporting in the dark. The temperature chart showed why the program chose red over purple.',
	},
];

export const allLessons = [...lessons, ...chapter];
export const allProjects = [...projects, smartLight];
export const journey = [...lessons, ...projects, ...chapter, smartLight];

export const discoveries: Record<string, [string, string]> = {
	...Object.fromEntries(chapter.map(l => [l.id, [l.title, l.example!] as [string, string]])),
	'smart-night-light': ['Polling, working values and LED control', 'A bedside lamp can check frequently to respond soon after you switch off the room lights.'],
	board: ['Microcontrollers, USB power and LEDs', 'A blinking status light can tell a technician that a router is running.'],
	light: ['Brightness, lux and thresholds', 'A street lamp can switch on when daylight fades.'],
	weather: ['Temperature, relative humidity and pressure', 'Greenhouse growers use these readings to decide when to ventilate.'],
	bus: ['Shared wires, I2C and addresses', 'A weather station can ask several instruments for readings on one cable.'],
	program: ['Constants and loading a program', 'Changing one limit can adapt a light to a shaded porch.'],
	data: ['Time charts, trends and noise', 'A refrigerator chart can show when a door was left open.'],
	repair: ['Missing readings and cable checks', 'Checking the last working sensor helps locate a loose connection in a greenhouse.'],
	room: ['Combined readings and alert priority', 'A room monitor can signal overheating even at night.'],
	'night-light': ['Light thresholds and LED control', 'A hallway lamp can save energy during the day.'],
	'temperature-warning': ['Temperature limits and warnings', 'A greenhouse warning tells the gardener when to open a vent.'],
	monitor: ['Two sensors, chart reading and alert priority', 'A caretaker can spot overheating even with the lights off.'],
};
