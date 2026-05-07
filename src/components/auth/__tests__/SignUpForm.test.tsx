import { test, expect, vi, describe, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { useAuth } from "@/hooks/use-auth";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));

const mockSignUp = vi.fn();

describe("SignUpForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useAuth as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  test("renders email, password, and confirm password fields with submit button", () => {
    render(<SignUpForm />);

    expect(screen.getByLabelText(/^email/i)).toBeDefined();
    expect(screen.getByLabelText(/^password/i)).toBeDefined();
    expect(screen.getByLabelText(/confirm password/i)).toBeDefined();
    expect(screen.getByRole("button", { name: /sign up/i })).toBeDefined();
  });

  test("password inputs have type password", () => {
    render(<SignUpForm />);

    expect(
      (screen.getByLabelText(/^password/i) as HTMLInputElement).type
    ).toBe("password");
    expect(
      (screen.getByLabelText(/confirm password/i) as HTMLInputElement).type
    ).toBe("password");
  });

  test("shows password length hint text", () => {
    render(<SignUpForm />);
    expect(
      screen.getByText(/must be at least 8 characters/i)
    ).toBeDefined();
  });

  test("shows error when passwords do not match", async () => {
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText(/^email/i), "test@example.com");
    await user.type(screen.getByLabelText(/^password/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "different456");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(screen.getByText("Passwords do not match")).toBeDefined();
    expect(mockSignUp).not.toHaveBeenCalled();
  });

  test("submits form with email and password when passwords match", async () => {
    mockSignUp.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText(/^email/i), "new@example.com");
    await user.type(screen.getByLabelText(/^password/i), "securepass");
    await user.type(screen.getByLabelText(/confirm password/i), "securepass");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(mockSignUp).toHaveBeenCalledWith("new@example.com", "securepass");
  });

  test("calls onSuccess callback when sign up succeeds", async () => {
    mockSignUp.mockResolvedValue({ success: true });
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    render(<SignUpForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/^email/i), "new@example.com");
    await user.type(screen.getByLabelText(/^password/i), "securepass");
    await user.type(screen.getByLabelText(/confirm password/i), "securepass");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledOnce();
    });
  });

  test("does not call onSuccess when sign up fails", async () => {
    mockSignUp.mockResolvedValue({
      success: false,
      error: "Email already registered",
    });
    const onSuccess = vi.fn();
    const user = userEvent.setup();
    render(<SignUpForm onSuccess={onSuccess} />);

    await user.type(screen.getByLabelText(/^email/i), "existing@example.com");
    await user.type(screen.getByLabelText(/^password/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(onSuccess).not.toHaveBeenCalled();
    });
  });

  test("displays server error message when sign up fails", async () => {
    mockSignUp.mockResolvedValue({
      success: false,
      error: "Email already registered",
    });
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText(/^email/i), "existing@example.com");
    await user.type(screen.getByLabelText(/^password/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText("Email already registered")).toBeDefined();
    });
  });

  test("shows fallback error when sign up fails without error string", async () => {
    mockSignUp.mockResolvedValue({ success: false });
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText(/^email/i), "test@example.com");
    await user.type(screen.getByLabelText(/^password/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.getByText("Failed to sign up")).toBeDefined();
    });
  });

  test("clears password mismatch error when resubmitted with matching passwords", async () => {
    mockSignUp.mockResolvedValue({ success: true });
    const user = userEvent.setup();
    render(<SignUpForm />);

    await user.type(screen.getByLabelText(/^email/i), "test@example.com");
    await user.type(screen.getByLabelText(/^password/i), "password123");
    await user.type(screen.getByLabelText(/confirm password/i), "different");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    expect(screen.getByText("Passwords do not match")).toBeDefined();

    await user.clear(screen.getByLabelText(/confirm password/i));
    await user.type(screen.getByLabelText(/confirm password/i), "password123");
    await user.click(screen.getByRole("button", { name: /sign up/i }));

    await waitFor(() => {
      expect(screen.queryByText("Passwords do not match")).toBeNull();
    });
  });

  test("disables inputs and button when isLoading is true", () => {
    (useAuth as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: true,
    });
    render(<SignUpForm />);

    expect(
      (screen.getByLabelText(/^email/i) as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (screen.getByLabelText(/^password/i) as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (screen.getByLabelText(/confirm password/i) as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button") as HTMLButtonElement).disabled
    ).toBe(true);
  });

  test("shows 'Creating account...' text on button when loading", () => {
    (useAuth as any).mockReturnValue({
      signUp: mockSignUp,
      isLoading: true,
    });
    render(<SignUpForm />);

    expect(screen.getByRole("button").textContent).toBe("Creating account...");
  });

  test("shows 'Sign Up' text on button when not loading", () => {
    render(<SignUpForm />);

    expect(screen.getByRole("button").textContent).toBe("Sign Up");
  });
});
