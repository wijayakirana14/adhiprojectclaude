// PRD §11 "Fallback": try primary; only transient provider errors move to the fallback.
import type { Provider } from "./client";
import { classifyProviderError } from "./errors";

export interface Providers {
  primary: Provider;
  fallback: Provider | null;
}

export async function withFallback<T>(
  providers: Providers,
  call: (provider: Provider) => Promise<T>,
  signal?: AbortSignal,
): Promise<{ value: T; provider: Provider }> {
  try {
    return { value: await call(providers.primary), provider: providers.primary };
  } catch (e) {
    // Shutdown or a superseded run: not the provider's fault, so don't classify it.
    signal?.throwIfAborted();
    const error = classifyProviderError(e);
    if (!error.fallbackEligible || !providers.fallback) throw error;
  }
  try {
    return { value: await call(providers.fallback), provider: providers.fallback };
  } catch (e) {
    signal?.throwIfAborted();
    throw classifyProviderError(e);
  }
}
