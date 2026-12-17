# Run the room monitor workshop

**Start at `#workshop` in the updated app.** For a local session, run `bun install` and `bun run dev` from the repository root. Open the localhost URL printed by Vite in desktop Chrome or Edge and choose **Open the one-day workshop** on the welcome screen. Click the Ziggolo logo to return there. Use HTTPS if serving the app to other computers.

## Before people arrive

- Set out one Feather RP2350 with HSTX, BH1750 light sensor, BME280 weather sensor, two STEMMA QT cables and one USB-C **data** cable per pair. Keep a known working cable nearby.
- Rehearse on the actual computer and kit. Allow time to resolve browser or device permission issues. Use a board whose existing program you can replace.
- Open Workshop → Real board setup and follow the pictures. For unmodified Adafruit sensors use `ziggolo-23-77.uf2`. A weather sensor set to `0x76` needs `ziggolo-23-76.uf2` with the default light sensor. Keep a copy of the working file.
- Confirm all four values arrive and the lux reading falls under your hand. Open Messages and find two lines with increasing `t_ms`. Disconnect before giving the kit to the group.

## Suggested day

| Time | Activity | Check together |
| --- | --- | --- |
| 09:00 | Show the finished monitor. Cover the light sensor. | Which number moved? What might a street lamp do with it? |
| 09:15 | Try the three virtual kit lessons. Match the parts to the pieces on the desk. | Point to the chip that runs the program and the two sensors that measure the room. |
| 10:00 | Edit one Zig constant. Run with 200 and then 800 lux. | Why did the light change color in the same 640 lux room? |
| 10:30 | Break and sort parts. | Leave power disconnected while wiring. |
| 10:45 | Wire, install and connect in pairs. Swap roles halfway. | Both sensors report to the computer. Shade the BH1750 and uncover it. |
| 12:15 | Lunch | Leave time for anyone still troubleshooting. |
| 13:15 | Trace a sensor message and try the virtual power cut. | Which address replied? Why can a program restart even when its count disappears? |
| 14:00 | Repeat the build with partners switching roles. If ready, try the optional source build below. | Find the same lux value in Messages and Sensor Readings. Export a CSV. |
| 15:00 | Pair demos and time for repairs. | Each person explains one reading from the sensor through the chip and USB to the chart. |

## If a pair gets stuck

- **No drive** — Hold Boot, tap Reset, release Boot. Try the known working cable. The RP2350 drive disappears after a successful copy.
- **No stream** — Close any other app or tab using the port. Reopen setup, skip to USB and select the restarted board. A blinking red light alone only shows the program is running.
- **Missing values** — Disconnect and remove power before checking the cables. If light works, check the second cable and BME280 address first. A zero is a valid measurement. A dash means no reading.
- **Short on time** — Use the ready-made file and prioritize the live demo. A pair waiting on hardware can practice the loose cable lesson at `#learn/repair`.

## Optional source build

Use the [firmware instructions](../README.md#running-on-real-hardware) with Zig 0.17.1. In [main.zig](../firmware/src/main.zig), match both sensor addresses to the working download. The source defaults to weather address `0x76`. Change `POLL_INTERVAL_MS` from 800 to 1600. From the firmware folder run `zig test src/status.zig` and `zig build`. Install `zig-out/firmware/ziggolo.uf2` through the same Boot and Reset procedure. Compare consecutive `t_ms` values in Messages. The gap should roughly double because the program waits longer between readings. Reinstall the original download to restore the previous timing.
