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

Teaching a group? Open **Workshop** in the app and use the [one-day facilitator guide](./docs/workshop.md) to prepare the kits and rehearse the live demo.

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

**In the browser**, Flash & Run reads supported settings from the editor and runs a TypeScript model. The sliders, simulated cables, scan, raw inspector, comfort score and light-only lesson belong to that model. It skips conversion waits and uses example calibration values. The blue bootloader light is a screen cue. No drive mounts and no Zig code is compiled.

### Blink with just the Feather

1. Open Ziggolo in desktop Chrome or Edge. Choose **Connect a real board → Board only · Blink LED → Get Blink**. Download `ziggolo-blink.uf2`. You only need the Feather RP2350 and a USB-C data cable.
2. Installing the file replaces the current program. Back up anything you want to keep. Plug in the Feather, hold Boot, tap Reset and release Boot. Copy the file to the **RP2350** drive.
3. When the drive disappears, the red LED should switch every half second. Choose **Connect over USB → Choose a USB device** and select the Feather. Its USB name may include “Sensor Hub” even without sensors.
4. Choose **Open Blink LED** to follow the LED reports. Changing the practice delay affects only the virtual board. Disconnecting restores the simulator. The Feather keeps blinking while powered.

To build [Blink](./firmware/src/blink.zig) yourself, run `zig build -Dblink=true` in `firmware/` with Zig 0.17.1. The output is `zig-out/firmware/ziggolo-blink.uf2`. To regenerate all five website downloads, run `bun scripts/build-board-downloads.ts` from the repository root.

### Connect one or both sensors

**On the Feather**, the RP2350 runs the [dashboard firmware](./firmware/src/main.zig) independently. It measures the room, controls both lights and sends one JSON line per poll. Web Serial reads those lines over USB-C for the dashboard and monitor. The firmware ignores console commands. Browser edits never update the board.

### Transfer a dashboard experiment

1. Connect the Feather to the BH1750 and then the BME280 with STEMMA QT cables. Both share I²C1 at 100 kHz on GP2 (data) and GP3 (clock). Either sensor can work alone.
2. Copy your dashboard settings into the five constants in [main.zig](./firmware/src/main.zig). Match the addresses to the physical jumpers. BH1750 uses `0x23` or `0x5C` with ADDR high. Ziggolo uses `0x76` with SDO low. An [Adafruit BME280](https://learn.adafruit.com/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout/pinouts) ships at **`0x77`**. For that board, set `BME280_ADDR` to `0x77` and match the virtual SDO switch and editor setting.
3. On your computer, use Zig 0.17.1. The [manifest](./firmware/build.zig.zon) pins MicroZig 0.17.46. The first build may download dependencies.

   ```bash
   cd firmware
   zig test src/status.zig
   zig build
   ```

4. Installing a UF2 replaces the current program. When ready, connect a USB data cable, hold BOOTSEL, tap RESET and release BOOTSEL. Copy `zig-out/firmware/ziggolo.uf2` from the firmware directory to the **RP2350** drive. The drive disappears as the board restarts. Serial telemetry pauses in the bootloader.
5. Open Ziggolo over HTTPS or localhost in desktop Chrome or Edge. Click **Connect a real board**, then **Choose a USB device**. Select the restarted board. Disconnect to resume simulation. Rebuild and reinstall after changing constants.

### Check the physical board

- Check that the red LED switches every 800 ms by default, even with missing sensors. Two polls make one full blink. Use GP7 (`PIN_LED`, D13 in the [Feather pinout](https://learn.adafruit.com/adafruit-feather-rp2350/pinouts)). GP21 (`PIN_NEOPIXEL`) receives 24 bits in green, red, blue order from PIO0 at 800 kbit/s. The JSON color uses red, green, blue order.
- Below 28 °C, cover the light sensor to get indigo below 80 lux (`#6c63ff`). At 80 lux or above expect green (`#10d694`). Set the warning threshold below room temperature and rebuild to check red (`#ff4444`) even in darkness.
- Disconnect the weather sensor and check that its fields become `null` while light still controls the color. With both absent expect pink (`#f43f5e`) and both flags false. Restore the sensors and check for automatic recovery. For a wiring change with power removed, check readings again after restarting.
- Compare USB lines with the optional UART0 mirror on GP0 TX at 115200 baud (GP1 is RX). Check that timestamps advance by about 800 ms in steady operation. The BH1750 measures continuously and the firmware waits 180 ms for its first value. The BME280 uses factory calibration and 62.5 ms standby between measurements. Startup and reconnect can shift the first timestamp. Polling faster than a conversion can repeat a reading.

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
