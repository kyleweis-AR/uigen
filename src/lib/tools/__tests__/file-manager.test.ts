import { test, expect, vi, describe, beforeEach } from "vitest";
import { buildFileManagerTool } from "@/lib/tools/file-manager";
import { VirtualFileSystem } from "@/lib/file-system";

// The `tool` function from `ai` adds typing but passes through the config object
vi.mock("ai", () => ({
  tool: vi.fn((config) => config),
}));

const mockFileSystem = {
  rename: vi.fn(),
  deleteFile: vi.fn(),
} as unknown as VirtualFileSystem;

describe("buildFileManagerTool", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns an object with description and parameters", () => {
    const tool = buildFileManagerTool(mockFileSystem);
    expect(tool.description).toBeDefined();
    expect(tool.parameters).toBeDefined();
  });

  describe("rename command", () => {
    test("calls fileSystem.rename and returns success when rename succeeds", async () => {
      (mockFileSystem.rename as any).mockReturnValue(true);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "rename",
        path: "/old.js",
        new_path: "/new.js",
      });

      expect(mockFileSystem.rename).toHaveBeenCalledWith("/old.js", "/new.js");
      expect(result).toEqual({
        success: true,
        message: "Successfully renamed /old.js to /new.js",
      });
    });

    test("returns failure when rename returns false", async () => {
      (mockFileSystem.rename as any).mockReturnValue(false);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "rename",
        path: "/old.js",
        new_path: "/new.js",
      });

      expect(result).toEqual({
        success: false,
        error: "Failed to rename /old.js to /new.js",
      });
    });

    test("returns error when new_path is not provided", async () => {
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "rename",
        path: "/old.js",
      });

      expect(mockFileSystem.rename).not.toHaveBeenCalled();
      expect(result).toEqual({
        success: false,
        error: "new_path is required for rename command",
      });
    });

    test("handles renaming a directory", async () => {
      (mockFileSystem.rename as any).mockReturnValue(true);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "rename",
        path: "/src/components",
        new_path: "/src/ui",
      });

      expect(mockFileSystem.rename).toHaveBeenCalledWith(
        "/src/components",
        "/src/ui"
      );
      expect(result.success).toBe(true);
    });
  });

  describe("delete command", () => {
    test("calls fileSystem.deleteFile and returns success when deletion succeeds", async () => {
      (mockFileSystem.deleteFile as any).mockReturnValue(true);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "delete",
        path: "/test.js",
      });

      expect(mockFileSystem.deleteFile).toHaveBeenCalledWith("/test.js");
      expect(result).toEqual({
        success: true,
        message: "Successfully deleted /test.js",
      });
    });

    test("returns failure when deleteFile returns false", async () => {
      (mockFileSystem.deleteFile as any).mockReturnValue(false);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "delete",
        path: "/nonexistent.js",
      });

      expect(result).toEqual({
        success: false,
        error: "Failed to delete /nonexistent.js",
      });
    });

    test("handles deleting a directory path", async () => {
      (mockFileSystem.deleteFile as any).mockReturnValue(true);
      const tool = buildFileManagerTool(mockFileSystem);

      const result = await tool.execute({
        command: "delete",
        path: "/src/components",
      });

      expect(mockFileSystem.deleteFile).toHaveBeenCalledWith("/src/components");
      expect(result.success).toBe(true);
    });
  });
});
