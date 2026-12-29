import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useListMeters, type MeterOut } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

interface MeterContextType {
  meters: MeterOut[];
  isLoading: boolean;
  selectedMeterId: string | null;
  selectedMeter: MeterOut | null;
  selectMeter: (meterId: string) => void;
  refetch: () => void;
}

const MeterContext = createContext<MeterContextType | null>(null);
const SELECTED_METER_KEY = "ilyte_selected_meter_id";

export function MeterProvider({ children }: { children: ReactNode }) {
  const { isLoggedIn } = useAuth();
  const [selectedMeterId, setSelectedMeterId] = useState<string | null>(() =>
    localStorage.getItem(SELECTED_METER_KEY),
  );

  const { data: meters, isLoading, refetch } = useListMeters({
    query: { enabled: isLoggedIn },
  });

  const meterList = meters ?? [];

  // If nothing is selected yet, or the previously-selected meter no
  // longer exists (e.g. different account), default to the first meter.
  useEffect(() => {
    if (meterList.length === 0) return;
    const stillExists = meterList.some((m) => m.id === selectedMeterId);
    if (!selectedMeterId || !stillExists) {
      selectMeter(meterList[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meterList.map((m) => m.id).join(",")]);

  function selectMeter(meterId: string) {
    localStorage.setItem(SELECTED_METER_KEY, meterId);
    setSelectedMeterId(meterId);
  }

  const selectedMeter = meterList.find((m) => m.id === selectedMeterId) ?? null;

  return (
    <MeterContext.Provider
      value={{ meters: meterList, isLoading, selectedMeterId, selectedMeter, selectMeter, refetch }}
    >
      {children}
    </MeterContext.Provider>
  );
}

export function useMeters() {
  const ctx = useContext(MeterContext);
  if (!ctx) throw new Error("useMeters must be used within MeterProvider");
  return ctx;
}
