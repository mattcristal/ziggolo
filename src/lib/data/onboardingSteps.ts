export type OnboardingStepId =
	| 'power_usb'
	| 'connect_bh1750'
	| 'try_light'
	| 'connect_bme280'
	| 'explore';

export interface OnboardingStepMeta {
	id: OnboardingStepId;
	shortLabel: string;
	title: string;
	instruction: string;
	hint: string;
	feedback?: string;
	technicalDetail?: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStepMeta[] = [
	{
		id: 'power_usb',
		shortLabel: 'Power the board',
		title: 'Turn on your board',
		instruction: 'The board is a tiny computer. Connect the virtual USB cable to give it electricity.',
		hint: 'Select the orange-highlighted cable on the left of the board, or use Turn on the board below.',
		feedback: 'The board has power. It can now run the program that reads your sensors.',
		technicalDetail: 'The Adafruit Feather RP2350 gets 5 V of power from the USB-C cable.',
	},
	{
		id: 'connect_bh1750',
		shortLabel: 'Connect a light sensor',
		title: 'Give your board a way to sense light',
		instruction: 'A light sensor measures how bright the room is. Connect it so your board can get measurements.',
		hint: 'Use the cable between the large board and the light sensor. It carries both power and measurements.',
		feedback: 'The cable powers the sensor and gives the board a way to ask it for a light reading.',
		technicalDetail: 'The BH1750 light sensor uses a STEMMA QT cable for power and a data connection called I2C.',
	},
	{
		id: 'try_light',
		shortLabel: 'Change the light',
		title: 'What happens when it gets dark?',
		instruction: 'Change the room brightness and watch the board light. See what happens when the reading crosses the program’s limit. Brightness is measured in lux.',
		hint: 'Try Dark room and Office in turn. Compare the sensor reading and board light each time.',
		technicalDetail: 'The board light is a color-changing LED called a NeoPixel. This experiment pauses simulated noise and waves so you can see exactly when the color changes.',
	},
	{
		id: 'connect_bme280',
		shortLabel: 'Connect a weather sensor',
		title: 'Give your board a way to sense the weather',
		instruction: 'This sensor measures temperature, humidity and air pressure. Connect it to the light sensor so your board can read both.',
		hint: 'Use the cable between the two small sensors. Follow the chain all the way back to the board.',
		feedback: 'Both sensors share a connection to the board. The program can ask each sensor for its own measurements.',
		technicalDetail: 'The BME280 weather sensor connects through the light sensor’s second STEMMA QT socket. Both sensors share the same I2C connection to the board.',
	},
	{
		id: 'explore',
		shortLabel: 'Change the environment',
		title: 'See what else your sensors can measure',
		instruction: 'Pick a different environment and watch what changes on the sensor boards. The settings describe the room and the sensors report what they measure.',
		hint: 'Try Sunny Desk, then Midnight Hack. Look for changes in light and temperature.',
		feedback: 'You’ve built a system that measures the world and uses a program to respond to it.',
	},
];

export const FIRST_LESSON = {
	id: 'first-circuit',
	title: 'Build your first sensor circuit',
	duration: '5 min',
	objective: 'Connect two virtual sensors and see how a board uses their readings to respond to changes around it.',
	steps: ONBOARDING_STEPS,
};
