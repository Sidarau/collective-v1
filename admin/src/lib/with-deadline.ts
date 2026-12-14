import "server-only";

/**
 * Bound a streaming handler's wall-clock time below the platform maxDuration.
 * Billing is per second the function stays open, so a handler that never
 * answers (or never finishes its body) must be cut off by us, loudly, instead
 * of silently running into the platform limit.
 */
export async function withDeadline(
  work: Promise<Response>,
  ms: number,
  label: string,
  onTimeout: () => Response
): Promise<Response> {
  const deadline = Date.now() + ms;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  const res = await Promise.race([work, expired]);
  clearTimeout(timer);
  if (!res) {
    console.warn(`[deadline] ${label}: no response after ${ms}ms`);
    return onTimeout();
  }
  if (!res.body) return res;

  const reader = res.body.getReader();
  let closed = false;
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const stop = () => {
        if (closed) return;
        closed = true;
        try {
          controller.close();
        } catch {
          // The consumer already cancelled.
        }
      };
      let chunkTimer: ReturnType<typeof setTimeout> | undefined;
      const chunkExpired = new Promise<null>((resolve) => {
        chunkTimer = setTimeout(() => resolve(null), Math.max(0, deadline - Date.now()));
      });
      const next = await Promise.race([reader.read(), chunkExpired]);
      clearTimeout(chunkTimer);
      if (closed) return;
      if (!next) {
        console.warn(`[deadline] ${label}: body still open after ${ms}ms, closing`);
        void reader.cancel().catch(() => {});
        stop();
        return;
      }
      if (next.done) stop();
      else controller.enqueue(next.value);
    },
    cancel(reason) {
      closed = true;
      return reader.cancel(reason);
    },
  });
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}
