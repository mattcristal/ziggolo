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

export const HARDWARE_DOC_TOPICS: HardwareDocTopic[] = [
	{
		id: 'rp2350',
		shortLabel: 'RP2350 Processor',
		title: 'RP2350 Dual-Core Microcontroller',
		subtitle: 'Heart of the Raspberry Pi Pico 2 & Adafruit Feather RP2350',
		badge: 'MCU · QFN-60',
		accentClass: 'border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300',
		summary:
			'The RP2350 is Raspberry Pi’s second-generation microcontroller silicon. Unlike a full OS computer, it boots straight into your firmware in milliseconds, executes deterministic real-time loops, and gives you direct access to GPIO pins, hardware I2C/SPI/UART blocks, ADCs, and Programmable I/O (PIO) state machines.',
		stats: [
			{ label: 'CPU Cores', value: 'Dual 150 MHz', hint: 'ARM Cortex-M33 or Hazard3 RISC-V' },
			{ label: 'On-Chip SRAM', value: '520 KB', hint: '10 independently banked RAM blocks' },
			{ label: 'External Flash', value: '4–8 MB', hint: '4 MB on Pico 2 · 8 MB on Feather' },
			{ label: 'PIO Blocks', value: '3 × 4 SM', hint: '12 Programmable I/O state machines' }
		],
		highlights: [
			{
				title: 'Switchable ARM & RISC-V Architecture',
				detail:
					'Unique hardware quirk: RP2350 contains both dual Arm Cortex-M33 cores (with FPU & DSP) and dual open-source Hazard3 RISC-V cores. You pick which pair boots at flash time!'
			},
			{
				title: 'Rich Edge I/O Peripherals',
				detail:
					'26+ multifunction GPIO pins with 2× I2C, 2× SPI, 2× UART, 12-bit ADC channels (500 ksps), 24 PWM channels, and dedicated HSTX high-speed output.'
			},
			{
				title: 'Unbrickable USB UF2 Bootloader',
				detail:
					'Hold BOOTSEL and tap RESET to mount an RP2350 mass-storage drive over USB-C. Drag-and-drop a .uf2 firmware image—no external hardware debugger required.'
			},
			{
				title: 'Built for Real-Time Edge Telemetry',
				detail:
					'Low-power, deterministic sampling makes it ideal for smart meters, heat-pump monitors, and environmental edge nodes streaming clean JSON payloads upstream.'
			}
		],
		specsTitle: 'Key Silicon & Peripheral Specs',
		specs: [
			{ key: 'Core Options', value: '2× Cortex-M33 / 2× Hazard3 RISC-V', note: 'Up to 150 MHz' },
			{ key: 'SRAM', value: '520 KB', note: 'Zero wait-state striped memory' },
			{ key: 'Logic Voltage', value: '3.3 V GPIO', note: '5 V tolerant on select pins; keep sensors at 3.3 V' },
			{ key: 'Hardware I2C', value: 'I2C0 & I2C1', note: 'STEMMA QT uses I2C1 on GP2 (SDA) / GP3 (SCL)' },
			{ key: 'ADC Resolution', value: '12-bit SAR ADC', note: '0–3.3 V continuous analog readings (A0–A3)' },
			{ key: 'Security', value: 'TrustZone + OTP', note: 'Signed boot & SHA-256 hardware accelerator' }
		],
		wiringTitle: 'Feather RP2350 Quick Pin Reference',
		wiringNotes: [
			'GP2 (SDA) & GP3 (SCL): Wired directly to the onboard STEMMA QT connector (I2C1) and top header.',
			'GP7 (D7): Drives the onboard red user LED for quick heartbeat & fault blinking.',
			'GP21: Drives the onboard addressable RGB NeoPixel (WS2812B).',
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
try i2c1.write_blocking(addr, &.{0x01}, null); // Power On
try i2c1.write_blocking(addr, &.{0x10}, null); // Continuous High-Res (1 lx)

var buf: [2]u8 = undefined;
try i2c1.read_blocking(addr, &buf, null);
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
			'SDO LOW = I2C address 0x76 (default); SDO HIGH = I2C address 0x77.',
			'Switch to the "Raw Register Inspector" example in MicroZig Code to watch live 0xD0 and 0xF7..0xFE hex frames in the I2C1 Bus monitor.'
		],
		codeTitle: 'Verify BME280 Chip ID & Burst Read (MicroZig)',
		codeSnippet: `// MicroZig (firmware/src/bme280.zig)
const addr: rp2xxx.i2c.Address = @fromBackingInt(0x76);
var id: [1]u8 = undefined;
try i2c1.write_then_read_blocking(addr, &.{0xD0}, &id, null);
if (id[0] != 0x60) return error.UnexpectedChipId;

// Write config (0xF5) in sleep mode, then ctrl_hum (0xF2), then ctrl_meas (0xF4)
try i2c1.write_blocking(addr, &.{ 0xF5, 0xA0 }, null);
try i2c1.write_blocking(addr, &.{ 0xF2, 0x01 }, null);
try i2c1.write_blocking(addr, &.{ 0xF4, 0x27 }, null);

var raw: [8]u8 = undefined;
try i2c1.write_then_read_blocking(addr, &.{0xF7}, &raw, null);`,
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
			'Select "I2C Bus Scanner" in the MicroZig Code tab to probe addresses 0x08..0x77 live.'
		],
		codeTitle: 'Standard I2C Transaction Anatomy',
		codeSnippet: `[START] -> [7-bit Addr + R/W] -> [ACK] -> [Register / Data Byte(s)] -> [ACK] -> [STOP]

Example (BME280 Burst Read):
W 0x76 [0xF7] -> ACK
R 0x76 [8 bytes: P_MSB P_LSB P_XLSB T_MSB T_LSB T_XLSB H_MSB H_LSB] -> ACK`,
		tip: 'Open the "I2C1 Bus" tab in Monitoring to inspect live hex transactions!'
	},
	{
		id: 'gpio',
		shortLabel: 'LED & NeoPixel',
		title: 'Onboard Status Indicators (GP7 & GP21)',
		subtitle: 'Direct Digital GPIO & Addressable WS2812B RGB Feedback',
		badge: 'GPIO · Output',
		accentClass: 'border-rose-500/35 bg-rose-500/10 text-rose-700 dark:text-rose-300',
		summary:
			'Visual feedback right on the PCB makes debugging embedded edge nodes effortless—even when no laptop is attached. The Feather RP2350 includes both a simple digital red LED on GPIO 7 and a full 24-bit RGB NeoPixel on GPIO 21.',
		stats: [
			{ label: 'Red LED', value: 'GPIO 7 (D7)', hint: 'Simple HIGH/LOW digital output' },
			{ label: 'RGB NeoPixel', value: 'GPIO 21', hint: 'WS2812B 800 kHz single-wire RGB' },
			{ label: 'Color Depth', value: '24-bit RGB', hint: '16.7 million colors (8 bits/ch)' },
			{ label: 'RP2350 Driver', value: 'PIO State Machine', hint: 'Zero CPU bit-banging jitter' }
		],
		highlights: [
			{
				title: 'Heartbeat & Loop Liveness (GP7)',
				detail:
					'Toggling the red LED once per sensor poll gives instant proof that your main loop is alive and hasn’t deadlocked on a hung bus.'
			},
			{
				title: 'At-a-Glance Edge Status (GP21)',
				detail:
					'Ziggolo maps the NeoPixel to room state: Emerald = comfortable, Indigo = dark room, Red = temperature warning threshold exceeded.'
			}
		],
		specsTitle: 'GPIO Output Summary',
		specs: [
			{ key: 'GPIO 7', value: 'Push-Pull Digital Out', note: '1 = ON (3.3 V), 0 = OFF (0 V)' },
			{ key: 'GPIO 21', value: 'WS2812B Data Line', note: 'GRB byte order, 1.25 µs per bit' },
			{ key: 'Max Pin Current', value: '12 mA (recommended ≤ 8 mA)', note: 'Built-in resistor protects D7 LED' }
		],
		wiringTitle: 'Tips for Workshop Projects',
		wiringNotes: [
			'Adjust TEMP_WARN_C or LUX_DARK_THRESHOLD in the MicroZig Code editor and click Flash & Run to see the NeoPixel color shift immediately.',
			'On real hardware, keep NeoPixel brightness around 15–30% so it doesn’t blind your teammates!'
		],
		codeTitle: 'Drive GPIO 7 & NeoPixel GP21 (MicroZig)',
		codeSnippet: `// MicroZig (firmware/src/main.zig)
const pin_config = rp2xxx.pins.GlobalConfiguration{
    .GPIO7 = .{ .name = "led", .direction = .out },
    .GPIO21 = .{ .name = "neopixel", .direction = .out },
};
const pins = pin_config.apply();
pins.led.toggle(); // Toggle onboard red heartbeat LED (D7)
// Drive WS2812B RGB frames on GPIO 21 via an RP2350 PIO state machine`,
		tip: 'Notice the bottom legend bar on the bench shows the exact live RGB hex code of GP21 and HIGH/LOW state of GP7.'
	},
	{
		id: 'usb_hstx',
		shortLabel: 'USB-C & HSTX',
		title: 'USB-C Telemetry & 22-Pin HSTX Port',
		subtitle: 'Power, Flashing, Web Serial Streaming & High-Speed Display Output',
		badge: 'USB-C · GP12..19',
		accentClass: 'border-purple-500/35 bg-purple-500/10 text-purple-700 dark:text-purple-300',
		summary:
			'The USB-C port handles power, UF2 drag-and-drop flashing, and live USB-CDC serial streaming straight into your browser via Web Serial. On the opposite edge, the 22-pin HSTX FPC connector exposes RP2350’s brand-new High-Speed Serial Transmit peripheral for driving DVI displays directly from silicon.',
		stats: [
			{ label: 'USB Port', value: 'USB-C (1.1 FS)', hint: 'Power + UF2 Bootloader + CDC Serial' },
			{ label: 'Serial Format', value: 'NDJSON @ 115200', hint: 'One JSON telemetry object per line' },
			{ label: 'HSTX Pins', value: 'GP12 – GP19', hint: '4 differential pairs (8 GPIOs)' },
			{ label: 'Battery Port', value: 'JST-PH + CHG', hint: 'Built-in 200 mA LiPo charger' }
		],
		highlights: [
			{
				title: 'Zero-Driver Web Serial Telemetry',
				detail:
					'Emit newline-delimited JSON over USB-CDC and click "Connect USB Serial" in the top bar—Ziggolo parses live frames from your physical board right into the Sensor Dashboard.'
			},
			{
				title: 'HSTX (High-Speed Serial Transmit)',
				detail:
					'New on RP2350! Streams TMDS-encoded DVI video or high-speed parallel data using DMA without tying up the CPU cores or PIO blocks.'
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
			'1. Write firmware on your laptop (MicroPython, MicroZig, C/C++, or Rust).',
			'2. Flash via USB-C (REPL upload or BOOTSEL + RESET UF2 drag-and-drop).',
			'3. Stream clean JSON telemetry back over USB Serial into dashboards or cloud pipelines.'
		],
		codeTitle: 'Example Smart-Meter / Env NDJSON Line',
		codeSnippet: `{"t_ms":14200,"temp_c":23.42,"hum_pct":46.1,"press_hpa":1015.20,"lux":640.5}`,
		tip: 'You can even subscribe to live Ziggolo telemetry in another browser tab via new BroadcastChannel("ziggolo-telemetry")!'
	}
];

export const HARDWARE_DOC_MAP: Record<HardwareDocTopicId, HardwareDocTopic> = Object.fromEntries(
	HARDWARE_DOC_TOPICS.map((t) => [t.id, t])
) as Record<HardwareDocTopicId, HardwareDocTopic>;
