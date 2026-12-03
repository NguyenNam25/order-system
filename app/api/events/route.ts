import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ADMIN_ORDERS_CHANNEL, sseManager } from "@/lib/sse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { user: authUser, response } = await requireUser();

  if (response) return response;

  const expectedAccount = new URL(request.url).searchParams.get("account");
  if (expectedAccount !== null && expectedAccount !== `${authUser.id}:${authUser.role}`) {
    return new Response(null, { status: 204 });
  }

  const channels = [String(authUser.id)];
  if (authUser.role === "ADMIN") channels.push(ADMIN_ORDERS_CHANNEL);

  const encoder = new TextEncoder();

  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let pending = Promise.resolve();

      // Keep delivery ordered and verify current access immediately before writing.
      function send(message: Uint8Array) {
        pending = pending.then(async () => {
          if (closed) return;
          const account = await prisma.user.findUnique({
            where: { id: authUser?.id },
            select: { role: true, isActive: true },
          });
          if (closed) return;
          if (!account?.isActive || account.role !== authUser?.role) {
            abort();
            return;
          }
          controller.enqueue(message);
        }).catch(abort);
      }

      for (const channel of channels) {
        sseManager.subscribe(channel, send);
      }

      controller.enqueue(encoder.encode(`event: connected\ndata: {}\n\n`));

      const heartbeat = setInterval(() => {
        send(encoder.encode(": heartbeat\n\n"));
      }, 15000);

      cleanup = () => {
        if (closed) return;
        closed = true;

        clearInterval(heartbeat);

        for (const channel of channels) {
          sseManager.unsubscribe(channel, send);
        }

        request.signal.removeEventListener("abort", abort);
      };

      function abort() {
        cleanup();

        try {
          controller.close();
        } catch {
          // Stream already closed
        }
      }

      request.signal.addEventListener("abort", abort, { once: true });

      if (request.signal.aborted) abort();
    },

    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
