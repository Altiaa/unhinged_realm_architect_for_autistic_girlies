const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('realmArchitectElectron', {
  exportChronicle: (bytes, filename) => ipcRenderer.invoke('chronicle:export', bytes, filename),
  importChronicle: () => ipcRenderer.invoke('chronicle:import'),
  onOpenChronicleFile: (callback) => {
    ipcRenderer.on('chronicle:open-external', (_event, payload) => callback(payload));
  },
});
