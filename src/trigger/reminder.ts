import { task } from "@trigger.dev/sdk/v3";
import { executeTaskReminder } from "../server/scheduler.ts";

export interface ReminderPayload {
  taskId: string;
  userId: string;
  title: string;
  description: string;
}

/**
 * Trigger.dev v4 Task Definition
 * This represents the background job executed exactly at the dynamic reminder date and time.
 * Fully idempotent, handles retries, and updates database records on execution.
 */
export const reminderTask = task({
  id: "task_reminder",
  retry: {
    maxAttempts: 4,
    minTimeoutInMs: 1000,
    maxTimeoutInMs: 10000,
    factor: 2,
  },
  run: async (payload: ReminderPayload, { ctx }) => {
    console.log(`[Trigger.dev Task] Executing background task reminder. Run ID: ${ctx.run.id}`);
    console.log(`[Trigger.dev Task] Target Task ID: ${payload.taskId}, Title: "${payload.title}"`);

    // Coordinate the Web Push notification, recurrence calculation, and state updates
    await executeTaskReminder(payload.taskId);

    console.log(`[Trigger.dev Task] Successfully executed reminder for ID: ${payload.taskId}`);
    return {
      success: true,
      taskId: payload.taskId,
      runId: ctx.run.id,
      timestamp: new Date().toISOString(),
    };
  },
});
