import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from "axios";

/**
 * Base URL resolution (works in Vite/React web + other environments).
 * Set one of these env vars in your build/runtime:
 * - VITE_API_BASE_URL (recommended for Vite/React web)
 * - EXPO_PUBLIC_API_BASE_URL (if you later reuse this in Expo)
 */
const BASE_URL =
  // Vite / modern bundlers
  ((typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_BASE_URL) as string) ||
  // Expo / Node-like envs
  ((typeof process !== "undefined" && (process as any).env?.EXPO_PUBLIC_API_BASE_URL) as string) ||
  // Fallback for local dev
  "https://nonrealizable-christine-deprived.ngrok-free.dev";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Live tick shape returned by backend:
 * { status: "success", data: { time, bid, ask, last? } }
 */
export type LiveTick = {
  time: number;
  bid: number;
  ask: number;
  last?: number;
};

type LiveTickResponse =
  | { status: "success"; data: LiveTick }
  | { status: "error"; message?: string; data?: any };

export async function fetchLivePrice(symbol: string): Promise<LiveTick> {
  if (!symbol) throw new Error("symbol is required");

  const res = await apiClient.get<LiveTickResponse>("/api/mt5_bridge/market/live/", {
    params: { symbol },
  });

  const payload = res.data as LiveTickResponse;

  if (!payload || (payload as any).status !== "success") {
    throw new Error((payload as any)?.message || "Failed to fetch live tick");
  }

  return (payload as any).data as LiveTick;
}

const DEFAULT_SYMBOLS = ["XAUUSD", "EURUSD", "BTCUSD", "GBPUSD", "USDJPY"] as const;

export async function fetchManyLivePrices(symbols: string[] = [...DEFAULT_SYMBOLS]) {
  const entries = await Promise.all(
    symbols.map(async (s) => {
      const tick = await fetchLivePrice(s);
      return [s, tick] as const;
    })
  );

  return Object.fromEntries(entries) as Record<string, LiveTick>;
}

/**
 * Auth header injection (keeps your existing tokenStorage behavior).
 */
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * IMPORTANT:
 * Your previous file returned MOCK responses on network/DNS errors (ERR_NAME_NOT_RESOLVED)
 * which made the UI show fake prices.
 *
 * We now fail loudly by default so you can see real connectivity problems.
 *
 * If you still want mocks for offline demo, set:
 *   VITE_ENABLE_MOCKS=true
 * and add your mock handler back.
 */
const ENABLE_MOCKS =
  ((typeof import.meta !== "undefined" && String((import.meta as any).env?.VITE_ENABLE_MOCKS || "") === "true") as boolean) ||
  ((typeof process !== "undefined" && String((process as any).env?.EXPO_PUBLIC_ENABLE_MOCKS || "") === "true") as boolean) ||
  false;

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (!ENABLE_MOCKS) return Promise.reject(error);

    // Optional: keep minimal mock behavior ONLY when explicitly enabled.
    const originalRequest = error.config as InternalAxiosRequestConfig;
    if (error.code === "ERR_NETWORK" || error.response?.status === 404) {
      return Promise.resolve({
        data: { status: "error", message: "Mock mode enabled but no mock handler implemented." },
        status: 200,
        statusText: "OK",
        headers: {},
        config: originalRequest,
      } as AxiosResponse);
    }

    return Promise.reject(error);
  }
);

// Provide default export for convenience (some screens import default apiClient)
export default apiClient;
