import type {
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from "@/workers/transition-scheduler.worker";

export interface SchedulerBridge {
  schedule(jobId: string, delayMs: number): void;
  cancel(): void;
  onGo(listener: (jobId: string) => void): () => void;
  onTick(listener: (jobId: string, remainingMs: number) => void): () => void;
  destroy(): void;
}

export function computeBarAlignedDelayMs(
  baseDelayMs: number,
  bpm: number
): number {
  if (!Number.isFinite(bpm) || bpm <= 0) return Math.max(0, baseDelayMs);
  const barMs = (60_000 / bpm) * 4;
  if (baseDelayMs <= 0) return 0;
  const bars = Math.ceil(baseDelayMs / barMs);
  return Math.round(bars * barMs);
}

export class WebWorkerScheduler implements SchedulerBridge {
  private readonly worker: Worker | null = null;
  private readonly goListeners = new Set<(jobId: string) => void>();
  private readonly tickListeners = new Set<
    (jobId: string, remainingMs: number) => void
  >();
  private fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (typeof window !== "undefined" && typeof Worker !== "undefined") {
      try {
        this.worker = new Worker(
          new URL("../../workers/transition-scheduler.worker.ts", import.meta.url),
          { type: "module" }
        );
        this.worker.onmessage = (e: MessageEvent<WorkerOutboundMessage>) => {
          const msg = e.data;
          if (msg.type === "GO") {
            for (const fn of this.goListeners) fn(msg.jobId);
          } else if (msg.type === "TICK") {
            for (const fn of this.tickListeners) fn(msg.jobId, msg.remainingMs);
          }
        };
      } catch {
        this.worker = null;
      }
    }
  }

  schedule(jobId: string, delayMs: number): void {
    this.cancel();
    const safeDelay = Math.max(0, delayMs);
    if (this.worker) {
      const msg: WorkerInboundMessage = {
        type: "SCHEDULE",
        jobId,
        delayMs: safeDelay,
      };
      this.worker.postMessage(msg);
      return;
    }

    this.fallbackTimer = setTimeout(() => {
      for (const fn of this.goListeners) fn(jobId);
    }, safeDelay);
  }

  cancel(): void {
    if (this.worker) {
      const msg: WorkerInboundMessage = { type: "CANCEL" };
      this.worker.postMessage(msg);
    }
    if (this.fallbackTimer !== null) {
      clearTimeout(this.fallbackTimer);
      this.fallbackTimer = null;
    }
  }

  onGo(listener: (jobId: string) => void): () => void {
    this.goListeners.add(listener);
    return () => this.goListeners.delete(listener);
  }

  onTick(listener: (jobId: string, remainingMs: number) => void): () => void {
    this.tickListeners.add(listener);
    return () => this.tickListeners.delete(listener);
  }

  destroy(): void {
    this.cancel();
    this.worker?.terminate();
    this.goListeners.clear();
    this.tickListeners.clear();
  }
}
