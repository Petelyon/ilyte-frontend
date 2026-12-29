import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMeters, MeterProvider } from "@/context/MeterContext";

const mocks = vi.hoisted(() => ({
  useListMeters: vi.fn(),
  useAuth: vi.fn(),
}));

vi.mock("@workspace/api-client-react", async () => {
  const actual = await vi.importActual<typeof import("@workspace/api-client-react")>(
    "@workspace/api-client-react",
  );
  return { ...actual, useListMeters: mocks.useListMeters };
});

// MeterContext only needs `isLoggedIn` from AuthContext — mock the whole
// module rather than wiring a real AuthProvider (that's AuthContext's own
// test's job).
vi.mock("@/context/AuthContext", () => ({ useAuth: mocks.useAuth }));

const METER_A = { id: "meter-a", meter_number: "111", label: "Home", current_units_kwh: 5 };
const METER_B = { id: "meter-b", meter_number: "222", label: "Shop", current_units_kwh: 10 };

function MeterProbe() {
  const { selectedMeterId, meters, selectMeter } = useMeters();
  return (
    <div>
      <div data-testid="selected">{selectedMeterId ?? "none"}</div>
      <div data-testid="count">{meters.length}</div>
      <button onClick={() => selectMeter("meter-b")}>Select B</button>
    </div>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  mocks.useAuth.mockReturnValue({ isLoggedIn: true });
});

describe("MeterContext", () => {
  it("auto-selects the first meter when nothing was previously selected", async () => {
    mocks.useListMeters.mockReturnValue({ data: [METER_A, METER_B], isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);

    await waitFor(() => expect(screen.getByTestId("selected")).toHaveTextContent("meter-a"));
    expect(screen.getByTestId("count")).toHaveTextContent("2");
  });

  it("keeps a previously-selected meter if it still exists", async () => {
    localStorage.setItem("ilyte_selected_meter_id", "meter-b");
    mocks.useListMeters.mockReturnValue({ data: [METER_A, METER_B], isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);

    await waitFor(() => expect(screen.getByTestId("selected")).toHaveTextContent("meter-b"));
  });

  it("falls back to the first meter if the stored selection no longer exists", async () => {
    // e.g. the previously-active meter was on a different account, or was unlinked
    localStorage.setItem("ilyte_selected_meter_id", "meter-that-no-longer-exists");
    mocks.useListMeters.mockReturnValue({ data: [METER_A, METER_B], isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);

    await waitFor(() => expect(screen.getByTestId("selected")).toHaveTextContent("meter-a"));
  });

  it("selectMeter updates both state and localStorage", async () => {
    const user = userEvent.setup();
    mocks.useListMeters.mockReturnValue({ data: [METER_A, METER_B], isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);
    await waitFor(() => expect(screen.getByTestId("selected")).toHaveTextContent("meter-a"));

    await user.click(screen.getByText("Select B"));

    await waitFor(() => expect(screen.getByTestId("selected")).toHaveTextContent("meter-b"));
    expect(localStorage.getItem("ilyte_selected_meter_id")).toBe("meter-b");
  });

  it("shows no selection when the user has no linked meters", async () => {
    mocks.useListMeters.mockReturnValue({ data: [], isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);

    await waitFor(() => expect(screen.getByTestId("count")).toHaveTextContent("0"));
    expect(screen.getByTestId("selected")).toHaveTextContent("none");
  });

  it("does not query meters when the user is logged out", () => {
    mocks.useAuth.mockReturnValue({ isLoggedIn: false });
    mocks.useListMeters.mockReturnValue({ data: undefined, isLoading: false, refetch: vi.fn() });

    render(<MeterProvider><MeterProbe /></MeterProvider>);

    expect(mocks.useListMeters).toHaveBeenCalledWith(
      expect.objectContaining({ query: expect.objectContaining({ enabled: false }) }),
    );
  });
});
