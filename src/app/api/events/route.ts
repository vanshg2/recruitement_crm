import { crmEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (data: any) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          // stream might be closed
        }
      };

      const onUpdate = (event: any) => {
        send(event);
      };

      crmEvents.on("update", onUpdate);

      // Initial connection ack
      send({ type: "CONNECTED", timestamp: Date.now() });

      // Heartbeat ping every 10 seconds to keep connection open
      const interval = setInterval(() => {
        send({ type: "HEARTBEAT", timestamp: Date.now() });
      }, 10000);

      req.signal.addEventListener("abort", () => {
        crmEvents.off("update", onUpdate);
        clearInterval(interval);
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
