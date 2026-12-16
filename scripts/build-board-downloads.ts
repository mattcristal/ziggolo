// Run from the repository root with Bun and the Zig version in firmware/build.zig.zon.
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { blinkFile, firmwareFile, lightAddresses, weatherAddresses } from '../src/lib/data/boardSetup';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const work = mkdtempSync(join(tmpdir(), 'ziggolo-board-'));
try {
	for (const file of ['build.zig', 'build.zig.zon', 'src']) {
		cpSync(join('firmware', file), join(work, file), { recursive: true });
	}
	if (existsSync('firmware/zig-pkg')) symlinkSync(resolve('firmware/zig-pkg'), join(work, 'zig-pkg'), 'dir');
	const main = join(work, 'src/main.zig');
	const source = await Bun.file(main).text();
	mkdirSync('public/firmware', { recursive: true });
	const blink = Bun.spawn(['zig', 'build', '-Dblink=true'], { cwd: work, stderr: 'inherit' });
	if (await blink.exited) throw new Error('Blink build failed');
	cpSync(join(work, 'zig-out/firmware', blinkFile), join('public/firmware', blinkFile));
	for (const light of lightAddresses) {
		for (const weather of weatherAddresses) {
			let code = source;
			for (const [sensor, address] of [['BH1750', light], ['BME280', weather]]) {
				const declaration = new RegExp('pub const ' + sensor + '_ADDR: u7 = 0x[0-9a-f]+', 'i');
				if (!declaration.test(code)) throw new Error('Missing address for ' + sensor);
				code = code.replace(declaration, 'pub const ' + sensor + '_ADDR: u7 = 0x' + address);
			}
			await Bun.write(main, code);
			const build = Bun.spawn(['zig', 'build'], { cwd: work, stderr: 'inherit' });
			if (await build.exited) throw new Error('Firmware build failed');
			cpSync(join(work, 'zig-out/firmware/ziggolo.uf2'), join('public/firmware', firmwareFile(light, weather)));
		}
	}
} finally {
	rmSync(work, { recursive: true, force: true });
}
