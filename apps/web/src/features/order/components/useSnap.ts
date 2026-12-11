"use client";

import { useCallback, useState } from "react";

/** The part of Midtrans snap.js the order page uses (https://docs.midtrans.com/docs/snap-js). */
interface SnapCallbacks {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: { pay: (token: string, callbacks: SnapCallbacks) => void };
  }
}

const SNAP_URL = {
  sandbox: "https://app.sandbox.midtrans.com/snap/snap.js",
  production: "https://app.midtrans.com/snap/snap.js",
};

let loading: Promise<void> | null = null;

/** Loads snap.js once, with the public client key the API gave (no web env needed). */
function loadSnap(clientKey: string, isProduction: boolean): Promise<void> {
  if (window.snap) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = isProduction ? SNAP_URL.production : SNAP_URL.sandbox;
    script.dataset["clientKey"] = clientKey;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Halaman pembayaran gagal dimuat. Periksa koneksi lalu coba lagi."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

/** Opens the Midtrans payment popup; `onDone` runs when it reports anything (the page checks again). */
export function useSnap(onDone: () => void) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pay = useCallback(
    async (snap: { token: string; clientKey: string; isProduction: boolean }) => {
      setError(null);
      setOpening(true);
      try {
        await loadSnap(snap.clientKey, snap.isProduction);
        window.snap!.pay(snap.token, { onSuccess: onDone, onPending: onDone, onError: onDone, onClose: onDone });
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Halaman pembayaran gagal dibuka.");
      } finally {
        setOpening(false);
      }
    },
    [onDone],
  );

  return { pay, opening, error };
}
