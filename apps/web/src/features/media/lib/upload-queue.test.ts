import { describe, expect, it } from "vitest";
import { isBusy, itemsToStart, takeFinished, type QueueItem } from "./upload-queue";
import { checkImageFile, fitToSlots } from "./upload-rules";

const item = (key: string, status: QueueItem<string>["status"]): QueueItem<string> => ({
  key,
  status,
  ...(status === "done" ? { result: `media-${key}` } : {}),
});

describe("itemsToStart", () => {
  it("starts waiting items in order, never more than 3 at a time", () => {
    const items = ["a", "b", "c", "d", "e"].map((key) => item(key, "waiting"));
    expect(itemsToStart(items)).toEqual(["a", "b", "c"]);
    expect(itemsToStart([item("a", "uploading"), item("b", "uploading"), item("c", "waiting"), item("d", "waiting")])).toEqual(["c"]);
    expect(itemsToStart([item("a", "uploading"), item("b", "uploading"), item("c", "uploading"), item("d", "waiting")])).toEqual([]);
  });
});

describe("takeFinished", () => {
  it("keeps the chosen order: a later file that finished first waits for the earlier one", () => {
    const { finished, rest } = takeFinished([item("a", "uploading"), item("b", "done")]);
    expect(finished).toEqual([]);
    expect(rest.map((i) => i.key)).toEqual(["a", "b"]);

    const next = takeFinished([item("a", "done"), item("b", "done"), item("c", "uploading"), item("d", "done")]);
    expect(next.finished).toEqual(["media-a", "media-b"]);
    expect(next.rest.map((i) => i.key)).toEqual(["c", "d"]);
  });

  it("does not let a failed file block the files after it, and keeps it to show its error", () => {
    const { finished, rest } = takeFinished([item("a", "error"), item("b", "done")]);
    expect(finished).toEqual(["media-b"]);
    expect(rest.map((i) => i.key)).toEqual(["a"]);
  });
});

describe("isBusy", () => {
  it("is true while something waits or uploads", () => {
    expect(isBusy([item("a", "error"), item("b", "done")])).toBe(false);
    expect(isBusy([item("a", "waiting")])).toBe(true);
  });
});

describe("checkImageFile", () => {
  it("accepts JPG, PNG and WebP up to 5 MB", () => {
    expect(checkImageFile({ type: "image/jpeg", size: 5 * 1024 * 1024 })).toBeNull();
    expect(checkImageFile({ type: "image/webp", size: 1 })).toBeNull();
    expect(checkImageFile({ type: "image/jpeg", size: 5 * 1024 * 1024 + 1 })).toBe("Ukuran maksimal 5 MB");
    expect(checkImageFile({ type: "image/heic", size: 1 })).toBe("Format harus JPG, PNG, atau WebP");
    expect(checkImageFile({ type: "", size: 1 })).toBe("Format harus JPG, PNG, atau WebP");
  });
});

describe("fitToSlots", () => {
  it("takes only the free slots, in the chosen order, and says so", () => {
    expect(fitToSlots(["a", "b"], 3, 10)).toEqual({ accepted: ["a", "b"], message: null });
    expect(fitToSlots(["a", "b", "c", "d", "e"], 7, 10)).toEqual({
      accepted: ["a", "b", "c"],
      message: "Hanya 3 foto yang ditambahkan, galeri maksimal 10 foto",
    });
    expect(fitToSlots(["a"], 10, 10)).toEqual({ accepted: [], message: "Galeri sudah berisi 10 foto" });
  });
});
