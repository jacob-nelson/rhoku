import { apiMessage } from "@/lib/api";
import type { Failure, Run, Success } from "./types";

export function fail(error: unknown): Failure {
  return { ok: false, message: apiMessage(error) };
}

export function createRun(refreshAcademy: () => Promise<void>): Run {
  return async <T,>(fn: () => Promise<T>): Promise<Success<T extends object ? T : object> | Failure> => {
    try {
      const result = await fn();
      await refreshAcademy();
      return { ok: true, ...(typeof result === "object" && result ? result : {}) } as Success<
        T extends object ? T : object
      >;
    } catch (error) {
      return fail(error);
    }
  };
}
