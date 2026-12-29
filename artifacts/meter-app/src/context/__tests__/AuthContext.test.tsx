import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useAuth, AuthProvider } from "@/context/AuthContext";

// We mock the whole API client so these tests exercise AuthContext's own
// logic (token storage, ordering, error handling) without needing a real
// backend. `getCurrentUser` in particular is the one whose *timing*
// relative to `login`/token storage matters most — see the dedicated
// regression test below.
const mocks = vi.hoisted(() => ({
  signup: vi.fn(),
  login: vi.fn(),
  refreshToken: vi.fn(),
  logout: vi.fn(),
  getCurrentUser: vi.fn(),
  setAuthTokenGetter: vi.fn(),
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock("@workspace/api-client-react", async () => {
  const actual = await vi.importActual<typeof import("@workspace/api-client-react")>(
    "@workspace/api-client-react",
  );
  return {
    ...actual,
    signup: mocks.signup,
    login: mocks.login,
    refreshToken: mocks.refreshToken,
    logout: mocks.logout,
    getCurrentUser: mocks.getCurrentUser,
    setAuthTokenGetter: mocks.setAuthTokenGetter,
    setUnauthorizedHandler: mocks.setUnauthorizedHandler,
  };
});

const FAKE_USER = {
  id: "u1",
  full_name: "Test User",
  email: "test@example.com",
  phone_number: null,
  role: "consumer" as const,
  created_at: new Date().toISOString(),
};

/** Minimal consumer component to drive the hook from tests. */
function AuthProbe() {
  const { user, isLoggedIn, isLoading, login, logout } = useAuth();
  return (
    <div>
      <div data-testid="loading">{String(isLoading)}</div>
      <div data-testid="logged-in">{String(isLoggedIn)}</div>
      <div data-testid="email">{user?.email ?? "none"}</div>
      <button onClick={() => login("test@example.com", "password123")}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

function renderWithProvider() {
  return render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("AuthContext", () => {
  it("starts logged out with no stored refresh token", async () => {
    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
    expect(screen.getByTestId("logged-in")).toHaveTextContent("false");
  });

  it("REGRESSION: getCurrentUser after login uses the token from THIS login, not a stale one", async () => {
    // This is the exact bug found via browser QA: the access-token getter
    // used to be re-registered via a useEffect keyed on React state, so
    // calling getCurrentUser() immediately after setting a new token could
    // still read the OLD token (a stale closure), firing an avoidable 401
    // that only got papered over by the auto-refresh-on-401 handler.
    //
    // We simulate the bug's exact shape here: getCurrentUser's mock
    // implementation inspects what the registered token-getter returns
    // AT CALL TIME, and fails the test if it's not the token issued by
    // THIS login.
    const user = userEvent.setup();
    mocks.login.mockResolvedValue({ access_token: "token-abc", refresh_token: "refresh-abc" });

    let capturedGetterResultAtCallTime: string | null = null;
    mocks.getCurrentUser.mockImplementation(async () => {
      const getter = mocks.setAuthTokenGetter.mock.calls.at(-1)?.[0];
      capturedGetterResultAtCallTime = getter ? await getter() : null;
      return FAKE_USER;
    });

    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));

    await act(async () => {
      await user.click(screen.getByText("Login"));
    });

    await waitFor(() => expect(screen.getByTestId("logged-in")).toHaveTextContent("true"));

    // The critical assertion: at the moment getCurrentUser() actually ran,
    // the registered getter must already resolve to the NEW token.
    expect(capturedGetterResultAtCallTime).toBe("token-abc");
  });

  it("login populates user and persists the refresh token", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValue({ access_token: "access-1", refresh_token: "refresh-1" });
    mocks.getCurrentUser.mockResolvedValue(FAKE_USER);

    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));

    await act(async () => {
      await user.click(screen.getByText("Login"));
    });

    await waitFor(() => expect(screen.getByTestId("email")).toHaveTextContent("test@example.com"));
    expect(localStorage.getItem("ilyte_refresh_token")).toBe("refresh-1");
  });

  it("logout clears user and stored tokens", async () => {
    const user = userEvent.setup();
    mocks.login.mockResolvedValue({ access_token: "access-1", refresh_token: "refresh-1" });
    mocks.getCurrentUser.mockResolvedValue(FAKE_USER);
    mocks.logout.mockResolvedValue(undefined);

    renderWithProvider();
    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));

    await act(async () => {
      await user.click(screen.getByText("Login"));
    });
    await waitFor(() => expect(screen.getByTestId("logged-in")).toHaveTextContent("true"));

    await act(async () => {
      await user.click(screen.getByText("Logout"));
    });

    expect(screen.getByTestId("logged-in")).toHaveTextContent("false");
    expect(localStorage.getItem("ilyte_refresh_token")).toBeNull();
  });

  it("bootstraps a session from a stored refresh token on mount", async () => {
    localStorage.setItem("ilyte_refresh_token", "stored-refresh");
    mocks.refreshToken.mockResolvedValue({ access_token: "new-access", refresh_token: "new-refresh" });
    mocks.getCurrentUser.mockResolvedValue(FAKE_USER);

    renderWithProvider();

    await waitFor(() => expect(screen.getByTestId("logged-in")).toHaveTextContent("true"));
    expect(mocks.refreshToken).toHaveBeenCalledWith({ refresh_token: "stored-refresh" });
  });

  it("clears session if the stored refresh token is rejected on bootstrap", async () => {
    localStorage.setItem("ilyte_refresh_token", "bad-refresh");
    mocks.refreshToken.mockRejectedValue(new Error("expired"));

    renderWithProvider();

    await waitFor(() => expect(screen.getByTestId("loading")).toHaveTextContent("false"));
    expect(screen.getByTestId("logged-in")).toHaveTextContent("false");
    expect(localStorage.getItem("ilyte_refresh_token")).toBeNull();
  });
});
