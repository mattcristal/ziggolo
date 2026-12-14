# Ziggolo — MicroZig RP2350 Hardware Simulator & Hackathon Dashboard

An interactive browser-based hardware bench and sensor dashboard studio built with **Svelte 5**, inspired by [MicroPython on Unicorn](https://micropython.org/unicorn/) and tailored for **[MicroZig](https://microzig.tech/)**.

## Simulated & Supported Hackathon Kit

| Component | SKU | Qty | Notes |
| --- | --- | --- | --- |
| Adafruit Feather RP2350 with HSTX Port | `ADA-6000` | 1 | Dual Cortex-M33 @ 150 MHz, STEMMA QT (`I2C1`: GP2 SDA / GP3 SCL), Red LED (`GP7`), NeoPixel (`GP21`), 22-pin HSTX (`GP12..19`) |
| Adafruit BH1750 Light Sensor - STEMMA QT / Qwiic | `ADA-4681` | 1 | 16-bit Lux sensor, I2C `0x23` (`0x5C` with `ADDR` high) |
| BME280 Sensor Board (I2C/SPI) - STEMMA QT | `BME280-QT` | 1 | Temperature, Humidity & Pressure, I2C `0x76` (`0x77` with `SDO` high), Chip ID `0x60` |
| STEMMA QT / Qwiic JST SH 4-pin Cable - 100mm Long | `ADA-4210` | 2 | Daisy-chained Feather → BH1750 → BME280 |
| Storage Box - 17 × 11.8 × 5.7 cm | `KW-3033` | 1 | Hackathon kit case |

## Run Locally (with Bun)

```bash
bun install
bun run dev
```

Useful commands:
- `bun run check` — run `svelte-check` TypeScript & Svelte diagnostics
- `bun test` — run unit tests for sensor emulators, metrics, parser, and geometry
- `bun run build` — build production bundle into `dist/`
- `bun run preview` — preview the production build locally

## Hackathon Highlights

- **Interactive PCB Workbench:** Click **BOOTSEL** + **RESET** to enter simulated RP2350 UF2 bootloader mode, click either **STEMMA QT cable** to unplug/replug and observe real I2C `NACK` errors, or click the **BH1750 (`0x23`/`0x5C`)** and **BME280 (`0x76`/`0x77`)** jumpers.
- **MicroZig Code Studio + I2C1 Logic Monitor:** Edit Zig firmware settings (`POLL_INTERVAL_MS`, `BH1750_ADDR`, `BME280_ADDR`, `TEMP_WARN_C`), click **Flash & Run**, and inspect raw I2C hex frames (`0xF7..0xFE` BME280 burst reads & BH1750 2-byte lux reads).
- **Live Sensor Dashboard (`src/lib/components/SensorDashboard.svelte`):** Built with Svelte 5 runes so hackathon teams can fork/extend charts, comfort indices, CSV/JSON exports, or subscribe via `new BroadcastChannel('ziggolo-telemetry')`.
- **Seamless Real Hardware Bridge (Web Serial):** Build and flash `firmware/` using Zig + MicroZig, then click **Connect USB Serial** to stream live NDJSON telemetry from your physical Feather RP2350 straight into the same dashboard.
