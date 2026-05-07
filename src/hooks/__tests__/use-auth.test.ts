import { test, expect, vi, describe, beforeEach, afterEach } from "vitest";
import { renderHook, act, cleanup } from "@testing-library/react";
import { useAuth } from "@/hooks/use-auth";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/actions", () => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock("@/lib/anon-work-tracker", () => ({
  getAnonWorkData: vi.fn(),
  clearAnonWork: vi.fn(),
}));

vi.mock("@/actions/get-projects", () => ({
  getProjects: vi.fn(),
}));

vi.mock("@/actions/create-project", () => ({
  createProject: vi.fn(),
}));

import { signIn as signInAction, signUp as signUpAction } from "@/actions";
import { getAnonWorkData, clearAnonWork } from "@/lib/anon-work-tracker";
import { getProjects } from "@/actions/get-projects";
import { createProject } from "@/actions/create-project";

describe("useAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getAnonWorkData as any).mockReturnValue(null);
    (getProjects as any).mockResolvedValue([]);
    (createProject as any).mockResolvedValue({ id: "new-project-id" });
  });

  afterEach(() => {
    cleanup();
  });

  test("returns isLoading as false initially", () => {
    const { result } = renderHook(() => useAuth());
    expect(result.current.isLoading).toBe(false);
  });

  test("returns signIn and signUp functions", () => {
    const { result } = renderHook(() => useAuth());
    expect(typeof result.current.signIn).toBe("function");
    expect(typeof result.current.signUp).toBe("function");
  });

  describe("signIn", () => {
    test("calls signIn action with provided email and password", async () => {
      (signInAction as any).mockResolvedValue({ success: false, error: "bad" });
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn("user@example.com", "pass");
      });

      expect(signInAction).toHaveBeenCalledWith("user@example.com", "pass");
    });

    test("returns the result from the signIn action", async () => {
      const mockResult = { success: false, error: "Invalid credentials" };
      (signInAction as any).mockResolvedValue(mockResult);
      const { result } = renderHook(() => useAuth());

      let returnValue: any;
      await act(async () => {
        returnValue = await result.current.signIn("user@example.com", "bad");
      });

      expect(returnValue).toEqual(mockResult);
    });

    test("sets isLoading to false after completion", async () => {
      (signInAction as any).mockResolvedValue({ success: false });
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signIn("user@example.com", "pass");
      });

      expect(result.current.isLoading).toBe(false);
    });

    test("sets isLoading to false even when action throws", async () => {
      (signInAction as any).mockRejectedValue(new Error("Network error"));
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        try {
          await result.current.signIn("user@example.com", "pass");
        } catch {}
      });

      expect(result.current.isLoading).toBe(false);
    });

    describe("post sign-in navigation with anonymous work", () => {
      test("creates a project from anon work and navigates to it", async () => {
        const anonWork = {
          messages: [{ role: "user", content: "hello" }],
          fileSystemData: { "/App.jsx": {} },
        };
        (getAnonWorkData as any).mockReturnValue(anonWork);
        (signInAction as any).mockResolvedValue({ success: true });
        (createProject as any).mockResolvedValue({ id: "anon-project-id" });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@example.com", "pass");
        });

        expect(createProject).toHaveBeenCalledWith(
          expect.objectContaining({
            messages: anonWork.messages,
            data: anonWork.fileSystemData,
          })
        );
        expect(clearAnonWork).toHaveBeenCalled();
        expect(mockPush).toHaveBeenCalledWith("/anon-project-id");
      });

      test("does not navigate to existing projects when anon work exists", async () => {
        const anonWork = {
          messages: [{ role: "user", content: "hello" }],
          fileSystemData: {},
        };
        (getAnonWorkData as any).mockReturnValue(anonWork);
        (signInAction as any).mockResolvedValue({ success: true });
        (createProject as any).mockResolvedValue({ id: "anon-project-id" });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@example.com", "pass");
        });

        expect(getProjects).not.toHaveBeenCalled();
      });
    });

    describe("post sign-in navigation without anonymous work", () => {
      test("navigates to the most recent existing project", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getProjects as any).mockResolvedValue([
          { id: "project-1" },
          { id: "project-2" },
        ]);

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@example.com", "pass");
        });

        expect(mockPush).toHaveBeenCalledWith("/project-1");
        expect(createProject).not.toHaveBeenCalled();
      });

      test("creates a new project and navigates to it when no projects exist", async () => {
        (signInAction as any).mockResolvedValue({ success: true });
        (getProjects as any).mockResolvedValue([]);
        (createProject as any).mockResolvedValue({ id: "brand-new-id" });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@example.com", "pass");
        });

        expect(createProject).toHaveBeenCalledWith(
          expect.objectContaining({ messages: [], data: {} })
        );
        expect(mockPush).toHaveBeenCalledWith("/brand-new-id");
      });

      test("does not navigate when sign in fails", async () => {
        (signInAction as any).mockResolvedValue({
          success: false,
          error: "bad",
        });

        const { result } = renderHook(() => useAuth());

        await act(async () => {
          await result.current.signIn("user@example.com", "pass");
        });

        expect(mockPush).not.toHaveBeenCalled();
        expect(getProjects).not.toHaveBeenCalled();
        expect(createProject).not.toHaveBeenCalled();
      });
    });
  });

  describe("signUp", () => {
    test("calls signUp action with provided email and password", async () => {
      (signUpAction as any).mockResolvedValue({ success: false, error: "bad" });
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp("new@example.com", "securepass");
      });

      expect(signUpAction).toHaveBeenCalledWith("new@example.com", "securepass");
    });

    test("returns the result from the signUp action", async () => {
      const mockResult = { success: false, error: "Email already registered" };
      (signUpAction as any).mockResolvedValue(mockResult);
      const { result } = renderHook(() => useAuth());

      let returnValue: any;
      await act(async () => {
        returnValue = await result.current.signUp("new@example.com", "pass");
      });

      expect(returnValue).toEqual(mockResult);
    });

    test("navigates after successful sign up (same logic as sign in)", async () => {
      (signUpAction as any).mockResolvedValue({ success: true });
      (getProjects as any).mockResolvedValue([{ id: "existing-project" }]);

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp("new@example.com", "pass");
      });

      expect(mockPush).toHaveBeenCalledWith("/existing-project");
    });

    test("sets isLoading to false after sign up completes", async () => {
      (signUpAction as any).mockResolvedValue({ success: false });
      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp("new@example.com", "pass");
      });

      expect(result.current.isLoading).toBe(false);
    });

    test("does not navigate when sign up fails", async () => {
      (signUpAction as any).mockResolvedValue({
        success: false,
        error: "exists",
      });

      const { result } = renderHook(() => useAuth());

      await act(async () => {
        await result.current.signUp("new@example.com", "pass");
      });

      expect(mockPush).not.toHaveBeenCalled();
    });
  });
});
