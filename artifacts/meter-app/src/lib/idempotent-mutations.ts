import { useMutation, type UseMutationOptions, type QueryClient } from "@tanstack/react-query";
import {
  deposit as apiDeposit,
  transferFunds as apiTransferFunds,
  purchaseToken as apiPurchaseToken,
  payMerchant as apiPayMerchant,
  type DepositRequest,
  type TransferRequest,
  type TokenPurchaseRequest,
  type MerchantPaymentRequest,
  type TransactionOut,
  type TokenLoadOut,
} from "@workspace/api-client-react";

/**
 * Idempotency keys for these four endpoints (deposit, transfer,
 * purchase-token, pay-merchant — every request that moves money).
 *
 * The generated orval hooks (useDeposit, useTransferFunds, etc.) fix
 * their `request` options — and therefore any headers — at the point
 * the hook is called during render. That's the wrong place to
 * generate an idempotency key: it needs to be fresh per *submission*,
 * not per render, or a retried request would carry the same key as
 * the original by construction (defeating the point) or a re-render
 * between attempts would silently reuse a stale key.
 *
 * These wrappers call the underlying generated functions directly and
 * generate the key inside the mutation function itself, so a new key
 * is created exactly once per actual network attempt.
 */

function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

type MutationConfig<TVariables, TData> = {
  mutation?: Omit<UseMutationOptions<TData, unknown, TVariables>, "mutationFn">;
  queryClient?: QueryClient;
};

export function useIdempotentDeposit(config?: MutationConfig<DepositRequest, TransactionOut>) {
  return useMutation(
    {
      mutationFn: (data: DepositRequest) =>
        apiDeposit(data, { headers: { "Idempotency-Key": newIdempotencyKey() } }),
      ...config?.mutation,
    },
    config?.queryClient,
  );
}

export function useIdempotentTransferFunds(config?: MutationConfig<TransferRequest, TransactionOut>) {
  return useMutation(
    {
      mutationFn: (data: TransferRequest) =>
        apiTransferFunds(data, { headers: { "Idempotency-Key": newIdempotencyKey() } }),
      ...config?.mutation,
    },
    config?.queryClient,
  );
}

export function useIdempotentPayMerchant(config?: MutationConfig<MerchantPaymentRequest, TransactionOut>) {
  return useMutation(
    {
      mutationFn: (data: MerchantPaymentRequest) =>
        apiPayMerchant(data, { headers: { "Idempotency-Key": newIdempotencyKey() } }),
      ...config?.mutation,
    },
    config?.queryClient,
  );
}

type PurchaseTokenVariables = { meterId: string; data: TokenPurchaseRequest };

export function useIdempotentPurchaseToken(config?: MutationConfig<PurchaseTokenVariables, TokenLoadOut>) {
  return useMutation(
    {
      mutationFn: ({ meterId, data }: PurchaseTokenVariables) =>
        apiPurchaseToken(meterId, data, { headers: { "Idempotency-Key": newIdempotencyKey() } }),
      ...config?.mutation,
    },
    config?.queryClient,
  );
}
