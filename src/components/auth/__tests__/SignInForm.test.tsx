import { test, expect, vi, describe, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignInForm } from "@/components/auth/SignInForm";
import { useAuth } from "@/hooks/use-auth";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));

const mockSignIn = vi.fn();

describe("SignInForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      signIn: mockSignIn,
      isLoading: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  test("renders email and password fields with submit button", () => {
    render(<SignInForm />);

    expect(screen.getByLabelText(/email/i)).toBeDefined();
    expect(screen.getByLabelText(/password/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeDefined();
  });

  test("email input has type email and password input has type password", () => {
    render(<SignInForm />);

    expect(
      (screen.getByLabelText(/email/i) as HTMLInputElement).type
    ).toBe("email");
    expect(
      (screen.getByLabelText(/password/i) as HTMLInputElement).type
    ).toBe("password");
  });

  test("submits form with entered email and password", async () => {
    mockSignIn.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(mockSignIn).toHaveBeenCalledWith("test@example.com", "password123");
  });

  test("calls onSuccess callback when sign in succeeds", async () => {
    mockSignIn.mockResolvedValue({ success: true });
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    render(<SignInForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });
  });

  test("does not call onSuccess when sign in fails", async () => {
    mockSignIn.mockResolvedValue({
      success: false,
      error: "Invalid credentials",
    });
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    render(<SignInForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(onSuccess).not.toHaveBeenCalled();
    });
  });

  test("displays error message when sign in fails", async () => {
    mockSignIn.mockResolvedValue({
      success: false,
      error: "Invalid credentials",
    });
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/email/i), "bad@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeDefined();
    });
  });

  test("shows fallback error message when sign in fails without error string", async () => {
    mockSignIn.mockResolvedValue({ success: false });
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText("Failed to sign in")).toBeDefined();
    });
  });

  test("clears previous error when form is resubmitted", async () => {
    mockSignIn
      .mockResolvedValueOnce({ success: false, error: "Invalid credentials" })
      .mockResolvedValueOnce({ success: true });
    const user = userEvent.setup();
    render(<SignInForm />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "pass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.getByText("Invalid credentials")).toBeDefined()
    );

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.queryByText("Invalid credentials")).toBeNull()
    );
  });

  test("disables inputs and button when isLoading is true", () => {
    (useAuth as any).mockReturnValue({
      signIn: mockSignIn,
      isLoading: true,
    });
    render(<SignInForm />);

    expect(
      (screen.getByLabelText(/email/i) as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (screen.getByLabelText(/password/i) as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button") as HTMLButtonElement).disabled
    ).toBe(true);
  });

  test("shows 'Signing in...' text on button when loading", () => {
    (useAuth as any).mockReturnValue({
      signIn: mockSignIn,
      isLoading: true,
    });
    render(<SignInForm />);

    expect(screen.getByRole("button").textContent).toBe("Signing in...");
  });

  test("shows 'Sign In' text on button when not loading", () => {
    render(<SignInForm />);

    expect(screen.getByRole("button").textContent).toBe("Sign In");
  });

  test("does not throw when onSuccess prop is not provided", async () => {
    mockSignIn.mockResolvedValue({ success: true });
    const user = userEvent.setup();

    render(<SignInForm />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");

    await expect(
      user.click(screen.getByRole("button", { name: /sign in/i }))
    ).resolves.not.toThrow();
  });
});
