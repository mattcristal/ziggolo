// One set of timers per board. Pausing measurements leaves an in-flight flash intact.
export class SimulationClock {
	private bootTime = Date.now();
	private pollTimer?: ReturnType<typeof setInterval>;
	private flashTimer?: ReturnType<typeof setTimeout>;
	private ledTimer?: ReturnType<typeof setTimeout>;

	get uptimeMs() {
		return Math.max(0, Date.now() - this.bootTime);
	}

	resetUptime() {
		this.bootTime = Date.now();
	}

	poll(interval: number, cycle: () => void) {
		this.stopPolling();
		this.pollTimer = setInterval(cycle, interval);
	}

	stopPolling() {
		clearInterval(this.pollTimer);
		this.pollTimer = undefined;
	}

	scheduleFlash(boot: () => void) {
		this.cancelFlash();
		this.flashTimer = setTimeout(() => {
			this.flashTimer = undefined;
			boot();
		}, 260);
	}

	cancelFlash() {
		clearTimeout(this.flashTimer);
		this.flashTimer = undefined;
	}

	scheduleLedOff(delay: number, off: () => void) {
		clearTimeout(this.ledTimer);
		this.ledTimer = setTimeout(() => {
			this.ledTimer = undefined;
			off();
		}, delay);
	}

	cancelPending() {
		this.cancelFlash();
		clearTimeout(this.ledTimer);
		this.ledTimer = undefined;
	}

	stop() {
		this.stopPolling();
		this.cancelPending();
	}
}
