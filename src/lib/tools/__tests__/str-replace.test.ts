import { test, expect, vi, describe, beforeEach } from "vitest";
import { buildStrReplaceTool } from "@/lib/tools/str-replace";
import { VirtualFileSystem } from "@/lib/file-system";

const mockFileSystem = {
  viewFile: vi.fn(),
  createFileWithParents: vi.fn(),
  replaceInFile: vi.fn(),
  insertInFile: vi.fn(),
} as unknown as VirtualFileSystem;

describe("buildStrReplaceTool", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("returns an object with the correct id", () => {
    const tool = buildStrReplaceTool(mockFileSystem);
    expect(tool.id).toBe("str_replace_editor");
  });

  test("returns an object with parameters schema", () => {
    const tool = buildStrReplaceTool(mockFileSystem);
    expect(tool.parameters).toBeDefined();
  });

  describe("view command", () => {
    test("calls fileSystem.viewFile with path and no range", async () => {
      (mockFileSystem.viewFile as any).mockReturnValue("file content");
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({ command: "view", path: "/test.js" });

      expect(mockFileSystem.viewFile).toHaveBeenCalledWith(
        "/test.js",
        undefined
      );
      expect(result).toBe("file content");
    });

    test("calls fileSystem.viewFile with view_range when provided", async () => {
      (mockFileSystem.viewFile as any).mockReturnValue("lines 1-10");
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({
        command: "view",
        path: "/test.js",
        view_range: [1, 10],
      });

      expect(mockFileSystem.viewFile).toHaveBeenCalledWith("/test.js", [1, 10]);
      expect(result).toBe("lines 1-10");
    });
  });

  describe("create command", () => {
    test("calls fileSystem.createFileWithParents with path and content", async () => {
      (mockFileSystem.createFileWithParents as any).mockReturnValue(
        "File created"
      );
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({
        command: "create",
        path: "/src/App.jsx",
        file_text: "export default () => <div>Hello</div>;",
      });

      expect(mockFileSystem.createFileWithParents).toHaveBeenCalledWith(
        "/src/App.jsx",
        "export default () => <div>Hello</div>;"
      );
      expect(result).toBe("File created");
    });

    test("defaults to empty string when file_text is not provided", async () => {
      (mockFileSystem.createFileWithParents as any).mockReturnValue(
        "File created"
      );
      const tool = buildStrReplaceTool(mockFileSystem);

      await tool.execute({ command: "create", path: "/empty.js" });

      expect(mockFileSystem.createFileWithParents).toHaveBeenCalledWith(
        "/empty.js",
        ""
      );
    });
  });

  describe("str_replace command", () => {
    test("calls fileSystem.replaceInFile with old and new strings", async () => {
      (mockFileSystem.replaceInFile as any).mockReturnValue(
        "Replaced successfully"
      );
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({
        command: "str_replace",
        path: "/test.js",
        old_str: "old text",
        new_str: "new text",
      });

      expect(mockFileSystem.replaceInFile).toHaveBeenCalledWith(
        "/test.js",
        "old text",
        "new text"
      );
      expect(result).toBe("Replaced successfully");
    });

    test("defaults old_str and new_str to empty string when not provided", async () => {
      (mockFileSystem.replaceInFile as any).mockReturnValue("result");
      const tool = buildStrReplaceTool(mockFileSystem);

      await tool.execute({ command: "str_replace", path: "/test.js" });

      expect(mockFileSystem.replaceInFile).toHaveBeenCalledWith(
        "/test.js",
        "",
        ""
      );
    });
  });

  describe("insert command", () => {
    test("calls fileSystem.insertInFile with line number and text", async () => {
      (mockFileSystem.insertInFile as any).mockReturnValue(
        "Inserted successfully"
      );
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({
        command: "insert",
        path: "/test.js",
        insert_line: 5,
        new_str: "const x = 1;",
      });

      expect(mockFileSystem.insertInFile).toHaveBeenCalledWith(
        "/test.js",
        5,
        "const x = 1;"
      );
      expect(result).toBe("Inserted successfully");
    });

    test("defaults insert_line to 0 and new_str to empty string", async () => {
      (mockFileSystem.insertInFile as any).mockReturnValue("result");
      const tool = buildStrReplaceTool(mockFileSystem);

      await tool.execute({ command: "insert", path: "/test.js" });

      expect(mockFileSystem.insertInFile).toHaveBeenCalledWith("/test.js", 0, "");
    });
  });

  describe("undo_edit command", () => {
    test("returns an error message explaining it is not supported", async () => {
      const tool = buildStrReplaceTool(mockFileSystem);

      const result = await tool.execute({
        command: "undo_edit",
        path: "/test.js",
      });

      expect(result).toContain("not supported");
      expect(result).toContain("str_replace");
    });

    test("does not call any fileSystem method", async () => {
      const tool = buildStrReplaceTool(mockFileSystem);

      await tool.execute({ command: "undo_edit", path: "/test.js" });

      expect(mockFileSystem.viewFile).not.toHaveBeenCalled();
      expect(mockFileSystem.createFileWithParents).not.toHaveBeenCalled();
      expect(mockFileSystem.replaceInFile).not.toHaveBeenCalled();
      expect(mockFileSystem.insertInFile).not.toHaveBeenCalled();
    });
  });
});
