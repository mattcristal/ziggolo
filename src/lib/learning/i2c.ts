import { BH1750Emulator } from '../sim/bh1750';
import { BME280Emulator } from '../sim/bme280';
import type { NewI2CTransaction } from '../sim/virtualBus';
import { address } from './howItWorks';

export interface BusByte {
	label: string;
	value: number;
	sender: 'Board' | 'Sensor';
	start?: 'Start' | 'Repeated start';
	response: 'ACK' | 'NACK' | 'End read';
}

// The simulator records a single acknowledgement for a transaction. Reconstruct
// a typical exchange. On failure illustrate an unanswered first address only.
export function busBytes(tx: NewI2CTransaction): BusByte[] {
	const bytes: BusByte[] = [];
	function select(read: boolean) {
		bytes.push({
			label: read ? 'Address + read' : 'Address + write',
			value: tx.address * 2 + Number(read), sender: 'Board',
			start: bytes.length ? 'Repeated start' : 'Start', response: tx.ack ? 'ACK' : 'NACK'
		});
	}
	select(tx.direction === 'R');
	if (!tx.ack) return bytes;
	for (const [i, value] of tx.txBytes.entries()) {
		const label = i === 0 && tx.deviceName === 'BME280' ? 'Register' :
			i === 0 && tx.deviceName === 'BH1750' ? 'Command' : 'Write ' + (i + 1);
		bytes.push({ label, value, sender: 'Board', response: 'ACK' });
	}
	if (tx.direction === 'W+R') select(true);
	for (const [i, value] of tx.rxBytes.entries()) {
		bytes.push({ label: 'Reply ' + (i + 1), value, sender: 'Sensor',
			response: i === tx.rxBytes.length - 1 ? 'End read' : 'ACK' });
	}
	return bytes;
}

export function messageMeaning(tx: NewI2CTransaction) {
	if (!tx.ack) return 'No successful reply at ' + address(tx.address) + '. Check power, the cable and the address. A missing reply is different from zero.';
	if (tx.deviceName === 'BH1750' && tx.rxBytes.length === 2) {
		const [high, low] = tx.rxBytes;
		return 'The light sensor sent ' + (high * 256 + low) + ' counts. Dividing by 1.2 gives ' + BH1750Emulator.rawToLux(high, low) + ' lux in this mode.';
	}
	if (tx.deviceName === 'BME280' && tx.txBytes[0] === 0xf7 && tx.rxBytes.length === 8) {
		const reading = BME280Emulator.decodeBurst(tx.rxBytes);
		return 'Starting at register 0xF7, the sensor sent eight bytes. After calibration they give ' + reading.tempC + ' °C, ' + reading.humPct + '% humidity and ' + reading.pressHpa + ' hPa.';
	}
	if (tx.deviceName === 'BME280' && tx.txBytes[0] === 0xd0) return 'Register 0xD0 holds the chip identifier. The board received ' + address(tx.rxBytes[0]) + '.';
	return tx.direction === 'W' ? 'The board sent a setting to the sensor.' : 'The device answered at ' + address(tx.address) + '.';
}

export function waveform(byte: BusByte, last: boolean) {
	const bits = byte.value.toString(2).padStart(8, '0') + (byte.response === 'ACK' ? '0' : '1');
	// Each bit occupies 40 units. Data changes while the clock is low.
	let clock = byte.start ? 'M0 16 H32 V42' : 'M0 42';
	let data = byte.start ? 'M0 76 H16 V102' : 'M0 ' + (bits[0] === '0' ? 102 : 76);
	for (let i = 0; i < bits.length; i++) {
		const x = 32 + 40 * i;
		clock += ' H' + (x + 10) + ' V16 h20 V42';
		data += ' H' + x + ' V' + (bits[i] === '0' ? 102 : 76) + ' h40';
	}
	clock += last ? ' H400 V16 H432' : ' H392';
	if (last) data += ' V102 H416 V76 H432';
	return { bits, clock, data };
}
