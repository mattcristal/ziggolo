<p align="center">
  <a href="https://ziggolo.vercel.app/"><img src="./docs/ziggolo-banner.jpg" alt="Ziggolo’s virtual workbench with a Feather RP2350 connected to light and weather sensors" /></a>
</p>

<p align="center">
  <a href="https://github.com/mattcristal/ziggolo/actions/workflows/post-merge.yml"><img src="https://img.shields.io/github/actions/workflow/status/mattcristal/ziggolo/post-merge.yml?branch=main&style=flat-square&logo=githubactions&logoColor=F7A41D&labelColor=1E1E26&label=browser%20tests" alt="Browser tests" /></a>
  <a href="https://github.com/mattcristal/ziggolo/actions/workflows/firmware.yml"><img src="https://img.shields.io/github/actions/workflow/status/mattcristal/ziggolo/firmware.yml?branch=main&style=flat-square&logo=zig&logoColor=F7A41D&labelColor=1E1E26&label=firmware" alt="Firmware build and tests" /></a>
  <a href="https://ziggolo.vercel.app/"><img src="https://img.shields.io/website?url=https%3A%2F%2Fziggolo.vercel.app&style=flat-square&logo=vercel&logoColor=F7A41D&labelColor=1E1E26&label=demo&up_message=live&down_message=offline" alt="Live demo" /></a>
  <br />
  <a href="https://ziglang.org/"><img src="https://img.shields.io/badge/zig-0.17.1-F7A41D?style=flat-square&logo=zig&logoColor=F7A41D&labelColor=1E1E26" alt="Zig 0.17.1" /></a>
  <a href="https://microzig.tech/"><img src="https://img.shields.io/badge/microzig-0.17.46-F7A41D?style=flat-square&labelColor=1E1E26" alt="MicroZig 0.17.46" /></a>
  <a href="https://svelte.dev/"><img src="https://img.shields.io/badge/svelte-5-F7A41D?style=flat-square&logo=svelte&logoColor=F7A41D&labelColor=1E1E26" alt="Svelte 5" /></a>
  <a href="./tsconfig.json"><img src="https://img.shields.io/badge/typescript-strict-F7A41D?style=flat-square&logo=typescript&logoColor=F7A41D&labelColor=1E1E26" alt="TypeScript strict" /></a>
  <a href="https://bun.sh/"><img src="https://img.shields.io/badge/bun-1.5%2B-F7A41D?style=flat-square&logo=bun&logoColor=F7A41D&labelColor=1E1E26" alt="Bun 1.5+" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-F7A41D?style=flat-square&labelColor=1E1E26" alt="MIT License" /></a>
</p>

# Ziggolo

Learn electronics by building a night light, a heat warning system, or a room monitor in your browser. You can start without a hardware kit or any coding experience.

## Build a night light in five minutes

**[Open the automatic night light project](https://ziggolo.vercel.app/learn/night-light)**

1. Connect the virtual light sensor and choose how dark the hallway should get before the light turns on.
2. Move the brightness slider to the right until the hallway is brighter than it was at the start. The green light means the lamp is on standby.
3. Slowly dim the hallway. Watch the sensor reading as the light turns purple.

The sensor measures brightness in **lux**. The board turns on the night light when the reading falls below the limit you chose. Try the other limit. Which setting makes the light come on earlier in the evening?

## What would you like to try next?

- **[Follow the lessons](https://ziggolo.vercel.app/learn)** to find out how a board reads sensors, remembers values, and makes decisions.
- **[Explore the Playground](https://ziggolo.vercel.app/playground)** to experiment freely. Unplug a virtual cable, check [Messages](https://ziggolo.vercel.app/playground/console/i2c) to see which sensors stopped responding, then reconnect it.
- **[Change the weather](https://ziggolo.vercel.app/playground/environment)** and watch the charts in [Dashboard](https://ziggolo.vercel.app/playground/dashboard). Export your measurements as CSV or JSON.
- **[Look up a term](https://ziggolo.vercel.app/reference)** when you come across an unfamiliar part or connection.

## Change how the board reacts

Open the [Code Editor](https://ziggolo.vercel.app/playground/code) for guided practice, or choose **Full editor** to try this experiment.

1. Open **Sensor Telemetry**. Leave the room at its default brightness of about 640 lux and the temperature below 28 °C.
2. Set the darkness limit to **700 lux** and select **Flash & Run**. The light turns purple because 640 is below 700.
3. Lower the limit to **200 lux** and run it again. The same room now counts as bright enough, so the light turns green.

The browser simulates supported settings in the example programs. It saves your drafts locally. **Flash & Run** affects only the virtual board. To compile Zig and install your own program on a real board, see [Build the firmware](#build-the-firmware).

<details>
<summary>Editor shortcuts and simulator tools</summary>

- Press Ctrl or Cmd with Enter or S to run, or with F to find and replace. Tab indents and Shift+Tab unindents. Press Escape, then Tab to leave the editor.
- Switching files keeps the current program running. Reset restarts the last program you ran.
- Enter `help` in the serial console to list commands. Try `scan` to find connected sensors without changing your draft.
- Use **I2C Bus Scanner** to find sensor addresses, **Raw Register Inspector** to examine the bytes sensors send, or **Smart Comfort Beacon** to explore the comfort score.

</details>

## Connect a real board

Use an **Adafruit Feather RP2350 with HSTX** and a **USB-C data cable**. Open [Ziggolo](https://ziggolo.vercel.app/#welcome) in desktop Chrome or Edge. The browser uses Web Serial to read measurements over USB.

Choose a project to get the program for your board. It comes as a file ending in `.uf2`.

- **Just the board** — Choose **Connect a real board → Board only · Blink LED → Get Blink** to download `ziggolo-blink.uf2`.
- **Room monitor** — Choose **Connect a real board** and keep both sensors selected for illustrated instructions and a matching download. With power disconnected, use two STEMMA QT cables to connect the Feather to the BH1750 light sensor, then the BH1750 to the BME280 weather sensor. For unmodified Adafruit sensors, use `ziggolo-23-77.uf2`.

**Installing a UF2 replaces the program on the board.** Back up anything you want to keep before continuing.

1. Plug the Feather into your computer. Hold **Boot**, tap **Reset**, then release **Boot**.
2. Copy the UF2 file to the **RP2350** drive. The drive disappears when the board restarts.
3. In Ziggolo, choose **Connect over USB → Choose a USB device** and select the Feather. Its name may include “Sensor Hub” even without sensors.

With **Blink**, the red light switches every half second. With the **room monitor**, open **Dashboard** and cover the light sensor with your hand. The lux reading should fall. Disconnect in Ziggolo to return to the simulator. The board keeps running while it has power.

## Run Ziggolo locally

Install [Bun](https://bun.sh/) 1.5 or later, then run these commands.

```bash
git clone https://github.com/mattcristal/ziggolo.git
cd ziggolo
bun install
bun run dev
```

Open the local address printed by Vite. You only need Zig if you want to build the firmware yourself.

| Command | What it does |
| --- | --- |
| `bun lint --max-warnings=0` | Lint JavaScript and TypeScript with Bun |
| `bun run check` | Check Svelte and TypeScript |
| `bun test` | Run the unit tests |
| `bun run test:browser` | Build and test the site with Chromium and Lightpanda |
| `bun run build` | Build the static site in `build/` locally |
| `bun run preview` | Preview the production build locally |

SvelteKit prerenders Welcome, Learn and Reference. The Playground runs in the browser, with a static entry page for each tool. The root layout keeps the simulation and USB session alive across in-app navigation. Existing bookmarks such as `/#learn/night-light` still work. For static hosting, serve extensionless paths such as `/learn/night-light` from the matching `.html` file.

The build also runs [prerender tests](./test/build/prerender.ts) against the generated HTML, internal links, metadata and firmware downloads. Run `bun test ./test/build/prerender.ts` to check an existing build. The regular unit suite runs without build output.

[Deployment tests](./test/build/deployment.ts) compare the generated pages with the public routes and verify the client bundles, including modules loaded on demand. CI runs `VERCEL=1 bun run build` to check the static URL mappings in `.vercel/output/config.json`. This creates local files without publishing them.

The production build checks JavaScript size after minification. Each chunk and the combined startup scripts must stay below 500 kB. Startup scripts must also stay below 160 kB with gzip. The check starts with the modules preloaded by Welcome, follows static imports and counts shared files once.

To enable the optional [Git hooks](./prek.toml), install [prek](https://prek.j178.dev/) and run `prek install`. Run `prek run --all-files` to check the whole repository.

### Run the browser tests

Use Node.js 22.23.4 or newer alongside Bun. On macOS or Linux (glibc) with an arm64 or x64 processor, `bun install` includes the Lightpanda binary. Install Playwright’s headless Chromium once, then run the suite.

```bash
bunx playwright install chromium --only-shell
bun run test:browser
```

[Playwright](https://playwright.dev/) starts a fresh production preview on `127.0.0.1:4173` and shuts it down after the tests. Leave that port free. The tests use virtual hardware and isolated browser sessions.

- `bun run test:browser --project=lightpanda` runs quick checks of navigation, interactive controls and glossary links using a local [Lightpanda](https://lightpanda.io/docs/usage/cdp/playwright) process.
- `bun run test:browser --project=chromium` checks lesson progress, workspace switching, browser history, keyboard focus, themes, mobile editing, playback, wiring and recovery from failed downloads. A simulated Web Serial port sends readings and tests both disconnecting through the interface and unplugging the board.

Run `bun run test:browser hydration.e2e.ts lifecycle.e2e.ts` to check how saved progress and themes load over prerendered HTML and how the simulator handles 20 trips between workspaces.

Run `bun run test:browser routing.e2e.ts state-isolation.e2e.ts` to check direct URLs, refreshes, missing pages and browser history across lessons and glossary terms.

Failed Chromium tests save screenshots and traces in `test-results/`. Open a trace with `bunx playwright show-trace <path-to-trace.zip>`.

Add browser tests under [test/browser](./test/browser/) using the `.e2e.ts` suffix so Bun’s unit test runner leaves them to Playwright.

### GitHub Actions

| Workflow | Runs automatically | What it checks |
| --- | --- | --- |
| [CI](./.github/workflows/ci.yml) | Pull requests to `main` | Svelte, TypeScript, unit tests, Vercel static output and JavaScript size limits |
| [Post-merge validation](./.github/workflows/post-merge.yml) | Every push to `main`, including merges | Chromium and Lightpanda tests against a local production preview |
| [Firmware](./.github/workflows/firmware.yml) | Pull requests and pushes to `main` that change firmware, board downloads, their setup code or the firmware workflow | Zig formatting, status tests and fresh builds of all five UF2 files |

To run any workflow manually, open **Actions** on GitHub, choose the workflow and select **Run workflow**. Choose `main` to test the latest merged code.

Open a completed run to download its artifacts. The `playwright-report` includes screenshots and traces for failed Chromium tests. The `ziggolo-firmware` archive contains the validated UF2 files. Both are kept for 14 days. The workflows leave deployment to Vercel and never commit generated downloads.

### Build the firmware

Use Zig 0.17.1. The [firmware manifest](./firmware/build.zig.zon) pins [MicroZig](https://microzig.tech/) 0.17.46. The first build may download dependencies.

To reproduce a simulator experiment, edit the settings in [main.zig](./firmware/src/main.zig). Check the sensor addresses before building. The BH1750 defaults to `0x23`. The source uses `0x76` for the BME280, so set `BME280_ADDR` to `0x77` for an unmodified [Adafruit BME280](https://learn.adafruit.com/adafruit-bme280-humidity-barometric-pressure-temperature-sensor-breakout/pinouts).

```bash
cd firmware
zig test src/status.zig
zig build
```

[Install the resulting file](#connect-a-real-board) from `zig-out/firmware/ziggolo.uf2`. Rebuild and reinstall after changing the settings. For [Blink](./firmware/src/blink.zig), run `zig build -Dblink=true` instead and install `zig-out/firmware/ziggolo-blink.uf2`.

To regenerate all five website downloads, run `bun scripts/build-board-downloads.ts` from the repository root.

<details>
<summary>Sensor addresses, board checks, and live data</summary>

Both sensors share I²C1 at 100 kHz on GP2 (data) and GP3 (clock). Either can work alone. The BH1750 uses `0x5C` with ADDR high. The BME280 uses `0x76` with SDO low and `0x77` with SDO high.

With the default room monitor program, the red light switches every 800 ms. Below 28 °C, the colored light turns indigo below 80 lux and green at 80 lux or above. A temperature of 28 °C or higher takes priority and turns the light red.

The board sends one JSON line per reading over USB. Missing measurements appear as `null`. The firmware ignores console commands.

```json
{"t_ms":4200,"temp_c":23.40,"hum_pct":46.0,"press_hpa":1015.20,"lux":640.0,"led":true,"neopixel":"#10d694","bh1750_ok":true,"bme280_ok":true}
```

To follow the dashboard stream from another tab on the same origin, use the browser console. Keep the Playground open on a simulator tool or the Full editor for virtual readings. The virtual board pauses on Welcome, Learn, Reference and the practice editors. Connected USB boards keep streaming across pages.

```js
const channel = new BroadcastChannel('ziggolo-telemetry');
channel.onmessage = ({ data }) => console.log(data);
```

</details>

## About the project

Ziggolo uses SvelteKit, Svelte 5 and TypeScript. The [lessons](./src/lib/learning/), [interface](./src/lib/components/), [simulator](./src/lib/sim/), and [board firmware](./firmware/) live in separate directories.

Inspired by [MicroPython on Unicorn](https://micropython.org/unicorn/). Released under the [MIT License](./LICENSE).
