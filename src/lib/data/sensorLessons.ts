import type { SensorPopupId } from '$lib/stores/onboarding.svelte';

export interface SensorLessonSection {
	title: string;
	body?: string;
	examples?: { label: string; description: string }[];
}

interface SensorLesson {
	title: string;
	disconnectedTitle: string;
	description: string;
	action: string;
	sections: SensorLessonSection[];
	technical: { label: string; description: string }[];
}

export const SENSOR_LESSONS: Record<SensorPopupId, SensorLesson> = {
	bh1750: {
		title: 'Your light sensor is connected!',
		disconnectedTitle: 'Your light sensor is disconnected',
		description: 'This sensor measures how much light reaches it. The brighter the room, the higher the number.',
		action: 'Try changing the light',
		sections: [
			{
				title: 'What is lux?',
				body: 'Lux measures how much light falls on a surface. The reading changes when you move the sensor closer to a lamp or shade it with your hand.',
				examples: [
					{ label: 'Around 25 lux', description: 'A dim room' },
					{ label: 'Around 500 lux', description: 'A well-lit office desk' },
					{ label: 'Around 10,000 lux', description: 'Bright outdoor daylight' },
				],
			},
			{
				title: 'How does it work?',
				body: 'Light hits a tiny part inside the sensor called a photodiode. The more light that reaches it, the more electrical current it produces. The chip turns that signal into a number your board can read.',
			},
			{
				title: 'Where is it used?',
				examples: [
					{ label: 'Street lights', description: 'Switch on when it gets dark.' },
					{ label: 'Phone screens', description: 'Adjust their brightness to suit the room.' },
					{ label: 'Smart home lighting', description: 'Dims lamps when there’s enough daylight.' },
				],
			},
		],
		technical: [
			{ label: 'Sensor and connection', description: 'ROHM BH1750FVI over I2C using the STEMMA QT cable. The address is 0x23 with ADDR low or 0x5C with ADDR high.' },
			{ label: 'Resolution', description: 'The result uses two bytes (16 bits). High-resolution mode (0x10) has a typical resolution of 1 lux. High-resolution mode 2 (0x11) has a typical resolution of 0.5 lux.' },
			{ label: 'Conversion', description: 'Combine the two bytes, most significant byte first. At the default measurement time setting, divide that number by 1.2 in high-resolution mode or by 2.4 in high-resolution mode 2 to get lux.' },
		],
	},
	bme280: {
		title: 'Your weather sensor is connected!',
		disconnectedTitle: 'Your weather sensor is disconnected',
		description: 'This sensor helps your board understand the air around it.',
		action: 'Explore your sensors',
		sections: [
			{
				title: 'What do these measurements mean?',
				examples: [
					{ label: 'Temperature', description: 'In degrees Celsius (°C). On a warm day it might read 25 °C.' },
					{ label: 'Relative humidity', description: 'As a percentage. At 50%, the air has about half the water vapor it could hold at that temperature.' },
					{ label: 'Air pressure', description: 'In hectopascals (hPa). Pressure usually drops as you go higher because there’s less air above you.' },
				],
			},
			{
				title: 'How does the sensor work?',
				body: 'A tiny opening exposes the chip to the air. Inside, three sensing elements respond to heat, moisture and the push of the air. The chip turns those electrical changes into numbers the board can read.',
			},
			{
				title: 'Where is it used?',
				examples: [
					{ label: 'Weather stations', description: 'Track how temperature, humidity and pressure change throughout the day.' },
					{ label: 'Indoor climate monitors', description: 'Help you notice when a room is getting too warm or damp.' },
					{ label: 'Wearables', description: 'Use changes in pressure to estimate changes in elevation.' },
				],
			},
		],
		technical: [
			{ label: 'Sensor and connection', description: 'Bosch BME280 over I2C. In this setup it shares the light sensor’s STEMMA QT connection. Its address is 0x76 with SDO low or 0x77 with SDO high.' },
			{ label: 'Measurements', description: 'The board reads pressure, temperature and humidity together in eight bytes from registers 0xF7 through 0xFE. It uses factory calibration values to convert the raw data into engineering units.' },
			{ label: 'Chip ID', description: 'Register 0xD0 returns 0x60.' },
		],
	},
};
