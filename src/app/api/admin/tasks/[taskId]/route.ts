export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { HttpError, json, notFound, route } from "../../../_lib/http";
import { requireAdmin } from "../../../_lib/session";
import { ADMIN_TASK_TTL_SEC, getQueue, QUEUE_NAMES, withTimeout } from "@/shared/queue";

export const GET = route<{ taskId: string }>(async (req, { taskId }) => {
  await requireAdmin(req);
  if (!taskId.startsWith("task_")) throw notFound("Task not found.");

  let task, state;
  try {
    task = await withTimeout(getQueue(QUEUE_NAMES.adminTasks).getJob(taskId));
    state = task && (await withTimeout(task.getState()));
  } catch {
    throw new HttpError(503, "QUEUE_UNAVAILABLE", "The task queue is unavailable.");
  }
  if (!task || (task.finishedOn && Date.now() - task.finishedOn > ADMIN_TASK_TTL_SEC * 1000)) throw notFound("Task not found.");

  if (state === "completed") return json({ state: "done", result: task.returnvalue });
  if (state === "failed") return json({ state: "error", error: task.failedReason });
  return json({ state: "pending" });
});
