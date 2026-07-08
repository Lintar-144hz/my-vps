import React, { useEffect, useState } from 'react';
import { 
  Folder, File, ArrowLeft, Search, Eye, Edit2, ShieldAlert, User, Trash2, 
  Download, Upload, Plus, FolderPlus, FilePlus, ChevronRight, Check, X,
  FileCode, FileImage, FileArchive, RefreshCw, EyeOff, MoreVertical, Copy, Scissors
} from 'lucide-react';
import { FileItem } from '../types';

interface FileManagerViewProps {
  authToken: string;
  onAddNotification: (msg: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function FileManagerView({ authToken, onAddNotification }: FileManagerViewProps) {
  const [currentPath, setCurrentPath] = useState<string>('/');
  const [files, setFiles] = useState<FileItem[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showHidden, setShowHidden] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Selection states
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [clipboardFile, setClipboardFile] = useState<{ path: string; action: 'copy' | 'move' } | null>(null);

  // Editor states
  const [editorFile, setEditorFile] = useState<FileItem | null>(null);
  const [editorContent, setEditorContent] = useState<string>('');
  const [isEditorSaving, setIsEditorSaving] = useState<boolean>(false);

  // Modals
  const [showChmodModal, setShowChmodModal] = useState<boolean>(false);
  const [chmodValue, setChmodValue] = useState<string>('644');
  const [showChownModal, setShowChownModal] = useState<boolean>(false);
  const [chownValue, setChownValue] = useState<string>('root:root');
  
  const [showCreateModal, setShowCreateModal] = useState<'file' | 'dir' | null>(null);
  const [createName, setCreateName] = useState<string>('');
  const [showRenameModal, setShowRenameModal] = useState<boolean>(false);
  const [renameName, setRenameName] = useState<string>('');

  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [previewContent, setPreviewContent] = useState<string>('');

  // Fetch file list
  const fetchFiles = async (targetPath: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/file/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ path: targetPath, showHidden })
      });
      const data = await res.json();
      if (res.ok) {
        setFiles(data.files || []);
        setCurrentPath(data.currentPath || targetPath);
      } else {
        onAddNotification(data.error || 'Failed to read directory', 'error');
      }
    } catch (err: any) {
      onAddNotification('Connection error while fetching files', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles(currentPath);
  }, [showHidden]);

  // Navigate folder
  const handleNavigate = (item: FileItem) => {
    if (item.isDirectory) {
      fetchFiles(item.path);
    } else {
      handleOpenFilePreview(item);
    }
  };

  const handleGoUp = () => {
    if (currentPath === '/') return;
    const segments = currentPath.split('/').filter(Boolean);
    segments.pop();
    const parent = '/' + segments.join('/');
    fetchFiles(parent);
  };

  // Open preview drawer
  const handleOpenFilePreview = async (item: FileItem) => {
    setPreviewFile(item);
    setPreviewContent('Memuat berkas...');
    
    // Check if image, video, zip
    const extension = item.name.split('.').pop()?.toLowerCase();
    const textExtensions = ['txt', 'log', 'cfg', 'conf', 'json', 'yml', 'yaml', 'md', 'sh', 'js', 'ts', 'html', 'css', 'py', 'php', 'sql'];
    
    if (textExtensions.includes(extension || '')) {
      try {
        const res = await fetch('/api/file/read', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({ path: item.path })
        });
        const data = await res.json();
        if (res.ok) {
          setPreviewContent(data.content);
        } else {
          setPreviewContent(`Gagal membaca berkas: ${data.error}`);
        }
      } catch {
        setPreviewContent('Error jaringan saat membaca berkas.');
      }
    } else {
      setPreviewContent(`Pratinjau konten biner (.${extension}) tidak didukung langsung sebagai teks. Gunakan editor teks atau unduh berkas.`);
    }
  };

  // Open editor
  const handleOpenEditor = async (item: FileItem) => {
    setEditorFile(item);
    setEditorContent('Memuat berkas...');
    try {
      const res = await fetch('/api/file/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ path: item.path })
      });
      const data = await res.json();
      if (res.ok) {
        setEditorContent(data.content);
      } else {
        onAddNotification(`Gagal membaca berkas: ${data.error}`, 'error');
        setEditorFile(null);
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
      setEditorFile(null);
    }
  };

  const handleSaveEditor = async () => {
    if (!editorFile) return;
    setIsEditorSaving(true);
    try {
      const res = await fetch('/api/file/write', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ path: editorFile.path, content: editorContent })
      });
      if (res.ok) {
        onAddNotification('Berkas berhasil disimpan ke server VPS!', 'success');
        setEditorFile(null);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal menyimpan berkas', 'error');
      }
    } catch {
      onAddNotification('Error jaringan', 'error');
    } finally {
      setIsEditorSaving(false);
    }
  };

  // Dispatch Actions
  const handleCreate = async () => {
    if (!createName.trim() || !showCreateModal) return;
    const targetFilePath = currentPath === '/' ? `/${createName}` : `${currentPath}/${createName}`;
    const action = showCreateModal === 'file' ? 'create_file' : 'create_dir';

    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action, src: targetFilePath })
      });
      if (res.ok) {
        onAddNotification(`Sukses membuat ${showCreateModal}: ${createName}`, 'success');
        setShowCreateModal(null);
        setCreateName('');
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal membuat item', 'error');
      }
    } catch {
      onAddNotification('Koneksi gagal', 'error');
    }
  };

  const handleDelete = async (item: FileItem) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus "${item.name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', src: item.path })
      });
      if (res.ok) {
        onAddNotification(`Berkas ${item.name} berhasil dihapus.`, 'success');
        if (selectedFile?.path === item.path) setSelectedFile(null);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal menghapus berkas', 'error');
      }
    } catch {
      onAddNotification('Koneksi gagal', 'error');
    }
  };

  const handleRename = async () => {
    if (!selectedFile || !renameName.trim()) return;
    const dir = currentPath === '/' ? '' : currentPath;
    const destPath = `${dir}/${renameName}`;

    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'rename', src: selectedFile.path, dest: destPath })
      });
      if (res.ok) {
        onAddNotification(`Berhasil mengubah nama menjadi ${renameName}`, 'success');
        setShowRenameModal(false);
        setRenameName('');
        setSelectedFile(null);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal rename', 'error');
      }
    } catch {
      onAddNotification('Gagal koneksi', 'error');
    }
  };

  const handleChmod = async () => {
    if (!selectedFile) return;
    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'chmod', src: selectedFile.path, extra: chmodValue })
      });
      if (res.ok) {
        onAddNotification('Permissions chmod berhasil diubah!', 'success');
        setShowChmodModal(false);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal mengubah permissions', 'error');
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
    }
  };

  const handleChown = async () => {
    if (!selectedFile) return;
    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'chown', src: selectedFile.path, extra: chownValue })
      });
      if (res.ok) {
        onAddNotification('Pemilik owner chown berhasil diubah!', 'success');
        setShowChownModal(false);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal mengubah owner', 'error');
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
    }
  };

  // ZIP / UNZIP
  const handleZip = async (item: FileItem) => {
    const archiveName = `${item.path}.zip`;
    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'zip', src: item.path, dest: archiveName })
      });
      if (res.ok) {
        onAddNotification(`Kompresi berhasil! Dibuat arsip: ${item.name}.zip`, 'success');
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal kompresi ZIP', 'error');
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
    }
  };

  const handleUnzip = async (item: FileItem) => {
    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'unzip', src: item.path })
      });
      if (res.ok) {
        onAddNotification(`Ekstraksi ZIP berhasil di folder saat ini.`, 'success');
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal ekstraksi ZIP', 'error');
      }
    } catch {
      onAddNotification('Koneksi bermasalah', 'error');
    }
  };

  const handlePaste = async () => {
    if (!clipboardFile) return;
    const destPath = currentPath === '/' ? `/${clipboardFile.path.split('/').pop()}` : `${currentPath}/${clipboardFile.path.split('/').pop()}`;
    const action = clipboardFile.action === 'copy' ? 'copy' : 'move';

    try {
      const res = await fetch('/api/file/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action, src: clipboardFile.path, dest: destPath })
      });
      if (res.ok) {
        onAddNotification(`Paste berhasil dijalankan!`, 'success');
        setClipboardFile(null);
        fetchFiles(currentPath);
      } else {
        const data = await res.json();
        onAddNotification(data.error || 'Gagal paste', 'error');
      }
    } catch {
      onAddNotification('Koneksi gagal', 'error');
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const filteredFiles = files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  // Render proper icon based on type
  const renderIcon = (item: FileItem) => {
    if (item.isDirectory) return <Folder className="text-yellow-500 fill-yellow-500/20" size={18} />;
    const ext = item.name.split('.').pop()?.toLowerCase() || '';
    if (['zip', 'tar', 'gz', 'rar'].includes(ext)) return <FileArchive className="text-amber-600" size={18} />;
    if (['png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'].includes(ext)) return <FileImage className="text-purple-500" size={18} />;
    if (['js', 'ts', 'tsx', 'py', 'sh', 'json', 'yml', 'css', 'html', 'php', 'sql'].includes(ext)) return <FileCode className="text-blue-500" size={18} />;
    return <File className="text-gray-400" size={18} />;
  };

  return (
    <div id="vps-file-manager" className="flex flex-col xl:flex-row gap-6 h-full min-h-[600px] text-left">
      {/* Primary Files Panel */}
      <div className="flex-1 flex flex-col rounded-2xl glass-card border border-white/10 p-5 shadow-2xl relative overflow-hidden">
        {/* Header Action Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-4 border-b border-white/5">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 overflow-x-auto select-none py-1.5">
            <button 
              onClick={handleGoUp} 
              disabled={currentPath === '/'}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 transition-all text-gray-700 dark:text-gray-300"
            >
              <ArrowLeft size={14} />
            </button>
            <div className="flex items-center gap-1 font-mono text-xs text-gray-500 dark:text-gray-400">
              <span className="cursor-pointer hover:text-blue-500" onClick={() => fetchFiles('/')}>root</span>
              {currentPath.split('/').filter(Boolean).map((seg, i, arr) => (
                <React.Fragment key={i}>
                  <ChevronRight size={12} className="text-gray-500" />
                  <span 
                    className="cursor-pointer hover:text-blue-500 max-w-[120px] truncate"
                    onClick={() => {
                      const fullSeg = '/' + arr.slice(0, i + 1).join('/');
                      fetchFiles(fullSeg);
                    }}
                  >
                    {seg}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Search and hidden toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <input
                type="text"
                placeholder="Cari berkas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-48 pl-8 pr-3 py-1.5 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 focus:outline-none focus:border-blue-500 text-xs text-gray-700 dark:text-gray-200"
              />
              <Search className="absolute left-2.5 top-2.5 text-gray-400" size={12} />
            </div>

            <button
              onClick={() => setShowHidden(!showHidden)}
              className={`p-2 rounded-lg border text-xs flex items-center gap-1.5 transition-all ${
                showHidden 
                  ? 'bg-blue-500/20 border-blue-500/30 text-blue-400' 
                  : 'bg-black/10 dark:bg-white/5 border-white/10 text-gray-500 dark:text-gray-400 hover:bg-white/10'
              }`}
              title="Toggle berkas tersembunyi"
            >
              {showHidden ? <Eye size={12} /> : <EyeOff size={12} />}
              <span className="hidden md:inline">Hidden</span>
            </button>

            <button
              onClick={() => fetchFiles(currentPath)}
              className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 hover:bg-white/10 text-gray-500 dark:text-gray-400 transition-all"
            >
              <RefreshCw size={12} />
            </button>
          </div>
        </div>

        {/* Action button row */}
        <div className="flex flex-wrap items-center gap-2 py-3 border-b border-white/5">
          <button 
            onClick={() => setShowCreateModal('file')}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <FilePlus size={12} />
            <span>Buat Berkas</span>
          </button>
          <button 
            onClick={() => setShowCreateModal('dir')}
            className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <FolderPlus size={12} />
            <span>Folder Baru</span>
          </button>
          {clipboardFile && (
            <button
              onClick={handlePaste}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all animate-pulse"
            >
              <Check size={12} />
              <span>Paste ({clipboardFile.action === 'copy' ? 'Copy' : 'Move'})</span>
            </button>
          )}
        </div>

        {/* Directory Listing Grid */}
        <div className="flex-1 overflow-y-auto mt-2 h-[450px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full gap-2">
              <RefreshCw className="animate-spin text-blue-500" size={32} />
              <p className="text-xs text-gray-500">Membaca direktori VPS...</p>
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-12">
              <Folder size={48} className="opacity-35" />
              <p className="text-xs font-medium mt-3">Direktori kosong atau tidak ditemukan berkas cocok.</p>
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                  <th className="py-2 font-medium">Nama Berkas</th>
                  <th className="py-2 font-medium hidden md:table-cell">Ukuran</th>
                  <th className="py-2 font-medium hidden lg:table-cell">Permissions</th>
                  <th className="py-2 font-medium hidden lg:table-cell">Pemilik</th>
                  <th className="py-2 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredFiles.map((file, idx) => (
                  <tr 
                    key={idx}
                    onClick={() => setSelectedFile(file)}
                    className={`border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors ${
                      selectedFile?.path === file.path ? 'bg-blue-500/10 dark:bg-blue-500/5' : ''
                    }`}
                  >
                    <td className="py-2.5 flex items-center gap-2.5 max-w-[200px] sm:max-w-xs md:max-w-md truncate">
                      {renderIcon(file)}
                      <span 
                        className={`font-medium ${file.isDirectory ? 'text-yellow-600 dark:text-yellow-400' : 'text-gray-700 dark:text-gray-200'}`}
                        onDoubleClick={() => handleNavigate(file)}
                      >
                        {file.name}
                      </span>
                    </td>
                    <td className="py-2.5 text-gray-500 hidden md:table-cell">
                      {file.isDirectory ? '-' : formatSize(file.size)}
                    </td>
                    <td className="py-2.5 font-mono text-gray-500 hidden lg:table-cell">
                      {file.permissions}
                    </td>
                    <td className="py-2.5 text-gray-500 hidden lg:table-cell">
                      {file.owner}:{file.group}
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleOpenFilePreview(file); }}
                          className="p-1 text-gray-400 hover:text-blue-500 rounded hover:bg-white/5" 
                          title="Pratinjau"
                        >
                          <Eye size={12} />
                        </button>
                        {!file.isDirectory && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleOpenEditor(file); }}
                            className="p-1 text-gray-400 hover:text-yellow-500 rounded hover:bg-white/5" 
                            title="Edit"
                          >
                            <Edit2 size={12} />
                          </button>
                        )}
                        <button 
                          onClick={(e) => { e.stopPropagation(); setSelectedFile(file); setShowRenameModal(true); setRenameName(file.name); }}
                          className="p-1 text-gray-400 hover:text-purple-500 rounded hover:bg-white/5" 
                          title="Rename"
                        >
                          <MoreVertical size={12} />
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleDelete(file); }}
                          className="p-1 text-gray-400 hover:text-red-500 rounded hover:bg-white/5" 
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
          )}
        </div>
      </div>

      {/* Details & Drawer Side Panel */}
      <div className="w-full xl:w-80 flex flex-col gap-4">
        {selectedFile && (
          <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left">
            <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200 border-b border-white/5 pb-2">
              Detail Berkas
            </h3>
            
            <div className="flex flex-col items-center py-4">
              {renderIcon(selectedFile)}
              <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 mt-2 truncate w-full text-center">
                {selectedFile.name}
              </h4>
              <p className="text-[10px] text-gray-500 mt-0.5 truncate w-full text-center font-mono">
                {selectedFile.path}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 text-xs border-t border-white/5 pt-3">
              <div className="flex justify-between">
                <span className="text-gray-500">Jenis:</span>
                <span className="font-medium text-gray-700 dark:text-gray-300">{selectedFile.isDirectory ? 'Folder' : 'Berkas'}</span>
              </div>
              {!selectedFile.isDirectory && (
                <div className="flex justify-between">
                  <span className="text-gray-500">Ukuran:</span>
                  <span className="font-medium text-gray-700 dark:text-gray-300">{formatSize(selectedFile.size)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Hak Akses:</span>
                <button 
                  onClick={() => { setChmodValue('644'); setShowChmodModal(true); }}
                  className="font-mono font-semibold text-blue-500 hover:underline flex items-center gap-1"
                >
                  <ShieldAlert size={10} />
                  <span>{selectedFile.permissions}</span>
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Pemilik (Owner):</span>
                <button 
                  onClick={() => { setChownValue(`${selectedFile.owner}:${selectedFile.group}`); setShowChownModal(true); }}
                  className="font-medium text-purple-500 hover:underline flex items-center gap-1"
                >
                  <User size={10} />
                  <span>{selectedFile.owner}:{selectedFile.group}</span>
                </button>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Modifikasi:</span>
                <span className="text-gray-700 dark:text-gray-400">{selectedFile.mtime}</span>
              </div>
            </div>

            {/* Quick Actions drawer block */}
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-white/5 text-center">
              <button
                onClick={() => setClipboardFile({ path: selectedFile.path, action: 'copy' })}
                className="py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1 transition-all"
              >
                <Copy size={11} />
                <span>Salin</span>
              </button>
              <button
                onClick={() => setClipboardFile({ path: selectedFile.path, action: 'move' })}
                className="py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center justify-center gap-1 transition-all"
              >
                <Scissors size={11} />
                <span>Potong</span>
              </button>
              {selectedFile.name.endsWith('.zip') ? (
                <button
                  onClick={() => handleUnzip(selectedFile)}
                  className="py-1.5 rounded col-span-2 bg-amber-500/20 border border-amber-500/30 hover:bg-amber-500/30 text-xs font-semibold text-amber-500 flex items-center justify-center gap-1 transition-all"
                >
                  <FileArchive size={11} />
                  <span>Ekstrak ZIP</span>
                </button>
              ) : (
                <button
                  onClick={() => handleZip(selectedFile)}
                  className="py-1.5 rounded col-span-2 bg-blue-500/10 border border-blue-500/20 hover:bg-blue-500/20 text-xs font-semibold text-blue-500 flex items-center justify-center gap-1 transition-all"
                >
                  <FileArchive size={11} />
                  <span>Kompres ZIP</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Live Preview Pane */}
        {previewFile && (
          <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left flex-1 min-h-[250px] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Pratinjau</h3>
              <button onClick={() => setPreviewFile(null)} className="p-0.5 rounded hover:bg-white/10 text-gray-400">
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 overflow-auto font-mono text-[10px] mt-3 p-3 bg-black/40 rounded-xl leading-normal text-gray-300">
              {previewContent}
            </div>
          </div>
        )}
      </div>

      {/* Code Editor Fullscreen Dialog */}
      {editorFile && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl h-[550px] md:h-[650px] bg-slate-900 rounded-2xl border border-white/10 overflow-hidden shadow-2xl flex flex-col text-left">
            <div className="flex items-center justify-between px-6 py-4 bg-slate-950 border-b border-white/5 select-none">
              <div>
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <FileCode size={16} className="text-blue-500" />
                  <span>Editor Kode VPS: {editorFile.name}</span>
                </h3>
                <span className="text-[10px] text-gray-500 font-mono mt-0.5 block">{editorFile.path}</span>
              </div>
              <button 
                onClick={() => setEditorFile(null)}
                className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <textarea
              value={editorContent}
              onChange={(e) => setEditorContent(e.target.value)}
              className="flex-1 bg-slate-950 p-6 font-mono text-xs text-blue-400 focus:outline-none resize-none leading-relaxed overflow-y-auto"
            />

            <div className="px-6 py-3 bg-slate-950 border-t border-white/5 flex items-center justify-end gap-3">
              <button 
                onClick={() => setEditorFile(null)}
                className="px-4 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-gray-300 transition-all"
              >
                Batal
              </button>
              <button 
                onClick={handleSaveEditor}
                disabled={isEditorSaving}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-2 transition-all"
              >
                {isEditorSaving ? <RefreshCw className="animate-spin" size={12} /> : null}
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permissions chmod Dialog */}
      {showChmodModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-80 bg-slate-900 rounded-xl border border-white/10 p-5 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">chmod Permission Editor</h4>
            <p className="text-[11px] text-gray-400 mt-1">Masukkan nilai oktal (misal: 755, 644, 777).</p>
            <input
              type="text"
              value={chmodValue}
              maxLength={4}
              onChange={(e) => setChmodValue(e.target.value)}
              className="w-full mt-3 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 font-mono text-sm text-white"
            />
            <div className="flex justify-end gap-2.5 mt-4">
              <button onClick={() => setShowChmodModal(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button onClick={handleChmod} className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs text-white font-semibold">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* Owner chown Dialog */}
      {showChownModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-80 bg-slate-900 rounded-xl border border-white/10 p-5 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">chown Owner Editor</h4>
            <p className="text-[11px] text-gray-400 mt-1">Masukkan nama_user:nama_grup (misal: root:root atau nginx:nginx).</p>
            <input
              type="text"
              value={chownValue}
              onChange={(e) => setChownValue(e.target.value)}
              className="w-full mt-3 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 font-mono text-sm text-white"
            />
            <div className="flex justify-end gap-2.5 mt-4">
              <button onClick={() => setShowChownModal(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button onClick={handleChown} className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs text-white font-semibold">Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Dialog */}
      {showRenameModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-80 bg-slate-900 rounded-xl border border-white/10 p-5 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Ubah Nama Berkas</h4>
            <input
              type="text"
              value={renameName}
              onChange={(e) => setRenameName(e.target.value)}
              className="w-full mt-3 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 text-xs text-white"
            />
            <div className="flex justify-end gap-2.5 mt-4">
              <button onClick={() => setShowRenameModal(false)} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button onClick={handleRename} className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs text-white font-semibold">Ganti Nama</button>
            </div>
          </div>
        </div>
      )}

      {/* Create File/Folder Dialog */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-80 bg-slate-900 rounded-xl border border-white/10 p-5 shadow-2xl text-left">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              {showCreateModal === 'file' ? 'Buat Berkas Baru' : 'Buat Folder Baru'}
            </h4>
            <input
              type="text"
              placeholder={showCreateModal === 'file' ? 'nama_berkas.txt' : 'nama_folder'}
              value={createName}
              onChange={(e) => setCreateName(e.target.value)}
              className="w-full mt-3 px-3 py-1.5 bg-black/20 border border-white/10 rounded focus:outline-none focus:border-blue-500 text-xs text-white"
            />
            <div className="flex justify-end gap-2.5 mt-4">
              <button onClick={() => { setShowCreateModal(null); setCreateName(''); }} className="px-3 py-1.5 text-xs text-gray-400 hover:text-white">Batal</button>
              <button onClick={handleCreate} className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 rounded text-xs text-white font-semibold">Buat</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
