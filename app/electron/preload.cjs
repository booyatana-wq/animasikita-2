// The renderer's only door to the main process: named actions, no paths, no Node.
const { contextBridge, ipcRenderer } = require('electron');

const on = ch => cb => { const f = (_e, v) => cb(v); ipcRenderer.on(ch, f); return () => ipcRenderer.removeListener(ch, f); };

contextBridge.exposeInMainWorld('studio', {
  listFilms: () => ipcRenderer.invoke('films:list'),
  report: (id, voice, withMedia) => ipcRenderer.invoke('film:report', id, voice, withMedia),
  open: (id, what) => ipcRenderer.invoke('film:open', id, what),
  runBuild: (id, opts) => ipcRenderer.invoke('build:run', id, opts),
  stopBuild: () => ipcRenderer.invoke('build:stop'),
  running: () => ipcRenderer.invoke('build:running'),
  onLog: on('build:log'),
  onExit: on('build:exit'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: s => ipcRenderer.invoke('settings:save', s),
  keyPresent: () => ipcRenderer.invoke('settings:key'),
  agentAuth: () => ipcRenderer.invoke('agent:auth'),
  styles: () => ipcRenderer.invoke('styles:list'),
  slug: title => ipcRenderer.invoke('wizard:slug', title),
  createFilm: form => ipcRenderer.invoke('agent:create', form),
  stopAgent: () => ipcRenderer.invoke('agent:stop'),
  resumeAgent: slug => ipcRenderer.invoke('agent:resume', slug),
  pendingAgents: () => ipcRenderer.invoke('agent:pending'),
  agentRunning: () => ipcRenderer.invoke('agent:running'),
  suggestTopics: form => ipcRenderer.invoke('topics:suggest', form),
  onAgentLog: on('agent:log'),
  onAgentExit: on('agent:exit'),
  setupStatus: dir => ipcRenderer.invoke('setup:status', dir),
  setupPick: () => ipcRenderer.invoke('setup:pick'),
  setupSave: dir => ipcRenderer.invoke('setup:save', dir),
  // Preview and Aset Library: the film by id, the asset by its catalog id; the scene file is resolved in the main process
  previewOpen: id => ipcRenderer.invoke('preview:open', id),
  sceneGet: id => ipcRenderer.invoke('scene:get', id),
  sceneInsert: (id, req) => ipcRenderer.invoke('scene:insert', id, req),
  sceneUpdate: (id, assetId, patch) => ipcRenderer.invoke('scene:update', id, assetId, patch),
  sceneRemove: (id, assetId) => ipcRenderer.invoke('scene:remove', id, assetId),
  sceneView: (id, view) => ipcRenderer.invoke('scene:view', id, view),
  assetsList: () => ipcRenderer.invoke('assets:list'),
  assetThumbs: style => ipcRenderer.invoke('assets:thumbs', style),
});
