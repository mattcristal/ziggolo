import type { HardwareDocTopicId } from './hardwareDocs';
import type { TermId } from './termIds';

export { isTermId, type TermId } from './termIds';

export const categories = ['Hardware', 'Electricity', 'Programming', 'Measurements', 'Communication'] as const;
export type Category = typeof categories[number];

interface Entry {
	name: string;
	category: Category;
	aliases: readonly string[];
	definition: string;
	example: string;
	detail?: string;
	related: readonly string[];
	lesson?: string;
	guide?: HardwareDocTopicId;
}

const entries = {
	cpu: {
		name: 'CPU', category: 'Hardware', aliases: ['central processing unit', 'processor'],
		definition: 'The part of a computer that follows instructions and performs calculations.',
		example: 'The CPU compares a light reading with a limit.',
		related: ['core', 'instruction', 'microcontroller'], guide: 'rp2350'
	},
	core: {
		name: 'Processor core', category: 'Hardware', aliases: ['CPU core', 'core'],
		definition: 'A unit inside a processor that can run its own sequence of instructions.',
		example: 'Core 0 can read a sensor while Core 1 updates a display if the program starts both.',
		related: ['cpu', 'instruction'], guide: 'rp2350'
	},
	instruction: {
		name: 'Instruction', category: 'Programming', aliases: ['machine instruction'],
		definition: 'One operation a processor can carry out, such as adding two numbers.',
		example: 'A single line of Zig can turn into several machine instructions.',
		related: ['cpu', 'cycle', 'program'], guide: 'rp2350'
	},
	cycle: {
		name: 'Clock cycle', category: 'Hardware', aliases: ['clock tick'],
		definition: 'One beat of the repeating signal that sets the pace of a circuit.',
		example: 'A processor may need several clock cycles to finish a division.',
		related: ['instruction', 'cpu'], guide: 'rp2350'
	},
	ram: {
		name: 'RAM', category: 'Hardware', aliases: ['random access memory'],
		definition: 'Working memory where a running program can quickly read and change data.',
		example: 'A program can keep its last ten temperature readings in RAM.',
		related: ['sram', 'flash'], guide: 'rp2350'
	},
	sram: {
		name: 'SRAM', category: 'Hardware', aliases: ['static random access memory'],
		definition: 'A type of RAM that holds each bit without periodic refresh while power stays on.',
		example: 'The RP2350 can keep a message in SRAM while it prepares to send it over USB.',
		related: ['ram', 'rp2350'], guide: 'rp2350'
	},
	flash: {
		name: 'Flash memory', category: 'Hardware', aliases: ['flash', 'QSPI flash'],
		definition: 'Storage that keeps data without power and can be erased and rewritten in blocks.',
		example: 'Unplug the Feather and the program stays in its flash chip.',
		related: ['ram', 'firmware', 'flashing'], guide: 'rp2350'
	},
	peripheral: {
		name: 'Peripheral', category: 'Hardware', aliases: ['peripherals'],
		definition: 'Hardware that handles a specific task for a processor, such as sending data.',
		example: 'The I2C peripheral generates clock pulses for the sensors.',
		related: ['cpu', 'register', 'i2c'], guide: 'rp2350'
	},
	bootloader: {
		name: 'Bootloader', category: 'Programming', aliases: ['USB bootloader'],
		definition: 'A small program that helps load or start other software on a device.',
		example: 'The Feather can use the USB bootloader in the RP2350 to install new firmware.',
		related: ['firmware', 'flash', 'flashing'], guide: 'rp2350'
	},
	pio: {
		name: 'PIO', category: 'Hardware', aliases: ['programmable input/output', 'programmable I/O'],
		definition: 'Hardware that runs short programs to read or change pins at precise times.',
		example: 'A PIO state machine can send the timed pulses a NeoPixel needs.',
		related: ['gpio', 'peripheral', 'neopixel'], guide: 'rp2350'
	},
	dma: {
		name: 'DMA', category: 'Hardware', aliases: ['direct memory access'],
		definition: 'Hardware that moves data between memory and devices or within memory after a processor sets up the transfer.',
		example: 'DMA can feed pixel data from RAM to a display interface while the CPU prepares the next image.',
		related: ['ram', 'peripheral', 'cpu'], guide: 'rp2350'
	},
	microcontroller: {
		name: 'Microcontroller', category: 'Hardware', aliases: ['MCU'],
		definition: 'A tiny computer on a chip with memory and connections for controlling devices.',
		example: 'A washing machine uses one to check the water level and start the motor.',
		related: ['microprocessor', 'rp2350', 'board'], lesson: 'board', guide: 'rp2350'
	},
	microprocessor: {
		name: 'Microprocessor', category: 'Hardware', aliases: ['MPU'],
		definition: 'A chip that carries out instructions and does calculations.',
		example: 'A laptop’s processor calculates where to draw each window on screen.',
		detail: 'A microcontroller combines a processor with memory and hardware for talking to devices. A standalone microprocessor often relies on separate chips for these jobs.',
		related: ['microcontroller', 'program'], guide: 'rp2350'
	},
	board: {
		name: 'Electronic board', category: 'Hardware', aliases: ['circuit board', 'board', 'PCB'],
		definition: 'A flat base with metal paths that connect electronic parts.',
		example: 'The Feather board connects the main chip to lights and a USB socket.',
		related: ['microcontroller', 'pin'], lesson: 'board', guide: 'rp2350'
	},
	sensor: {
		name: 'Sensor', category: 'Hardware', aliases: ['sensors'],
		definition: 'A part that detects something in its surroundings and produces a signal.',
		example: 'A phone uses a light sensor to decide how bright its screen should be.',
		related: ['actuator', 'bh1750', 'bme280'], lesson: 'light'
	},
	actuator: {
		name: 'Actuator', category: 'Hardware', aliases: [],
		definition: 'A device that turns a control signal and energy into a physical action.',
		example: 'When a room gets hot, a controller can start a motor that spins a fan.',
		related: ['sensor', 'power'], lesson: 'room'
	},
	led: {
		name: 'LED', category: 'Hardware', aliases: ['light-emitting diode'],
		definition: 'A small part that lights up when electric current flows through it in the right direction.',
		example: 'The blinking red light on the Feather shows that the program is running.',
		related: ['neopixel', 'current'], guide: 'gpio', lesson: 'board'
	},
	neopixel: {
		name: 'NeoPixel', category: 'Hardware', aliases: ['addressable RGB LED'],
		definition: 'A color LED with a built-in controller that lets a program set its color and brightness.',
		example: 'The board’s NeoPixel mixes red and blue light to make purple.',
		related: ['led', 'threshold'], lesson: 'light', guide: 'gpio'
	},
	gpio: {
		name: 'GPIO', category: 'Hardware', aliases: ['general-purpose input/output'],
		definition: 'Connections a program can use to read or send electrical signals.',
		example: 'One GPIO pin can read a button while another switches on a light.',
		related: ['pin', 'led'], guide: 'gpio'
	},
	pin: {
		name: 'Pin', category: 'Hardware', aliases: ['pins'],
		definition: 'An electrical connection point on a chip or board.',
		example: 'A sensor’s ground pin connects to the board’s ground.',
		related: ['gpio', 'ground'], guide: 'gpio'
	},
	power: {
		name: 'Power', category: 'Electricity', aliases: ['electrical power', 'watts'],
		definition: 'How quickly a device uses or supplies energy, measured in watts.',
		example: 'A 10-watt lamp uses twice as much energy each minute as a 5-watt lamp.',
		related: ['voltage', 'current', 'usb'], lesson: 'board'
	},
	voltage: {
		name: 'Voltage', category: 'Electricity', aliases: ['potential difference', 'volts'],
		definition: 'The electrical push between two points, measured in volts.',
		example: 'A fresh alkaline AA battery provides about 1.5 volts between its ends.',
		related: ['current', 'ground'], guide: 'gpio'
	},
	current: {
		name: 'Current', category: 'Electricity', aliases: ['electric current', 'amps', 'amperes'],
		definition: 'How much electric charge flows past a point each second, measured in amperes.',
		example: 'A small indicator LED might draw 5 milliamperes when lit.',
		related: ['voltage', 'power', 'led'], guide: 'gpio'
	},
	ground: {
		name: 'Ground', category: 'Electricity', aliases: ['GND'],
		definition: 'The point a circuit uses as zero volts when measuring other voltages.',
		example: 'The board and sensor share a ground wire so they agree on what counts as a high signal.',
		detail: 'Ground often provides a return path for current. A battery-powered circuit can have a ground without any connection to the earth.',
		related: ['voltage', 'pin'], guide: 'i2c'
	},
	usb: {
		name: 'USB', category: 'Communication', aliases: ['Universal Serial Bus', 'USB-C'],
		definition: 'A standard way to connect devices to supply power and exchange data.',
		example: 'A USB data cable lets a laptop power the board and receive sensor readings.',
		related: ['power', 'serial'], guide: 'usb_hstx', lesson: 'board'
	},
	firmware: {
		name: 'Firmware', category: 'Programming', aliases: [],
		definition: 'Software stored on a device that tells its hardware how to work.',
		example: 'A thermostat’s firmware checks the temperature and decides when to heat the room.',
		related: ['flashing', 'program', 'bootloader', 'flash'], lesson: 'program', guide: 'usb_hstx'
	},
	program: {
		name: 'Program', category: 'Programming', aliases: ['computer program'],
		definition: 'A set of instructions a computer follows to do a job.',
		example: 'A timer counts down and sounds a buzzer when it reaches zero.',
		related: ['code', 'firmware'], lesson: 'program'
	},
	code: {
		name: 'Code', category: 'Programming', aliases: ['source code'],
		definition: 'Instructions written in a programming language.',
		example: 'A few lines of Zig can tell the board when to change the light’s color.',
		related: ['program', 'zig'], lesson: 'program'
	},
	variable: {
		name: 'Variable', category: 'Programming', aliases: ['var'],
		definition: 'A named place to store a value that can change while a program runs.',
		example: 'A step counter updates a variable each time you take a step.',
		related: ['constant', 'data'], lesson: 'program'
	},
	constant: {
		name: 'Constant', category: 'Programming', aliases: ['const', 'constants'],
		definition: 'A name for a value that stays fixed while a program runs.',
		example: 'A program can keep its 80 lux limit constant while the light reading changes.',
		related: ['variable', 'threshold'], lesson: 'program'
	},
	threshold: {
		name: 'Threshold', category: 'Programming', aliases: ['limit', 'cutoff'],
		definition: 'A value that determines when something should change.',
		example: 'A night light might turn on when brightness falls below 80 lux.',
		related: ['constant', 'lux'], lesson: 'light'
	},
	uf2: {
		name: 'UF2', category: 'Programming', aliases: ['USB Flashing Format', '.uf2'],
		definition: 'A file format for installing a program on a microcontroller over USB.',
		example: 'Copying a .uf2 file built for the Feather RP2350 to its USB drive replaces the current program. The board restarts and runs the new program.',
		detail: 'To open the RP2350 drive, connect the Feather with a USB data cable. Hold BOOTSEL, tap RESET, then release BOOTSEL. The drive disappears when the board restarts.',
		related: ['firmware', 'bootloader', 'flashing'], guide: 'usb_hstx'
	},
	flashing: {
		name: 'Flashing', category: 'Programming', aliases: ['Flash & Run'],
		definition: 'Writing a program to memory that keeps it even when the power goes off.',
		example: 'After you flash a new light program, the board runs it the next time it starts.',
		detail: 'Flash & Run in the simulator applies supported settings to the virtual board. It leaves a connected physical board unchanged.',
		related: ['firmware', 'uf2', 'usb'], lesson: 'program', guide: 'usb_hstx'
	},
	lux: {
		name: 'Lux', category: 'Measurements', aliases: ['lx', 'illuminance'],
		definition: 'A unit for how much visible light falls on a surface.',
		example: 'A well-lit desk might receive about 500 lux.',
		related: ['bh1750', 'threshold'], lesson: 'light', guide: 'bh1750'
	},
	temperature: {
		name: 'Temperature', category: 'Measurements', aliases: ['°C', 'Celsius'],
		definition: 'A measure of how hot or cold something is.',
		example: 'A comfortable room might be around 21 °C.',
		related: ['humidity', 'bme280'], lesson: 'weather'
	},
	humidity: {
		name: 'Relative humidity', category: 'Measurements', aliases: ['RH', 'humidity'],
		definition: 'A percentage showing how close the air is to being saturated with water vapor at its current temperature.',
		example: 'At 100% relative humidity, a little cooling can cause tiny drops of water to form.',
		detail: 'Warming air without adding moisture usually lowers its relative humidity.',
		related: ['temperature', 'bme280'], lesson: 'weather'
	},
	pressure: {
		name: 'Air pressure', category: 'Measurements', aliases: ['atmospheric pressure', 'barometric pressure', 'hPa'],
		definition: 'The force of air pushing on each unit of surface area.',
		example: 'Near sea level you might measure about 1,013 hectopascals (hPa). Higher up a mountain the reading usually drops.',
		related: ['bme280', 'temperature'], lesson: 'weather'
	},
	i2c: {
		name: 'I2C', category: 'Communication', aliases: ['I²C', 'Inter-Integrated Circuit', 'IIC'],
		definition: 'A way for electronic devices to exchange information using two signal wires.',
		example: 'Your board uses I2C to ask the light and weather sensors for their measurements.',
		detail: 'One wire carries information and the other keeps time. Each device listens for its own address.',
		related: ['sda', 'scl', 'address'], lesson: 'bus', guide: 'i2c'
	},
	sda: {
		name: 'SDA', category: 'Communication', aliases: ['serial data line'],
		definition: 'The I2C wire that carries information in both directions.',
		example: 'The board sends a request on SDA, then the sensor sends its reading back on the same wire.',
		related: ['scl', 'i2c'], guide: 'i2c'
	},
	scl: {
		name: 'SCL', category: 'Communication', aliases: ['serial clock line'],
		definition: 'The I2C wire that carries timing pulses so devices know when to read each signal.',
		example: 'The board sends pulses on SCL while the light sensor sends a number on SDA.',
		related: ['sda', 'i2c'], guide: 'i2c'
	},
	address: {
		name: 'Device address', category: 'Communication', aliases: ['I2C address', 'address'],
		definition: 'A number that selects a device on a shared connection.',
		example: 'In Ziggolo, the board calls 0x23 for light and 0x76 for weather.',
		related: ['i2c', 'hex'], lesson: 'bus', guide: 'i2c'
	},
	data: {
		name: 'Data', category: 'Measurements', aliases: ['sensor data'],
		definition: 'Information that a computer can store, process or send.',
		example: 'A list of hourly temperature readings is data you can plot on a chart.',
		related: ['telemetry', 'byte'], lesson: 'data'
	},
	telemetry: {
		name: 'Telemetry', category: 'Measurements', aliases: [],
		definition: 'Measurements sent automatically from a device to another place for monitoring.',
		example: 'A greenhouse monitor sends humidity readings to a dashboard indoors.',
		related: ['data', 'interval', 'serial', 'mqtt'], lesson: 'data'
	},
	mqtt: {
		name: 'MQTT', category: 'Communication', aliases: ['Internet of Things', 'IoT', 'publish/subscribe'],
		definition: 'A lightweight set of rules for sending messages between devices over a network.',
		example: 'A room monitor sends one temperature reading. A wall display and a phone can both receive it.',
		detail: 'Devices send messages to a server called a broker. It checks which devices asked for each kind of message and passes it along.',
		related: ['broker', 'publish', 'subscribe', 'telemetry'], lesson: 'mqtt'
	},
	broker: {
		name: 'Broker', category: 'Communication', aliases: ['MQTT broker'],
		definition: 'A server that forwards messages to devices whose subscriptions match the message topic.',
		example: 'The broker forwards a temperature reading to two displays that both asked for it.',
		related: ['mqtt', 'topic', 'subscribe'], lesson: 'mqtt'
	},
	topic: {
		name: 'Topic', category: 'Communication', aliases: ['MQTT topic'],
		definition: 'A label that tells the broker what a message is about. Slashes separate the parts of the label.',
		example: 'The topic home/room/temperature identifies the measurement and where it came from.',
		related: ['mqtt', 'broker', 'payload'], lesson: 'mqtt'
	},
	publish: {
		name: 'Publish', category: 'Communication', aliases: ['publisher', 'publishing'],
		definition: 'Send a message to the broker with a topic and a payload.',
		example: 'A greenhouse monitor publishes a humidity reading every minute.',
		related: ['mqtt', 'topic', 'payload', 'subscribe'], lesson: 'mqtt'
	},
	subscribe: {
		name: 'Subscribe', category: 'Communication', aliases: ['subscriber', 'subscription'],
		definition: 'Ask a broker to send you messages that match a topic or pattern.',
		example: 'A phone subscribes to home/room/temperature to follow changes in the room.',
		related: ['mqtt', 'broker', 'topic', 'publish'], lesson: 'mqtt'
	},
	payload: {
		name: 'Payload', category: 'Communication', aliases: ['message content'],
		definition: 'The data carried inside a message.',
		example: 'A message on home/room/temperature could carry the text “24.5 °C” as its payload.',
		related: ['mqtt', 'topic', 'data'], lesson: 'mqtt'
	},
	interval: {
		name: 'Sampling interval', category: 'Measurements', aliases: ['sample period', 'sampling period'],
		definition: 'The time between two consecutive measurements.',
		example: 'With an interval of half a second, the board takes two readings per second.',
		related: ['data', 'telemetry'], lesson: 'data'
	},
	serial: {
		name: 'Serial communication', category: 'Communication', aliases: ['serial', 'Web Serial'],
		definition: 'Sending information one bit at a time in sequence. Each bit is a zero or a one.',
		example: 'The board sends a line of readings to the serial console on your computer.',
		related: ['usb', 'byte', 'telemetry'], guide: 'usb_hstx'
	},
	register: {
		name: 'Register', category: 'Communication', aliases: ['registers'],
		definition: 'A small storage location inside a chip that holds a setting, a reading or a status value.',
		example: 'The board can read the BME280’s ID register to check which chip is connected.',
		related: ['address', 'byte', 'peripheral'], guide: 'bme280'
	},
	byte: {
		name: 'Byte', category: 'Communication', aliases: ['bytes', '8 bits'],
		definition: 'A group of eight bits. Each bit can be zero or one.',
		example: 'One byte can represent a red brightness level from 0 to 255.',
		related: ['hex', 'data'], lesson: 'bus'
	},
	hex: {
		name: 'Hexadecimal', category: 'Programming', aliases: ['hex', 'base 16', '0x'],
		definition: 'A way to write numbers using 16 digits. A through F stand for 10 through 15.',
		example: 'The address 0x23 means 2 × 16 plus 3, or 35 in everyday numbers.',
		related: ['byte', 'address'], lesson: 'bus'
	},
	ack: {
		name: 'ACK', category: 'Communication', aliases: ['acknowledgment', 'acknowledge'],
		definition: 'An I2C signal confirming that a receiver accepted a byte.',
		example: 'The light sensor replies with ACK when it recognizes its address and is ready.',
		related: ['nack', 'byte'], guide: 'i2c'
	},
	nack: {
		name: 'NACK', category: 'Communication', aliases: ['negative acknowledgment', 'not acknowledge'],
		definition: 'An I2C signal that a byte was not acknowledged or that the receiver needs no more data.',
		example: 'The board sends NACK after the last byte it wants to read from a sensor.',
		detail: 'A NACK right after an address can also mean no device answered. Check the address and connection.',
		related: ['ack', 'address'], guide: 'i2c', lesson: 'repair'
	},
	stemma: {
		name: 'STEMMA QT', category: 'Hardware', aliases: ['STEMMA'],
		definition: 'A small four-wire connector system for plugging I2C devices together without soldering.',
		example: 'One cable carries power, ground and both signal wires to the light sensor.',
		related: ['i2c', 'ground'], guide: 'i2c'
	},
	rp2350: {
		name: 'RP2350', category: 'Hardware', aliases: ['Raspberry Pi RP2350'],
		definition: 'The microcontroller from Raspberry Pi that runs the program on your Feather board.',
		example: 'The RP2350 compares the light reading with a limit and picks an LED color.',
		related: ['microcontroller', 'cpu', 'sram', 'gpio'], guide: 'rp2350', lesson: 'board'
	},
	bh1750: {
		name: 'BH1750', category: 'Hardware', aliases: ['light sensor', 'BH1750FVI'],
		definition: 'A sensor chip that measures how much visible light reaches it.',
		example: 'If you shade the BH1750 with your hand, its reading in lux drops.',
		related: ['lux', 'i2c'], guide: 'bh1750', lesson: 'light'
	},
	bme280: {
		name: 'BME280', category: 'Hardware', aliases: ['weather sensor', 'environmental sensor'],
		definition: 'A sensor chip that measures temperature, relative humidity and air pressure.',
		example: 'A weather station can use one BME280 to track all three readings overnight.',
		related: ['temperature', 'humidity', 'pressure'], guide: 'bme280', lesson: 'weather'
	},
	zig: {
		name: 'Zig', category: 'Programming', aliases: ['Zig language'],
		definition: 'A programming language you can use to write instructions for computers and tiny chips.',
		example: 'In Zig, const limit = 80; gives the number 80 a name.',
		related: ['code', 'microzig'], lesson: 'program'
	},
	microzig: {
		name: 'MicroZig', category: 'Programming', aliases: [],
		definition: 'A toolkit for writing and building programs for microcontrollers in Zig.',
		example: 'A developer can use MicroZig to build firmware that blinks a board’s LED.',
		related: ['zig', 'firmware', 'microcontroller'], lesson: 'program', guide: 'rp2350'
	}
} as const satisfies Record<TermId, Entry>;

export interface GlossaryEntry extends Entry {
	related: readonly TermId[];
}
export const glossary: Record<TermId, GlossaryEntry> = entries;
export const termIds = (Object.keys(glossary) as TermId[]).sort((a, b) =>
	glossary[a].name.localeCompare(glossary[b].name, 'en'));

function normalize(value: string) {
	return value.normalize('NFKC').toLowerCase().replace(/[-/\s]+/g, ' ').trim();
}

export function searchTerms(query: string, category?: Category, letter = '') {
	const needle = normalize(query);
	return termIds.filter(id => {
		const entry = glossary[id];
		return (!category || entry.category === category) && entry.name.startsWith(letter)
			&& [entry.name, ...entry.aliases, entry.definition].some(value => normalize(value).includes(needle));
	});
}

// Only authors' selected names in plain prose are eligible. Consume each term once.
export function termParts(text: string, terms: Partial<Record<TermId, string>>) {
	const matches = [];
	for (const id of termIds) {
		const label = terms[id];
		if (!label) continue;
		const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const match = new RegExp('(?<![\\w])' + escaped + '(?![\\w])', 'i').exec(text);
		if (match) matches.push({ id, index: match.index, label: match[0] });
	}
	const parts: { text: string; id?: TermId }[] = [];
	let start = 0;
	for (const { id, index, label } of matches.sort((a, b) => a.index - b.index || b.label.length - a.label.length)) {
		if (index < start) continue;
		parts.push({ text: text.slice(start, index) }, { text: label, id });
		start = index + label.length;
	}
	return [...parts, { text: text.slice(start), id: undefined }];
}
