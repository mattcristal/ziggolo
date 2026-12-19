import { afterEach, describe, expect, test } from 'bun:test';
import { WebSerialTransport, type SerialTransportCallbacks } from './serialTransport';

interface FakePortOptions {
	openError?: Error;
	closeError?: Error;
	writeError?: Error;
	hasReadable?: boolean;
	hasWritable?: boolean;
}

function createFakeSerialPort(options: FakePortOptions = {}) {
	const encoder = new TextEncoder();
	const decoder = new TextDecoder();
	const writtenChunks: string[] = [];
	const openCalls: { baudRate: number }[] = [];
	let closeCalls = 0;
	let readController: ReadableStreamDefaultController<Uint8Array> | null = null;

	const readable =
		options.hasReadable === false
			? null
			: new ReadableStream<Uint8Array>({
					start(controller) {
						readController = controller;
					},
				});

	const writable =
		options.hasWritable === false
			? null
			: new WritableStream<Uint8Array>({
					write(chunk) {
						if (options.writeError) {
							throw options.writeError;
						}
						writtenChunks.push(decoder.decode(chunk));
					},
				});

	const port = Object.assign(new EventTarget(), {
		readable,
		writable,
		async open(opts: { baudRate: number }) {
			openCalls.push(opts);
			if (options.openError) throw options.openError;
		},
		async close() {
			closeCalls += 1;
			if (options.closeError) throw options.closeError;
		},
	});

	return {
		port,
		writtenChunks,
		get openCalls() {
			return openCalls;
		},
		get closeCalls() {
			return closeCalls;
		},
		pushText(text: string) {
			readController?.enqueue(encoder.encode(text));
		},
		closeStream() {
			readController?.close();
		},
		errorStream(err: Error) {
			readController?.error(err);
		},
	};
}

function installNavigatorSerial(requestPort: () => Promise<unknown>) {
	Object.defineProperty(globalThis, 'navigator', {
		value: { serial: { requestPort } },
		configurable: true,
		writable: true,
	});
}

function removeNavigatorSerial() {
	Object.defineProperty(globalThis, 'navigator', {
		value: {},
		configurable: true,
		writable: true,
	});
}

async function flushMicrotasks(turns = 12): Promise<void> {
	for (let i = 0; i < turns; i++) {
		await Promise.resolve();
	}
}

const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

afterEach(() => {
	if (originalNavigatorDescriptor) {
		Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
	} else {
		Reflect.deleteProperty(globalThis, 'navigator');
	}
});

describe('WebSerialTransport', () => {
	test('reports Web Serial support based on navigator.serial', () => {
		removeNavigatorSerial();
		expect(WebSerialTransport.isSupported()).toBe(false);

		installNavigatorSerial(async () => createFakeSerialPort().port);
		expect(WebSerialTransport.isSupported()).toBe(true);
	});

	test('returns error when Web Serial API is unavailable', async () => {
		removeNavigatorSerial();
		const transport = new WebSerialTransport();
		const events: string[] = [];

		const result = await transport.connect({
			onConnected: () => events.push('connected'),
			onLine: (line) => events.push(`line:${line}`),
			onDisconnected: (reason) => events.push(`disc:${reason ?? ''}`),
		});

		expect(result).toBe('error');
		expect(transport.isConnected).toBe(false);
		expect(events).toEqual([]);
	});

	test('returns cancelled when user dismisses port picker (NotFoundError or AbortError)', async () => {
		for (const errName of ['NotFoundError', 'AbortError']) {
			installNavigatorSerial(async () => {
				const err = new Error('User cancelled');
				err.name = errName;
				throw err;
			});

			const transport = new WebSerialTransport();
			let disconnectedCalled = false;
			const result = await transport.connect({
				onConnected: () => {},
				onLine: () => {},
				onDisconnected: () => {
					disconnectedCalled = true;
				},
			});

			expect(result).toBe('cancelled');
			expect(disconnectedCalled).toBe(false);
			expect(transport.isConnected).toBe(false);
		}
	});

	test('reports error callback when requestPort fails unexpectedly', async () => {
		installNavigatorSerial(async () => {
			throw new Error('USB permission denied');
		});

		const transport = new WebSerialTransport();
		let reason: string | undefined;
		const result = await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: (r) => {
				reason = r;
			},
		});

		expect(result).toBe('error');
		expect(reason).toBe('USB permission denied');
	});

	test('cleans up and reports error when port.open fails', async () => {
		const fake = createFakeSerialPort({ openError: new Error('Port already busy') });
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		let connectedCalled = false;
		let reason: string | undefined;

		const result = await transport.connect({
			onConnected: () => {
				connectedCalled = true;
			},
			onLine: () => {},
			onDisconnected: (r) => {
				reason = r;
			},
		});

		expect(result).toBe('error');
		expect(connectedCalled).toBe(false);
		expect(reason).toBe('Port already busy');
		expect(transport.isConnected).toBe(false);
	});

	test('streams NDJSON and text lines across split chunks, CRLF, and blank lines', async () => {
		const fake = createFakeSerialPort();
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		const lines: string[] = [];
		let connectedCount = 0;

		const callbacks: SerialTransportCallbacks = {
			onConnected: () => {
				connectedCount += 1;
			},
			onLine: (line) => lines.push(line),
			onDisconnected: () => {},
		};

		const result = await transport.connect(callbacks);
		expect(result).toBe('connected');
		expect(connectedCount).toBe(1);
		expect(transport.isConnected).toBe(true);
		expect(fake.openCalls).toEqual([{ baudRate: 115200 }]);

		// Split a JSON line across two chunks, include CRLF and empty whitespace lines
		fake.pushText('{"temp_c":23.4,');
		await flushMicrotasks();
		expect(lines).toEqual([]);

		fake.pushText('"lux":640}\r\n   \r\nhello rp2350\npartial');
		await flushMicrotasks();
		expect(lines).toEqual(['{"temp_c":23.4,"lux":640}', 'hello rp2350']);

		fake.pushText(' line\n');
		await flushMicrotasks();
		expect(lines).toEqual(['{"temp_c":23.4,"lux":640}', 'hello rp2350', 'partial line']);

		await transport.disconnect();
		expect(transport.isConnected).toBe(false);
		expect(fake.closeCalls).toBe(1);
	});

	test('encodes CRLF when writing lines and handles disconnected / write error states', async () => {
		const transport = new WebSerialTransport();
		// Not connected yet
		expect(await transport.writeLine('status')).toBe(false);

		const fake = createFakeSerialPort();
		installNavigatorSerial(async () => fake.port);
		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: () => {},
		});

		expect(await transport.writeLine('status')).toBe(true);
		expect(await transport.writeLine('led on')).toBe(true);
		expect(fake.writtenChunks).toEqual(['status\r\n', 'led on\r\n']);

		await transport.disconnect();
		expect(await transport.writeLine('after')).toBe(false);

		// Failing writer returns false gracefully
		const failingPort = createFakeSerialPort({ writeError: new Error('Write failed') });
		installNavigatorSerial(async () => failingPort.port);
		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: () => {},
		});
		expect(await transport.writeLine('ping')).toBe(false);
		await transport.disconnect();
	});

	test('handles read-only port (writable = null) cleanly', async () => {
		const fake = createFakeSerialPort({ hasWritable: false });
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		const res = await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: () => {},
		});

		expect(res).toBe('connected');
		expect(await transport.writeLine('status')).toBe(false);
		await transport.disconnect();
	});

	test('fires onDisconnected when the readable stream closes (EOF)', async () => {
		const fake = createFakeSerialPort();
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		let disconnectReason: string | undefined;

		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: (r) => {
				disconnectReason = r;
			},
		});

		fake.closeStream();
		await flushMicrotasks(20);

		expect(disconnectReason).toBe('Serial stream closed');
		expect(transport.isConnected).toBe(false);
		expect(fake.closeCalls).toBe(1);
	});

	test('handles a port disconnect event even when there is no readable stream', async () => {
		const fake = createFakeSerialPort({ hasReadable: false });
		installNavigatorSerial(async () => fake.port);
		const transport = new WebSerialTransport();
		const reasons: (string | undefined)[] = [];
		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: (reason) => reasons.push(reason),
		});

		fake.port.dispatchEvent(new Event('disconnect'));
		fake.port.dispatchEvent(new Event('disconnect'));
		await flushMicrotasks();
		expect(transport.isConnected).toBe(false);
		expect(reasons).toEqual(['Device unplugged']);
		expect(fake.closeCalls).toBe(1);
	});

	test('fires onDisconnected with error message when the readable stream errors', async () => {
		const fake = createFakeSerialPort();
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		let disconnectReason: string | undefined;

		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: (r) => {
				disconnectReason = r;
			},
		});

		fake.errorStream(new Error('Device unplugged'));
		await flushMicrotasks(20);

		expect(disconnectReason).toBe('Device unplugged');
		expect(transport.isConnected).toBe(false);
		expect(fake.closeCalls).toBe(1);
	});

	test('swallows port.close errors during disconnect cleanup', async () => {
		const fake = createFakeSerialPort({ closeError: new Error('Already closed') });
		installNavigatorSerial(async () => fake.port);

		const transport = new WebSerialTransport();
		let disconnectReason: string | undefined;

		await transport.connect({
			onConnected: () => {},
			onLine: () => {},
			onDisconnected: (r) => {
				disconnectReason = r;
			},
		});

		await transport.disconnect();
		expect(transport.isConnected).toBe(false);
		// Voluntary disconnect should not trigger unexpected onDisconnected reason
		expect(disconnectReason).toBeUndefined();
	});
});
