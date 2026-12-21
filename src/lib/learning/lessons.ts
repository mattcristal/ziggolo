import { OFFICE_LUX } from '../sim/presets';
import type { Lesson, Step, Panel, Goal, Setup } from './types';

const both = { power: true, light: true, weather: true };
const unplugged = { power: true, light: false, weather: false };
const learn = (text: string, terms: Step['terms']): Step => ({ phase: 'Learn', text, terms });
const ask = (text: string, choices: string[], answer: number, feedback: string, panel?: Panel): Step =>
	({ phase: 'Apply', text, question: { choices, answer, feedback }, panel });
const predict = (text: string, choices: string[], answer: number, feedback: string): Step =>
	({ ...ask(text, choices, answer, feedback), phase: 'Predict' });
const experiment = (text: string, panel: Panel, goal: Goal, hint: string, terms?: Step['terms']): Step =>
	({ phase: 'Experiment', text, panel, goal, hint, terms });
const apply = (text: string, panel: Panel, goal: Goal, hint: string): Step =>
	({ ...experiment(text, panel, goal, hint), phase: 'Apply' });
const observe = (text: string, panel?: Panel): Step => ({ phase: 'Observe', text, panel });
const explain = (text: string, terms?: Step['terms']): Step => ({ phase: 'Understand', text, terms });

function lesson(id: string, title: string, minutes: number, setup: Setup, objectives: string[],
	steps: Step[], summary: string, next?: string): Lesson {
	return { id, title, minutes, setup, objectives, description: objectives.join(' · '),
		prerequisites: [], steps, summary, next };
}

export const lessons = [
	lesson('board', 'Meet your board', 2, { ...unplugged, power: false }, ['Power a board', 'Spot a running program'], [
		learn('Find the large board on the left. It’s called the Feather. The square chip marked RP2350 is a tiny computer called a microcontroller. It follows instructions called a program. Your first test is to make a small red light, or LED, blink.', { rp2350: 'RP2350', microcontroller: 'microcontroller', program: 'program', led: 'LED' }),
		predict('Can the chip run its program without power?', ['Yes, the instructions are stored', 'No, the chip needs energy'], 1, 'A separate flash memory chip on the Feather keeps the program without power. Following the instructions takes energy.'),
		experiment('Connect USB power and watch the little lights on the board.', 'board', 'power', 'Select the loose USB cable on the left or use Turn on the board.', { usb: 'USB', power: 'power' }),
		observe('Watch the small red LED blink. The simulator also shows a color when both sensors are missing.', 'board'),
		explain('The USB cable supplies power. The chip runs the same instructions over and over. Each time, it switches the red light on or off.'),
		ask('Which sign shows that this program keeps repeating?', ['The red light blinks', 'The cable stays plugged in'], 0, 'A cable can supply power even when a program is paused. Look for an action that repeats.', 'board'),
	], 'You powered a virtual Feather and used a blinking light to check that its program was running.', 'light'),
	lesson('light', 'Discover light', 3, unplugged, ['Measure light', 'Control an LED'], [
		learn('A sensor turns a change in the world into a reading. The BH1750 measures how much light reaches it in units called lux. A sunny desk gets more lux than a bedside table at night.', { sensor: 'sensor', lux: 'lux' }),
		predict('What will happen to the reading if you close the blinds?', ['It will rise', 'It will fall'], 1, 'Blinds block some of the light reaching the sensor. Less light means fewer lux.'),
		experiment('Connect the light sensor. Dim the room until the board LED turns purple.', 'light', 'dark', 'Try Dark room. The program treats a reading below 80 lux as dark.'),
		observe('Compare the measured light with 80 lux. Look at the color the program chose.'),
		explain('The sensor reports a number. The program compares it with a limit called a threshold. Below 80 lux it picks purple. At 80 or above it picks green.', { threshold: 'threshold' }),
		apply('Use the brightness slider to turn the LED green again.', 'light', 'bright', 'Drag right until the sensor reads well above 80 lux.'),
	], 'You crossed a light threshold in both directions, just like an automatic night light.', 'weather'),
	lesson('weather', 'Measure the weather', 4, { ...both, weather: false }, ['Read three measurements', 'Recreate a tropical afternoon'], [
		learn('The BME280 measures three things. Temperature tells you how warm the air is. Relative humidity tells you how close the air is to forming water droplets at that temperature. At 100%, the air is saturated. Air pressure is the push of air on a surface.', { temperature: 'temperature', humidity: 'relative humidity', pressure: 'air pressure' }),
		predict('Which reading tells you how warm a greenhouse is?', ['Temperature', 'Air pressure', 'Relative humidity'], 0, 'Look for degrees Celsius (°C). Pressure measures a push and humidity describes moisture.'),
		experiment('Connect the weather sensor. Lower the air pressure below 1000 hectopascals (hPa), as you might see during a storm.', 'weather', 'pressure', 'Move the air pressure slider to the left. Try 980 hPa.'),
		observe('Find the value in hPa. Compare it with the temperature in °C and relative humidity in percent.'),
		explain('One sensor reports three different properties of air. The simulator lets you change each separately so you can see which reading responds.'),
		apply('Make a warm, humid greenhouse. Reach at least 30 °C and 70% relative humidity together.', 'weather', 'tropical', 'Move both temperature and humidity to the right. Pressure can stay low.'),
	], 'You read temperature, humidity and pressure and used two readings to describe a greenhouse.', 'bus'),
	lesson('bus', 'Connect multiple sensors', 4, both, ['Follow a message', 'Match a reading to its source'], [
		learn('The board asks each sensor for numbers over shared wires. This way of talking is called I2C. Like a house number, each I2C address tells the board which sensor to ask.', { i2c: 'I2C', address: 'I2C address' }),
		predict('The board calls the light sensor’s address. Who should reply?', ['Both sensors', 'Only the light sensor'], 1, 'Both hear the request. Only the device with the matching address answers.'),
		experiment('Dim the light below 300 lux, then warm the air above 26 °C. Watch the readings change. Each message below shows which sensor replied.', 'bus', 'messages', 'Try 200 lux and 29 °C. Each numbered line shows a reply. A byte is a small group of data bits.'),
		observe('Find replies from both addresses. This simulation uses 0x23 for light and 0x76 for weather. Your real weather sensor may use 0x77. The 0x prefix means the number uses base 16. The digits run from 0 to 9, then A to F.', 'bus'),
		explain('The sensors take turns on the shared wires. The board knows which measurement it received because it knows which address it asked.'),
		ask('Which sensor sent the temperature reading in °C?', ['Light at 0x23', 'Weather at 0x76'], 1, 'The light sensor only reports lux. Look for the other address.', 'bus'),
	], 'You traced two sensors sharing a connection and matched a temperature to its address.', 'program'),
	lesson('program', 'Edit your first Zig program', 5, both, ['Edit a constant', 'Test a new threshold'], [
		learn('Zig is a language for writing instructions. This program turns the light purple below a brightness limit. We call that limit LUX_DARK_THRESHOLD. It stays fixed while the program runs, so we call it a constant.', { zig: 'Zig', program: 'program', constant: 'constant' }),
		predict(`At ${OFFICE_LUX} lux, is the room below a threshold of 200 lux?`, ['Yes', 'No'], 1, `${OFFICE_LUX} is greater than 200. The program only chooses purple below the threshold.`),
		experiment('MicroZig gives Zig programs tools to control the board. Choose “Select threshold value” in the editor. Replace 80.0 with 200.0. Select Flash & Run to start the edited program on this virtual board.', 'editor', 'edit', 'Find the line starting with pub const LUX_DARK_THRESHOLD. Change only the number before the semicolon.', { microzig: 'MicroZig' }),
		observe(`The office is still at ${OFFICE_LUX} lux. Compare that reading with the new threshold. Why is the LED still green?`),
		explain('Editing a constant changes the rule when you run the program again. Both limits so far are below the office reading, so the room still counts as bright.'),
		apply('Keep the same office lighting. Edit the threshold again and run the program to make the LED purple.', 'editor', 'office', `The threshold needs to be higher than ${OFFICE_LUX}. Try 800.0 and select Flash & Run.`),
	], 'You changed a decision in a running simulation by editing a constant and testing it twice.', 'data'),
	lesson('data', 'Understand sensor data', 3, both, ['Read a line chart', 'Explain a trend'], [
		learn('The Dashboard plots sensor data in time order, with the newest reading on the right. Higher points mean larger numbers. A steep climb means a quick increase, like opening a warm oven near the sensor.', { data: 'sensor data' }),
		predict('Where will a warmer reading appear?', ['Higher on the temperature chart', 'Lower on the chart'], 0, 'The vertical direction represents temperature. Larger values go higher.'),
		experiment('Raise the temperature from room temperature to at least 32 °C. Look at the temperature line on the dashboard.', 'chart', 'rise', 'If the line has become flat, cool below 25 °C first, then warm it up again.'),
		observe('Read the temperature line from left to right. Find the lower starting point and the warmer samples.', 'dashboard'),
		explain('Each point records one measurement. Real sensors can vary slightly even in steady air. This small variation is called noise. We left noise off here to make the larger change easy to see.'),
		ask('Which change in the chart did your action cause?', ['A fall because time passed', 'A climb because I warmed the air', 'A climb because humidity rose'], 1, 'New readings appear on the right. Think about which control you moved and how the temperature changed.', 'dashboard'),
	], 'You connected a rise on the chart to a change in the room and distinguished it from small variations.', 'repair'),
	lesson('repair', 'Solve a problem', 3, both, ['Locate a missing signal', 'Verify a repair'], [
		learn('A missing reading means the board did not get a measurement. It is different from a reading of zero. Compare working and missing readings to narrow down the problem.', { board: 'board' }),
		predict('The weather sensor is last in the chain. What should still work if we unplug only its cable?', ['Light readings', 'Weather readings only'], 0, 'The light sensor is closer to the board. Its cable stays connected.'),
		experiment('Check that both sensors report values. Disconnect the weather sensor to simulate a loose cable.', 'weather', 'missing', 'Use Disconnect the weather sensor or select the cable between the two sensors.'),
		observe('Lux still updates, but the temperature, humidity and pressure readings are missing.', 'weather'),
		explain('The first connection works because the light sensor replies. The second cable carries power and messages to the weather sensor. Check that connection first.'),
		apply('Restore all three weather readings. Check that the light reading still arrives too.', 'weather', 'repair', 'Reconnect the last cable and wait for fresh measurements.'),
	], 'You isolated a broken connection and verified the repair with new sensor data.', 'room'),
	lesson('room', 'Build a smart room', 6, unplugged, ['Configure a room monitor', 'Test night and heat alerts'], [
		learn('Build a room monitor with one colored light. Green means normal conditions. Purple signals darkness. At 28 °C or above the program checks for heat first and shows red.', { program: 'program' }),
		predict('If the room is both dark and hot, which alert should win?', ['Purple for darkness', 'Red for heat'], 1, 'The program checks heat first and stops when it finds a matching rule.'),
		experiment('Connect both sensors. Choose a light threshold for your room and check for green in office light.', 'room', 'configure', 'Connect the light sensor first. A higher threshold will detect darkness sooner as daylight fades.', { threshold: 'threshold' }),
		experiment('Test night mode. Keep the room cool and dim the light until the LED turns purple.', 'room', 'night', 'Move brightness below your chosen threshold and keep temperature under 28 °C.'),
		experiment('Keep the room dark. Warm it until the LED turns red.', 'room', 'heat', 'Raise temperature above 28 °C while keeping the brightness low.'),
		{ ...ask('Check the dashboard. Which pair of measurements do you see?', [
			'At least 28 °C and light below my threshold', 'Under 28 °C and light above my threshold',
		], 0, 'Compare the temperature with 28 °C and the lux reading with your chosen threshold.', 'dashboard'), phase: 'Observe' },
		explain('Both sensors keep reporting. The program gives priority to the heat warning, so a dark room can still trigger a red alert.'),
		ask('Your room is still dark. Why did purple turn red?', ['The light sensor stopped sending data', 'The temperature reached the higher-priority heat warning'], 1, 'The dashboard still shows lux. Check which rule applies at 28 °C.', 'dashboard'),
	], 'You built and tested a two-sensor monitor, checked the readings and explained why heat overrides darkness.', 'mqtt'),
	lesson('mqtt', 'Send sensor data with MQTT', 4, both, ['Share a temperature reading', 'Choose which messages a phone receives'], [
		learn('How can a caretaker check the room from another building? With MQTT, the monitor sends a reading to a server called a broker. The broker passes it on to devices that asked for it. In this simulation, all messages stay in your browser.', { mqtt: 'MQTT', broker: 'broker' }),
		{ ...predict('Each message has a label called a topic. The dashboard and phone both subscribe to the temperature topic. That means they both asked for temperature updates. Who gets the next reading?',
			['Only the dashboard', 'Both devices'], 1, 'The broker checks every subscription. Both devices asked for the same topic.'),
			terms: { topic: 'topic', subscribe: 'subscribe' } },
		{ phase: 'Experiment', lab: 'mqtt', text: 'Start with just the dashboard subscribed. Publish a reading to send it to the broker. Then try different topics on the phone.',
			terms: { publish: 'Publish' }, success: 'You sent a reading to both displays, then showed how switching the phone to humidity stops temperature updates.' },
		{ ...ask('Why did the phone keep its old temperature when you switched to humidity?',
			['The monitor stopped measuring', 'The phone asked for a different topic'], 1, 'The dashboard still received a new temperature. Check which topic the phone followed.'), phase: 'Observe' },
		explain('The topic tells the broker where to send the message. The reading inside it, such as 24.5 °C, is the payload. The monitor can publish once even when many devices subscribe.', { topic: 'topic', payload: 'payload', publish: 'publish', subscribe: 'subscribe' }),
		ask('A gardener wants updates from a greenhouse humidity sensor. Which topic should the phone follow?',
			['greenhouse/humidity', 'greenhouse/temperature', 'home/room/humidity'], 0, 'Match both the location and the measurement.'),
	], 'You shared a temperature reading with two devices. The broker used each subscription to decide who received the next message.'),
];
