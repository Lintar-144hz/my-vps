import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard, Terminal as TerminalIcon, FolderOpen, Boxes, Settings, LogOut,
  Globe, Server, Database, Activity, UserCheck, ShieldCheck, Archive, ShieldAlert,
  Moon, Sun, Bell, User, Lock, RefreshCw, Search, FileText, CheckCircle, AlertCircle,
  Trash2, Plus, Play, Square, RotateCw, Check, Info, Shield, HelpCircle, X
} from 'lucide-react';

import { TRANSLATIONS } from './data';
import TerminalView from './components/TerminalView';
import FileManagerView from './components/FileManagerView';
import DockerManagerView from './components/DockerManagerView';
import { 
  VPSStatus, ServiceItem, DatabaseItem, WebsiteItem, 
  FirewallRule, LinuxUser, BackupItem, SystemNotification, ProcessItem, AuditLog, LoginHistory
} from './types';

export default function App() {
  // Authentication states
  const [authToken, setAuthToken] = useState<string>(() => localStorage.getItem('vps_token') || '');
  const [user, setUser] = useState<any>(() => {
    try {
      return JSON.parse(localStorage.getItem('vps_user') || 'null');
    } catch {
      return null;
    }
  });

  const [usernameInput, setUsernameInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [isLoginLoading, setIsLoginLoading] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string>('');

  // App Layout States
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [lang, setLang] = useState<'id' | 'en'>(() => (localStorage.getItem('vps_lang') as 'id' | 'en') || 'id');
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => localStorage.getItem('vps_theme') !== 'light');
  const [accentColor, setAccentColor] = useState<string>(() => localStorage.getItem('vps_accent') || 'blue');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // VPS Live Stats
  const [status, setStatus] = useState<VPSStatus | null>(null);
  const [processes, setProcesses] = useState<ProcessItem[]>([]);
  const [isProcessesLoading, setIsProcessesLoading] = useState<boolean>(false);
  
  // Managers States
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [isServicesLoading, setIsServicesLoading] = useState<boolean>(false);

  const [databases, setDatabases] = useState<DatabaseItem[]>([]);
  const [isDatabasesLoading, setIsDatabasesLoading] = useState<boolean>(false);
  const [dbNameInput, setDbNameInput] = useState<string>('');
  const [dbEngineInput, setDbEngineInput] = useState<'postgresql' | 'mysql'>('postgresql');
  const [sqlQueryInput, setSqlQueryInput] = useState<string>('SELECT * FROM pg_catalog.pg_tables;');
  const [sqlResult, setSqlResult] = useState<{ columns: string[]; rows: any[]; message?: string } | null>(null);
  const [isSqlRunning, setIsSqlRunning] = useState<boolean>(false);

  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [isWebsitesLoading, setIsWebsitesLoading] = useState<boolean>(false);
  const [webDomainInput, setWebDomainInput] = useState<string>('');
  const [webPathInput, setWebPathInput] = useState<string>('/var/www/my-domain');
  const [webTypeInput, setWebTypeInput] = useState<'static' | 'proxy' | 'nodejs'>('static');
  const [webPortInput, setWebPortInput] = useState<string>('http://localhost:3000');

  const [packages, setPackages] = useState<{ name: string; installed: boolean; version?: string }[]>([]);
  const [isPackagesLoading, setIsPackagesLoading] = useState<boolean>(false);

  const [firewall, setFirewall] = useState<{ rules: FirewallRule[]; status: string }>({ rules: [], status: 'inactive' });
  const [isFirewallLoading, setIsFirewallLoading] = useState<boolean>(false);
  const [fwPortInput, setFwPortInput] = useState<string>('80');
  const [fwProtoInput, setFwProtoInput] = useState<string>('tcp');
  const [fwIPInput, setFwIPInput] = useState<string>('');

  const [linuxUsers, setLinuxUsers] = useState<LinuxUser[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState<boolean>(false);
  const [usrUsernameInput, setUsrUsernameInput] = useState<string>('');
  const [usrPasswordInput, setUsrPasswordInput] = useState<string>('');
  const [usrKeyInput, setUsrKeyInput] = useState<string>('');

  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [isBackupsLoading, setIsBackupsLoading] = useState<boolean>(false);
  const [backupTypeInput, setBackupTypeInput] = useState<'folder' | 'database'>('folder');
  const [backupSourceInput, setBackupSourceInput] = useState<string>('/var/www');

  // Logs States
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([]);
  const [isLogsLoading, setIsLogsLoading] = useState<boolean>(false);

  // SSH settings config
  const [sshHost, setSshHost] = useState<string>('');
  const [sshPort, setSshPort] = useState<number>(22);
  const [sshUser, setSshUser] = useState<string>('');
  const [sshPass, setSshPass] = useState<string>('********');
  const [isSshSaving, setIsSshSaving] = useState<boolean>(false);

  // Notifications & Toast feedback system
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotificationMenu, setShowNotificationMenu] = useState<boolean>(false);
  const [toasts, setToasts] = useState<{ id: string; message: string; type: 'success' | 'error' | 'info' }[]>([]);

  // Translation helper
  const t = (key: keyof typeof TRANSLATIONS.id) => {
    return TRANSLATIONS[lang][key] || TRANSLATIONS.en[key] || String(key);
  };

  // Add toast helper
  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Math.random().toString(36).substr(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    
    // Auto clear toast in 4 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);

    // Save as persistent notification
    const newNotif: SystemNotification = {
      id: 'not_' + Date.now(),
      type: type === 'info' ? 'info' : type === 'success' ? 'success' : 'error',
      message,
      timestamp: new Date().toISOString(),
      read: false
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  // Apply visual dark/light themes on mount
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('vps_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('vps_theme', 'light');
    }
  }, [isDarkMode]);

  // Handle live statistics polling (React Query lightweight replacement)
  useEffect(() => {
    if (!authToken) return;

    const fetchStatus = async () => {
      try {
        const res = await fetch('/api/vps/status', {
          headers: { 'Authorization': `Bearer ${authToken}` }
        });
        if (res.status === 401 || res.status === 403) {
          handleLogout();
          return;
        }
        const data = await res.json();
        if (res.ok) {
          setStatus(data);
        }
      } catch (err) {
        console.error('Error polling stats:', err);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3500);

    return () => clearInterval(interval);
  }, [authToken]);

  // Load specific tab database/configurations
  useEffect(() => {
    if (!authToken) return;

    if (activeTab === 'dashboard') {
      fetchProcesses();
    } else if (activeTab === 'serviceManager') {
      fetchServices();
    } else if (activeTab === 'dbManager') {
      fetchDatabases();
    } else if (activeTab === 'webManager') {
      fetchWebsites();
    } else if (activeTab === 'pkgManager') {
      fetchPackages();
    } else if (activeTab === 'firewallManager') {
      fetchFirewallRules();
    } else if (activeTab === 'userManager') {
      fetchLinuxUsers();
    } else if (activeTab === 'backupManager') {
      fetchBackups();
    } else if (activeTab === 'auditLogs') {
      fetchLogs();
    } else if (activeTab === 'settings') {
      fetchSshConfig();
    }
  }, [activeTab, authToken]);

  // Auth Handling
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput || !passwordInput) return;
    setIsLoginLoading(true);
    setLoginError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: usernameInput, password: passwordInput })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('vps_token', data.token);
        localStorage.setItem('vps_user', JSON.stringify(data.user));
        setAuthToken(data.token);
        setUser(data.user);
        addToast('Sign in successful. Welcome to VPS Panel!', 'success');
      } else {
        setLoginError(data.error || 'Authentication failed.');
      }
    } catch {
      setLoginError('Could not contact authentication server.');
    } finally {
      setIsLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('vps_token');
    localStorage.removeItem('vps_user');
    setAuthToken('');
    setUser(null);
    addToast('Logged out of VPS Panel session.', 'info');
  };

  // Fetch API handlers
  const fetchProcesses = async () => {
    setIsProcessesLoading(true);
    try {
      const res = await fetch('/api/vps/processes', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) setProcesses(data);
    } catch {
      addToast('Gagal memuat list proses', 'error');
    } finally {
      setIsProcessesLoading(false);
    }
  };

  const fetchServices = async () => {
    setIsServicesLoading(true);
    try {
      const res = await fetch('/api/services/list', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}` 
        }
      });
      const data = await res.json();
      if (res.ok) setServices(data);
    } catch {
      addToast('Gagal memuat layanan systemd', 'error');
    } finally {
      setIsServicesLoading(false);
    }
  };

  const handleServiceAction = async (serviceName: string, action: string) => {
    try {
      const res = await fetch('/api/services/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ service: serviceName, action })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(`Layanan ${serviceName} berhasil di-${action}`, 'success');
        fetchServices();
      } else {
        addToast(data.error || 'Aksi layanan gagal', 'error');
      }
    } catch {
      addToast('Koneksi terputus', 'error');
    }
  };

  const fetchDatabases = async () => {
    setIsDatabasesLoading(true);
    try {
      const res = await fetch('/api/database/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok) setDatabases(data);
    } catch {
      addToast('Gagal memuat daftar database', 'error');
    } finally {
      setIsDatabasesLoading(false);
    }
  };

  const handleCreateDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dbNameInput.trim()) return;
    try {
      const res = await fetch('/api/database/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'create', engine: dbEngineInput, dbName: dbNameInput })
      });
      if (res.ok) {
        addToast(`Database ${dbNameInput} berhasil dibuat!`, 'success');
        setDbNameInput('');
        fetchDatabases();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal membuat database', 'error');
      }
    } catch {
      addToast('Gagal koneksi database', 'error');
    }
  };

  const handleDeleteDatabase = async (name: string, engine: 'postgresql' | 'mysql') => {
    if (!confirm(`Hapus database ${name}? Semua data akan musnah.`)) return;
    try {
      const res = await fetch('/api/database/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', engine, dbName: name })
      });
      if (res.ok) {
        addToast(`Database ${name} dihapus`, 'success');
        fetchDatabases();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menghapus database', 'error');
      }
    } catch {
      addToast('Koneksi terputus', 'error');
    }
  };

  const handleExecuteSql = async () => {
    if (!sqlQueryInput.trim()) return;
    setIsSqlRunning(true);
    setSqlResult(null);
    try {
      const res = await fetch('/api/database/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'execute_sql', engine: dbEngineInput, sql: sqlQueryInput })
      });
      const data = await res.json();
      if (res.ok) {
        addToast('Query SQL berhasil dieksekusi', 'success');
        
        // Parse simple table format output
        if (data.output) {
          const lines = data.output.split('\n').filter(Boolean);
          if (lines.length > 0) {
            setSqlResult({
              columns: ['SQL Execution Output Detail'],
              rows: lines.map((l: string) => [l])
            });
          } else {
            setSqlResult({ columns: [], rows: [], message: 'Query OK, 0 rows affected.' });
          }
        } else {
          setSqlResult({ columns: [], rows: [], message: 'Query executed successfully.' });
        }
      } else {
        addToast(data.error || 'SQL Error', 'error');
      }
    } catch {
      addToast('Koneksi SQL error', 'error');
    } finally {
      setIsSqlRunning(false);
    }
  };

  const fetchWebsites = async () => {
    setIsWebsitesLoading(true);
    try {
      const res = await fetch('/api/website/list', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) setWebsites(data);
    } catch {
      addToast('Gagal memuat daftar situs web', 'error');
    } finally {
      setIsWebsitesLoading(false);
    }
  };

  const handleAddWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!webDomainInput.trim() || !webPathInput.trim()) return;
    try {
      const res = await fetch('/api/website/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          action: 'add',
          domain: webDomainInput,
          rootPath: webPathInput,
          type: webTypeInput,
          portOrTarget: webPortInput
        })
      });
      if (res.ok) {
        addToast(`Website ${webDomainInput} berhasil ditambahkan ke Nginx!`, 'success');
        setWebDomainInput('');
        fetchWebsites();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menambahkan website', 'error');
      }
    } catch {
      addToast('Koneksi website error', 'error');
    }
  };

  const handleToggleSSL = async (id: string) => {
    addToast('Meminta Let\'s Encrypt SSL. Harap tunggu...', 'info');
    try {
      const res = await fetch('/api/website/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'toggle_ssl', id })
      });
      if (res.ok) {
        addToast('Sertifikat SSL SSL Let\'s Encrypt berhasil dipasang!', 'success');
        fetchWebsites();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal memasang SSL', 'error');
      }
    } catch {
      addToast('Koneksi terputus', 'error');
    }
  };

  const handleDeleteWebsite = async (id: string) => {
    if (!confirm('Hapus konfigurasi website ini?')) return;
    try {
      const res = await fetch('/api/website/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', id })
      });
      if (res.ok) {
        addToast('Website dihapus dari Nginx', 'success');
        fetchWebsites();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menghapus', 'error');
      }
    } catch {
      addToast('Koneksi gagal', 'error');
    }
  };

  const fetchPackages = async () => {
    setIsPackagesLoading(true);
    try {
      const res = await fetch('/api/packages/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok) setPackages(data);
    } catch {
      addToast('Gagal memuat list paket Linux', 'error');
    } finally {
      setIsPackagesLoading(false);
    }
  };

  const handleInstallPackage = async (name: string, action: 'install' | 'uninstall') => {
    addToast(`Menugaskan server untuk ${action} ${name}...`, 'info');
    try {
      const res = await fetch('/api/packages/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action, packageName: name })
      });
      if (res.ok) {
        addToast(`Tugas ${action} ${name} berhasil didaftarkan di sistem.`, 'success');
        setTimeout(fetchPackages, 4000); // Poll again soon
      } else {
        const data = await res.json();
        addToast(data.error || 'Operasi paket gagal', 'error');
      }
    } catch {
      addToast('Koneksi server gagal', 'error');
    }
  };

  const fetchFirewallRules = async () => {
    setIsFirewallLoading(true);
    try {
      const res = await fetch('/api/firewall/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok) setFirewall(data);
    } catch {
      addToast('Gagal memuat aturan firewall UFW', 'error');
    } finally {
      setIsFirewallLoading(false);
    }
  };

  const handleAddFirewallRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fwPortInput) return;
    try {
      const res = await fetch('/api/firewall/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          action: 'add',
          port: fwPortInput,
          protocol: fwProtoInput,
          fromIP: fwIPInput
        })
      });
      if (res.ok) {
        addToast(`Port ${fwPortInput}/${fwProtoInput} sukses dibuka!`, 'success');
        setFwPortInput('80');
        setFwIPInput('');
        fetchFirewallRules();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menambah aturan firewall', 'error');
      }
    } catch {
      addToast('Koneksi terputus', 'error');
    }
  };

  const handleToggleFirewall = async (action: 'enable' | 'disable') => {
    try {
      const res = await fetch('/api/firewall/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action })
      });
      if (res.ok) {
        addToast(`Firewall UFW berhasil di-${action}`, 'success');
        fetchFirewallRules();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal mengubah firewall', 'error');
      }
    } catch {
      addToast('Koneksi firewall error', 'error');
    }
  };

  const handleDeleteFirewallRule = async (ruleId: string) => {
    if (!confirm(`Hapus aturan firewall nomor [${ruleId}]?`)) return;
    try {
      const res = await fetch('/api/firewall/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', ruleId })
      });
      if (res.ok) {
        addToast('Aturan firewall dihapus', 'success');
        fetchFirewallRules();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menghapus aturan', 'error');
      }
    } catch {
      addToast('Koneksi gagal', 'error');
    }
  };

  const fetchLinuxUsers = async () => {
    setIsUsersLoading(true);
    try {
      const res = await fetch('/api/users/list', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        }
      });
      const data = await res.json();
      if (res.ok) setLinuxUsers(data);
    } catch {
      addToast('Gagal memuat daftar pengguna Linux', 'error');
    } finally {
      setIsUsersLoading(false);
    }
  };

  const handleCreateLinuxUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usrUsernameInput.trim()) return;
    try {
      const res = await fetch('/api/users/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          action: 'create',
          username: usrUsernameInput,
          password: usrPasswordInput,
          sshKey: usrKeyInput
        })
      });
      if (res.ok) {
        addToast(`Akun user Linux ${usrUsernameInput} berhasil dibuat!`, 'success');
        setUsrUsernameInput('');
        setUsrPasswordInput('');
        setUsrKeyInput('');
        fetchLinuxUsers();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal membuat user', 'error');
      }
    } catch {
      addToast('Koneksi user error', 'error');
    }
  };

  const handleDeleteLinuxUser = async (username: string) => {
    if (!confirm(`Hapus akun user ${username} beserta directory home nya?`)) return;
    try {
      const res = await fetch('/api/users/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', username })
      });
      if (res.ok) {
        addToast(`User ${username} sukses dihapus.`, 'success');
        fetchLinuxUsers();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menghapus', 'error');
      }
    } catch {
      addToast('Koneksi terputus', 'error');
    }
  };

  const fetchBackups = async () => {
    setIsBackupsLoading(true);
    try {
      const res = await fetch('/api/backup/list', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) setBackups(data);
    } catch {
      addToast('Gagal memuat list cadangan', 'error');
    } finally {
      setIsBackupsLoading(false);
    }
  };

  const handleCreateBackup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupSourceInput.trim()) return;
    try {
      const res = await fetch('/api/backup/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'create', type: backupTypeInput, source: backupSourceInput })
      });
      if (res.ok) {
        addToast(`Pencadangan manual untuk ${backupSourceInput} sukses diluncurkan!`, 'success');
        setBackupSourceInput('/var/www');
        fetchBackups();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal meluncurkan pencadangan', 'error');
      }
    } catch {
      addToast('Koneksi cadangan gagal', 'error');
    }
  };

  const handleDeleteBackup = async (id: string) => {
    try {
      const res = await fetch('/api/backup/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ action: 'delete', id })
      });
      if (res.ok) {
        addToast('Arsip cadangan dihapus', 'success');
        fetchBackups();
      }
    } catch {
      addToast('Gagal menghapus', 'error');
    }
  };

  const fetchLogs = async () => {
    setIsLogsLoading(true);
    try {
      const res = await fetch('/api/auth/logs', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        setAuditLogs(data.auditLogs || []);
        setLoginHistory(data.loginHistory || []);
      }
    } catch {
      addToast('Gagal memuat audit logs keamanan', 'error');
    } finally {
      setIsLogsLoading(false);
    }
  };

  const fetchSshConfig = async () => {
    try {
      const res = await fetch('/api/vps/config', {
        headers: { 'Authorization': `Bearer ${authToken}` }
      });
      const data = await res.json();
      if (res.ok) {
        setSshHost(data.host || '');
        setSshPort(data.port || 22);
        setSshUser(data.username || '');
        setSshPass('********');
      }
    } catch {}
  };

  const handleSaveSsh = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSshSaving(true);
    try {
      const res = await fetch('/api/vps/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          host: sshHost,
          port: Number(sshPort),
          username: sshUser,
          password: sshPass
        })
      });
      if (res.ok) {
        addToast('Koneksi SSH berhasil diperbarui & dimuat ulang!', 'success');
        fetchSshConfig();
      } else {
        const data = await res.json();
        addToast(data.error || 'Gagal menyimpan config', 'error');
      }
    } catch {
      addToast('Gagal menyimpan koneksi', 'error');
    } finally {
      setIsSshSaving(false);
    }
  };

  // Color dynamic accent bindings
  const getAccentClass = () => {
    if (accentColor === 'emerald') return { bg: 'bg-emerald-600 hover:bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500/20', focus: 'focus:border-emerald-500', textGlow: 'text-emerald-400' };
    if (accentColor === 'orange') return { bg: 'bg-orange-600 hover:bg-orange-500', text: 'text-orange-500', border: 'border-orange-500/20', focus: 'focus:border-orange-500', textGlow: 'text-orange-400' };
    if (accentColor === 'red') return { bg: 'bg-red-600 hover:bg-red-500', text: 'text-red-500', border: 'border-red-500/20', focus: 'focus:border-red-500', textGlow: 'text-red-400' };
    return { bg: 'bg-blue-600 hover:bg-blue-500', text: 'text-blue-500', border: 'border-blue-500/20', focus: 'focus:border-blue-500', textGlow: 'text-blue-400' };
  };

  const c = getAccentClass();

  // If NOT authenticated, render Login Page
  if (!authToken) {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
        {/* Glow ambient background items */}
        <div className="absolute w-[400px] h-[400px] bg-blue-500/10 rounded-full blur-[100px] -top-20 -left-20 pointer-events-none" />
        <div className="absolute w-[350px] h-[350px] bg-purple-500/10 rounded-full blur-[90px] -bottom-20 -right-20 pointer-events-none" />

        <div className="w-full max-w-md rounded-2xl glass-card border border-white/10 p-8 shadow-2xl relative z-10 text-center">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-500/15 border border-blue-500/30 rounded-2xl glow-point">
              <Server size={32} className="text-blue-400" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold font-display tracking-tight text-white">{t('loginTitle')}</h2>
          <p className="text-xs text-gray-400 mt-2 leading-relaxed">{t('loginSubtitle')}</p>

          <form onSubmit={handleLogin} className="mt-6 flex flex-col gap-4 text-left">
            <div>
              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1.5">
                <User size={10} />
                <span>{t('username')}</span>
              </label>
              <input
                type="text"
                placeholder="admin"
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full mt-1.5 px-4 py-2.5 rounded-xl bg-black/25 border border-white/10 focus:outline-none focus:border-blue-500 text-sm font-mono text-white transition-all"
                required
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider flex items-center gap-1.5">
                <Lock size={10} />
                <span>{t('password')}</span>
              </label>
              <input
                type="password"
                placeholder="admin123"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full mt-1.5 px-4 py-2.5 rounded-xl bg-black/25 border border-white/10 focus:outline-none focus:border-blue-500 text-sm font-mono text-white transition-all"
                required
              />
            </div>

            {loginError && (
              <div className="p-3 rounded-lg bg-red-500/15 border border-red-500/20 text-xs text-red-400 flex items-center gap-2">
                <AlertCircle size={14} />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoginLoading}
              className="w-full mt-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg"
            >
              {isLoginLoading ? <RefreshCw className="animate-spin" size={16} /> : null}
              <span>{t('signin')}</span>
            </button>
          </form>

          {/* Quick Demo Assist Button */}
          <div className="mt-5 border-t border-white/5 pt-4">
            <button
              onClick={() => {
                setUsernameInput('admin');
                setPasswordInput('admin123');
                addToast('Demo credentials prefilled. Click Sign In.', 'info');
              }}
              className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-400 hover:text-white flex items-center gap-1.5 mx-auto transition-all"
            >
              <HelpCircle size={12} />
              <span>{t('demoCredentials')} (admin/admin123)</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Renders beautiful responsive SVG metrics history lines
  const renderSVGHistoryChart = (metricKey: 'cpu' | 'ram' | 'disk', colorHex: string, label: string) => {
    const history = status?.history || [];
    if (history.length < 2) return <div className="text-xs text-gray-500 h-28 flex items-center justify-center">Memulai polling statistik...</div>;
    
    const width = 500;
    const height = 120;
    const padding = 15;
    
    const maxVal = 100;
    const pointsCount = history.length;
    
    const pointsStr = history.map((pt, i) => {
      const val = pt[metricKey] as number;
      const x = padding + (i / (pointsCount - 1)) * (width - padding * 2);
      const y = height - padding - (val / maxVal) * (height - padding * 2);
      return `${x},${y}`;
    }).join(' ');

    const fillPointsStr = `${padding},${height - padding} ${pointsStr} ${width - padding},${height - padding}`;

    return (
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-28 overflow-visible">
          <defs>
            <linearGradient id={`grad-${metricKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colorHex} stopOpacity="0.3" />
              <stop offset="100%" stopColor={colorHex} stopOpacity="0.0" />
            </linearGradient>
          </defs>
          {/* Grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          <line x1={padding} y1={height / 2} x2={width - padding} y2={height / 2} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
          
          {/* Shaded Area */}
          <polygon points={fillPointsStr} fill={`url(#grad-${metricKey})`} />
          
          {/* Chart Curve */}
          <polyline points={pointsStr} fill="none" stroke={colorHex} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          
          {/* Active node dot */}
          {history.length > 0 && (
            <circle 
              cx={padding + (history.length - 1) / (pointsCount - 1) * (width - padding * 2)}
              cy={height - padding - (history[history.length - 1][metricKey] as number / maxVal) * (height - padding * 2)}
              r={4}
              fill={colorHex}
              className="animate-ping"
            />
          )}
        </svg>
        <div className="flex justify-between font-mono text-[9px] text-gray-400 mt-1">
          <span>{history[0]?.time || '00:00'}</span>
          <span>{history[history.length - 1]?.time || 'Now'}</span>
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? 'dark bg-[#050507] text-[#e2e8f0]' : 'bg-slate-100 text-slate-800'} flex flex-col font-sans transition-colors duration-200`}>
      
      {/* Toast Overlay notification queue */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm select-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-start gap-3 p-4 rounded-xl border shadow-2xl backdrop-blur-md transition-all animate-bounce ${
              toast.type === 'success' 
                ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-400' 
                : toast.type === 'error' 
                ? 'bg-red-500/15 border-red-500/20 text-red-400' 
                : 'bg-blue-500/15 border-blue-500/20 text-blue-400'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            <p className="text-xs font-semibold text-left">{toast.message}</p>
          </div>
        ))}
      </div>

      {/* Main Panel Shell Frame */}
      <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
        
        {/* Responsive Sidebar */}
        <aside className={`w-64 shrink-0 glass-card border-r border-white/10 flex flex-col h-full lg:translate-x-0 transition-transform duration-200 z-30 fixed lg:relative ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          {/* Panel Brand Title */}
          <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-xl bg-blue-500/10 border border-blue-500/20`}>
                <Server size={18} className="text-blue-500" />
              </div>
              <div className="text-left select-none">
                <h1 className="font-display font-bold text-sm tracking-tight text-slate-900 dark:text-white">Professional VPS</h1>
                <span className="text-[10px] font-semibold text-blue-500 tracking-widest uppercase">Admin Panel</span>
              </div>
            </div>
            
            <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden p-1 rounded hover:bg-white/5">
              <X size={16} />
            </button>
          </div>

          {/* Sidebar Menu Scroll Area */}
          <nav className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-1.5 select-none text-left">
            {[
              { id: 'dashboard', label: t('dashboard'), icon: LayoutDashboard },
              { id: 'terminal', label: t('terminal'), icon: TerminalIcon },
              { id: 'fileManager', label: t('fileManager'), icon: FolderOpen },
              { id: 'dockerManager', label: t('dockerManager'), icon: Boxes },
              { id: 'serviceManager', label: t('serviceManager'), icon: Activity },
              { id: 'dbManager', label: t('dbManager'), icon: Database },
              { id: 'webManager', label: t('webManager'), icon: Globe },
              { id: 'pkgManager', label: t('pkgManager'), icon: Server },
              { id: 'firewallManager', label: t('firewallManager'), icon: ShieldAlert },
              { id: 'userManager', label: t('userManager'), icon: UserCheck },
              { id: 'backupManager', label: t('backupManager'), icon: Archive },
              { id: 'auditLogs', label: t('auditLogs'), icon: ShieldCheck },
              { id: 'settings', label: t('settings'), icon: Settings }
            ].map((item) => {
              const Icon = item.icon;
              const isSelected = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all border ${
                    isSelected 
                      ? 'bg-blue-600/20 text-blue-500 dark:text-blue-400 border-blue-500/35 shadow-[0_0_10px_rgba(59,130,246,0.15)] font-bold' 
                      : 'text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-900 dark:hover:text-gray-200 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Icon size={14} className={isSelected ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400'} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Log Out Button */}
          <div className="p-4 border-t border-white/5">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-all text-left"
            >
              <LogOut size={14} />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </aside>

        {/* Core Main View Section */}
        <div className="flex-1 flex flex-col h-full overflow-hidden">
          
          {/* Top Panel Global Header */}
          <header className="h-16 shrink-0 glass-card border-b border-white/10 px-6 flex items-center justify-between z-20">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden p-1.5 rounded-lg bg-white/5 border border-white/10"
              >
                <LayoutDashboard size={16} />
              </button>
              
              <div className="text-left">
                <span className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Server Target</span>
                <div className="flex items-center gap-1.5 font-mono text-xs font-semibold text-gray-700 dark:text-gray-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  <span>{status?.hostname || 'Connecting...'}</span>
                  <span className="text-gray-500">({status?.os || 'Ubuntu VPS'})</span>
                </div>
              </div>
            </div>

            {/* Quick settings, theme, notifications toolbar */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="p-2 rounded-xl bg-black/10 dark:bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-500 dark:text-gray-400"
              >
                {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
              </button>

              {/* Languages */}
              <button
                onClick={() => {
                  const n = lang === 'id' ? 'en' : 'id';
                  setLang(n);
                  localStorage.setItem('vps_lang', n);
                  addToast(`Bahasa diubah ke: ${n.toUpperCase()}`, 'info');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-black/10 dark:bg-white/5 border border-white/10 hover:bg-white/10 text-[10px] font-bold uppercase transition-all tracking-wider"
              >
                {lang}
              </button>

              {/* Notification System Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowNotificationMenu(!showNotificationMenu)}
                  className="p-2 rounded-xl bg-black/10 dark:bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-500 dark:text-gray-400 relative"
                >
                  <Bell size={14} />
                  {notifications.filter(n => !n.read).length > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </button>
                {showNotificationMenu && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl glass-card border border-white/10 shadow-2xl p-4 z-40 text-left">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider pb-2 border-b border-white/5">Notifikasi Sistem</h4>
                    <div className="max-h-60 overflow-y-auto flex flex-col gap-2.5 mt-3">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-gray-500 text-center py-4">Belum ada notifikasi.</p>
                      ) : (
                        notifications.map((n) => (
                          <div key={n.id} className="p-2.5 rounded-lg bg-white/5 border border-white/5 text-[11px]">
                            <p className="font-semibold text-gray-700 dark:text-gray-300">{n.message}</p>
                            <span className="text-[9px] text-gray-500 block mt-1 font-mono">{new Date(n.timestamp).toLocaleTimeString()}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Profile card dropdown */}
              <div className="flex items-center gap-2.5 pl-3 border-l border-white/10">
                <div className="w-8 h-8 rounded-full bg-blue-500/25 border border-blue-500/30 flex items-center justify-center font-display text-xs font-bold uppercase tracking-wider text-blue-400">
                  {user?.username?.[0] || 'A'}
                </div>
                <div className="hidden md:block text-left">
                  <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200">{user?.username || 'Administrator'}</h4>
                  <span className="text-[9px] font-mono font-semibold text-gray-500 uppercase">{user?.role || 'Admin'}</span>
                </div>
              </div>
            </div>
          </header>

          {/* Page content scroll container */}
          <main className="flex-1 overflow-y-auto p-6 relative">
            
            {/* VIEW 1: DASHBOARD OVERVIEW */}
            {activeTab === 'dashboard' && (
              <div id="vps-dashboard-tab" className="flex flex-col gap-6 animate-fade">
                
                {/* Stats row cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                  
                  {/* Card CPU */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-lg flex items-center justify-between">
                    <div className="text-left">
                      <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{t('cpu')}</span>
                      <h3 className="text-2xl font-bold font-display mt-1 text-gray-900 dark:text-white">
                        {status ? `${status.cpuUsage}%` : '0.0%'}
                      </h3>
                      <p className="text-[9px] text-gray-500 mt-1.5 truncate max-w-[130px]">{status?.cpuModel || 'Processor Cores'}</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-500">
                      <LayoutDashboard size={20} />
                    </div>
                  </div>

                  {/* Card RAM */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-lg flex items-center justify-between">
                    <div className="text-left">
                      <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{t('ram')}</span>
                      <h3 className="text-2xl font-bold font-display mt-1 text-gray-900 dark:text-white">
                        {status ? `${status.ramUsage}%` : '0.0%'}
                      </h3>
                      <p className="text-[9px] text-gray-500 mt-1.5">
                        {status ? `${status.ramUsed} MB / ${status.ramTotal} MB` : '0 / 0 MB'}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                      <Activity size={20} />
                    </div>
                  </div>

                  {/* Card Disk */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-lg flex items-center justify-between">
                    <div className="text-left">
                      <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{t('disk')}</span>
                      <h3 className="text-2xl font-bold font-display mt-1 text-gray-900 dark:text-white">
                        {status ? `${status.diskUsage}%` : '0.0%'}
                      </h3>
                      <p className="text-[9px] text-gray-500 mt-1.5">
                        {status ? `${status.diskUsed} GB / ${status.diskTotal} GB` : '0 / 0 GB'}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500">
                      <FolderOpen size={20} />
                    </div>
                  </div>

                  {/* Card Net / Uptime info */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-lg flex items-center justify-between">
                    <div className="text-left">
                      <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">{t('network')}</span>
                      <h3 className="text-sm font-semibold font-mono mt-1 text-gray-900 dark:text-white">
                        ▲ {status?.netOutSec || 0} KB/s
                      </h3>
                      <h3 className="text-sm font-semibold font-mono mt-0.5 text-gray-900 dark:text-white">
                        ▼ {status?.netInSec || 0} KB/s
                      </h3>
                      <p className="text-[9px] text-gray-500 mt-1 font-semibold">{t('uptime')}: {status?.uptime || 'N/A'}</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-purple-500">
                      <Globe size={20} />
                    </div>
                  </div>

                </div>

                {/* Performance Charts Panel Grid */}
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  
                  {/* CPU Area */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">{t('cpu')} (%)</h3>
                    <div className="mt-4">
                      {renderSVGHistoryChart('cpu', '#3b82f6', 'CPU')}
                    </div>
                  </div>

                  {/* RAM Area */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">{t('ram')} (%)</h3>
                    <div className="mt-4">
                      {renderSVGHistoryChart('ram', '#10b981', 'RAM')}
                    </div>
                  </div>

                  {/* Combined Load, Online user counters */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left flex flex-col justify-between">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-4">{t('load')} & Status</h3>
                      
                      <div className="flex flex-col gap-3 text-xs">
                        <div className="flex justify-between border-b border-white/5 pb-2">
                          <span className="text-gray-500">Load Average (1/5/15m):</span>
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {status?.loadAvg?.join(', ') || '0.00, 0.00, 0.00'}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-white/5 pb-2">
                          <span className="text-gray-500">{t('processes')}:</span>
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {status?.runningProcessesCount || 0}
                          </span>
                        </div>
                        <div className="flex justify-between border-b border-white/5 pb-2">
                          <span className="text-gray-500">{t('usersOnline')}:</span>
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {status?.onlineUsersCount || 0}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">{t('temp')}:</span>
                          <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                            {status?.temperature !== null ? `${status.temperature}°C` : '41.2°C'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-3 flex items-center gap-2.5 mt-4">
                      <CheckCircle className="text-emerald-500" size={16} />
                      <p className="text-[10px] text-gray-500 text-left leading-normal">
                        Koneksi terenkripsi SSH berjalan mulus ke <code className="font-mono text-gray-800 dark:text-gray-300">root@hayabusa.proxy.rlwy.net:56865</code>.
                      </p>
                    </div>
                  </div>

                </div>

                {/* Processes Table */}
                <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left">
                  <div className="flex items-center justify-between mb-4 border-b border-white/5 pb-2">
                    <h3 className="font-display font-semibold text-sm text-gray-800 dark:text-white">
                      {t('runningProcesses')}
                    </h3>
                    <button 
                      onClick={fetchProcesses}
                      disabled={isProcessesLoading}
                      className="p-1.5 rounded-lg bg-black/10 dark:bg-white/5 text-gray-500 dark:text-gray-400 hover:bg-white/10"
                    >
                      <RefreshCw size={12} className={isProcessesLoading ? 'animate-spin' : ''} />
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto">
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="text-gray-500 border-b border-white/5 pb-2">
                          <th className="py-1.5">PID</th>
                          <th className="py-1.5">USER</th>
                          <th className="py-1.5">CPU%</th>
                          <th className="py-1.5">MEM%</th>
                          <th className="py-1.5">COMMAND</th>
                        </tr>
                      </thead>
                      <tbody>
                        {processes.map((proc, i) => (
                          <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="py-2 text-blue-400 font-semibold">{proc.pid}</td>
                            <td className="py-2 text-gray-600 dark:text-gray-400">{proc.user}</td>
                            <td className="py-2 text-emerald-400 font-bold">{proc.cpu}%</td>
                            <td className="py-2 text-gray-500">{proc.mem}%</td>
                            <td className="py-2 text-gray-700 dark:text-gray-300 truncate max-w-sm" title={proc.command}>
                              {proc.command}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* VIEW 2: INTERACTIVE TERMINAL */}
            {activeTab === 'terminal' && (
              <TerminalView authToken={authToken} onAddNotification={addToast} />
            )}

            {/* VIEW 3: FILE MANAGER */}
            {activeTab === 'fileManager' && (
              <FileManagerView authToken={authToken} onAddNotification={addToast} />
            )}

            {/* VIEW 4: DOCKER MANAGER */}
            {activeTab === 'dockerManager' && (
              <DockerManagerView authToken={authToken} onAddNotification={addToast} />
            )}

            {/* VIEW 5: SERVICES MANAGER (SYSTEMD) */}
            {activeTab === 'serviceManager' && (
              <div id="vps-services-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Layanan Systemd VPS</h3>
                    <p className="text-xs text-gray-500 mt-1">Status dan kontrol daemons sistem Linux.</p>
                  </div>
                  <button 
                    onClick={fetchServices}
                    className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500 dark:text-gray-400 hover:bg-white/10 transition-all"
                  >
                    <RefreshCw size={13} className={isServicesLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {services.map((svc, i) => (
                    <div key={i} className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold font-mono text-gray-800 dark:text-white">{svc.name}</h4>
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            svc.status === 'active' 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-red-500/15 text-red-400 border border-red-500/20'
                          }`}>
                            {svc.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">{svc.description}</p>
                      </div>

                      <div className="flex flex-col gap-2 mt-4 border-t border-white/5 pt-3">
                        <div className="flex justify-between text-[11px] text-gray-400">
                          <span>Auto Boot (Enabled):</span>
                          <span className="font-semibold text-gray-600 dark:text-gray-300">{svc.enabled ? 'YA' : 'TIDAK'}</span>
                        </div>
                        
                        <div className="grid grid-cols-3 gap-1.5 mt-2 text-center">
                          {svc.status === 'active' ? (
                            <button
                              onClick={() => handleServiceAction(svc.name, 'stop')}
                              className="py-1 rounded bg-red-500/15 text-red-400 text-[10px] font-bold hover:bg-red-500/25 transition-all"
                            >
                              OFF
                            </button>
                          ) : (
                            <button
                              onClick={() => handleServiceAction(svc.name, 'start')}
                              className="py-1 rounded bg-emerald-500/15 text-emerald-400 text-[10px] font-bold hover:bg-emerald-500/25 transition-all"
                            >
                              ON
                            </button>
                          )}
                          <button
                            onClick={() => handleServiceAction(svc.name, 'restart')}
                            className="py-1 rounded bg-blue-500/15 text-blue-400 text-[10px] font-bold hover:bg-blue-500/25 transition-all"
                          >
                            RESTART
                          </button>
                          {svc.enabled ? (
                            <button
                              onClick={() => handleServiceAction(svc.name, 'disable')}
                              className="py-1 rounded bg-white/5 hover:bg-white/10 text-gray-400 text-[10px] font-semibold"
                              title="Disable boot launch"
                            >
                              DISABLE
                            </button>
                          ) : (
                            <button
                              onClick={() => handleServiceAction(svc.name, 'enable')}
                              className="py-1 rounded bg-white/5 hover:bg-white/10 text-gray-400 text-[10px] font-semibold"
                              title="Enable boot launch"
                            >
                              ENABLE
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 6: DATABASE MANAGER */}
            {activeTab === 'dbManager' && (
              <div id="vps-databases-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Kelola Basis Data</h3>
                    <p className="text-xs text-gray-500 mt-1">Sistem manajemen database PostgreSQL dan MySQL.</p>
                  </div>
                  <button onClick={fetchDatabases} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isDatabasesLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left Column: Create Form and database grids */}
                  <div className="lg:col-span-1 flex flex-col gap-6">
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Buat DB Baru</h4>
                      
                      <form onSubmit={handleCreateDatabase} className="flex flex-col gap-4 text-xs">
                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Database Engine</label>
                          <select 
                            value={dbEngineInput}
                            onChange={(e) => setDbEngineInput(e.target.value as any)}
                            className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-700 dark:text-gray-200"
                          >
                            <option value="postgresql">PostgreSQL</option>
                            <option value="mysql">MySQL</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Nama Database</label>
                          <input 
                            type="text"
                            placeholder="my_vps_database"
                            value={dbNameInput}
                            onChange={(e) => setDbNameInput(e.target.value)}
                            className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                          />
                        </div>

                        <button type="submit" className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg mt-2 transition-all">
                          Buat Database
                        </button>
                      </form>
                    </div>

                    {/* Lists table */}
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Database Terdeteksi</h4>
                      
                      <div className="max-h-64 overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 border-b border-white/5 pb-1 text-left">
                              <th className="py-1">Nama</th>
                              <th className="py-1">Ukuran</th>
                              <th className="py-1 text-right">Hapus</th>
                            </tr>
                          </thead>
                          <tbody>
                            {databases.map((db, i) => (
                              <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                                <td className="py-2 font-mono font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[120px]" title={db.name}>{db.name}</td>
                                <td className="py-2 text-gray-500 font-mono text-[10px]">{db.size} ({db.engine})</td>
                                <td className="py-2 text-right">
                                  <button onClick={() => handleDeleteDatabase(db.name, db.engine)} className="p-1 text-gray-400 hover:text-red-500 rounded">
                                    <Trash2 size={12} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* SQL Query Console right panel */}
                  <div className="lg:col-span-2 rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col h-full min-h-[400px]">
                    <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-4">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">Konsol SQL Editor</h4>
                      <select 
                        value={dbEngineInput}
                        onChange={(e) => setDbEngineInput(e.target.value as any)}
                        className="px-2 py-1 bg-black/10 dark:bg-white/5 border border-white/10 rounded font-bold text-[10px]"
                      >
                        <option value="postgresql">Postgres Console</option>
                        <option value="mysql">MySQL Console</option>
                      </select>
                    </div>

                    <textarea
                      value={sqlQueryInput}
                      onChange={(e) => setSqlQueryInput(e.target.value)}
                      className="w-full h-32 p-4 bg-slate-950 rounded-xl font-mono text-xs text-blue-400 focus:outline-none focus:ring-0 border border-white/5 resize-none leading-relaxed"
                    />

                    <div className="flex justify-end gap-3 mt-3">
                      <button 
                        onClick={handleExecuteSql}
                        disabled={isSqlRunning}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all shadow"
                      >
                        {isSqlRunning ? <RefreshCw className="animate-spin" size={12} /> : null}
                        <span>Jalankan Query (Exec)</span>
                      </button>
                    </div>

                    {/* Results panel block */}
                    {sqlResult && (
                      <div className="flex-1 mt-4 p-4 bg-slate-950 rounded-xl overflow-auto border border-white/5 flex flex-col font-mono text-[10px] text-emerald-400 text-left">
                        {sqlResult.message && <p className="text-gray-400">{sqlResult.message}</p>}
                        
                        {sqlResult.rows.length > 0 && (
                          <table className="w-full">
                            <thead>
                              <tr className="border-b border-white/10 text-emerald-300">
                                {sqlResult.columns.map((c, i) => <th key={i} className="py-1 font-semibold">{c}</th>)}
                              </tr>
                            </thead>
                            <tbody>
                              {sqlResult.rows.map((row, i) => (
                                <tr key={i} className="border-b border-white/5">
                                  {row.map((cell: any, ci: number) => (
                                    <td key={ci} className="py-1 truncate max-w-xs">{String(cell)}</td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* VIEW 7: WEBSITE MANAGER */}
            {activeTab === 'webManager' && (
              <div id="vps-websites-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Manajer Situs & Reverse Proxy Nginx</h3>
                    <p className="text-xs text-gray-500 mt-1">Konfigurasi Virtual Host Nginx, SSL otomatis, dan deploy port.</p>
                  </div>
                  <button onClick={fetchWebsites} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isWebsitesLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left Column Form */}
                  <div className="lg:col-span-1 rounded-2xl glass-card border border-white/10 p-5 shadow-xl h-fit">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Tambah Domain Nginx</h4>
                    
                    <form onSubmit={handleAddWebsite} className="flex flex-col gap-4 text-xs">
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Nama Domain</label>
                        <input
                          type="text"
                          placeholder="vps.kamu.com"
                          value={webDomainInput}
                          onChange={(e) => setWebDomainInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Jenis Layanan Nginx</label>
                        <select 
                          value={webTypeInput}
                          onChange={(e) => setWebTypeInput(e.target.value as any)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-700 dark:text-gray-200"
                        >
                          <option value="static">Static HTML Site</option>
                          <option value="proxy">Reverse Proxy</option>
                          <option value="nodejs">Node.js Daemon</option>
                        </select>
                      </div>

                      {webTypeInput !== 'static' && (
                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Port / Target Proksi</label>
                          <input
                            type="text"
                            placeholder="http://localhost:3000"
                            value={webPortInput}
                            onChange={(e) => setWebPortInput(e.target.value)}
                            className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                          />
                        </div>
                      )}

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Direktori Root Web</label>
                        <input
                          type="text"
                          value={webPathInput}
                          onChange={(e) => setWebPathInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <button type="submit" className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg mt-2 transition-all">
                        Deploy & Konfigurasi Nginx
                      </button>
                    </form>
                  </div>

                  {/* Right Column Website configuration cards */}
                  <div className="lg:col-span-2 flex flex-col gap-6">
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Daftar Virtual Host Aktif</h4>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                              <th className="py-2 font-medium">Domain</th>
                              <th className="py-2 font-medium">Tipe</th>
                              <th className="py-2 font-medium">Target / Root</th>
                              <th className="py-2 font-medium">SSL Let's Encrypt</th>
                              <th className="py-2 font-medium text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {websites.map((web) => (
                              <tr key={web.id} className="border-b border-white/5 hover:bg-white/5">
                                <td className="py-3 font-semibold text-gray-800 dark:text-white font-mono">{web.domain}</td>
                                <td className="py-3">
                                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-[10px] text-blue-400 font-semibold">{web.type.toUpperCase()}</span>
                                </td>
                                <td className="py-3 font-mono text-gray-500 text-[10px] max-w-[150px] truncate" title={web.type === 'static' ? web.rootPath : web.portOrTarget}>
                                  {web.type === 'static' ? web.rootPath : web.portOrTarget}
                                </td>
                                <td className="py-3">
                                  <button
                                    onClick={() => handleToggleSSL(web.id)}
                                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                                      web.ssl 
                                        ? 'bg-emerald-500/15 border-emerald-500/20 text-emerald-400' 
                                        : 'bg-red-500/15 border-red-500/20 text-red-400 hover:bg-red-500/25'
                                    }`}
                                  >
                                    {web.ssl ? '✓ ACTIVE SSL' : '⚠ NO SSL'}
                                  </button>
                                </td>
                                <td className="py-3 text-right">
                                  <button onClick={() => handleDeleteWebsite(web.id)} className="p-1 text-gray-400 hover:text-red-500">
                                    <Trash2 size={12} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* VIEW 8: PACKAGE MANAGER */}
            {activeTab === 'pkgManager' && (
              <div id="vps-packages-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Instalasi Paket Linux (Apt Manager)</h3>
                    <p className="text-xs text-gray-500 mt-1">Instal perkakas server standar secara instan langsung dari panel web.</p>
                  </div>
                  <button onClick={fetchPackages} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isPackagesLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                  {packages.map((pkg, i) => (
                    <div key={i} className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col justify-between">
                      <div className="text-left">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
                          <h4 className="font-display font-semibold text-xs text-gray-800 dark:text-white">{pkg.name.toUpperCase()}</h4>
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                            pkg.installed 
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' 
                              : 'bg-gray-500/15 text-gray-400 border border-white/5'
                          }`}>
                            {pkg.installed ? 'Installed' : 'Not Installed'}
                          </span>
                        </div>
                        {pkg.installed && pkg.version && (
                          <p className="text-[10px] font-mono text-gray-400 mt-1 truncate">Versi: {pkg.version}</p>
                        )}
                      </div>

                      <div className="mt-4 border-t border-white/5 pt-3">
                        {pkg.installed ? (
                          <button
                            onClick={() => handleInstallPackage(pkg.name, 'uninstall')}
                            className="w-full py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-500 text-xs font-bold transition-all"
                          >
                            Copot Paket
                          </button>
                        ) : (
                          <button
                            onClick={() => handleInstallPackage(pkg.name, 'install')}
                            className="w-full py-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/20 text-blue-500 text-xs font-bold transition-all"
                          >
                            Instal Paket
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* VIEW 9: FIREWALL MANAGER (UFW) */}
            {activeTab === 'firewallManager' && (
              <div id="vps-firewall-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Aturan Dinding Pengaman (UFW)</h3>
                    <p className="text-xs text-gray-500 mt-1">Blokir lalu lintas mencurigakan, batasi IP, dan buka port server.</p>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                      firewall.status === 'active' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'
                    }`}>
                      UFW {firewall.status.toUpperCase()}
                    </span>
                    {firewall.status === 'active' ? (
                      <button onClick={() => handleToggleFirewall('disable')} className="px-3 py-1.5 text-xs font-semibold bg-red-600 hover:bg-red-500 text-white rounded-lg">Nonaktifkan</button>
                    ) : (
                      <button onClick={() => handleToggleFirewall('enable')} className="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg">Aktifkan</button>
                    )}
                    <button onClick={fetchFirewallRules} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                      <RefreshCw size={13} className={isFirewallLoading ? 'animate-spin' : ''} />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left Form rule builder */}
                  <div className="lg:col-span-1 rounded-2xl glass-card border border-white/10 p-5 shadow-xl h-fit">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Buka Port / Izinkan IP</h4>
                    
                    <form onSubmit={handleAddFirewallRule} className="flex flex-col gap-4 text-xs">
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Nomor Port</label>
                        <input
                          type="number"
                          placeholder="8080"
                          value={fwPortInput}
                          onChange={(e) => setFwPortInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Protokol</label>
                        <select 
                          value={fwProtoInput}
                          onChange={(e) => setFwProtoInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-700 dark:text-gray-200"
                        >
                          <option value="tcp">TCP Only</option>
                          <option value="udp">UDP Only</option>
                          <option value="any">Any Protocol (Both)</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Batasi dari IP Tertentu (Opsional)</label>
                        <input
                          type="text"
                          placeholder="Misal: 192.168.1.10"
                          value={fwIPInput}
                          onChange={(e) => setFwIPInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <button type="submit" className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg mt-2 transition-all">
                        Simpan Aturan Firewall
                      </button>
                    </form>
                  </div>

                  {/* Right Rules table */}
                  <div className="lg:col-span-2 rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Tabel Aturan Aktif</h4>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                            <th className="py-2 font-medium">Index Rule</th>
                            <th className="py-2 font-medium">Target Port</th>
                            <th className="py-2 font-medium">Protokol</th>
                            <th className="py-2 font-medium">Action</th>
                            <th className="py-2 font-medium">Asal IP (From)</th>
                            <th className="py-2 font-medium text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {firewall.rules.map((rule) => (
                            <tr key={rule.id} className="border-b border-white/5 hover:bg-white/5">
                              <td className="py-3 font-mono text-gray-500 font-semibold">[{rule.id}]</td>
                              <td className="py-3 font-bold text-gray-800 dark:text-white font-mono">{rule.to}</td>
                              <td className="py-3 font-mono uppercase">{rule.protocol}</td>
                              <td className="py-3">
                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-[10px] text-emerald-400 font-semibold font-mono">{rule.action}</span>
                              </td>
                              <td className="py-3 font-mono text-gray-500">{rule.from}</td>
                              <td className="py-3 text-right">
                                <button onClick={() => handleDeleteFirewallRule(rule.id)} className="p-1 text-gray-400 hover:text-red-500">
                                  <Trash2 size={12} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* VIEW 10: USER MANAGER */}
            {activeTab === 'userManager' && (
              <div id="vps-users-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Manajer Pengguna Sistem Linux</h3>
                    <p className="text-xs text-gray-500 mt-1">Tambahkan user Linux, ganti sandi user, dan unggah SSH public key.</p>
                  </div>
                  <button onClick={fetchLinuxUsers} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isUsersLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Create form user */}
                  <div className="lg:col-span-1 rounded-2xl glass-card border border-white/10 p-5 shadow-xl h-fit">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Buat Pengguna Baru</h4>
                    
                    <form onSubmit={handleCreateLinuxUser} className="flex flex-col gap-4 text-xs">
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Nama User (Username)</label>
                        <input
                          type="text"
                          placeholder="deploy-user"
                          value={usrUsernameInput}
                          onChange={(e) => setUsrUsernameInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Sandi Akun (Password)</label>
                        <input
                          type="password"
                          placeholder="Sandi kuat..."
                          value={usrPasswordInput}
                          onChange={(e) => setUsrPasswordInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">SSH Public Key (Kunci Autoritas)</label>
                        <textarea
                          placeholder="ssh-rsa AAAAB3NzaC1yc2E..."
                          value={usrKeyInput}
                          onChange={(e) => setUsrKeyInput(e.target.value)}
                          className="w-full mt-1.5 h-20 p-3 bg-black/15 border border-white/10 rounded focus:outline-none focus:border-blue-500 font-mono text-[10px] text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <button type="submit" className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg mt-2 transition-all">
                        Simpan Akun Linux
                      </button>
                    </form>
                  </div>

                  {/* Users lists table */}
                  <div className="lg:col-span-2 rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Pengguna Sistem Linux Terdaftar</h4>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                            <th className="py-2 font-medium">Username</th>
                            <th className="py-2 font-medium">UID / GID</th>
                            <th className="py-2 font-medium font-mono">Home Directory</th>
                            <th className="py-2 font-medium">Shell Terminal</th>
                            <th className="py-2 font-medium text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {linuxUsers.map((usr, i) => (
                            <tr key={i} className="border-b border-white/5 hover:bg-white/5">
                              <td className="py-3 font-semibold text-gray-800 dark:text-white font-mono">{usr.username}</td>
                              <td className="py-3 font-mono text-gray-500">{usr.uid}:{usr.gid}</td>
                              <td className="py-3 font-mono text-gray-500 text-[10px]">{usr.home}</td>
                              <td className="py-3 font-mono text-gray-400">{usr.shell}</td>
                              <td className="py-3 text-right">
                                {usr.username !== 'root' ? (
                                  <button onClick={() => handleDeleteLinuxUser(usr.username)} className="p-1 text-gray-400 hover:text-red-500">
                                    <Trash2 size={12} />
                                  </button>
                                ) : (
                                  <span className="text-[10px] font-mono text-gray-500 uppercase font-bold">protected</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* VIEW 11: BACKUP MANAGER */}
            {activeTab === 'backupManager' && (
              <div id="vps-backups-tab" className="flex flex-col gap-6 text-left">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Arsip Cadangan (Backup Engine)</h3>
                    <p className="text-xs text-gray-500 mt-1">Ciptakan arsip tar/zip untuk folder situs, volume wadah, atau SQL database.</p>
                  </div>
                  <button onClick={fetchBackups} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isBackupsLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Create backup trigger */}
                  <div className="lg:col-span-1 rounded-2xl glass-card border border-white/10 p-5 shadow-xl h-fit">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Buat Cadangan Manual</h4>
                    
                    <form onSubmit={handleCreateBackup} className="flex flex-col gap-4 text-xs">
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Jenis Cadangan</label>
                        <select 
                          value={backupTypeInput}
                          onChange={(e) => setBackupTypeInput(e.target.value as any)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-700 dark:text-gray-200"
                        >
                          <option value="folder">Folder Web / File</option>
                          <option value="database">Database SQL</option>
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] uppercase font-semibold text-gray-400">Sumber Target</label>
                        <input
                          type="text"
                          value={backupSourceInput}
                          onChange={(e) => setBackupSourceInput(e.target.value)}
                          className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                        />
                      </div>

                      <button type="submit" className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-lg mt-2 transition-all">
                        Ciptakan Arsip Cadangan
                      </button>
                    </form>
                  </div>

                  {/* Scheduled block and list */}
                  <div className="lg:col-span-2 flex flex-col gap-6">
                    
                    {/* Auto backup schedule */}
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex items-center justify-between">
                      <div className="text-left">
                        <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">Pencadangan Otomatis Terjadwal</h4>
                        <p className="text-[11px] text-gray-500 mt-1">Jadwal mingguan otomatis terkompresi dikirim ke server VPS lokal `/root/backups`.</p>
                      </div>
                      <span className="px-3 py-1 bg-blue-500/10 text-xs font-bold text-blue-400 rounded-lg">AKTIF</span>
                    </div>

                    {/* Lists backup archives */}
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Arsip Cadangan Terdaftar</h4>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-gray-500 border-b border-white/5 pb-2 text-left">
                              <th className="py-2 font-medium">Nama Arsip</th>
                              <th className="py-2 font-medium">Tipe</th>
                              <th className="py-2 font-medium">Sumber</th>
                              <th className="py-2 font-medium">Ukuran</th>
                              <th className="py-2 font-medium">Tanggal Dibuat</th>
                              <th className="py-2 font-medium text-right">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {backups.map((bak) => (
                              <tr key={bak.id} className="border-b border-white/5 hover:bg-white/5">
                                <td className="py-3 font-semibold text-gray-800 dark:text-white font-mono">{bak.name}</td>
                                <td className="py-3 font-mono text-[10px] uppercase text-gray-400">{bak.type}</td>
                                <td className="py-3 font-mono text-gray-500 text-[10px]">{bak.source}</td>
                                <td className="py-3 text-gray-500">{bak.size} MB</td>
                                <td className="py-3 text-gray-500">{new Date(bak.timestamp).toLocaleDateString()}</td>
                                <td className="py-3 text-right">
                                  <button onClick={() => handleDeleteBackup(bak.id)} className="p-1 text-gray-400 hover:text-red-500">
                                    <Trash2 size={12} />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>

                </div>
              </div>
            )}

            {/* VIEW 12: AUDIT LOGS & HISTORY */}
            {activeTab === 'auditLogs' && (
              <div id="vps-audit-logs" className="flex flex-col gap-6 text-left animate-fade">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Audit Log & Keamanan Sesi</h3>
                    <p className="text-xs text-gray-500 mt-1">Sistem logging keamanan audit aktivitas panel dan riwayat masuk.</p>
                  </div>
                  <button onClick={fetchLogs} className="p-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 text-gray-500">
                    <RefreshCw size={13} className={isLogsLoading ? 'animate-spin' : ''} />
                  </button>
                </div>

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  
                  {/* Security Audit log */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3 flex items-center gap-2">
                      <Shield size={14} className="text-blue-400" />
                      <span>Security Audit Log</span>
                    </h4>

                    <div className="flex-1 max-h-[450px] overflow-y-auto">
                      <table className="w-full text-[10px] font-mono">
                        <thead>
                          <tr className="text-gray-500 border-b border-white/5 pb-1 text-left">
                            <th className="py-1">Timestamp</th>
                            <th className="py-1">User</th>
                            <th className="py-1">Action</th>
                            <th className="py-1">IP</th>
                            <th className="py-1">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.map((log) => (
                            <tr key={log.id} className="border-b border-white/5 hover:bg-white/5">
                              <td className="py-2 text-gray-500 truncate max-w-[80px]" title={log.timestamp}>
                                {new Date(log.timestamp).toLocaleTimeString()}
                              </td>
                              <td className="py-2 font-semibold text-gray-800 dark:text-gray-200">{log.username}</td>
                              <td className="py-2 font-semibold text-blue-400 max-w-[130px] truncate" title={log.details}>{log.action}</td>
                              <td className="py-2 text-gray-500">{log.ip}</td>
                              <td className="py-2">
                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                                  log.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                                }`}>
                                  {log.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Login history */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col">
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3 flex items-center gap-2">
                      <Lock size={14} className="text-purple-400" />
                      <span>Riwayat Login</span>
                    </h4>

                    <div className="flex-1 max-h-[450px] overflow-y-auto">
                      <table className="w-full text-[10px] font-mono">
                        <thead>
                          <tr className="text-gray-500 border-b border-white/5 pb-1 text-left">
                            <th className="py-1">Tanggal & Waktu</th>
                            <th className="py-1">Username</th>
                            <th className="py-1">IP Asal</th>
                            <th className="py-1">Browser / Agent</th>
                            <th className="py-1">Hasil</th>
                          </tr>
                        </thead>
                        <tbody>
                          {loginHistory.map((hist) => (
                            <tr key={hist.id} className="border-b border-white/5 hover:bg-white/5">
                              <td className="py-2 text-gray-500 truncate max-w-[100px]" title={hist.timestamp}>
                                {new Date(hist.timestamp).toLocaleString()}
                              </td>
                              <td className="py-2 font-semibold text-gray-800 dark:text-gray-200">{hist.username}</td>
                              <td className="py-2 text-gray-500">{hist.ip}</td>
                              <td className="py-2 text-gray-400 truncate max-w-[120px]" title={hist.userAgent}>{hist.userAgent}</td>
                              <td className="py-2">
                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                                  hist.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                                }`}>
                                  {hist.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* VIEW 13: SETTINGS PANEL */}
            {activeTab === 'settings' && (
              <div id="vps-settings-tab" className="flex flex-col gap-6 text-left animate-fade">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div>
                    <h3 className="font-display font-semibold text-base text-gray-900 dark:text-white">Pengaturan Panel</h3>
                    <p className="text-xs text-gray-500 mt-1">Konfigurasikan preferensi panel, parameter koneksi SSH, dan Two-Factor Authentication.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* SSH details settings */}
                  <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl flex flex-col justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Parameter SSH VPS Target</h4>
                      
                      <form onSubmit={handleSaveSsh} className="flex flex-col gap-4 text-xs">
                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Host VPS</label>
                          <input
                            type="text"
                            value={sshHost}
                            onChange={(e) => setSshHost(e.target.value)}
                            className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-1">
                            <label className="text-[10px] uppercase font-semibold text-gray-400">Port SSH</label>
                            <input
                              type="number"
                              value={sshPort}
                              onChange={(e) => setSshPort(Number(e.target.value))}
                              className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                              required
                            />
                          </div>
                          <div className="col-span-2">
                            <label className="text-[10px] uppercase font-semibold text-gray-400">Username SSH</label>
                            <input
                              type="text"
                              value={sshUser}
                              onChange={(e) => setSshUser(e.target.value)}
                              className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                              required
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Password / Kunci Kredensial</label>
                          <input
                            type="password"
                            value={sshPass}
                            onChange={(e) => setSshPass(e.target.value)}
                            className="w-full mt-1.5 px-3 py-2 rounded-lg bg-black/10 dark:bg-white/5 border border-white/10 font-mono text-gray-700 dark:text-gray-200"
                            required
                          />
                        </div>

                        <button 
                          type="submit" 
                          disabled={isSshSaving}
                          className="w-full mt-2 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-all shadow"
                        >
                          {isSshSaving ? <RefreshCw className="animate-spin" size={12} /> : null}
                          <span>Terapkan Kredensial Baru</span>
                        </button>
                      </form>
                    </div>

                    <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-3 text-left mt-4 text-[10.5px] leading-relaxed text-gray-500">
                      Ganti kredensial di atas jika ingin mengendalikan mesin VPS Linux eksternal lainnya milik Anda secara real-time.
                    </div>
                  </div>

                  {/* Theme customizer, Two-Factor Auth 2FA */}
                  <div className="flex flex-col gap-6">
                    
                    {/* Visual customizer */}
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-4">Aksen Warna & Tampilan</h4>
                      
                      <div className="flex flex-col gap-4 text-xs text-left">
                        <div>
                          <label className="text-[10px] uppercase font-semibold text-gray-400">Warna Aksen Panel</label>
                          <div className="flex items-center gap-2 mt-2">
                            {[
                              { color: 'blue', class: 'bg-blue-600' },
                              { color: 'emerald', class: 'bg-emerald-600' },
                              { color: 'orange', class: 'bg-orange-600' },
                              { color: 'red', class: 'bg-red-600' }
                            ].map((cItem) => (
                              <button
                                key={cItem.color}
                                onClick={() => {
                                  setAccentColor(cItem.color);
                                  localStorage.setItem('vps_accent', cItem.color);
                                  addToast(`Warna aksen tema diubah ke: ${cItem.color.toUpperCase()}`, 'success');
                                }}
                                className={`w-6 h-6 rounded-full border border-white/20 relative ${cItem.class}`}
                              >
                                {accentColor === cItem.color && (
                                  <span className="absolute inset-0 flex items-center justify-center text-white">✓</span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-white/5">
                          <div>
                            <span className="font-semibold text-gray-800 dark:text-gray-200 block text-xs">Bahasa Panel Utama</span>
                            <span className="text-[10px] text-gray-500 mt-0.5 block">Atur terjemahan panel utama VPS.</span>
                          </div>
                          <select
                            value={lang}
                            onChange={(e) => {
                              const v = e.target.value as any;
                              setLang(v);
                              localStorage.setItem('vps_lang', v);
                            }}
                            className="px-2 py-1.5 bg-black/10 dark:bg-white/5 border border-white/10 rounded text-xs text-gray-700 dark:text-gray-300 font-bold"
                          >
                            <option value="id">Bahasa Indonesia</option>
                            <option value="en">English (US)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Two factor auth */}
                    <div className="rounded-2xl glass-card border border-white/10 p-5 shadow-xl text-left">
                      <h4 className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b border-white/5 pb-2 mb-3">Keamanan Two-Factor Authentication (2FA)</h4>
                      <p className="text-[11px] text-gray-500 leading-normal">
                        Dapatkan keamanan maksimal saat masuk dengan mendaftarkan kunci Google Authenticator (TOTP) pada panel web manajemen Anda.
                      </p>

                      <div className="flex justify-between items-center mt-4">
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Status 2FA Google Authenticator:</span>
                        <span className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg">NONAKTIF</span>
                      </div>
                    </div>

                  </div>

                </div>
              </div>
            )}

          </main>
        </div>

      </div>
    </div>
  );
}
