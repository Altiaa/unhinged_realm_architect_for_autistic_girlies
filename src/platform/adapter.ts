export interface PlatformAdapter {
  readonly kind: 'web_pwa' | 'electron' | 'capacitor';
  exportChronicleFile(bytes: Uint8Array, filename: string): Promise<void>;
  pickChronicleFile(): Promise<{ name: string; bytes: Uint8Array } | null>;
}

interface ElectronBridge {
  exportChronicle?: (bytes: number[], filename: string) => Promise<boolean>;
  importChronicle?: () => Promise<{ name: string; bytes: number[] } | null>;
  onOpenChronicleFile?: (cb: (payload: { name: string; bytes: number[] }) => void) => void;
}

function getElectronBridge(): ElectronBridge | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { realmArchitectElectron?: ElectronBridge };
  return w.realmArchitectElectron ?? null;
}

export const WebPwaAdapter: PlatformAdapter = {
  kind: 'web_pwa',
  async exportChronicleFile(bytes, filename) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/octet-stream' });

    // Try Web Share API with file support on mobile (Android Chrome/PWA)
    const nav = typeof navigator !== 'undefined' ? navigator : null;
    if (nav && 'share' in nav && 'canShare' in nav) {
      try {
        const file = new File([blob], filename, { type: 'application/octet-stream' });
        if (nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: filename });
          return;
        }
      } catch {
        // Fall through to standard download
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  pickChronicleFile() {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.chronicle,.zip';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        resolve({ name: file.name, bytes });
      };
      input.click();
    });
  },
};

export function getActivePlatformAdapter(): PlatformAdapter {
  const bridge = getElectronBridge();
  if (bridge?.exportChronicle && bridge?.importChronicle) {
    return {
      kind: 'electron',
      async exportChronicleFile(bytes, filename) {
        await bridge.exportChronicle!(Array.from(bytes), filename);
      },
      async pickChronicleFile() {
        const res = await bridge.importChronicle!();
        if (!res) return null;
        return { name: res.name, bytes: new Uint8Array(res.bytes) };
      },
    };
  }
  return WebPwaAdapter;
}

export function subscribeExternalChronicleOpen(
  handler: (payload: { name: string; bytes: Uint8Array }) => void,
): void {
  const bridge = getElectronBridge();
  bridge?.onOpenChronicleFile?.((p) => {
    handler({ name: p.name, bytes: new Uint8Array(p.bytes) });
  });
}
