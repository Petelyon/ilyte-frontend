import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { SignUp } from "@/pages/SignUp";

const mocks = vi.hoisted(() => ({ signup: vi.fn() }));

vi.mock("@/context/AuthContext", () => ({ useAuth: () => ({ signup: mocks.signup }) }));

function renderSignUp() {
  const { hook } = memoryLocation({ path: "/signup" });
  return render(
    <Router hook={hook}>
      <SignUp />
    </Router>,
  );
}

async function fillForm(user: ReturnType<typeof userEvent.setup>, overrides: Partial<{
  fullName: string; email: string; phone: string; password: string; confirmPassword: string;
}> = {}) {
  const {
    fullName = "Ada Lovelace",
    email = "ada@example.com",
    phone = "",
    password = "password123",
    confirmPassword = "password123",
  } = overrides;

  await user.type(screen.getByLabelText(/full name/i), fullName);
  await user.type(screen.getByLabelText(/^email$/i), email);
  if (phone) await user.type(screen.getByLabelText(/phone number/i), phone);
  await user.type(screen.getByLabelText(/^password$/i), password);
  await user.type(screen.getByLabelText(/confirm password/i), confirmPassword);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("SignUp validation", () => {
  it("rejects a password shorter than 8 characters without calling the API", async () => {
    const user = userEvent.setup();
    renderSignUp();
    await fillForm(user, { password: "short", confirmPassword: "short" });
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(mocks.signup).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords without calling the API", async () => {
    const user = userEvent.setup();
    renderSignUp();
    await fillForm(user, { password: "password123", confirmPassword: "differentpw123" });
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(mocks.signup).not.toHaveBeenCalled();
  });

  it("rejects an invalid phone number without calling the API", async () => {
    const user = userEvent.setup();
    renderSignUp();
    await fillForm(user, { phone: "not-a-real-phone" });
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText(/valid nigerian phone number/i)).toBeInTheDocument();
    expect(mocks.signup).not.toHaveBeenCalled();
  });

  it("accepts a valid Nigerian phone number and submits", async () => {
    const user = userEvent.setup();
    mocks.signup.mockResolvedValue({ success: true });
    renderSignUp();
    await fillForm(user, { phone: "08012345678" });
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(mocks.signup).toHaveBeenCalledWith(
      expect.objectContaining({ phoneNumber: "08012345678" }),
    );
  });

  it("submits with valid data and no phone number", async () => {
    const user = userEvent.setup();
    mocks.signup.mockResolvedValue({ success: true });
    renderSignUp();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(mocks.signup).toHaveBeenCalledWith({
      fullName: "Ada Lovelace",
      email: "ada@example.com",
      phoneNumber: undefined,
      password: "password123",
    });
  });

  it("shows the server-provided error message on signup failure", async () => {
    const user = userEvent.setup();
    mocks.signup.mockResolvedValue({ success: false, error: "Email already registered" });
    renderSignUp();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: /create account/i }));

    expect(await screen.findByText("Email already registered")).toBeInTheDocument();
  });
});
