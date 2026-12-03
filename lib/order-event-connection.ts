import { ADMIN_ORDERS_CHANGED_EVENT } from "@/interfaces/order";

const orderEvents = ["order.updated", "order.deleted", ADMIN_ORDERS_CHANGED_EVENT] as const;
type OrderEventType = "open" | (typeof orderEvents)[number];
type OrderEventListener = (type: OrderEventType, data: string) => void;

export function subscribeOrderEvents(accountKey: string, onEvent: OrderEventListener) {
  const name = `order-system:events:${accountKey}`;
  let lifetime: AbortController | undefined;

  async function connect(signal: AbortSignal) {
    try {
      if (navigator.locks && typeof BroadcastChannel !== "undefined" && typeof EventSource !== "undefined") {
        const channel = new BroadcastChannel(name);
        signal.addEventListener("abort", () => channel.close(), { once: true });
        channel.onmessage = ({ data }) => onEvent(data.type, data.payload);

        // The browser grants this lock to only one subscribing tab at a time.
        await navigator.locks.request(name, { signal }, async () => {
          if (signal.aborted) return;
          let source: EventSource;
          let timer: number | undefined;
          let delay = 1000;
          const forward = (type: OrderEventType, payload: string) => {
            if (signal.aborted) return;
            channel.postMessage({ type, payload });
            onEvent(type, payload);
          };
          function openStream() {
            source = new EventSource(`/api/events?account=${encodeURIComponent(accountKey)}`);
            source.onopen = () => {
              delay = 1000;
              forward("open", "");
            };
            source.onerror = () => {
              if (source.readyState === EventSource.CLOSED) scheduleRetry();
            };
            for (const type of orderEvents) {
              source.addEventListener(type, (event) => forward(type, event.data));
            }
          }

          function scheduleRetry() {
            if (signal.aborted || timer !== undefined) return;
            timer = window.setTimeout(async () => {
              timer = undefined;
              // EventSource hides the HTTP status. Check the session before reopening.
              try {
                const response = await fetch("/api/me", { signal, cache: "no-store" });
                if (response.status === 401 || response.status === 403) return;
                if (!response.ok) return scheduleRetry();
                const { user } = await response.json();
                if (!signal.aborted && user && `${user.id}:${user.role}` === accountKey) {
                  openStream();
                }
              } catch {
                scheduleRetry();
              }
            }, delay);
            delay = Math.min(delay * 2, 30_000);
          }

          openStream();
          await new Promise<void>((resolve) => {
            signal.addEventListener("abort", () => {
              window.clearTimeout(timer);
              source.close();
              resolve();
            }, { once: true });
          });
        });
        return;
      }
    } catch {
      // Browsers can expose the APIs but deny access in the current context.
      if (signal.aborted) return;
    }

    const refreshVisibleTab = () => {
      if (document.visibilityState === "visible") onEvent("open", "");
    };
    const timer = window.setInterval(refreshVisibleTab, 15_000);
    document.addEventListener("visibilitychange", refreshVisibleTab, { signal });
    signal.addEventListener("abort", () => window.clearInterval(timer), { once: true });
  }

  function start() {
    if (lifetime) return;
    lifetime = new AbortController();
    void connect(lifetime.signal);
    // A joining or restored tab may already have missed earlier events.
    onEvent("open", "");
  }

  function stop() {
    lifetime?.abort();
    lifetime = undefined;
  }

  window.addEventListener("pagehide", stop);
  window.addEventListener("pageshow", start);
  start();
  return () => {
    window.removeEventListener("pagehide", stop);
    window.removeEventListener("pageshow", start);
    stop();
  };
}
