<p align="center">
  <img src="./docs/ziggolo-banner.jpg" alt="Ziggolo" />
</p>

<p align="center">
  <a href="https://ziglang.org/"><img src="https://img.shields.io/badge/zig-0.17.1-F7A41D?style=flat-square&logo=zig&logoColor=F7A41D&labelColor=1E1E26" alt="Zig 0.17.1" /></a>
  <a href="https://microzig.tech/"><img src="https://img.shields.io/badge/microzig-0.17.46-F7A41D?style=flat-square&labelColor=1E1E26" alt="MicroZig 0.17.46" /></a>
  <a href="https://svelte.dev/"><img src="https://img.shields.io/badge/svelte-5-F7A41D?style=flat-square&logo=svelte&logoColor=F7A41D&labelColor=1E1E26" alt="Svelte 5" /></a>
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/bun-1.4%2B-F7A41D?style=flat-square&logo=bun&logoColor=F7A41D&labelColor=1E1E26" alt="Bun 1.4+" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-F7A41D?style=flat-square&labelColor=1E1E26" alt="MIT License" /></a>
</p>

# Ziggolo

Browser-based hardware simulator and Web Serial sensor dashboard for [MicroZig](https://microzig.tech/) on the Adafruit Feather RP2350, inspired by [MicroPython on Unicorn](https://micropython.org/unicorn/).

Simulate a daisy-chained STEMMA QT sensor rig directly in the browser, inspect live I2C traffic, or flash the included Zig firmware onto a physical board and stream real telemetry into the same dashboard.

## Capabilities

- **Interactive workbench** — Click **BOOTSEL + RESET** to enter simulated RP2350 UF2 bootloader mode, unplug or replug either STEMMA QT cable to observe I2C `NACK` faults and hot-recovery, or toggle the BH1750 (`0x23`/`0x5C`) and BME280 (`0x76`/`0x77`) address jumpers. Built-in reference guides document the RP2350, BH1750, BME280, I2C, GPIO, and USB/HSTX peripherals.
- **MicroZig editor** — Switch between four sketches (`Sensor Telemetry`, `I2C Bus Scanner`, `Smart Comfort Beacon`, `Raw Register Inspector`), edit constants (`POLL_INTERVAL_MS`, `BH1750_ADDR`, `BME280_ADDR`, `TEMP_WARN_C`, `LUX_DARK_THRESHOLD`), and flash them into the simulator.
- **Serial console & I2C1 monitor** — Inspect raw I2C hex frames (`0xD0` Chip ID `0x60`, `0xF7..0xFE` BME280 burst reads, 2-byte BH1750 lux reads) and drive the virtual board via CLI (`help`, `status`, `scan`, `reset`, `preset <sunny|night|steam|storm|cold|sun>`, `led <on|off>`, `clear`).
- **Environment simulator** — Adjust temperature, humidity, pressure, and lux manually or pick from six presets, with optional sensor noise and periodic wave modulation.
- **Sensor dashboard** — Built with Svelte 5 runes in [`src/lib/components/SensorDashboard.svelte`](./src/lib/components/SensorDashboard.svelte), providing live sparklines, dew point, barometric altitude, comfort scoring, CSV/JSON export, and `BroadcastChannel('ziggolo-telemetry')` updates for external tabs.

## Try the code editor

Open **Playground → Code Editor**. Guided coding uses a separate practice board. After the fifth challenge, **Continue in full editor** copies your program into a separate file. The editor asks before replacing an older guided copy.

In **Full editor**, choose Sensor Telemetry. Set the darkness limit to 700 lux with the slider or edit the highlighted number in the code. Select **Flash & Run**. With the office lighting near 640 lux and the temperature below the warning limit, the LED turns purple. The board panel shows the reading and the rule that determined the color.

- Each example has its own local draft. Opening another file leaves the virtual board running its current program. Reset restarts the last flashed program. The console command `scan` runs the built-in scanner and preserves your edits.
- Use Ctrl or Cmd with Enter or S to run, and Ctrl or Cmd with F to find and replace. Tab indents, Shift+Tab unindents, and Escape then Tab moves focus out of the editor. Editor options include copy, restore and font size.
- The browser checks the four example templates and applies supported settings to the virtual board. It does not compile Zig. The comfort score uses fixed rules. When a physical board is connected, the editor can display serial output and edit drafts. Flashing physical hardware requires the separate MicroZig build below.

## Hardware Kit

| Component | SKU | Qty | Details |
| :--- | :--- | :---: | :--- |
| Adafruit Feather RP2350 with HSTX Port | `ADA-6000` | 1 | Dual Cortex-M33 @ 150 MHz, STEMMA QT (`I2C1`: GP2 SDA / GP3 SCL), Red LED (`GP7`), NeoPixel (`GP21`), UART0 (`GP0`/`GP1`), HSTX (`GP12..19`) |
| Adafruit BH1750 Light Sensor (STEMMA QT) | `ADA-4681` | 1 | 16-bit lux sensor, I2C `0x23` (`0x5C` with `ADDR` high) |
| BME280 Sensor Board (STEMMA QT) | `BME280-QT` | 1 | Temperature, humidity & pressure, I2C `0x76` (`0x77` with `SDO` high), Chip ID `0x60` |
| STEMMA QT / Qwiic JST SH 4-pin Cable (100 mm) | `ADA-4210` | 2 | Daisy-chained: Feather -> BH1750 -> BME280 |
| Storage Box (17 x 11.8 x 5.7 cm) | `KW-3033` | 1 | Kit case |

## Development

Requires [Bun](https://bun.sh/) (v1.4+).

```bash
git clone https://github.com/mattcristal/ziggolo.git
cd ziggolo
bun install
bun run dev
```

| Command | Action |
| :--- | :--- |
| `bun run dev` | Start Vite dev server |
| `bun run check` | Run `svelte-check` TypeScript and Svelte diagnostics |
| `bun test` | Run unit tests (sensor emulators, virtual I2C bus, parser, metrics, geometry) |
| `bun run build` | Build production bundle to `dist/` |
| `bun run preview` | Serve the production build locally |

### Git Hooks

This repository uses [prek](https://prek.j178.dev/) (configured in [`prek.toml`](./prek.toml)) for fast `pre-commit` and `pre-push` checks (file hygiene, syntax validation, `svelte-check`, `bun test`, `zig fmt` when Zig is installed, and `vite build` on push):

```bash
prek install
prek run --all-files
```

## Running on Real Hardware

The [`firmware/`](./firmware) directory contains a MicroZig project targeting the Adafruit Feather RP2350 (Zig `0.17.1+`, MicroZig `0.17.46`). It reads both sensors over `I2C1` and streams NDJSON over native USB-CDC (also mirrored on `UART0` `GP0`/`GP1` at `115200` baud).

```bash
cd firmware
zig build
```

To update the pinned MicroZig dependency in [`firmware/build.zig.zon`](./firmware/build.zig.zon):

```bash
cd firmware
zig fetch --save=microzig https://github.com/ZigEmbeddedGroup/microzig/releases/download/0.17.46/microzig.tar.gz
```

1. Hold **BOOTSEL**, tap **RESET**, and release **BOOTSEL** to mount the RP2350 USB drive.
2. Copy `firmware/zig-out/firmware/ziggolo.uf2` onto the drive.
3. Open Ziggolo in a Web Serial browser (Chrome, Edge, or Brave) and click **Connect a real board**. In the dialog, click **Choose a USB device** and select your board.

Example telemetry frame emitted per poll cycle (disconnected sensors report `null` and recover automatically when replugged):

```json
{"t_ms":4200,"temp_c":23.40,"hum_pct":46.0,"press_hpa":1015.20,"lux":640.0,"led":true,"neopixel":"#10d694","bh1750_ok":true,"bme280_ok":true}
```

To consume the live stream from another browser tab or custom widget:

```ts
const ch = new BroadcastChannel('ziggolo-telemetry');
ch.onmessage = ({ data }) => console.log(data);
```

## Layout

```text
docs/          Zig-style banner artwork
firmware/      MicroZig RP2350 firmware (main.zig, bh1750.zig, bme280.zig)
src/lib/sim/   Virtual I2C bus, sensor emulators, firmware parser, Web Serial transport
src/lib/       Svelte 5 UI components, workbench SVGs, hardware guides, Zig highlighter
```

## License

MIT — see [LICENSE](./LICENSE).
