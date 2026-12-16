export type BlinkDelay = 250 | 500 | 1000;

export const startupLines = [
	['const microzig = @import("microzig");', 'Bring in MicroZig', 'MicroZig gives us tools to control the board. @import loads them. const gives them a name we can reuse.'],
	['const rp2xxx = microzig.hal;', 'Find the hardware tools', 'MicroZig groups its hardware tools in a hardware abstraction layer (hal). We call it rp2xxx here. It lets us use pins and timers without looking up the chip’s internal settings.'],
	['const time = rp2xxx.time;', 'Get a clock', 'This gives the timer tools a short name. Later, time.sleep_ms tells the board how many milliseconds to wait.'],
	['comptime {', 'Prepare the program', 'Zig runs this block while building the program, before the board ever receives it.'],
	['    _ = microzig.export_startup();', 'Add startup code', 'This adds the startup code that takes the chip from reset to main. The _ means we don’t need to keep the result.'],
	['}', 'Finish startup setup', 'This brace closes the instructions Zig runs while building the program.']
] as const;

export function blinkProgram(delay: BlinkDelay, shortcut: boolean) {
	const wait = '        time.sleep_ms(' + delay + ');';
	const duration = delay === 500 ? 'half a second' : delay === 250 ? 'a quarter of a second' : 'one second';
	const steps: { code: string; title: string; why: string; line: number; from: number; to: number; on: boolean }[] = [];
	let source = '';
	let line = 1;
	function add(code: string, title: string, why: string, on = false) {
		const from = source.length;
		steps.push({ code, title, why, line, from, to: from + code.length, on });
		source += code + '\n';
		line++;
	}
	function gap() {
		source += '\n';
		line++;
	}

	for (const [code, title, why] of startupLines) {
		add(code, title, why);
		if (code === 'const time = rp2xxx.time;') gap();
	}
	gap();
	add('const pin_config = rp2xxx.pins.GlobalConfiguration{', 'Plan the connections', 'A pin is an electrical connection on the chip. This list describes what each pin will do.');
	add('    .GPIO7 = .{', 'Choose the red LED', 'The board’s small red light is a light-emitting diode (LED). It connects to GPIO7, a pin the program can control.');
	add('        .name = "led",', 'Name the pin', 'Now we can write pins.led later without remembering the pin number.');
	add('        .direction = .out,', 'Send a signal', 'An output lets the chip control the voltage on this pin. That’s how it turns the light on and off.');
	add('    },', 'Finish pin 7', 'This brace groups the name and direction together. The comma leaves room for another pin.');
	add('};', 'Save the plan', 'This ends the list. The pin won’t change until we apply the plan.');
	gap();
	add('pub fn main() !void {', 'Start the program', 'fn defines a function, a named set of instructions. MicroZig calls main after startup. pub makes it accessible. !void means it can report an error or finish without a value.');
	add('    const pins = pin_config.apply();', 'Set up the pin', 'The board now makes pin 7 an output. We do this once, before the repeating part.');
	gap();
	add('    while (true) {', 'Repeat forever', 'The board repeats the lines between the braces. This is a loop. The condition true keeps it going. Step through it to see when the light changes.');
	const loopStart = steps.length;
	if (shortcut) {
		add('        pins.led.toggle();', 'Switch to the opposite state', 'Toggle turns an unlit LED on and a lit LED off. Two trips through this loop make one blink.', true);
		add(wait, 'Hold the new state', 'Wait ' + duration + ' before switching again. This one wait serves both the on and off states.', true);
	} else {
		add('        pins.led.put(1);', 'Turn the LED on', 'A 1 drives the pin high. Current flows through the red LED and it lights up.', true);
		add(wait, 'Keep the light on', 'The pin stays high while the program waits ' + delay + ' milliseconds (' + duration + ').', true);
		add('        pins.led.put(0);', 'Turn the LED off', 'A 0 drives the pin low. Current stops flowing through the LED, so it goes dark.');
		add(wait, 'Keep the light off', 'Wait ' + duration + ' in the dark. Without this second pause, the LED would turn back on almost immediately.');
	}
	add('    }', 'Go back to the loop', 'The board goes back to the start of the loop. One complete blink takes ' + (2 * delay) + ' milliseconds.', shortcut);
	add('}', 'What makes a blink?', 'This closes main. The loop keeps running, so we never reach the end. Try a shorter wait and predict how the rhythm will change.');
	return { source, steps, loopStart };
}
