import type { Context, Task } from "gpui-kit";

type Job = { at: number; run: (cx: Context) => void };

// One host timer, including overlapping encounters, attacks and reward sequences.
export class Timeline {
  private jobs = new Map<unknown, Job>();
  private wake?: Task;
  private due = Infinity;
  private flushing = false;
  constructor(private now = () => Date.now()) {}
  after(cx: Context, key: unknown, ms: number, run: Job["run"]) {
    if (this.jobs.has(key)) return;
    this.jobs.set(key, { at: this.now() + ms, run });
    this.arm(cx);
  }
  cancel(cx: Context, key: unknown) {
    if (this.jobs.delete(key)) this.arm(cx);
  }
  private arm(cx: Context) {
    if (this.flushing) return;
    let due = Infinity;
    for (const job of this.jobs.values()) due = Math.min(due, job.at);
    if (due === this.due) return;
    this.wake?.cancel();
    this.due = due;
    if (!Number.isFinite(due)) {
      this.wake = undefined;
      return;
    }
    this.wake = cx.timer.after(Math.max(0, due - this.now()), (next) => {
      this.wake = undefined;
      this.due = Infinity;
      this.flushing = true;
      try {
        const cutoff = this.now() + 5;
        for (const [key, job] of [...this.jobs]) {
          if (job.at > cutoff || this.jobs.get(key) !== job) continue;
          this.jobs.delete(key);
          job.run(next);
        }
      } finally {
        this.flushing = false;
        this.arm(next);
      }
    });
  }
}
