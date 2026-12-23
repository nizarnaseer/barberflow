type Listener = (slug: string, reason: string) => void;

const globalForEvents = globalThis as unknown as {
  __shopListeners?: Set<Listener>;
};

function getListeners(): Set<Listener> {
  if (!globalForEvents.__shopListeners) {
    globalForEvents.__shopListeners = new Set();
  }
  return globalForEvents.__shopListeners;
}

export function subscribeShopEvents(
  slug: string,
  listener: (reason: string) => void
): () => void {
  const listeners = getListeners();
  const wrapped: Listener = (eventSlug, reason) => {
    if (eventSlug === slug) {
      listener(reason);
    }
  };
  listeners.add(wrapped);
  return () => {
    listeners.delete(wrapped);
  };
}

export function broadcastShopUpdate(slug: string, reason = "state_updated"): void {
  const listeners = getListeners();
  for (const listener of listeners) {
    try {
      listener(slug, reason);
    } catch {
      // Ignore closed stream errors
    }
  }
}
