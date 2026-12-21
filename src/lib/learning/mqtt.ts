import type { TelemetrySample } from '../sim/types';

export const temperatureTopic = 'home/room/temperature';
export const humidityTopic = 'home/room/humidity';
type Subscription = typeof temperatureTopic | typeof humidityTopic | '';
type Message = { number: number; topic: string; payload: string };

// Two exact subscriptions, with no retained messages. Each screen keeps its last delivery.
export function initialMqtt() {
	return {
		phoneTopic: '' as Subscription,
		dashboard: null as Message | null,
		phone: null as Message | null,
		compared: false,
	};
}

export type MqttSession = ReturnType<typeof initialMqtt>;

export function publishTemperature(session: MqttSession, sample: TelemetrySample | null) {
	if (sample?.source !== 'virtual' || !sample.bme280_ok || sample.temp_c == null) return;
	const message = {
		number: (session.dashboard?.number ?? 0) + 1,
		topic: temperatureTopic,
		payload: sample.temp_c.toFixed(1) + ' °C',
	};
	// The dashboard always follows temperature. The phone can change its subscription.
	session.dashboard = message;
	if (session.phoneTopic === message.topic) session.phone = message;
	else if (session.phoneTopic === humidityTopic && session.phone && session.phone.payload !== message.payload) {
		session.compared = true;
	}
}
