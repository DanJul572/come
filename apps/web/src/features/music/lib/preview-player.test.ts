import { describe, expect, it } from "vitest";
import { createPreviewPlayer, type PreviewAudio } from "./preview-player";

type Listener = () => void;

/** A fake <audio>: play() waits until the test resolves or rejects it. */
function fakeAudio() {
  const listeners = new Map<string, Listener[]>();
  const pending: { resolve: () => void; reject: (error: Error) => void }[] = [];
  const audio: PreviewAudio & { paused: boolean } = {
    src: "",
    paused: true,
    play() {
      audio.paused = false;
      return new Promise<void>((resolve, reject) => pending.push({ resolve, reject }));
    },
    pause() {
      audio.paused = true;
    },
    load() {},
    removeAttribute() {
      audio.src = "";
    },
    addEventListener(type, listener) {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
  };
  const emit = (type: string) => listeners.get(type)?.forEach((listener) => listener());
  return { audio, pending, emit };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("createPreviewPlayer", () => {
  it("goes from loading to playing for the button that started it", async () => {
    const fake = fakeAudio();
    const player = createPreviewPlayer(() => fake.audio);

    player.play("a", "https://contoh.com/a.mp3");
    expect(player.getState()).toEqual({ owner: "a", status: "loading" });
    expect(fake.audio.src).toBe("https://contoh.com/a.mp3");

    fake.pending[0]!.resolve();
    await flush();
    expect(player.getState()).toEqual({ owner: "a", status: "playing" });
  });

  it("reports a link that cannot be played", async () => {
    const fake = fakeAudio();
    const player = createPreviewPlayer(() => fake.audio);

    player.play("a", "https://contoh.com/bukan-audio");
    fake.pending[0]!.reject(new Error("NotSupportedError"));
    await flush();

    expect(player.getState()).toEqual({ owner: "a", status: "error" });
  });

  it("plays one preview at a time: a new one replaces the old, whose late answer is ignored", async () => {
    const fake = fakeAudio();
    const player = createPreviewPlayer(() => fake.audio);

    player.play("a", "https://contoh.com/a.mp3");
    player.play("b", "https://contoh.com/b.mp3");
    // The browser aborts the first play() when the source changes.
    fake.pending[0]!.reject(new Error("AbortError"));
    fake.pending[1]!.resolve();
    await flush();

    expect(player.getState()).toEqual({ owner: "b", status: "playing" });
    expect(fake.audio.src).toBe("https://contoh.com/b.mp3");
  });

  it("stops only when asked by the owner, and ignores events afterwards", async () => {
    const fake = fakeAudio();
    const player = createPreviewPlayer(() => fake.audio);
    player.play("a", "https://contoh.com/a.mp3");

    player.stop("b");
    expect(player.getState().owner).toBe("a");

    player.stop("a");
    fake.emit("error");
    fake.pending[0]!.resolve();
    await flush();
    expect(player.getState()).toEqual({ owner: null, status: "idle" });
    expect(fake.audio.paused).toBe(true);
    expect(fake.audio.src).toBe("");
  });

  it("goes back to idle when the file ends, and notifies subscribers", () => {
    const fake = fakeAudio();
    const player = createPreviewPlayer(() => fake.audio);
    let notified = 0;
    const unsubscribe = player.subscribe(() => notified++);

    player.play("a", "https://contoh.com/a.mp3");
    fake.emit("playing");
    fake.emit("ended");
    unsubscribe();
    player.play("a", "https://contoh.com/a.mp3");

    expect(notified).toBe(3); // loading, playing, idle
  });
});
