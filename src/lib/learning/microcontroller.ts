import type { Lesson, Step } from './types';

export const chapterTitle = 'Inside a microcontroller';
const setup = { power: true, light: true, weather: false };
const learn = (text: string, terms: Step['terms']): Step => ({ phase: 'Learn', text, terms });
const question = (phase: 'Predict' | 'Apply', text: string, choices: string[], answer: number, feedback: string): Step =>
	({ phase, text, question: { choices, answer, feedback } });
const lab = (experiment: NonNullable<Step['lab']>, text: string, success: string, phase: Step['phase'] = 'Experiment'): Step =>
	({ phase, lab: experiment, text, success });
const observe = (text: string): Step => ({ phase: 'Observe', text });
const explain = (text: string, terms?: Step['terms']): Step => ({ phase: 'Understand', text, terms });

function lesson(id: string, title: string, minutes: number, objective: string, example: string, steps: Step[], summary: string): Lesson {
	return { id, title, minutes, description: objective, objectives: [objective], example, steps, summary,
		prerequisites: [], setup: id === 'processor' ? { ...setup, power: false } : setup };
}

export const chapter = [
	lesson('processor', 'Meet the processor', 2, 'Find the part that runs a program and pause it.',
		'A bike light repeats a blinking pattern while you ride.', [
		learn('The Feather is the whole board. A chip on it, the RP2350, is a microcontroller. Inside the chip, a processor core follows the steps of a program. Here the program switches a red light on and off.', { board: 'Feather', rp2350: 'RP2350', microcontroller: 'microcontroller', core: 'processor core' }),
		question('Predict', 'What will happen if you pause the program while the board still has power?', ['The light will keep blinking', 'The light will stop changing'], 1, 'Each change needs another program step. Power alone cannot run that step while paused.'),
		lab('pause', 'Start the program. Watch the red light change, then pause it.', 'The board still has power. The red light holds its last state.'),
		observe('The light can stop on or off. It depends on which step ran last.'),
		explain('A core follows instructions in order. Our simulator lets you freeze that work to inspect it.'),
		question('Apply', 'Which part follows the blinking instructions in a bike light?', ['A processor core', 'The power cable'], 0, 'The cable supplies energy. A core carries out the program.'),
	], 'You paused a running core and saw why the light stopped changing.'),
	lesson('instruction', 'Follow an instruction', 3, 'Trace a program from a light reading to a color.',
		'A desk lamp can change color as daylight fades.', [
		learn('A processor follows small commands called instructions. A desk lamp program can read the light, compare it with a limit and choose a color. Each of these steps can take several instructions.', { instruction: 'instructions', program: 'program' }),
		question('Predict', 'Which step needs to happen first?', ['Compare the new reading', 'Get the new reading'], 1, 'The comparison needs a number from the sensor.'),
		lab('processor', 'Use Next step to follow one pass through the LED program. Look for the step that chooses green.', 'The core used the reading before sending the color to the LED.'),
		observe('The program picked green because the reading was at least 80 lux. The light changed after the choice.'),
		explain('The program repeats these steps in a loop. Each pass can use a fresh reading.'),
		question('Apply', 'You cover the sensor after the lamp chooses green. When can it react?', ['On a new pass that reads the sensor again', 'Before taking another reading'], 0, 'The previous pass used the old reading. The next one can see the change.'),
	], 'You traced a read, a comparison and an output in the order the program used them.'),
	lesson('remember', 'Remember a number', 3, 'Test which information survives a power cut.',
		'A station counts how many measurements it has made since startup.', [
		learn('A variable gives a value a name. Our program keeps a variable called count in working memory called SRAM. A separate chip on the Feather keeps the program in flash memory.', { variable: 'variable', sram: 'SRAM', flash: 'flash memory' }),
		question('Predict', 'Which memory needs power to keep its contents?', ['Working memory', 'Flash memory'], 0, 'Flash can keep a saved program unplugged. The working count needs power.'),
		lab('memory', 'Let the count rise above zero. Cut power and reconnect to test your prediction.', 'The saved program started again and set its working count to zero.'),
		observe('The old count disappeared. The board could still start counting again.'),
		explain('SRAM loses its contents without power. Flash keeps instructions and any data you deliberately save there.'),
		question('Apply', 'A meter must remember yesterday’s total after a power cut. What could you do?', ['Leave it only in SRAM', 'Save the total in flash'], 1, 'The total needs storage that lasts without power.'),
	], 'You saw a program survive a power cut while its working value was lost.'),
	lesson('clock', 'How fast is a processor?', 4, 'Change how often the program checks a sensor without changing the processor clock.',
		'A greenhouse may only need a fresh reading every few seconds.', [
		learn('A processor clock sets a steady beat. One beat is a clock cycle. The number of beats per second is its frequency. At 150 MHz the clock ticks 150 million times a second. One instruction can take several ticks.', { cycle: 'clock cycle', instruction: 'instruction' }),
		question('Predict', 'The program checks every 800 milliseconds (ms). What if we cut that gap to 400 ms?', ['Twice as many checks per second', 'Twice as many clock ticks per second'], 0, 'A second is 1,000 ms. Halving the gap doubles the checks while the clock stays the same.'),
		lab('interval', 'Change the gap between checks, called the polling interval. Wait for two readings.', 'The program changed its schedule. The processor clock stayed the same.'),
		{ ...observe('Compare the time between readings with the old 800 ms gap. Browser timers can run a little late.'), panel: 'timing' },
		explain('At 150 MHz, 120 million ticks fit into 800 ms. A delay in the program tells it to wait before checking again. A real sensor takes its own time to measure, so checking sooner may return the same value. This simulator schedules checks at the chosen gap. Playback speed only changes how fast you watch a replay.'),
		question('Apply', 'A doorway light should notice darkness sooner. Which change helps?', ['Play the explanation at 2×', 'Use a shorter polling interval'], 1, 'Replay controls only change the animation. The interval controls when the program asks for data.'),
	], 'You changed the polling interval and measured the gap between checks.'),
	lesson('decision', 'Make a decision', 3, 'Find out what happens exactly at a brightness limit.',
		'A porch light needs a clear rule for dusk.', [
		learn('A sensor reports brightness in lux. The program compares that number with a limit called a threshold. Its question, “Is brightness below 80 lux?”, is a condition. Yes selects purple. No selects green.', { threshold: 'threshold', lux: 'lux' }),
		question('Predict', 'At exactly 80 lux, which color will you see?', ['Purple', 'Green'], 1, 'Below means strictly less than. An equal number gives a no.'),
		lab('equal', 'Set brightness to exactly 80 lux. Check the comparison and the LED.', '80 is equal to 80. The “below” condition is false, so the LED is green.'),
		observe('The green path includes an exact match as well as brighter readings.'),
		explain('Each possible path is a branch. The symbol < means “less than”. Only a smaller number takes the purple branch.'),
		lab('below', 'Make the porch light take the purple branch.', 'The reading fell below 80 lux, so the condition became true.', 'Apply'),
	], 'You tested equality and crossed a threshold to trigger the other branch.'),
	lesson('communication', 'Communicate with the outside world', 4, 'Follow a sensor reply from the wires to the LED.',
		'A camera can use a light reading to decide when to turn on a lamp.', [
		learn('The board and sensor exchange messages over two signal wires using a method called I2C. A specialized piece of hardware called a peripheral handles the signals for the processor.', { i2c: 'I2C', peripheral: 'peripheral' }),
		question('Predict', 'What comes back from the light sensor?', ['A brightness measurement', 'An instruction to turn green'], 0, 'The sensor measures light. The program chooses the color.'),
		lab('signal', 'Follow the request and reply with Next step. Find the number the processor compares.', 'The sensor replied over I2C. The processor used the number to choose green.'),
		observe('The board used an address to select the light sensor. Its reply carried the reading in two groups of bits called bytes.'),
		explain('The I2C peripheral handles the transfer. The program converts the bytes to lux and compares the result with its limit.', { byte: 'bytes', i2c: 'I2C' }),
		question('Apply', 'You want the camera lamp to switch on earlier. What should change?', ['The sensor address', 'The limit in the program'], 1, 'An address selects a device. A higher limit makes more readings count as dark.'),
	], 'You followed an I2C reply into a program decision and out to the LED.'),
	lesson('cores', 'Two cores working together', 3, 'Run two independent tasks and pause one.',
		'A weather station can read light while a display refreshes.', [
		learn('The RP2350 has two processor cores called Core 0 and Core 1. A program can start a second task on Core 1. Imagine Core 0 counting readings while Core 1 draws frames on a screen.', { core: 'processor cores', rp2350: 'RP2350' }),
		question('Predict', 'If Core 0 waits, can Core 1 keep drawing independently?', ['No, both must wait', 'Yes, it has its own instructions'], 1, 'Each core can follow its own sequence when the tasks do not depend on each other.'),
		lab('cores', 'Run both tasks for one turn. Then pause Core 0 and advance another turn.', 'The reading count held steady while Core 1 drew another frame.'),
		observe('Only the frame count increased on the second turn.'),
		explain('Two cores can work at the same time. If the screen needs a new reading, the program must arrange when it is safe to share it.'),
		question('Apply', 'A clock display should keep moving while a sensor waits. Which plan works?', ['Give the display its own independent task on Core 1', 'Wait for a reading before every frame'], 0, 'Waiting before each frame ties the display to the sensor.'),
	], 'You paused one task while a second core kept working.'),
	lesson('helpers', 'Specialized hardware helpers', 3, 'Share the work of driving a strip of lights.',
		'A bike display can animate lights while the processor checks a button.', [
		learn('A light strip needs precisely timed pulses. Programmable input/output (PIO) can produce the pattern. Direct memory access (DMA) can move color values from memory to PIO. A core sets up both helpers.', { pio: 'PIO', dma: 'DMA' }),
		question('Predict', 'Which helper should fetch the next color from memory?', ['DMA', 'PIO'], 0, 'DMA moves the data. PIO turns the data into timed signals.'),
		lab('helpers', 'Start the transfer. Have the core check the button while the helpers send the colors.', 'DMA supplied the colors and PIO sent the pulses while the core checked the button.'),
		observe('The strip filled with colors while the button check also finished.'),
		explain('The core sets up a block of data to move. DMA feeds PIO as space becomes available. PIO repeats a tiny program to time the output pins.'),
		question('Apply', 'A new strip needs a different pulse pattern. Which part should you reprogram?', ['DMA, which copies the colors', 'PIO, which times the output'], 1, 'Changing how data moves does not define the pulses. The PIO program sets their timing.'),
	], 'You used DMA to move data and PIO to send signals while a core did other work.'),
];

export const smartLight: Lesson = {
	id: 'smart-night-light', title: 'Build a smart night light', minutes: 5, prerequisites: [], setup,
	description: 'Tune a bedside light’s response time and trace each reading through the program.',
	objectives: ['Store a reading', 'Control color and response time'],
	project: { components: 'Feather with a connected light sensor and color LED',
		extension: 'Try the longer interval. How long could the room stay dark before the next check?' },
	steps: [
		lab('store', 'Read the sensor and store its value as brightness.', 'The program can now use brightness for its comparison. Each new check replaces the value.'),
		lab('limit', 'Choose a threshold for night mode. Check for green standby in daylight.', 'The stored reading is above your limit. The LED stays green.'),
		lab('interval', 'Change the check interval and wait for two readings.', 'Your new schedule is running. A shorter gap gives the lamp more chances to react.'),
		lab('nightfall', 'Dim the room below your limit. Wait for the next check to turn the LED purple.', 'The next sensor reply updated brightness. The comparison selected purple.'),
		{ ...question('Apply', 'Which explanation traces your lamp’s complete signal journey?', [
			'The sensor sends a color over I2C. The LED stores it and tells the processor how often to check.',
			'At each check the sensor returns data over I2C. The program stores brightness, compares it with the limit and sends the chosen color to the LED.'
		], 1, 'The sensor reports light. The program sets the timing, remembers the number and chooses the output.'), panel: 'trace' },
	],
	summary: 'You built a timed sensor loop that stores a reading, compares it with your limit and controls the light.',
};
