import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UploadForm } from "@/components/import/upload-form";

describe("UploadForm", () => {
  it("submits a selected html file", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<UploadForm onSubmit={onSubmit} />);

    const file = new File(["<html></html>"], "bookmarks.html", { type: "text/html" });
    fireEvent.change(screen.getByLabelText("Edge 收藏夹 HTML 文件"), { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: "开始解析" }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(file);
    });
  });
});
