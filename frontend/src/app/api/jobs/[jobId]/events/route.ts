import { NextRequest } from "next/server";
import { errorToResponse } from "@/lib/server/errors";
import { getJobStatus } from "@/lib/server/jobManager";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await context.params;
    // Validate job exists before starting stream
    getJobStatus(jobId);

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const resp = getJobStatus(jobId);
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(resp)}\n\n`));
            if (resp.status === "completed" || resp.status === "failed") {
              break;
            }
            await new Promise((r) => setTimeout(r, 500));
          }
        } catch {
          // stream closed or job expired
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    return errorToResponse(err);
  }
}
