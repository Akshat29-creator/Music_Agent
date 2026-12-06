/// <reference lib="webworker" />

export type WorkerInboundMessage =
  | {
      readonly type: "SCHEDULE";
      readonly jobId: string;
      readonly delayMs: number;
    }
  | {
      readonly type: "CANCEL";
    };

export type WorkerOutboundMessage =
  | {
      readonly type: "TICK";
      readonly jobId: string;
      readonly remainingMs: number;
    }
  | {
      readonly type: "GO";
      readonly jobId: string;
    };

let activeTimer: ReturnType<typeof setTimeout> | null = null;
let tickInterval: ReturnType<typeof setInterval> | null = null;
let activeJobId: string | null = null;
let targetAt = 0;

function clearTimers(): void {
  if (activeTimer !== null) {
    clearTimeout(activeTimer);
    activeTimer = null;
  }
  if (tickInterval !== null) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
  activeJobId = null;
}

self.onmessage = (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (msg.type === "CANCEL") {
    clearTimers();
    return;
  }

  if (msg.type === "SCHEDULE") {
    clearTimers();
    activeJobId = msg.jobId;
    const safeDelay = Math.max(0, msg.delayMs);
    targetAt = performance.now() + safeDelay;

    tickInterval = setInterval(() => {
      if (!activeJobId) return;
      const remainingMs = Math.max(0, targetAt - performance.now());
      const tickMsg: WorkerOutboundMessage = {
        type: "TICK",
        jobId: activeJobId,
        remainingMs,
      };
      self.postMessage(tickMsg);
    }, 250);

    activeTimer = setTimeout(() => {
      const finishedId = activeJobId;
      clearTimers();
      if (!finishedId) return;
      const goMsg: WorkerOutboundMessage = {
        type: "GO",
        jobId: finishedId,
      };
      self.postMessage(goMsg);
    }, safeDelay);
  }
};
