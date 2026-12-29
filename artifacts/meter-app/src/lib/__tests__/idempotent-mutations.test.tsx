import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useIdempotentDeposit, useIdempotentPurchaseToken } from "@/lib/idempotent-mutations";

const mocks = vi.hoisted(() => ({
  deposit: vi.fn(),
  purchaseToken: vi.fn(),
}));

vi.mock("@workspace/api-client-react", async () => {
  const actual = await vi.importActual<typeof import("@workspace/api-client-react")>(
    "@workspace/api-client-react",
  );
  return { ...actual, deposit: mocks.deposit, purchaseToken: mocks.purchaseToken };
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("idempotent-mutations", () => {
  it("sends a fresh Idempotency-Key header on every separate mutate() call", async () => {
    mocks.deposit.mockResolvedValue({ id: "txn-1", balance_after: 100 });

    const { result } = renderHook(() => useIdempotentDeposit(), { wrapper });

    await act(async () => result.current.mutate({ amount: 100 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(async () => result.current.mutate({ amount: 100 }));
    await waitFor(() => expect(mocks.deposit).toHaveBeenCalledTimes(2));

    const key1 = mocks.deposit.mock.calls[0][1].headers["Idempotency-Key"];
    const key2 = mocks.deposit.mock.calls[1][1].headers["Idempotency-Key"];

    expect(key1).toBeTruthy();
    expect(key2).toBeTruthy();
    expect(key1).not.toBe(key2);
  });

  it("always sends a well-formed UUID as the key", async () => {
    mocks.deposit.mockResolvedValue({ id: "txn-1", balance_after: 100 });
    const { result } = renderHook(() => useIdempotentDeposit(), { wrapper });

    await act(async () => result.current.mutate({ amount: 50 }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const key = mocks.deposit.mock.calls[0][1].headers["Idempotency-Key"];
    expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it("useIdempotentPurchaseToken forwards meterId and data correctly alongside the key", async () => {
    mocks.purchaseToken.mockResolvedValue({ id: "tok-1", units_kwh: 5, token_code: "1".repeat(20) });
    const { result } = renderHook(() => useIdempotentPurchaseToken(), { wrapper });

    await act(async () => result.current.mutate({ meterId: "meter-123", data: { amount_naira: 500 } }));
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.purchaseToken).toHaveBeenCalledWith(
      "meter-123",
      { amount_naira: 500 },
      expect.objectContaining({ headers: expect.objectContaining({ "Idempotency-Key": expect.any(String) }) }),
    );
  });

  it("passes through onSuccess/onError callbacks from the caller", async () => {
    mocks.deposit.mockResolvedValue({ id: "txn-1", balance_after: 100 });
    const onSuccess = vi.fn();

    const { result } = renderHook(() => useIdempotentDeposit({ mutation: { onSuccess } }), { wrapper });
    await act(async () => result.current.mutate({ amount: 100 }));

    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    const [data, variables] = onSuccess.mock.calls[0];
    expect(data).toEqual({ id: "txn-1", balance_after: 100 });
    expect(variables).toEqual({ amount: 100 });
  });
});
