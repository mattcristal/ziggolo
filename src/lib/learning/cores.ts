type Task = {
	id: string;
	label: string;
	duration: number;
	needs?: string;
	core?: number;
};

const tasks: Task[] = [
	{ id: 'A', label: 'Calculate sensor average', duration: 4 },
	{ id: 'B', label: 'Prepare dashboard from saved data', duration: 3 },
	{ id: 'C', label: 'Update display with current clock', duration: 2 },
	{ id: 'D', label: 'Check average for alert', duration: 2, needs: 'A' }
];

// One shared slot. The consumer releases it after processing each reading.
const shared: Task[] = [
	{ id: 'A', label: 'Write 18 °C', duration: 2 },
	{ id: 'B', label: 'Compare 18 °C with 20 °C', duration: 3, needs: 'A', core: 1 },
	{ id: 'C', label: 'Write 24 °C', duration: 2, needs: 'B' },
	{ id: 'D', label: 'Compare 24 °C with 20 °C', duration: 3, needs: 'C', core: 1 }
];

export const movable = tasks.slice(1);

// Fixed queue order on each core. Dependencies always refer to earlier tasks.
export function schedule(mode: number, assigned: string[] = []) {
	const free = [0, 0];
	const ends = new Map<string, number>();
	const jobs = (mode === 2 ? shared : tasks).map(task => {
		const core = task.core ?? Number(mode === 1 && assigned.includes(task.id));
		const start = Math.max(free[core], task.needs ? ends.get(task.needs)! : 0);
		const end = start + task.duration;
		free[core] = end;
		ends.set(task.id, end);
		return { ...task, core, start, end };
	});
	const total = Math.max(...free);
	const lanes = free.slice(0, mode === 0 ? 1 : 2).map((_, core) => {
		const queue = jobs.filter(job => job.core === core);
		const busy = queue.reduce((sum, job) => sum + job.duration, 0);
		const slots = Array.from({ length: total }, (_, time) =>
			queue.find(job => job.start <= time && time < job.end));
		return { busy, waiting: total - busy, slots, queue };
	});
	return { jobs, total, lanes };
}

export const baseline = schedule(0);
