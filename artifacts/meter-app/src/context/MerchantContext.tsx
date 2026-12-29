import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useGetMerchant, type MerchantOut } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

interface MerchantContextType {
  merchant: MerchantOut | null;
  isLoading: boolean;
  setMerchantId: (id: string) => void;
  clearMerchant: () => void;
}

const MerchantContext = createContext<MerchantContextType | null>(null);
const MERCHANT_ID_KEY = "ilyte_merchant_id";

export function MerchantProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [merchantId, setMerchantIdState] = useState<string | null>(() =>
    localStorage.getItem(MERCHANT_ID_KEY),
  );

  // The backend only exposes GET /merchants/{id} — there's no "get my
  // merchant profile" endpoint — so the ID has to be remembered
  // client-side after creation. If it's ever wrong (cleared DB, a
  // different backend), the isError effect below clears it automatically.
  const { data: merchant, isLoading, isError } = useGetMerchant(merchantId ?? "", {
    query: {
      enabled: isLoggedIn && !!merchantId,
      retry: false,
    },
  });

  useEffect(() => {
    if (isError && merchantId) {
      clearMerchant();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError]);

  function setMerchantId(id: string) {
    localStorage.setItem(MERCHANT_ID_KEY, id);
    setMerchantIdState(id);
  }

  function clearMerchant() {
    localStorage.removeItem(MERCHANT_ID_KEY);
    setMerchantIdState(null);
  }

  return (
    <MerchantContext.Provider
      value={{ merchant: merchant ?? null, isLoading: !!merchantId && isLoading, setMerchantId, clearMerchant }}
    >
      {children}
    </MerchantContext.Provider>
  );
}

export function useMerchant() {
  const ctx = useContext(MerchantContext);
  if (!ctx) throw new Error("useMerchant must be used within MerchantProvider");
  return ctx;
}
