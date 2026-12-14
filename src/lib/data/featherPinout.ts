import type { HardwareDocTopicId } from './hardwareDocs';
import type { HoverIconKey } from './hardwareIcons';

export type FeatherTopPinId =
	| 'pin_bat'
	| 'pin_en'
	| 'pin_usb'
	| 'pin_13'
	| 'pin_12'
	| 'pin_11'
	| 'pin_10'
	| 'pin_9'
	| 'pin_6'
	| 'pin_5'
	| 'pin_scl'
	| 'pin_sda';

export type FeatherBottomPinId =
	| 'pin_rst'
	| 'pin_3v'
	| 'pin_ar'
	| 'pin_gnd'
	| 'pin_a0'
	| 'pin_a1'
	| 'pin_a2'
	| 'pin_a3'
	| 'pin_24'
	| 'pin_25'
	| 'pin_sck'
	| 'pin_mo'
	| 'pin_mi'
	| 'pin_rx'
	| 'pin_tx'
	| 'pin_d7';

export type FeatherAccessoryId = 'jst_bat' | 'chg_led';

export type FeatherDetailHoverId = FeatherTopPinId | FeatherBottomPinId | FeatherAccessoryId;

export type FeatherPinCategory =
	| 'power'
	| 'battery'
	| 'control'
	| 'i2c'
	| 'spi'
	| 'uart'
	| 'adc'
	| 'gpio';

export interface FeatherPinStat {
	label: string;
	value: string;
}

export interface FeatherPinSpec {
	id: FeatherDetailHoverId;
	label: string;
	title: string;
	subtitle: string;
	badge: string;
	category: FeatherPinCategory;
	summary: string;
	stats: FeatherPinStat[];
	docTopic: HardwareDocTopicId;
	padColor?: string;
}

export interface FeatherLiveSnapshot {
	usbConnected: boolean;
	running: boolean;
	bootloaderMode: boolean;
	redLedOn: boolean;
	lastI2CError: string | null;
	i2cFrames: number;
}

export interface FeatherLiveStatus {
	text: string;
	dotColor: string;
}

export const CATEGORY_STYLE: Record<
	FeatherPinCategory,
	{ accentClass: string; icon: HoverIconKey }
> = {
	power: {
		accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
		icon: 'zap',
	},
	battery: {
		accentClass: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		icon: 'battery',
	},
	control: {
		accentClass: 'border-orange-500/35 bg-orange-500/10 text-orange-700 dark:text-orange-300',
		icon: 'power',
	},
	i2c: {
		accentClass: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
		icon: 'cable',
	},
	spi: {
		accentClass: 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300',
		icon: 'spi',
	},
	uart: {
		accentClass: 'border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300',
		icon: 'uart',
	},
	adc: {
		accentClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
		icon: 'adc',
	},
	gpio: {
		accentClass: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		icon: 'gpio',
	},
};

export const DOC_TOPIC_HINTS: Record<HardwareDocTopicId, string> = {
	rp2350: 'Click for RP2350 pinout & peripheral docs',
	bh1750: 'Click for BH1750 docs',
	bme280: 'Click for BME280 docs',
	i2c: 'Click for I2C & STEMMA QT docs',
	gpio: 'Click for GPIO & LED docs',
	usb_hstx: 'Click for Power, USB-C & Battery docs',
};

export const TOP_HEADER_PINS: readonly FeatherPinSpec[] = [
	{
		id: 'pin_bat',
		label: 'BAT',
		title: 'BAT — LiPo Battery Power Rail',
		subtitle: 'Positive rail wired directly to the 2-pin JST-PH battery jack',
		badge: 'Power · 3.7–4.2 V',
		category: 'battery',
		summary:
			'Connects directly to the positive terminal of a 3.7 V / 4.2 V LiPo battery plugged into the JST-PH jack. Powers the Feather when USB-C is unplugged and carries charging current when USB-C is attached.',
		stats: [
			{ label: 'Voltage', value: '3.7 – 4.2 V' },
			{ label: 'Source', value: 'JST-PH LiPo' },
			{ label: 'Charge Rate', value: '200 mA via USB' },
			{ label: 'Rail Type', value: 'Unregulated' },
		],
		docTopic: 'usb_hstx',
	},
	{
		id: 'pin_en',
		label: 'EN',
		title: 'EN — 3.3 V Regulator Enable',
		subtitle: 'Hardware power switch for the onboard 3.3 V voltage regulator',
		badge: 'Control · Active-High',
		category: 'control',
		summary:
			'Pulled HIGH internally so the 3.3 V regulator stays on by default. Tie EN to GND with a switch to completely power down the RP2350 and STEMMA QT sensors while USB-C LiPo charging still works.',
		stats: [
			{ label: 'Default', value: 'Pulled HIGH' },
			{ label: 'Tie to GND', value: '3.3 V Rail OFF' },
			{ label: 'Controls', value: '3.3 V LDO' },
			{ label: 'LiPo Charger', value: 'Stays Active' },
		],
		docTopic: 'usb_hstx',
	},
	{
		id: 'pin_usb',
		label: 'USB',
		title: 'USB — 5 V USB Bus Power',
		subtitle: 'Direct +5 V power tapped straight from the USB-C port',
		badge: 'Power · +5 V',
		category: 'power',
		summary:
			'Exposes the +5 V rail directly from the USB-C cable whenever the Feather is plugged into a laptop or wall adapter. Handy for powering 5 V peripherals (servos or NeoPixel strips) while RP2350 logic stays at 3.3 V.',
		stats: [
			{ label: 'Voltage', value: '+5.0 V DC' },
			{ label: 'Source', value: 'USB-C VBUS' },
			{ label: 'Unplugged', value: '0 V (Off)' },
			{ label: 'Logic Caution', value: 'Not 3.3 V I/O' },
		],
		docTopic: 'usb_hstx',
	},
	{
		id: 'pin_13',
		label: '13',
		title: 'Pin 13 (D13) — Digital GPIO',
		subtitle: 'Standard Feather D13 header pin (GPIO 7 on ADA-6000)',
		badge: 'GPIO 7 · D13',
		category: 'gpio',
		summary:
			'Classic Feather top-row digital I/O pin. On the Adafruit Feather RP2350 HSTX, D13 maps to GPIO 7—sharing its line with the onboard red user LED—and also supports PWM 3B, SPI0 MOSI, and I2C1 SCL.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 7' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI0 · I2C1' },
			{ label: 'Board Link', value: 'Red LED D7' },
		],
		docTopic: 'gpio',
	},
	{
		id: 'pin_12',
		label: '12',
		title: 'Pin 12 (D12) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O (GPIO 4 on ADA-6000)',
		badge: 'GPIO 4 · D12',
		category: 'gpio',
		summary:
			'Multifunction 3.3 V digital input/output pin. Because RP2350 GP12–GP19 are dedicated to the 22-pin HSTX video port, Adafruit routes header pin 12 to GPIO 4 (PWM 2A, SPI0 MISO, UART0 TX, I2C0 SDA).',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 4' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI0 · I2C0' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_11',
		label: '11',
		title: 'Pin 11 (D11) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O & PWM pin (GPIO 11)',
		badge: 'GPIO 11 · D11',
		category: 'gpio',
		summary:
			'Flexible 3.3 V digital pin for reading buttons, blinking LEDs, or driving custom signals. Supports hardware PWM (PWM5 B), SPI1 MOSI, I2C1 SCL, and RP2350 PIO state machines.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 11' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI1 · I2C1' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_10',
		label: '10',
		title: 'Pin 10 (D10) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O & PWM pin (GPIO 10)',
		badge: 'GPIO 10 · D10',
		category: 'gpio',
		summary:
			'Flexible 3.3 V digital pin frequently used as a FeatherWing SPI chip-select (CS) or PWM dimmer output. Supports hardware PWM (PWM5 A), SPI1 SCK, I2C1 SDA, and PIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 10' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI1 · I2C1' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_9',
		label: '9',
		title: 'Pin 9 (D9) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O & PWM pin (GPIO 9)',
		badge: 'GPIO 9 · D9',
		category: 'gpio',
		summary:
			'Multifunction 3.3 V digital pin for switches, buzzers, or FeatherWing control lines. Supports hardware PWM (PWM4 B), SPI1 CS, UART1 RX, and I2C0 SCL.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 9' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI1 · UART1' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_6',
		label: '6',
		title: 'Pin 6 (D6) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O & PWM pin (GPIO 6)',
		badge: 'GPIO 6 · D6',
		category: 'gpio',
		summary:
			'Multifunction 3.3 V digital pin for reading switches or driving LEDs and servos. Supports hardware PWM (PWM3 A), SPI0 SCK, I2C1 SDA, and RP2350 PIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 6' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI0 · I2C1' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_5',
		label: '5',
		title: 'Pin 5 (D5) — Digital GPIO',
		subtitle: 'General-purpose 3.3 V digital I/O & PWM pin (GPIO 5)',
		badge: 'GPIO 5 · D5',
		category: 'gpio',
		summary:
			'Multifunction 3.3 V digital pin next to the I2C header. Great for sensor interrupts, chip-select signals, or PWM output. Supports PWM2 B, SPI0 CS, UART1 RX, and I2C0 SCL.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 5' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'PWM · SPI0 · UART1' },
			{ label: 'PIO Ready', value: 'Yes' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_scl',
		label: 'SCL',
		title: 'SCL — I2C1 Serial Clock (GPIO 3)',
		subtitle: 'Shared clock wire for STEMMA QT & breadboard I2C sensors',
		badge: 'I2C1 · GP3',
		category: 'i2c',
		summary:
			'Driven by the RP2350 to synchronize every bit transferred on I2C1. Wired in parallel with the yellow wire on the onboard STEMMA QT port and includes a built-in 3.3 V pull-up resistor.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 3' },
			{ label: 'STEMMA Wire', value: 'Yellow (Clock)' },
			{ label: 'Bus Speed', value: '100 kHz' },
			{ label: 'Pull-Up', value: 'Built-in 3.3 V' },
		],
		docTopic: 'i2c',
		padColor: '#facc15',
	},
	{
		id: 'pin_sda',
		label: 'SDA',
		title: 'SDA — I2C1 Serial Data (GPIO 2)',
		subtitle: 'Bidirectional data wire for STEMMA QT & breadboard I2C sensors',
		badge: 'I2C1 · GP2',
		category: 'i2c',
		summary:
			'Carries 7-bit addresses, register opcodes, and sensor readings between the RP2350, BH1750, and BME280. Wired directly in parallel with the blue wire on the STEMMA QT port.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 2' },
			{ label: 'STEMMA Wire', value: 'Blue (Data)' },
			{ label: 'Bus Mode', value: 'Open-Drain' },
			{ label: 'Pull-Up', value: 'Built-in 3.3 V' },
		],
		docTopic: 'i2c',
		padColor: '#38bdf8',
	},
];

export const BOTTOM_HEADER_PINS: readonly FeatherPinSpec[] = [
	{
		id: 'pin_rst',
		label: 'RST',
		title: 'RST — Hardware Reset (RUN Pin)',
		subtitle: 'External reset pin wired in parallel with the RESET button',
		badge: 'Control · Active-Low',
		category: 'control',
		summary:
			'Wired directly to the RP2350 RUN pin and the onboard RESET button. Pull momentarily to GND to reboot the microcontroller from an external switch, FeatherWing, or debug probe.',
		stats: [
			{ label: 'RP2350 Pin', value: 'RUN' },
			{ label: 'Trigger', value: 'Pull LOW (GND)' },
			{ label: 'Default', value: 'Pulled HIGH' },
			{ label: 'With BOOTSEL', value: 'Enters UF2' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_3v',
		label: '3V',
		title: '3V — Regulated 3.3 V Power Output',
		subtitle: 'Clean 3.3 V supply from the onboard voltage regulator',
		badge: 'Power · 3.3 V',
		category: 'power',
		summary:
			'Main regulated 3.3 V rail powering the RP2350, STEMMA QT sensors, and any external 3.3 V breadboard modules. Supplies up to ~500 mA peak from either USB-C or a connected LiPo battery.',
		stats: [
			{ label: 'Voltage', value: '3.3 V Regulated' },
			{ label: 'Max Output', value: '~500 mA Peak' },
			{ label: 'Source', value: 'USB-C or LiPo' },
			{ label: 'Switch Pin', value: 'Controlled by EN' },
		],
		docTopic: 'usb_hstx',
		padColor: '#ef4444',
	},
	{
		id: 'pin_ar',
		label: 'AR',
		title: 'AR — Analog Reference (AREF)',
		subtitle: 'Standard Feather analog reference position (3.3 V full-scale)',
		badge: 'ADC · 3.3 V Ref',
		category: 'adc',
		summary:
			'Standard Feather AREF pin position representing the upper reference voltage for analog measurements on A0–A3. On Feather RP2350, the 12-bit ADC measures 0–3.3 V full-scale (0–4095 counts).',
		stats: [
			{ label: 'Reference', value: '3.3 V Full-Scale' },
			{ label: 'ADC Scale', value: '0 – 4,095 (12-bit)' },
			{ label: 'Applies To', value: 'A0, A1, A2, A3' },
			{ label: 'Layout', value: 'Feather Standard' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_gnd',
		label: 'GND',
		title: 'GND — Common Ground (0 V)',
		subtitle: 'Shared zero-volt return path for power and all logic signals',
		badge: 'Ground · 0 V',
		category: 'power',
		summary:
			'Common 0 V ground plane tied to USB-C, the LiPo battery negative terminal, and the STEMMA QT black wire. Always connect external sensors’ GND here so every device shares the same voltage reference.',
		stats: [
			{ label: 'Voltage', value: '0 V Reference' },
			{ label: 'STEMMA Wire', value: 'Black' },
			{ label: 'Shared With', value: 'USB, BAT, All I/O' },
			{ label: 'Role', value: 'Circuit Return' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_a0',
		label: 'A0',
		title: 'A0 — Analog Input 0 (GPIO 26)',
		subtitle: '12-bit ADC channel 0 & general-purpose 3.3 V digital I/O',
		badge: 'ADC0 · GP26',
		category: 'adc',
		summary:
			'Measures smooth continuous voltages from 0 V to 3.3 V as a 12-bit integer (0–4095)—great for knobs, joysticks, microphones, or soil sensors. Also works as a regular 3.3 V digital GPIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 26 (ADC0)' },
			{ label: 'Resolution', value: '12-bit (0–4095)' },
			{ label: 'Input Range', value: '0 – 3.3 V' },
			{ label: 'Alt Functions', value: 'SPI1 · I2C1 · PWM' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_a1',
		label: 'A1',
		title: 'A1 — Analog Input 1 (GPIO 27)',
		subtitle: '12-bit ADC channel 1 & general-purpose 3.3 V digital I/O',
		badge: 'ADC1 · GP27',
		category: 'adc',
		summary:
			'Second 12-bit analog input channel (0–3.3 V, up to 500 ksps across ADC channels). Pair with A0 to read a two-axis analog thumbstick, or use it as a standard 3.3 V digital pin.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 27 (ADC1)' },
			{ label: 'Resolution', value: '12-bit (0–4095)' },
			{ label: 'Input Range', value: '0 – 3.3 V' },
			{ label: 'Alt Functions', value: 'SPI1 · I2C1 · PWM' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_a2',
		label: 'A2',
		title: 'A2 — Analog Input 2 (GPIO 28)',
		subtitle: '12-bit ADC channel 2 & general-purpose 3.3 V digital I/O',
		badge: 'ADC2 · GP28',
		category: 'adc',
		summary:
			'Third 12-bit analog input channel for reading continuous voltage sensors (thermistors, photoresistors, sliders) between 0 V and 3.3 V. Doubles as a multifunction digital GPIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 28 (ADC2)' },
			{ label: 'Resolution', value: '12-bit (0–4095)' },
			{ label: 'Input Range', value: '0 – 3.3 V' },
			{ label: 'Alt Functions', value: 'SPI1 · I2C0 · PWM' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_a3',
		label: 'A3',
		title: 'A3 — Analog Input 3 (GPIO 29)',
		subtitle: '12-bit ADC channel 3 & general-purpose 3.3 V digital I/O',
		badge: 'ADC3 · GP29',
		category: 'adc',
		summary:
			'Fourth 12-bit analog input channel (0–3.3 V). Ideal for extra analog sensors or reading a battery voltage divider, and also supports standard 3.3 V GPIO, PWM, SPI1, and I2C0.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 29 (ADC3)' },
			{ label: 'Resolution', value: '12-bit (0–4095)' },
			{ label: 'Input Range', value: '0 – 3.3 V' },
			{ label: 'Alt Functions', value: 'SPI1 · I2C0 · PWM' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_24',
		label: '24',
		title: 'Pin 24 — Digital GPIO 24',
		subtitle: 'General-purpose 3.3 V digital I/O, UART1 TX & I2C0 SDA',
		badge: 'GPIO 24',
		category: 'gpio',
		summary:
			'Extra Feather RP2350 digital I/O pin between the analog and SPI headers. Pairs with pin 25 to provide a second serial port (UART1) or second I2C bus (I2C0), plus PWM4 A and PIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 24' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'UART1 TX · I2C0' },
			{ label: 'PWM / PIO', value: 'PWM4 A · PIO' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_25',
		label: '25',
		title: 'Pin 25 — Digital GPIO 25',
		subtitle: 'General-purpose 3.3 V digital I/O, UART1 RX & I2C0 SCL',
		badge: 'GPIO 25',
		category: 'gpio',
		summary:
			'Companion digital I/O pin next to GPIO 24. Supports UART1 RX, I2C0 SCL, hardware PWM4 B, and RP2350 Programmable I/O (PIO) state machines.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 25' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'UART1 RX · I2C0' },
			{ label: 'PWM / PIO', value: 'PWM4 B · PIO' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_sck',
		label: 'SCK',
		title: 'SCK — SPI0 Serial Clock (GPIO 22)',
		subtitle: 'High-speed clock line for SPI displays, SD cards & radios',
		badge: 'SPI0 · GP22',
		category: 'spi',
		summary:
			'Generates the fast timing pulse for the main SPI0 bus—running at megahertz speeds for color TFT screens, microSD card readers, and Wi-Fi/LoRa FeatherWings.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 22' },
			{ label: 'Bus Role', value: 'SPI0 Clock' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'I2C1 · PWM3 A' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_mo',
		label: 'MO',
		title: 'MO — SPI0 MOSI (GPIO 23)',
		subtitle: 'Controller Out / Peripheral In data line for SPI0',
		badge: 'SPI0 · GP23',
		category: 'spi',
		summary:
			'Streams high-speed serial data FROM the RP2350 TO an SPI peripheral—such as sending pixel graphics to a TFT screen or writing data to a microSD card. Also works as a 3.3 V GPIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 23' },
			{ label: 'Bus Role', value: 'SPI0 Data Out' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'I2C1 · PWM3 B' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_mi',
		label: 'MI',
		title: 'MI — SPI0 MISO (GPIO 20)',
		subtitle: 'Controller In / Peripheral Out data line for SPI0',
		badge: 'SPI0 · GP20',
		category: 'spi',
		summary:
			'Reads high-speed serial data FROM an SPI peripheral back INTO the RP2350—such as loading files from a microSD card or receiving packets from a radio module. Also works as a 3.3 V GPIO.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 20' },
			{ label: 'Bus Role', value: 'SPI0 Data In' },
			{ label: 'Logic Level', value: '3.3 V' },
			{ label: 'Alt Functions', value: 'UART1 · I2C0 · PWM' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_rx',
		label: 'RX',
		title: 'RX — UART0 Serial Receive (GPIO 1)',
		subtitle: 'Hardware asynchronous serial input (listen line)',
		badge: 'UART0 · GP1',
		category: 'uart',
		summary:
			'Receives serial bytes from GPS modules, Bluetooth adapters, or a USB-UART debug probe. Wire the other device’s TX pin into this RX pin so they can chat.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 1' },
			{ label: 'Bus Role', value: 'UART0 Receive' },
			{ label: 'Ziggolo Baud', value: '115200 bps' },
			{ label: 'Logic Level', value: '3.3 V' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_tx',
		label: 'TX',
		title: 'TX — UART0 Serial Transmit (GPIO 0)',
		subtitle: 'Hardware asynchronous serial output (talk line)',
		badge: 'UART0 · GP0',
		category: 'uart',
		summary:
			'Transmits serial bytes out of the RP2350. Ziggolo’s MicroZig firmware mirrors its 115200-baud NDJSON sensor telemetry onto UART0 TX alongside USB-CDC for hardware debug probes.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 0' },
			{ label: 'Bus Role', value: 'UART0 Transmit' },
			{ label: 'Ziggolo Baud', value: '115200 bps' },
			{ label: 'Logic Level', value: '3.3 V' },
		],
		docTopic: 'rp2350',
	},
	{
		id: 'pin_d7',
		label: 'D7',
		title: 'D7 — Digital Pin & Red LED (GPIO 7)',
		subtitle: 'Header breakout tied to the onboard red user heartbeat LED',
		badge: 'GPIO 7 · LED',
		category: 'gpio',
		summary:
			'Directly wired to GPIO 7 and the onboard red heartbeat LED. Ziggolo’s firmware toggles this pin every sensor poll cycle so you can confirm loop liveness visually or on a logic analyzer.',
		stats: [
			{ label: 'RP2350 Pin', value: 'GPIO 7' },
			{ label: 'Drive Mode', value: '3.3 V Push-Pull' },
			{ label: 'Board Link', value: 'Red LED D7' },
			{ label: 'Alt Functions', value: 'PWM · SPI0 · I2C1' },
		],
		docTopic: 'gpio',
		padColor: '#fb7185',
	},
];

export const FEATHER_ACCESSORIES: readonly FeatherPinSpec[] = [
	{
		id: 'jst_bat',
		label: 'JST-PH',
		title: 'JST-PH 2-Pin LiPo Battery Port',
		subtitle: 'Plug in a 3.7 V / 4.2 V rechargeable LiPo battery to run cordless',
		badge: 'JST-PH · 3.7 V',
		category: 'battery',
		summary:
			'Connect a standard 1-cell 3.7 V LiPo / LiIon battery here to take your Feather RP2350 cordless. Onboard power-path diodes switch automatically between USB-C and battery, and USB-C recharges the cell at 200 mA.',
		stats: [
			{ label: 'Connector', value: '2-Pin JST-PH' },
			{ label: 'Battery', value: '3.7 / 4.2 V LiPo' },
			{ label: 'Charge Rate', value: '200 mA (USB)' },
			{ label: 'Header Link', value: 'BAT & GND Pins' },
		],
		docTopic: 'usb_hstx',
	},
	{
		id: 'chg_led',
		label: 'CHG',
		title: 'CHG — LiPo Battery Charger LED',
		subtitle: 'Amber status indicator for the built-in 200 mA LiPo charger',
		badge: 'Charger · LED',
		category: 'battery',
		summary:
			'Driven by the onboard MCP73831 LiPo charger IC. Glows solid amber while a connected LiPo battery is charging from USB-C 5 V and turns off when full (4.2 V). With USB plugged in and no battery attached, a faint glow or flicker is completely normal!',
		stats: [
			{ label: 'Charger IC', value: 'MCP73831' },
			{ label: 'Charge Current', value: '200 mA' },
			{ label: 'Solid Amber', value: 'Charging LiPo' },
			{ label: 'Off (w/ Bat)', value: 'Battery Full' },
		],
		docTopic: 'usb_hstx',
	},
];

const ALL_FEATHER_SPECS: readonly FeatherPinSpec[] = [
	...TOP_HEADER_PINS,
	...BOTTOM_HEADER_PINS,
	...FEATHER_ACCESSORIES,
];

export const FEATHER_PIN_MAP: Record<FeatherDetailHoverId, FeatherPinSpec> = Object.fromEntries(
	ALL_FEATHER_SPECS.map((spec) => [spec.id, spec])
) as Record<FeatherDetailHoverId, FeatherPinSpec>;

export function isFeatherDetailHoverId(id: string): id is FeatherDetailHoverId {
	return Object.prototype.hasOwnProperty.call(FEATHER_PIN_MAP, id);
}

export function getFeatherPinLiveStatus(
	id: FeatherDetailHoverId,
	snap: FeatherLiveSnapshot
): FeatherLiveStatus {
	if (!snap.usbConnected) {
		if (id === 'pin_gnd') {
			return { text: '0 V common ground reference', dotColor: '#94a3b8' };
		}
		if (id === 'jst_bat') {
			return {
				text: 'No battery connected — plug in USB-C or a 3.7 V LiPo',
				dotColor: '#64748b',
			};
		}
		if (id === 'chg_led') {
			return {
				text: 'CHG LED off — plug in USB-C 5 V to power LiPo charger',
				dotColor: '#64748b',
			};
		}
		return {
			text: 'Board unpowered (0 V) — plug in USB-C cable first',
			dotColor: '#64748b',
		};
	}

	switch (id) {
		case 'pin_usb':
			return { text: '+5.0 V live from USB-C cable', dotColor: '#10b981' };
		case 'pin_3v':
			return { text: '3.3 V regulated rail active (powering MCU & STEMMA)', dotColor: '#10b981' };
		case 'pin_en':
			return { text: 'Pulled HIGH — 3.3 V regulator enabled', dotColor: '#10b981' };
		case 'pin_bat':
			return { text: 'No LiPo attached — running from USB-C 5 V rail', dotColor: '#f59e0b' };
		case 'jst_bat':
			return { text: 'Empty jack — board powered via USB-C 5 V', dotColor: '#f59e0b' };
		case 'chg_led':
			return {
				text: 'Amber LED lit — USB-C 5 V active (200 mA charger ready)',
				dotColor: '#f59e0b',
			};
		case 'pin_gnd':
			return { text: '0 V common ground reference (USB & STEMMA linked)', dotColor: '#94a3b8' };
		case 'pin_rst':
			return {
				text: snap.bootloaderMode
					? 'HIGH — RP2350 booted into UF2 Bootloader mode'
					: snap.running
						? 'HIGH — RP2350 running normally'
						: 'HIGH — RP2350 CPU paused',
				dotColor: snap.bootloaderMode ? '#38bdf8' : snap.running ? '#10b981' : '#94a3b8',
			};
		case 'pin_scl':
		case 'pin_sda':
			return snap.lastI2CError
				? { text: `I2C1 Bus Fault: ${snap.lastI2CError}`, dotColor: '#f43f5e' }
				: {
						text: `I2C1 active @ 100 kHz · ${snap.i2cFrames} logged frames`,
						dotColor: id === 'pin_scl' ? '#facc15' : '#38bdf8',
					};
		case 'pin_d7':
		case 'pin_13':
			return {
				text: snap.redLedOn
					? 'GPIO 7 HIGH (3.3 V) — onboard Red LED ON'
					: 'GPIO 7 LOW (0 V) — onboard Red LED OFF',
				dotColor: snap.redLedOn ? '#ff3b5c' : '#64748b',
			};
		case 'pin_tx':
		case 'pin_rx':
			return {
				text: snap.running
					? 'UART0 active @ 115200 baud (NDJSON debug mirror)'
					: 'UART0 idle (CPU paused / bootloader)',
				dotColor: snap.running ? '#14b8a6' : '#94a3b8',
			};
		case 'pin_ar':
			return { text: '3.3 V ADC reference active for A0–A3', dotColor: '#10b981' };
		case 'pin_a0':
		case 'pin_a1':
		case 'pin_a2':
		case 'pin_a3':
			return { text: '12-bit ADC / 3.3 V GPIO idle & ready', dotColor: '#10b981' };
		case 'pin_sck':
		case 'pin_mo':
		case 'pin_mi':
			return { text: 'SPI0 bus idle & ready for displays / SD / radios', dotColor: '#a855f7' };
		default:
			return { text: '3.3 V multifunction GPIO idle & ready', dotColor: '#f59e0b' };
	}
}
