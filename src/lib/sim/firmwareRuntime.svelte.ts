import { inspectFirmware, parseFirmwareSource } from './firmwareParser';
import { FIRMWARE_EXAMPLES } from './presets';

const initial = FIRMWARE_EXAMPLES[0];

// The board runs the last valid program independently of the editor's open file.
export class FirmwareRuntime {
	activeExampleId = $state(initial.id);
	source = $state(initial.code);
	config = $state(parseFirmwareSource(initial.code, initial.mode));

	parse(source: string) {
		const active = FIRMWARE_EXAMPLES.find(example => example.id === this.activeExampleId);
		return parseFirmwareSource(source, active?.mode ?? 'dashboard');
	}

	apply(source: string) {
		const checked = inspectFirmware(source);
		if (checked.error) return checked.error;
		this.source = source;
		this.config = checked.config;
		this.activeExampleId = checked.example.id;
	}
}
