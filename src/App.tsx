import React, { useEffect } from 'react';
import { MapCanvas } from './canvas/MapCanvas';
import { CadenasModals } from './components/CadenasModals';
import { ChronicleBar } from './components/ChronicleBar';
import { CosmosView } from './components/CosmosView';
import { SetupAndProfileModal } from './components/SetupAndProfileModal';
import { SidePanel } from './components/SidePanel';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import { subscribeExternalChronicleOpen } from './platform/adapter';
import { useAtlasStore } from './store/useAtlasStore';

export default function App() {
  const hydrated = useAtlasStore((s) => s.hydrated);
  const chronicle = useAtlasStore((s) => s.chronicle);
  const viewMode = useAtlasStore((s) => s.viewMode);
  const toast = useAtlasStore((s) => s.toast);
  const hydrate = useAtlasStore((s) => s.hydrate);
  const clearToast = useAtlasStore((s) => s.clearToast);
  const inspectChronicleFile = useAtlasStore((s) => s.inspectChronicleFile);

  useEffect(() => {
    void hydrate();
    subscribeExternalChronicleOpen((payload) => {
      void inspectChronicleFile(payload.bytes);
    });
  }, [hydrate, inspectChronicleFile]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => clearToast(), 4200);
    return () => clearTimeout(t);
  }, [toast, clearToast]);

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.name.toLowerCase().endsWith('.chronicle') || file.name.toLowerCase().endsWith('.zip')) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await inspectChronicleFile(bytes);
    }
  };

  if (!hydrated) {
    return (
      <div className="h-screen w-screen flex items-center justify-center parchment-surface text-ink-900">
        <div className="text-center space-y-2">
          <img src="./icon.svg" alt="" className="w-14 h-14 mx-auto mix-blend-multiply" />
          <div className="text-lg font-bold tracking-wide">Unrolling the Folio...</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-screen w-screen flex flex-col overflow-hidden parchment-surface text-ink-900"
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {chronicle && <TopBar />}

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {chronicle && viewMode === 'map' && <ToolRail />}
        <main className="flex-1 min-w-0 h-full relative">
          {chronicle ? (
            viewMode === 'cosmos' ? (
              <CosmosView />
            ) : (
              <MapCanvas />
            )
          ) : (
            <div className="w-full h-full parchment-surface flex items-center justify-center text-ink-700 text-sm italic">
              Prepare your parchment...
            </div>
          )}
        </main>
        {chronicle && <SidePanel />}
      </div>

      {chronicle && <ChronicleBar />}

      <CadenasModals />
      <SetupAndProfileModal />

      {/* Seamless Global Paper Grain & Warm Vignette Overlay (zero pointer blocking) */}
      <div className="folio-global-patina" aria-hidden="true" />

      {/* Folded Parchment Ribbon Toast */}
      {toast && (
        <div
          className={`fixed top-14 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-[2px] shadow-decree border text-xs font-semibold flex items-center gap-2 ${
            toast.tone === 'error'
              ? 'bg-[#F5E0DC] text-pigment-carmine border-pigment-carmine'
              : toast.tone === 'warning'
                ? 'bg-[#F7ECD0] text-[#6B460B] border-brass-600'
                : toast.tone === 'success'
                  ? 'bg-[#E2ECDF] text-daisy-green border-daisy-green'
                  : 'parchment-surface text-ink-900 border-ink-800'
          }`}
        >
          <span>{toast.message}</span>
          <button type="button" onClick={clearToast} className="opacity-75 hover:opacity-100 font-bold">
            ×
          </button>
        </div>
      )}
    </div>
  );
}
