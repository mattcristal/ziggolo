export type OnboardingStepId =
	| 'power_usb'
	| 'connect_bh1750'
	| 'try_light'
	| 'connect_bme280'
	| 'explore';

export interface OnboardingStepMeta {
	id: OnboardingStepId;
	number: number;
	shortLabel: string;
	title: string;
	instruction: string;
	technicalDetail?: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
	{
		id: 'power_usb',
		number: 1,
		shortLabel: 'Turn on the board',
		title: "Let's turn on your board",
		instruction:
			'Your board is a tiny computer. It needs electricity to work. Connect the USB cable and watch it come to life.',
		technicalDetail: 'The Adafruit Feather RP2350 gets 5 V of power from the USB-C cable.',
	},
	{
		id: 'connect_bh1750',
		number: 2,
		shortLabel: 'Connect the light sensor',
		title: 'Give your board the ability to see light',
		instruction:
			'A light sensor measures how bright the room is. Connect it to your board so it can start sending measurements.',
		technicalDetail:
			'The BH1750 light sensor uses a STEMMA QT cable for power and a data connection called I2C.',
	},
	{
		id: 'try_light',
		number: 3,
		shortLabel: 'Experiment with light',
		title: 'What happens when it gets dark?',
		instruction:
			'Change the room brightness and watch the board light. See what happens when the sensor reading crosses the program’s limit. A higher number of lux means more light.',
		technicalDetail:
			'The board light is a color-changing LED called a NeoPixel. This experiment uses the program’s light limit and pauses simulated noise and waves so you can see exactly when the color changes.',
	},
	{
		id: 'connect_bme280',
		number: 4,
		shortLabel: 'Connect the weather sensor',
		title: "Let's measure the weather",
		instruction:
			'This sensor measures temperature, humidity and air pressure. Connect it to the light sensor so your board can read both.',
		technicalDetail:
			'The BME280 weather sensor connects through the light sensor’s second STEMMA QT socket. Both sensors share the same I2C connection to the board.',
	},
	{
		id: 'explore',
		number: 5,
		shortLabel: 'Explore the environment',
		title: 'Your sensors are working!',
		instruction:
			"Your board can now measure light, temperature, humidity and air pressure. Let's explore what happens when you change the environment.",
	},
];
