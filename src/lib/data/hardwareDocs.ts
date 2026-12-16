export type HardwareDocTopicId = 'rp2350' | 'bh1750' | 'bme280' | 'i2c' | 'gpio' | 'usb_hstx';

export interface DocStat {
	label: string;
	value: string;
	hint?: string;
}

export interface DocSpecRow {
	key: string;
	value: string;
	note?: string;
}

export interface HardwareDocTopic {
	id: HardwareDocTopicId;
	shortLabel: string;
	title: string;
	subtitle: string;
	badge: string;
	accentClass: string;
	summary: string;
	stats: DocStat[];
	highlights: { title: string; detail: string }[];
	specsTitle: string;
	specs: DocSpecRow[];
	wiringTitle: string;
	wiringNotes: string[];
	codeTitle: string;
	codeSnippet: string;
	tip?: string;
}

export const datasheet = 'https://pip-assets.raspberrypi.com/categories/1214-rp2350/documents/RP-008373-DS-4-rp2350-datasheet.pdf';
export const featherPinouts = 'https://learn.adafruit.com/adafruit-feather-rp2350/pinouts';

export const rpStats = {
	cores: { label: 'Two CPU cores', value: 'Up to 150 MHz', hint: 'At 150 MHz the clock ticks 150 million times per second. Each tick is a clock cycle. A single instruction can take several cycles, so clock speed alone cannot tell you how many instructions finish.' },
	sram: { label: 'On-chip SRAM', value: '520 KB', hint: 'Both cores share this working memory, called static RAM. It can hold code and sensor readings while power is on.' },
	flash: { label: 'Feather flash', value: '8 MB', hint: 'A separate chip on the Feather keeps the program even when you unplug the board.' },
	pio: { label: 'Programmable I/O', value: '3 PIO blocks', hint: 'Each block has four units called state machines. These 12 units can run short programs to time signals on pins.' }
};

export const rpDetails = {
	startup: { title: 'Two cores', detail: 'Core 0 starts the application. Core 1 waits until software starts work on it.' },
	pins: { title: 'Pins on the board', detail: 'The RP2350A has 30 general-purpose input/output (GPIO) pins and the RP2350B has 48. The Feather routes some to onboard devices and connectors, so only a subset reaches the headers.' },
	recovery: { title: 'Recovering a program', detail: 'The USB bootloader lives in read-only memory (ROM) on the chip. This normally lets you replace a faulty program even if it cannot start. Security settings can restrict USB recovery.' }
};

export const adcExample = 'An analog-to-digital converter (ADC) measures a voltage. Its 12-bit result is one of 4096 codes (0–4095). With a 3.3 V reference, estimate volts as code × 3.3 / 4096. A reading of 2048 means about 1.65 V. Noise and reference variations affect accuracy.';
export const pixelNote = 'The program sends the same color to the dashboard and the NeoPixel. A small programmable unit (PIO) sends 24 timed pulses on GPIO 21, in green, red and blue order.';
export const hstxNote = 'With display firmware and a suitable adapter, the high-speed transmitter (HSTX) can send DVI video over four pairs of pins. Direct memory access (DMA) can move pixel data from memory so the CPU has less work to do. The sensor program does not generate video.';

export const HARDWARE_DOC_TOPICS: HardwareDocTopic[] = [
	{
		id: 'rp2350',
		shortLabel: 'RP2350 microcontroller',
		title: 'RP2350 Dual-Core Microcontroller',
		subtitle: 'The chip that runs the program on the Adafruit Feather',
		badge: 'Microcontroller',
		accentClass: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		summary: 'The RP2350 combines a processor, working memory and circuits that connect to devices. The Feather board connects this chip to lights, power and USB.',
		stats: Object.values(rpStats),
		highlights: Object.values(rpDetails),
		specsTitle: 'RP2350 and Feather specifications',
		specs: [
			{ key: 'Core options', value: rpStats.cores.value, note: 'Arm Cortex-M33 or Hazard3 RISC-V per core' },
			{ key: 'SRAM', value: rpStats.sram.value, note: '10 banks on the RP2350' },
			{ key: 'External flash', value: rpStats.flash.value, note: 'QSPI chip on the Feather' },
			{ key: 'Programmable I/O', value: rpStats.pio.value, note: '4 state machines per block, 12 total' },
			{ key: 'Logic voltage', value: '3.3 V GPIO', note: 'Use 3.3 V signals with Feather sensors' },
			{ key: 'Hardware I2C', value: 'I2C0 & I2C1', note: 'STEMMA QT uses I2C1 on GP2 (SDA) / GP3 (SCL)' },
			{ key: 'ADC Resolution', value: '12-bit SAR ADC', note: adcExample },
			{ key: 'Security', value: 'TrustZone + OTP', note: 'Signed boot & SHA-256 hardware accelerator' }
		],
		wiringTitle: 'Feather RP2350 Quick Pin Reference',
		wiringNotes: [
			'GP2 (SDA) & GP3 (SCL): Wired directly to the onboard STEMMA QT connector (I2C1) and top header.',
			'GP7 switches the red LED. Adafruit lists this signal under D13 in the pinout.',
			pixelNote,
			'GP12–GP19: Routed to the 22-pin HSTX FPC connector for high-speed DVI / display output.'
		],
		codeTitle: 'MicroZig RP2350 pin config & I2C1 init',
		codeSnippet: `// MicroZig (firmware/src/main.zig)
const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO2 = .{ .name = "sda", .function = .I2C1_SDA },
    .GPIO3 = .{ .name = "scl", .function = .I2C1_SCL },
    .GPIO7 = .{ .name = "led", .direction = .out },
};
const pins = pin_config.apply();
const i2c1 = rp2xxx.i2c.instance.num(1);
i2c1.apply(.{ .clock_config = rp2xxx.clock_config, .baud_rate = 100_000 });`
	},
	{
		id: 'bh1750',
		shortLabel: 'BH1750 Lux',
		title: 'BH1750 Digital Ambient Light Sensor',
		subtitle: 'Adafruit ADA-4681 · STEMMA QT / Qwiic Photodiode IC',
		badge: 'I2C · 0x23 / 0x5C',
		accentClass: 'border-yellow-500/35 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300',
		summary:
			'The ROHM BH1750FVI converts visible light hitting its photodiode into a calibrated 16-bit digital illuminance value in Lux (lx). Unlike raw photoresistors on an analog ADC pin, it handles amplification, temperature stability, and 50/60 Hz fluorescent flicker rejection on-chip.',
		stats: [
			{ label: 'Range', value: '1 – 65,535 lx', hint: 'Moonlight to bright daylight' },
			{ label: 'Resolution', value: '16-bit (1 lx)', hint: '0.5 lx in High-Res Mode 2' },
			{ label: 'Default Address', value: '0x23', hint: '0x5C when ADDR jumper is HIGH' },
			{ label: 'Conversion Time', value: '~120 ms', hint: 'Continuous High-Res mode (0x10)' }
		],
		highlights: [
			{
				title: 'Direct Lux Output — No Calibration Curves',
				detail:
					'Simply read 2 big-endian bytes over I2C and divide the 16-bit integer by 1.2 to obtain Lux. Its spectral response closely matches the human eye.'
			},
			{
				title: 'Dual STEMMA QT Ports for Daisy-Chaining',
				detail:
					'Because the breakout has JST-SH connectors on both sides, Cable #1 connects Feather → BH1750 and Cable #2 continues BH1750 → BME280.'
			},
			{
				title: 'Configurable I2C Address (ADDR Pin)',
				detail:
					'Need two light sensors on the same bus? Pull ADDR high to switch the chip from 0x23 to 0x5C. Click the address pill on the bench to test an address mismatch!'
			}
		],
		specsTitle: 'BH1750 I2C Command Opcodes',
		specs: [
			{ key: '0x00', value: 'Power Down', note: 'Lowest current draw (~0.01 µA)' },
			{ key: '0x01', value: 'Power On', note: 'Wakes sensor, waits for measurement command' },
			{ key: '0x07', value: 'Reset Data Register', note: 'Clears last reading (valid when powered on)' },
			{ key: '0x10', value: 'Continuous H-Res Mode', note: '1 lx resolution, ~120 ms integration (used here)' },
			{ key: '0x11', value: 'Continuous H-Res Mode 2', note: '0.5 lx resolution, ~120 ms integration' },
			{ key: '0x20', value: 'One-Time H-Res Mode', note: 'Takes 1 sample then auto-powers down' }
		],
		wiringTitle: 'Reading BH1750 over I2C1',
		wiringNotes: [
			'No register address is required when reading: after sending 0x10 once, every 2-byte I2C read returns [MSB, LSB].',
			'Formula: lux = ((MSB << 8) | LSB) / 1.2.',
			'If you flip the ADDR jumper on the PCB to 0x5C without updating BH1750_ADDR in code, you will see an I2C NACK error.'
		],
		codeTitle: 'Decode 2-byte BH1750 lux frame (MicroZig)',
		codeSnippet: `// MicroZig (firmware/src/bh1750.zig)
const addr: rp2xxx.i2c.Address = @fromBackingInt(0x23);
try i2c1.write_blocking(addr, &.{0x01}, .from_ms(10)); // Power On
try i2c1.write_blocking(addr, &.{0x10}, .from_ms(10)); // Continuous High-Res (1 lx)

// Allow 180 ms for the first reading while servicing USB.
var buf: [2]u8 = undefined;
try i2c1.read_blocking(addr, &buf, .from_ms(10));
const raw: u16 = (@as(u16, buf[0]) << 8) | buf[1];
const lux: f32 = @as(f32, @floatFromInt(raw)) / 1.2;`,
		tip: 'Try dragging the Ambient Light slider in the Environment tab or clicking the 0x23 jumper on the BH1750 PCB.'
	},
	{
		id: 'bme280',
		shortLabel: 'BME280 Env',
		title: 'Bosch BME280 Temperature, Humidity & Pressure',
		subtitle: 'Precision 3-in-1 Environmental Sensor · STEMMA QT',
		badge: 'I2C · 0x76 / 0x77',
		accentClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
		summary:
			'The Bosch BME280 packs three MEMS sensing elements inside a tiny metal lid: temperature, relative humidity, and barometric pressure. It also stores factory calibration coefficients in non-volatile memory and includes an on-chip IIR filter to clean noisy readings before they leave the sensor.',
		stats: [
			{ label: 'Temperature', value: '-40 .. +85 °C', hint: '±1.0 °C accuracy, 0.01 °C res' },
			{ label: 'Humidity', value: '0 .. 100 %RH', hint: '±3 %RH accuracy' },
			{ label: 'Pressure', value: '300 .. 1100 hPa', hint: '±1 hPa (~8 cm altitude delta)' },
			{ label: 'Chip ID (0xD0)', value: '0x60', hint: 'Distinguishes BME280 from BMP280 (0x58)' }
		],
		highlights: [
			{
				title: 'Atomic 8-Byte Burst Read (0xF7..0xFE)',
				detail:
					'Always read pressure, temperature, and humidity in one continuous 8-byte I2C burst so all three values come from the exact same measurement cycle.'
			},
			{
				title: 'On-Chip Oversampling & IIR Noise Filtering',
				detail:
					'Built-in hardware oversampling (1× to 16×) and an IIR filter suppress sudden door slams or airflow gusts right on the chip—less noise for your data pipeline.'
			},
			{
				title: 'Derived Smart-Building Metrics',
				detail:
					'Combining T, RH, and Pressure unlocks dew point (mold/condensation risk), heat index, comfort score, and barometric weather trends.'
			}
		],
		specsTitle: 'Essential BME280 Registers',
		specs: [
			{ key: '0xD0', value: 'CHIP_ID (RO)', note: 'Must return 0x60 for BME280 (0x58 = BMP280, no humidity)' },
			{ key: '0xF2', value: 'CTRL_HUM (RW)', note: 'Sets humidity oversampling (0x01 = 1×). Write before 0xF4!' },
			{ key: '0xF4', value: 'CTRL_MEAS (RW)', note: 'Temp/Press oversampling + mode (0x27 = 1×/1× Normal)' },
			{ key: '0xF5', value: 'CONFIG (RW)', note: 'Standby interval and on-chip IIR filter coefficient' },
			{ key: '0xF7..0xF9', value: 'PRESS_MSB..XLSB', note: 'Raw 20-bit unsigned barometric ADC reading' },
			{ key: '0xFA..0xFC', value: 'TEMP_MSB..XLSB', note: 'Raw 20-bit unsigned temperature ADC reading' },
			{ key: '0xFD..0xFE', value: 'HUM_MSB..LSB', note: 'Raw 16-bit unsigned humidity ADC reading' }
		],
		wiringTitle: 'Daisy-Chain Placement & Address Selection',
		wiringNotes: [
			'Connected at the end of Cable #2 (BH1750 → BME280). Unplugging Cable #2 disconnects only the BME280 while BH1750 stays online.',
			'Ziggolo starts at 0x76 (SDO low). Adafruit ships its BME280 at 0x77 (SDO high). Match BME280_ADDR to your board before building.',
			'Switch to the "Raw Register Inspector" example in Code Editor to watch live 0xD0 and 0xF7..0xFE hex frames in the I2C1 Bus monitor.'
		],
		codeTitle: 'Verify BME280 Chip ID & Burst Read (MicroZig)',
		codeSnippet: `// MicroZig (firmware/src/bme280.zig)
const addr: rp2xxx.i2c.Address = @fromBackingInt(0x76);
var id: [1]u8 = undefined;
try i2c1.write_then_read_blocking(addr, &.{0xD0}, &id, .from_ms(10));
if (id[0] != 0x60) return error.UnexpectedChipId;

// Write config (0xF5) in sleep mode, then ctrl_hum (0xF2), then ctrl_meas (0xF4)
try i2c1.write_blocking(addr, &.{ 0xF5, 0x20 }, .from_ms(10));
try i2c1.write_blocking(addr, &.{ 0xF2, 0x01 }, .from_ms(10));
try i2c1.write_blocking(addr, &.{ 0xF4, 0x27 }, .from_ms(10));

// Wait for the first conversion while servicing USB.
var raw: [8]u8 = undefined;
try i2c1.write_then_read_blocking(addr, &.{0xF7}, &raw, .from_ms(10));`,
		tip: 'Try the "Espresso Steam" or "Storm Front" preset to watch BME280 humidity, dew point, and pressure react!'
	},
	{
		id: 'i2c',
		shortLabel: 'I2C / STEMMA QT',
		title: 'STEMMA QT / Qwiic & the I2C Bus',
		subtitle: 'Solderless 4-Wire Daisy-Chain Sensor Networking',
		badge: '100 kHz · 2-Wire Data',
		accentClass: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
		summary:
			'I2C (Inter-Integrated Circuit) lets one microcontroller talk to dozens of smart sensors using just two shared signal wires—SDA (Data) and SCL (Clock). STEMMA QT / Qwiic standardizes the connector (JST-SH 4-pin), voltage (3.3 V), and wire colors so you can snap sensors together with zero soldering.',
		stats: [
			{ label: 'Signal Wires', value: '2 (SDA + SCL)', hint: 'Plus 3.3V power & GND (4 total)' },
			{ label: 'Bus Speed', value: '100 / 400 kHz', hint: 'Standard & Fast Mode supported' },
			{ label: 'Address Space', value: '7-bit (0x08–0x77)', hint: 'Up to 112 devices on one bus' },
			{ label: 'Pull-Ups', value: 'Built-in 10 kΩ', hint: 'Included on Adafruit STEMMA boards' }
		],
		highlights: [
			{
				title: 'Standard Color Coding (ADA-4210)',
				detail:
					'Black = GND · Red = 3.3 V Power · Blue = SDA (GP2 on Feather) · Yellow = SCL (GP3 on Feather). Polarized plugs prevent plugging it in backwards.'
			},
			{
				title: 'ACK vs NACK Debugging',
				detail:
					'Every byte sent on I2C ends with an Acknowledge (ACK) bit pulled low by the target sensor. A NACK means the sensor is unplugged, unpowered, or at a different address.'
			},
			{
				title: 'Always Run an I2C Scan First',
				detail:
					'When bringing up new hardware, run an I2C bus scanner before writing driver code—it instantly confirms wiring, power, and exact hex addresses.'
			}
		],
		specsTitle: 'STEMMA QT Pinout & Wire Map',
		specs: [
			{ key: 'Pin 1 · Black', value: 'GND', note: 'Common ground reference' },
			{ key: 'Pin 2 · Red', value: '3.3 V (VCC)', note: 'Regulated 3.3 V supply from Feather' },
			{ key: 'Pin 3 · Blue', value: 'SDA (GPIO 2)', note: 'Bidirectional open-drain serial data' },
			{ key: 'Pin 4 · Yellow', value: 'SCL (GPIO 3)', note: 'Clock line driven by RP2350 controller' }
		],
		wiringTitle: 'Interactive Bus Troubleshooting in Ziggolo',
		wiringNotes: [
			'Click Cable #1 on the Virtual Bench to cut power and data to BOTH sensors and observe NACKs in the I2C1 Bus monitor.',
			'Click Cable #2 to drop only the BME280 while BH1750 continues streaming lux.',
			'Select "I2C Bus Scanner" in the Code Editor tab to probe the four supported sensor addresses.'
		],
		codeTitle: 'Standard I2C Transaction Anatomy',
		codeSnippet: `[START] -> [7-bit Addr + R/W] -> [ACK] -> [Register / Data Byte(s)] -> [ACK] -> [STOP]

Example (BME280 Burst Read):
W 0x76 [0xF7] -> ACK
R 0x76 [8 bytes: P_MSB P_LSB P_XLSB T_MSB T_LSB T_XLSB H_MSB H_LSB] -> ACK`,
		tip: 'Open the "I2C1 Bus" tab in Messages to inspect live hex transactions!'
	},
	{
		id: 'gpio',
		shortLabel: 'LED & NeoPixel',
		title: 'Onboard Status Indicators (GP7 & GP21)',
		subtitle: 'Direct Digital GPIO & Addressable WS2812B RGB Feedback',
		badge: 'GPIO · Output',
		accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
		summary:
			'The Feather has a red LED and a programmable color LED. The red one responds to a single high or low signal. The color LED needs a sequence of timed pulses.',
		stats: [
			{ label: 'Red LED', value: 'GPIO 7', hint: 'Simple HIGH/LOW digital output' },
			{ label: 'RGB NeoPixel', value: 'GPIO 21', hint: 'WS2812B 800 kHz single-wire RGB' },
			{ label: 'Color Depth', value: '24-bit RGB', hint: '16.7 million colors (8 bits/ch)' },
			{ label: 'Pixel driver', value: 'PIO', hint: pixelNote }
		],
		highlights: [
			{
				title: 'Heartbeat & Loop Liveness (GP7)',
				detail:
					'The bundled firmware toggles GPIO 7 at the start of each pass through the loop. A blink confirms that the loop repeated, even if a sensor failed to respond.'
			},
			{
				title: 'At-a-Glance Edge Status (GP21)',
				detail:
					pixelNote
			}
		],
		specsTitle: 'GPIO Output Summary',
		specs: [
			{ key: 'GPIO 7', value: 'Push-Pull Digital Out', note: '1 = ON (3.3 V), 0 = OFF (0 V)' },
			{ key: 'GPIO 21', value: 'WS2812B Data Line', note: 'GRB byte order, 1.25 µs per bit' },
			{ key: 'Drive strength', value: '2, 4, 8 or 12 mA', note: 'These settings do not limit current. The onboard red LED has its own resistor.' }
		],
		wiringTitle: 'Tips for Workshop Projects',
		wiringNotes: [
			'In the dashboard example, change LUX_DARK_THRESHOLD and run the simulation to see when the color changes.',
			pixelNote
		],
		codeTitle: 'Switch the red LED each loop (MicroZig excerpt)',
		codeSnippet: `// Inside the main loop in firmware/src/main.zig
led_state = !led_state;
pins.led.put(if (led_state) 1 else 0);`
	},
	{
		id: 'usb_hstx',
		shortLabel: 'USB-C & HSTX',
		title: 'USB-C Telemetry & 22-Pin HSTX Port',
		subtitle: 'Power, Flashing, Web Serial Streaming & High-Speed Display Output',
		badge: 'USB-C · GP12..19',
		accentClass: 'border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300',
		summary:
			'USB-C supplies power and carries firmware updates or serial readings. The 22-pin connector on the back of the Feather carries high-speed display signals with suitable firmware.',
		stats: [
			{ label: 'USB Port', value: 'USB-C (1.1 FS)', hint: 'Power + UF2 Bootloader + CDC Serial' },
			{ label: 'Serial Format', value: 'NDJSON over USB', hint: 'One JSON telemetry object per line' },
			{ label: 'HSTX Pins', value: 'GP12 – GP19', hint: '4 differential pairs (8 GPIOs)' },
			{ label: 'Battery Port', value: 'JST-PH + CHG', hint: 'Built-in 200 mA LiPo charger' }
		],
		highlights: [
			{
				title: 'Web Serial Telemetry',
				detail:
					'Emit newline-delimited JSON over USB-CDC and open “Connect a real board” in the header. Choose your USB device to stream readings from your board to the Sensor Readings.'
			},
			{
				title: 'HSTX (High-Speed Transmit)',
				detail:
					hstxNote
			}
		],
		specsTitle: 'Telemetry Payload & Port Specs',
		specs: [
			{ key: 'NDJSON Schema', value: '{t_ms, temp_c, hum_pct, press_hpa, lux}', note: 'Parsed automatically by Ziggolo' },
			{ key: 'USB Power', value: '5 V → 3.3 V LDO', note: 'Up to 500 mA for board + STEMMA sensors' },
			{ key: 'HSTX Connector', value: '22-pin 0.5mm FPC', note: 'Compatible with Adafruit DVI breakout' }
		],
		wiringTitle: 'End-to-End Workshop Data Workflow',
		wiringNotes: [
			'1. Copy your dashboard settings into firmware/src/main.zig. Run zig build inside firmware to compile the board program.',
			'2. Hold BOOTSEL, tap RESET and release BOOTSEL. Copy zig-out/firmware/ziggolo.uf2 to the RP2350 drive to replace the installed program.',
			'3. After restart, choose Connect a real board. Web Serial reads one JSON message per poll. Flash & Run changes only the simulation.'
		],
		codeTitle: 'Example Smart-Meter / Env NDJSON Line',
		codeSnippet: `{"t_ms":14200,"temp_c":23.42,"hum_pct":46.1,"press_hpa":1015.20,"lux":640.5}`,
		tip: 'You can even subscribe to live Ziggolo telemetry in another browser tab via new BroadcastChannel("ziggolo-telemetry")!'
	}
];

export const HARDWARE_DOC_MAP: Record<HardwareDocTopicId, HardwareDocTopic> = Object.fromEntries(
	HARDWARE_DOC_TOPICS.map((t) => [t.id, t])
) as Record<HardwareDocTopicId, HardwareDocTopic>;
