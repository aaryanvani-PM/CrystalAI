import type { QueueModel } from '../types/infographic';
export interface QueueSnapshot { tick: number; waiting: number; arrived: number; completed: number; rejected: number; processed: number }
export const emptyQueue = (): QueueSnapshot => ({ tick: 0, waiting: 0, arrived: 0, completed: 0, rejected: 0, processed: 0 });
/** Discrete conservation model. Arrivals join first, workers serve, then buffer overflow is rejected. */
export function stepQueue(previous: QueueSnapshot, model: QueueModel): QueueSnapshot {
  const available = previous.waiting + model.arrivalsPerTick;
  const processed = Math.min(available, model.workers * model.servicePerWorker);
  const remaining = available - processed;
  return { tick: previous.tick + 1, waiting: Math.min(remaining, model.bufferCapacity), arrived: previous.arrived + model.arrivalsPerTick, completed: previous.completed + processed, rejected: previous.rejected + Math.max(0, remaining - model.bufferCapacity), processed };
}
