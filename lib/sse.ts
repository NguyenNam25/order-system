import "server-only"
import { ADMIN_ORDERS_CHANGED_EVENT, type AdminOrdersChangedEvent } from "@/interfaces/order"

export const ADMIN_ORDERS_CHANNEL = "admin:orders"

type SSEClient = ReadableStreamDefaultController<Uint8Array>

const encoder = new TextEncoder()

class SSEManager {
    private clients = new Map<string, Set<SSEClient>>();

    subscribe(channel: string, controller: SSEClient) {
        if (!this.clients.has(channel)) {
            this.clients.set(channel, new Set())
        }
        this.clients.get(channel)!.add(controller)
    }

    unsubscribe(channel: string, controller: SSEClient) {
        const connections = this.clients.get(channel);

        if(!connections) return

        connections.delete(controller)

        if(connections.size === 0) {
            this.clients.delete(channel)
        }
    }

    publish(channel: string, event: string, data: unknown) {
        const connections = this.clients.get(channel)

        if(!connections) return

        const message = encoder.encode(
            `event: ${event}\n` + `data: ${JSON.stringify(data)}\n\n`
        )

        for (const controller of connections) {
            try {controller.enqueue(message)}
            catch {
                this.unsubscribe(channel, controller);
            }
        }
    }
}

const globalForSSE = globalThis as typeof globalThis & {
    sseManager?: SSEManager
}

export const sseManager = globalForSSE.sseManager ?? new SSEManager();

globalForSSE.sseManager = sseManager

export function publishAdminOrdersChanged(...statuses: AdminOrdersChangedEvent["statuses"]) {
    const event: AdminOrdersChangedEvent = { statuses };
    sseManager.publish(ADMIN_ORDERS_CHANNEL, ADMIN_ORDERS_CHANGED_EVENT, event);
}
