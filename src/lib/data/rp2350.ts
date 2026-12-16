import type { TermId } from './glossary';
import { rpStats } from './hardwareDocs';

interface Part {
	label: string;
	job: string;
	why: string;
	example: string;
	detail: string;
	terms: TermId[];
}

export const parts = {
	core0: {
		label: 'Core 0', job: 'Follow instructions',
		why: 'A program is a list of instructions. The first processor core starts the program and makes decisions by following those instructions.',
		example: 'Core 0 can compare a light reading with a limit to decide whether to turn on a light.',
		detail: 'After reset, Core 0 runs the startup code. Core 1 waits until software starts work on it.',
		terms: ['core', 'instruction']
	},
	core1: {
		label: 'Core 1', job: 'Share the work',
		why: 'A second core lets the chip work on two tasks at once. Your program decides when to use it.',
		example: 'While Core 0 reads sensors, Core 1 could prepare a chart for a display.',
		detail: 'The RP2350 can use two Arm Cortex-M33 cores or two Hazard3 RISC-V cores. At most two cores run at once.',
		terms: ['core', 'cpu']
	},
	flash: {
		label: 'Flash link', job: 'Read the saved program',
		why: 'The chip needs a way to find its instructions after you unplug it. This connection reaches a separate memory chip called flash, which keeps the program without power.',
		example: 'Plug the Feather back in and it can run the same blinking light program again.',
		detail: `The Feather has ${rpStats.flash.value} of external flash. The QSPI interface and execute-in-place (XIP) cache let cores fetch instructions without first copying the whole program into SRAM.`,
		terms: ['flash', 'firmware']
	},
	bus: {
		label: 'Internal bus', job: 'Connect the parts',
		why: 'Cores need paths to reach memory and control other parts. Together, these paths form the internal bus.',
		example: 'A core can read a light value from the sensor controller and write it into working memory.',
		detail: 'The bus fabric includes AHB paths and an APB bridge for many peripherals. Independent transfers can happen at the same time.',
		terms: ['data', 'peripheral']
	},
	sram: {
		label: 'SRAM', job: 'Remember temporary values',
		why: 'Your program needs somewhere to keep information while it runs. This working memory is called SRAM. It loses its contents when power goes away.',
		example: 'Keep the latest temperature reading here so you can compare it with the next one.',
		detail: `Both cores share ${rpStats.sram.value} of static RAM in ten banks. It can hold instructions as well as data.`,
		terms: ['sram', 'variable']
	},
	i2c: {
		label: 'I²C', job: 'Talk to sensors',
		why: 'Two shared wires let the chip talk to several devices. It picks one by sending its address. This way of communicating is called I²C.',
		example: 'The Feather can ask the light sensor for brightness and the weather sensor for temperature over the same wires.',
		detail: 'Two I²C controllers can use configurable pins. SDA carries data and SCL sets the pace.',
		terms: ['i2c', 'address']
	},
	gpio: {
		label: 'GPIO', job: 'Control a pin',
		why: 'The chip needs a way to affect the outside world. It can switch a pin high or low to control a light, or read a pin to detect a button press.',
		example: 'Switch the Feather’s D13 pin high to light the red LED, then low to turn it off.',
		detail: 'D13 uses GPIO 7. General-purpose input/output pins can also carry signals from controllers such as I²C.',
		terms: ['gpio', 'led']
	},
	spi: {
		label: 'SPI', job: 'Send data in step',
		why: 'A timing wire tells two devices when to read each bit. This helps them move lots of data quickly.',
		example: 'The Feather could send a picture to a small color display.',
		detail: 'Two SPI controllers support simultaneous sending and receiving. A select line usually chooses the device.',
		terms: ['data', 'pin']
	},
	uart: {
		label: 'UART', job: 'Exchange messages',
		why: 'Two devices can send one bit at a time without a shared timing wire if they agree on the speed first.',
		example: 'Connect a GPS receiver to the Feather to read location messages.',
		detail: 'Each of the two UARTs has transmit (TX) and receive (RX) signals. Both ends must agree on baud rate and framing.',
		terms: ['serial', 'byte']
	},
	adc: {
		label: 'ADC', job: 'Measure a voltage',
		why: 'Some inputs vary smoothly. The analog-to-digital converter turns a voltage into a number your program can use.',
		example: 'Read a knob on the Feather’s A0 pin to choose how fast the LED blinks.',
		detail: 'A 12-bit conversion gives a value from 0 to 4095 relative to the reference voltage.',
		terms: ['voltage', 'pin']
	},
	pwm: {
		label: 'PWM', job: 'Adjust brightness',
		why: 'Switch a light on and off very quickly and it looks steady. Keeping it on for more of each cycle makes it look brighter.',
		example: 'Fade the Feather’s red LED by gradually increasing its on-time.',
		detail: 'Pulse-width modulation uses 12 slices with two outputs each. The fraction of time spent high is the duty cycle.',
		terms: ['led', 'gpio']
	},
	pio: {
		label: 'PIO', job: 'Generate precise signals',
		why: 'Some devices need a special pattern of pulses. Small programmable units can produce it while the cores do other work.',
		example: 'The Feather can send precisely timed color data to its NeoPixel light.',
		detail: 'Three programmable I/O blocks each contain four state machines that run short programs.',
		terms: ['pio', 'neopixel']
	},
	dma: {
		label: 'DMA', job: 'Move data automatically',
		why: 'Copying one value at a time keeps a core busy. A core can set up a series of transfers and let this circuit handle them.',
		example: 'Collect a stream of voltage readings in working memory while a core updates the Feather’s lights.',
		detail: 'Direct memory access transfers can be paced by requests from peripherals such as the ADC.',
		terms: ['dma', 'sram']
	},
	usb: {
		label: 'USB', job: 'Connect to a computer',
		why: 'A computer needs a common way to exchange messages with the board. The USB controller handles the format and timing of those messages.',
		example: 'With suitable firmware, the Feather can send sensor readings to the serial monitor through its USB-C cable.',
		detail: 'The USB 1.1 controller supports device and host modes. The cable also carries power on separate wires.',
		terms: ['usb', 'serial']
	},
	timers: {
		label: 'Timers', job: 'Track elapsed time',
		why: 'A counter keeps track of time so a program can schedule a task without counting instructions itself.',
		example: 'Ask the Feather to take a new temperature reading every second.',
		detail: 'The two system timers have 64-bit counters and alarms that can interrupt a core.',
		terms: ['interval', 'core']
	},
	clocks: {
		label: 'Clocks', job: 'Set the pace',
		why: 'Regular electrical pulses keep operations in step. Different parts need different rhythms, so the clock system supplies several.',
		example: 'The Feather can keep USB communication at the right pace while the cores run faster.',
		detail: 'Clock generators can use a crystal as a reference. The system clock can run at 150 MHz while USB uses 48 MHz.',
		terms: ['cycle', 'cpu']
	}
} satisfies Record<string, Part>;

export type PartId = keyof typeof parts;
export const tour: PartId[] = ['flash', 'core0', 'core1', 'bus', 'sram', 'i2c', 'gpio'];
export const extraRows: PartId[][] = [
	['dma', 'timers', 'clocks'],
	['spi', 'uart', 'usb'],
	['adc', 'pwm', 'pio']
];
