import React, { useEffect, useState } from 'react';
import { 
  Boxes, Layers, HardDrive, Network, Play, Square, RotateCw, Trash2, 
  Terminal, ScrollText, Download, Plus, RefreshCw, Check, X, Code, ExternalLink
} from 'lucide-react';
import { DockerContainer, DockerImage, DockerVolume, DockerNetwork } from '../types';

interface DockerManagerViewProps {
  authToken: string;
  onAddNotification: (msg: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function DockerManagerView({ authToken, onAddNotification }: DockerManagerViewProps) {
  const [activeTab, setActiveTab] = useState<'containers' | 'images' | 'volumes' | 'networks'>('containers');
  const [containers, setContainers] = useState<DockerContainer[]>([]);
  const [images, setImages] = useState<DockerImage[]>([]);
  const [volumes, setVolumes] = useState<DockerVolume[]>([]);
  const [networks, setNetworks] = useState<DockerNetwork[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modals
  const [showPullModal, setShowPullModal] = useState<boolean>(false);
  const [pullImageName, setPullImageName] = useState<string>('');
  const [isPulling, setIsPulling] = useState<boolean>(false);

  const [showBuildModal, setShowBuildModal] = useState<boolean>(false);
  const [buildTagName, setBuildTagName] = useState<string>('');
  const [buildPath, setBuildPath] = useState<string>('/var/apps/my-app');
  const [isBuilding, setIsBuilding] = useState<boolean>(false);

  const [activeLogContainer, setActiveLogContainer] = useState<string | null>(null);
  const [containerLogs, setContainerLogs] = useState<string>('');
  const [isLoadingLogs, setIsLoadingLogs] = useState<boolean>(false);

  // Fetch Docker resources
  const fetchDockerResources = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/docker/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok) {
        setContainers(data.containers || []);
        setImages(data.images || []);
        setVolumes(data.volumes || []);
        setNetworks(data.networks || []);
      } else {
        onAddNotification(data.error || 'Gagal membaca daemon Docker', 'error');
      }
    } catch {
      onAddNotification('Gagal menghubungi backend API Docker', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDockerResources();
  }, []);

  // Actions
  const handleContainerAction = async (containerId: string, action: 'start' | 'stop' | 'restart' | 'delete') => {
    if (action === 'delete' && !confirm('Apakah Anda yakin ingin menghapus container ini?')) return;
    
    try {
      const res = await fetch('/api/docker/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action, targetId: containerId })
      });
      const data = await res.json();
      if (res.ok) {
        onAddNotification(`Container ${action} berhasil dilakukan.`, 'success');
        fetchDockerResources();
      } else {
        onAddNotification(data.error || 'Aksi container gagal', 'error');
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
    }
  };

  const handlePullImage = async () => {
    if (!pullImageName.trim()) return;
    setIsPulling(true);
    onAddNotification(`Memulai menarik citra: ${pullImageName}...`, 'info');
    try {
      const res = await fetch('/api/docker/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'pull_image', targetId: pullImageName })
      });
      if (res.ok) {
        onAddNotification(`Citra ${pullImageName} sukses ditarik!`, 'success');
        setShowPullModal(false);
        setPullImageName('');
        fetchDockerResources();
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal pull image', 'error');
      }
    } catch {
      onAddNotification('Gagal menghubungi server', 'error');
    } finally {
      setIsPulling(false);
    }
  };

  const handleBuildImage = async () => {
    if (!buildTagName.trim() || !buildPath.trim()) return;
    setIsBuilding(true);
    onAddNotification(`Membuat docker build untuk tag ${buildTagName}...`, 'info');
    try {
      const res = await fetch('/api/docker/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'build_image', targetId: buildTagName, extra: buildPath })
      });
      if (res.ok) {
        onAddNotification(`Docker image ${buildTagName} sukses dibangun!`, 'success');
        setShowBuildModal(false);
        setBuildTagName('');
        fetchDockerResources();
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal build image', 'error');
      }
    } catch {
      onAddNotification('Koneksi gagal', 'error');
    } finally {
      setIsBuilding(false);
    }
  };

  const handleRemoveImage = async (imageId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus image ini?')) return;
    try {
      const res = await fetch('/api/docker/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'remove_image', targetId: imageId })
      });
      if (res.ok) {
        onAddNotification('Docker Image berhasil dihapus.', 'success');
        fetchDockerResources();
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal menghapus image', 'error');
      }
    } catch {
      onAddNotification('Koneksi gagal', 'error');
    }
  };

  const handleViewLogs = async (containerId: string) => {
    setActiveLogContainer(containerId);
    setIsLoadingLogs(true);
    setContainerLogs('Memuat riwayat log container...');
    try {
      const res = await fetch('/api/docker/logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ targetId: containerId })
      });
      const data = await res.json();
      if (res.ok) {
        setContainerLogs(data.logs || 'Tidak ada log untuk ditampilkan.');
      } else {
        setContainerLogs(`Error memuat logs: ${data.error}`);
      }
    } catch {
      setContainerLogs('Gagal mengambil logs. Periksa koneksi backend.');
    } finally {
      setIsLoadingLogs(false);
    }
  };

  return (
    <div id="vps-docker-module" className="flex flex-col gap-6 text-left">
      {/* Tab Selectors */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-white/5 pb-2">
        <div className="flex items-center gap-1.5 bg-black/20 dark:bg-white/5 p-1 rounded-xl border border-white/5 overflow-x-auto self-start">
          <button
            onClick={() => setActiveTab('containers')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'containers'
                ? 'bg-blue-600 text-white'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Boxes size={14} />
            <span>Container ({containers.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('images')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'images'
                ? 'bg-blue-600 text-white'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Layers size={14} />
            <span>Citra ({images.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('volumes')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'volumes'
                ? 'bg-blue-600 text-white'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <HardDrive size={14} />
            <span>Volume ({volumes.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('networks')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
              activeTab === 'networks'
                ? 'bg-blue-600 text-white'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-200 hover:bg-white/5'
            }`}
          >
            <Network size={14} />
            <span>Jaringan ({networks.length})</span>
          </button>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2">
          {activeTab === 'images' && (
            <>
              <button
                onClick={() => setShowPullModal(true)}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Download size={12} />
                <span>Pull Image</span>
              </button>
              <button
                onClick={() => setShowBuildModal(true)}
                className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
              >
                <Code size={12} />
                <span>Build Tag</span>
              </button>
            </>
          )}
          <button
            onClick={fetchDockerResources}
            disabled={isLoading}
            className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500 dark:text-gray-400 hover:bg-white/10 transition-all disabled:opacity-40"
          >
            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Main Containers Tab */}
      {activeTab === 'containers' && (
        <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                  <th className="py-2.5 font-medium">Nama Wadah (Name)</th>
                  <th className="py-2.5 font-medium">Citra (Image)</th>
                  <th className="py-2.5 font-medium">Status / Uptime</th>
                  <th className="py-2.5 font-medium">Port Mappings</th>
                  <th className="py-2.5 font-medium">Status Badge</th>
                  <th className="py-2.5 font-medium text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody>
                {containers.map((container) => (
                  <tr key={container.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 font-semibold text-gray-800 dark:text-gray-100 max-w-[150px] truncate">
                      {container.name}
                      <span className="block text-[10px] text-gray-400 font-mono font-normal">{container.id.substring(0, 12)}</span>
                    </td>
                    <td className="py-3 text-gray-500 font-mono text-[11px] max-w-[150px] truncate">
                      {container.image}
                    </td>
                    <td className="py-3 text-gray-500">
                      {container.status}
                    </td>
                    <td className="py-3 text-gray-500 font-mono text-[11px] max-w-[150px] truncate">
                      {container.ports || '-'}
                    </td>
                    <td className="py-3">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        container.state === 'running' 
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-red-500/15 text-red-400 border border-red-500/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${container.state === 'running' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
                        <span>{container.state}</span>
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {container.state !== 'running' ? (
                          <button
                            onClick={() => handleContainerAction(container.id, 'start')}
                            className="p-1.5 rounded hover:bg-emerald-500/15 text-gray-400 hover:text-emerald-400"
                            title="Start Container"
                          >
                            <Play size={12} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleContainerAction(container.id, 'stop')}
                            className="p-1.5 rounded hover:bg-red-500/15 text-gray-400 hover:text-red-400"
                            title="Stop Container"
                          >
                            <Square size={12} />
                          </button>
                        )}
                        <button
                          onClick={() => handleContainerAction(container.id, 'restart')}
                          className="p-1.5 rounded hover:bg-blue-500/15 text-gray-400 hover:text-blue-400"
                          title="Restart Container"
                        >
                          <RotateCw size={12} />
                        </button>
                        <button
                          onClick={() => handleViewLogs(container.id)}
                          className="p-1.5 rounded hover:bg-purple-500/15 text-gray-400 hover:text-purple-400"
                          title="Lihat Log"
                        >
                          <ScrollText size={12} />
                        </button>
                        <button
                          onClick={() => handleContainerAction(container.id, 'delete')}
                          className="p-1.5 rounded hover:bg-red-500/15 text-gray-400 hover:text-red-400"
                          title="Hapus"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Images Tab */}
      {activeTab === 'images' && (
        <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                  <th className="py-2.5 font-medium">Repository / Citra</th>
                  <th className="py-2.5 font-medium">Tag</th>
                  <th className="py-2.5 font-medium">Image ID</th>
                  <th className="py-2.5 font-medium">Ukuran (Size)</th>
                  <th className="py-2.5 font-medium">Dibuat (Created)</th>
                  <th className="py-2.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {images.map((image, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 font-semibold text-gray-800 dark:text-gray-100 font-mono">
                      {image.repository}
                    </td>
                    <td className="py-3">
                      <span className="px-2 py-0.5 rounded bg-white/10 dark:bg-white/5 text-[10px] font-mono text-gray-600 dark:text-gray-400">{image.tag}</span>
                    </td>
                    <td className="py-3 font-mono text-gray-500">
                      {image.id.substring(0, 12)}
                    </td>
                    <td className="py-3 text-gray-500 font-semibold">
                      {image.size}
                    </td>
                    <td className="py-3 text-gray-500">
                      {image.created}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleRemoveImage(image.id)}
                        className="p-1.5 rounded hover:bg-red-500/15 text-gray-400 hover:text-red-400"
                        title="Hapus Citra"
                      >
                        <Trash2 size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Volumes Tab */}
      {activeTab === 'volumes' && (
        <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                  <th className="py-2.5 font-medium">Nama Volume</th>
                  <th className="py-2.5 font-medium">Driver</th>
                  <th className="py-2.5 font-medium">Scope</th>
                </tr>
              </thead>
              <tbody>
                {volumes.map((vol, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 font-semibold text-gray-800 dark:text-gray-100 font-mono truncate max-w-md">
                      {vol.name}
                    </td>
                    <td className="py-3 text-gray-500 font-mono">
                      {vol.driver}
                    </td>
                    <td className="py-3 text-gray-500 font-mono">
                      {vol.scope}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Networks Tab */}
      {activeTab === 'networks' && (
        <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                  <th className="py-2.5 font-medium">ID Jaringan</th>
                  <th className="py-2.5 font-medium">Nama Jaringan</th>
                  <th className="py-2.5 font-medium">Driver</th>
                  <th className="py-2.5 font-medium">Scope</th>
                </tr>
              </thead>
              <tbody>
                {networks.map((net, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="py-3 font-mono text-gray-500">
                      {net.id.substring(0, 12)}
                    </td>
                    <td className="py-3 font-semibold text-gray-800 dark:text-gray-100">
                      {net.name}
                    </td>
                    <td className="py-3 text-gray-500 font-mono">
                      {net.driver}
                    </td>
                    <td className="py-3 text-gray-500 font-mono">
                      {net.scope}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pull Image Dialog */}
      {showPullModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-96 bg-slate-900 rounded-xl border border-white/10 p-6 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Download size={14} className="text-blue-500" />
              <span>Tarik Docker Image Baru</span>
            </h4>
            <p className="text-[11px] text-gray-400 mt-1">
              Unduh citra docker resmi dari Docker Hub.
            </p>
            <input
              type="text"
              placeholder="Misal: alpine:latest, postgres:16"
              value={pullImageName}
              onChange={(e) => setPullImageName(e.target.value)}
              className="w-full mt-3 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 text-xs text-white font-mono"
            />
            <div className="flex justify-end gap-2.5 mt-4">
              <button onClick={() => setShowPullModal(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button 
                onClick={handlePullImage} 
                disabled={isPulling}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 rounded text-xs text-white font-semibold flex items-center gap-1.5"
              >
                {isPulling ? <RefreshCw className="animate-spin" size={10} /> : null}
                <span>Pull</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Build Image Dialog */}
      {showBuildModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-96 bg-slate-900 rounded-xl border border-white/10 p-6 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Code size={14} className="text-purple-500" />
              <span>Build Dockerfile</span>
            </h4>
            
            <div className="flex flex-col gap-3 mt-3">
              <div>
                <label className="text-[10px] text-gray-400 uppercase font-semibold">Image Tag Name</label>
                <input
                  type="text"
                  placeholder="my-node-app:1.0"
                  value={buildTagName}
                  onChange={(e) => setBuildTagName(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="text-[10px] text-gray-400 uppercase font-semibold">Path Direktori Dockerfile</label>
                <input
                  type="text"
                  value={buildPath}
                  onChange={(e) => setBuildPath(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 text-xs text-white font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2.5 mt-5">
              <button onClick={() => setShowBuildModal(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button 
                onClick={handleBuildImage} 
                disabled={isBuilding}
                className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-40 rounded text-xs text-white font-semibold flex items-center gap-1.5"
              >
                {isBuilding ? <RefreshCw className="animate-spin" size={10} /> : null}
                <span>Build</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logs View Panel Modal */}
      {activeLogContainer && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 font-mono">
          <div className="w-full max-w-3xl h-[500px] bg-slate-900 rounded-2xl border border-white/10 flex flex-col overflow-hidden shadow-2xl text-left">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-white/5">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <ScrollText size={14} className="text-purple-400" />
                <span>Logs Container: {activeLogContainer.substring(0, 12)}</span>
              </h4>
              <button onClick={() => setActiveLogContainer(null)} className="text-gray-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 bg-black p-5 text-[11px] overflow-y-auto leading-normal text-emerald-400 select-text">
              {isLoadingLogs ? (
                <div className="flex items-center gap-2 text-gray-400">
                  <RefreshCw className="animate-spin" size={12} />
                  <span>Mengambil log container...</span>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap">{containerLogs}</pre>
              )}
            </div>

            <div className="px-6 py-3 bg-slate-950 border-t border-white/5 flex justify-end gap-2">
              <button
                onClick={() => handleViewLogs(activeLogContainer)}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 rounded-lg flex items-center gap-1.5"
              >
                <RefreshCw size={10} />
                <span>Refresh Log</span>
              </button>
              <button
                onClick={() => setActiveLogContainer(null)}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white rounded-lg"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
