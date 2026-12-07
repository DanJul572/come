import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

/** Asks a question and returns the trimmed answer. */
export async function ask(question: string): Promise<string> {
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    return (await rl.question(question)).trim();
  } finally {
    rl.close();
  }
}

/**
 * Asks for a secret without echoing it, so the password does not stay visible on
 * screen or in terminal scrollback. Reads raw key presses from the terminal.
 */
export function askHidden(question: string): Promise<string> {
  if (!stdin.isTTY) {
    return Promise.reject(new Error("Input tersembunyi butuh terminal interaktif. Gunakan env ADMIN_PASSWORD."));
  }
  return new Promise((resolve, reject) => {
    let value = "";
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    const finish = (error?: Error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\r" || char === "\n") return finish();
        if (char === "\u0003") return finish(new Error("Dibatalkan")); // Ctrl+C
        if (char === "\u007f" || char === "\b") value = value.slice(0, -1); // Backspace
        else value += char;
      }
    };
    stdin.on("data", onData);
  });
}
