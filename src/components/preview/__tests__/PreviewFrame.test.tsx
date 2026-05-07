import { test, expect, vi, describe, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, cleanup } from "@testing-library/react";
import { PreviewFrame } from "@/components/preview/PreviewFrame";
import { useFileSystem } from "@/lib/contexts/file-system-context";

vi.mock("@/lib/contexts/file-system-context", () => ({
  useFileSystem: vi.fn(),
}));

vi.mock("@/lib/transform/jsx-transformer", () => ({
  createImportMap: vi.fn(() => ({
    importMap: JSON.stringify({ imports: { "/App.jsx": "blob:mock-url" } }),
    styles: "",
    errors: [],
  })),
  createPreviewHTML: vi.fn(
    () => "<html><body><div id='root'></div></body></html>"
  ),
}));

vi.mock("lucide-react", () => ({
  AlertCircle: () => <svg data-testid="alert-icon" />,
}));

global.URL.createObjectURL = vi.fn(() => "blob:mock-url");

const mockGetAllFiles = vi.fn();

describe("PreviewFrame", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (useFileSystem as any).mockReturnValue({
      getAllFiles: mockGetAllFiles,
      refreshTrigger: 0,
    });
  });

  afterEach(() => {
    cleanup();
  });

  describe("first load with no files", () => {
    beforeEach(() => {
      mockGetAllFiles.mockReturnValue(new Map());
    });

    test("shows welcome heading", async () => {
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByText("Welcome to UI Generator")).toBeDefined();
      });
    });

    test("shows instructional message to use the AI assistant", async () => {
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(
          screen.getByText(/start building react components/i)
        ).toBeDefined();
      });
    });

    test("does not show the preview iframe", async () => {
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.queryByTitle("Preview")).toBeNull();
      });
    });
  });

  describe("with files and a valid React entry point", () => {
    test("renders the iframe when /App.jsx is present", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/App.jsx", "export default () => <div>Hello</div>;"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("renders the iframe when /App.tsx is present", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/App.tsx", "export default () => <div>Hello</div>;"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("renders the iframe when /index.jsx is present", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/index.jsx", "export default () => <div>Hello</div>;"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("renders the iframe when /index.tsx is present", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/index.tsx", "export default () => <div>Hello</div>;"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("renders the iframe when /src/App.jsx is present", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/src/App.jsx", "export default () => <div>Hello</div>;"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("falls back to any .jsx file when no standard entry points exist", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([
          ["/components/Widget.jsx", "export default () => <div>Widget</div>;"],
        ])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });

    test("falls back to any .tsx file when no standard entry points exist", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([
          ["/components/Widget.tsx", "export default () => <div>Widget</div>;"],
        ])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });
    });
  });

  describe("with files but no React entry point", () => {
    test("shows 'No Preview Available' heading", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/styles.css", "body { margin: 0; }"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByText("No Preview Available")).toBeDefined();
      });
    });

    test("shows error message about missing React component", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/styles.css", "body { margin: 0; }"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByText(/no react component found/i)).toBeDefined();
      });
    });

    test("shows the alert icon", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/styles.css", "body { margin: 0; }"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTestId("alert-icon")).toBeDefined();
      });
    });

    test("does not render the iframe", async () => {
      mockGetAllFiles.mockReturnValue(
        new Map([["/styles.css", "body { margin: 0; }"]])
      );
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.queryByTitle("Preview")).toBeNull();
      });
    });
  });

  describe("error handling", () => {
    test("shows error UI when getAllFiles throws", async () => {
      mockGetAllFiles.mockImplementation(() => {
        throw new Error("File system error");
      });
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByText("No Preview Available")).toBeDefined();
      });
    });

    test("displays the thrown error message", async () => {
      mockGetAllFiles.mockImplementation(() => {
        throw new Error("Disk read failure");
      });
      render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByText("Disk read failure")).toBeDefined();
      });
    });

    test("logs the error to console when an exception is thrown", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      mockGetAllFiles.mockImplementation(() => {
        throw new Error("Unexpected error");
      });

      render(<PreviewFrame />);

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled();
      });

      consoleSpy.mockRestore();
    });
  });

  describe("re-renders on refreshTrigger change", () => {
    test("re-runs createImportMap when refreshTrigger changes", async () => {
      const { createImportMap } = await import(
        "@/lib/transform/jsx-transformer"
      );
      mockGetAllFiles.mockReturnValue(
        new Map([["/App.jsx", "export default () => <div />;"]])
      );

      const { rerender } = render(<PreviewFrame />);

      await waitFor(() => {
        expect(screen.getByTitle("Preview")).toBeDefined();
      });

      const callCountBefore = (createImportMap as any).mock.calls.length;

      (useFileSystem as any).mockReturnValue({
        getAllFiles: mockGetAllFiles,
        refreshTrigger: 1,
      });
      rerender(<PreviewFrame />);

      await waitFor(() => {
        expect(
          (createImportMap as any).mock.calls.length
        ).toBeGreaterThan(callCountBefore);
      });
    });
  });
});
