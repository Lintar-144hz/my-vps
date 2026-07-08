import React, { useEffect, useRef, useState } from 'react';
import { Terminal, Plus, X, RefreshCw, Copy, Clipboard, Play, Settings2, Trash2 } from 'lucide-react';

interface TerminalTab {
  id: string;
  name: string;
  history: string[];
  active: boolean;
}

interface TerminalViewProps {
  authToken: string;
  onAddNotification: (msg: string, type: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function TerminalView({ authToken, onAddNotification }: TerminalViewProps) {
  const [tabs, setTabs] = useState<TerminalTab[]>([
    { id: 'tab_1', name: 'Main Shell', history: [], active: true }
  ]);
  const [activeTabId, setActiveTabId] = useState<string>('tab_1');
  const [inputText, setInputText] = useState<string>('');
  const [fontSize, setFontSize] = useState<number>(14);
  const [terminalOutput, setTerminalOutput] = useState<{ [tabId: string]: string }>({
    'tab_1': 'Connecting to VPS shell...\r\n'
  });
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  const wsRef = useRef<{ [tabId: string]: WebSocket }>({});
  const outputEndRef = useRef<HTMLDivElement>(null);

  // Common quick command macros for faster system management
  const MACROS = [
    { label: 'System Uptime', cmd: 'uptime' },
    { label: 'Memory Free', cmd: 'free -m' },
    { label: 'Disk Occupancy', cmd: 'df -h' },
    { label: 'Docker State', cmd: 'docker ps -a' },
    { label: 'Nginx Check', cmd: 'nginx -t' },
    { label: 'Listening Ports', cmd: 'ss -tulpn' },
    { label: 'UFW Status', cmd: 'ufw status numbered' },
    { label: 'Clear Logs', cmd: 'journalctl --vacuum-size=100M' }
  ];

  // Establish Web Socket connections for active tabs
  useEffect(() => {
    tabs.forEach(tab => {
      if (!wsRef.current[tab.id]) {
        connectWebSocket(tab.id);
      }
    });

    return () => {
      // Cleanup WebSockets on unmount
      Object.values(wsRef.current).forEach((ws: any) => ws && ws.close());
    };
  }, [tabs]);

  useEffect(() => {
    // Scroll to bottom when output changes
    if (outputEndRef.current) {
      outputEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalOutput, activeTabId]);

  const connectWebSocket = (tabId: string) => {
    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/terminal`;
      const ws = new WebSocket(wsUrl);

      wsRef.current[tabId] = ws;

      ws.onopen = () => {
        setIsConnected(true);
        // Clean initial spinner message
        setTerminalOutput(prev => ({
          ...prev,
          [tabId]: prev[tabId] + 'SSH session initialized over secure socket stream.\r\n'
        }));
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.type === 'output') {
            setTerminalOutput(prev => ({
              ...prev,
              [tabId]: (prev[tabId] || '') + parsed.data
            }));
          }
        } catch {
          // If raw output
          setTerminalOutput(prev => ({
            ...prev,
            [tabId]: (prev[tabId] || '') + event.data
          }));
        }
      };

      ws.onclose = () => {
        setIsConnected(false);
        setTerminalOutput(prev => ({
          ...prev,
          [tabId]: (prev[tabId] || '') + '\r\n*** Connection closed. Click reconnect to establish a new session ***\r\n'
        }));
      };

      ws.onerror = () => {
        setIsConnected(false);
        setTerminalOutput(prev => ({
          ...prev,
          [tabId]: (prev[tabId] || '') + '\r\n*** WebSocket network error ***\r\n'
        }));
      };
    } catch (err: any) {
      setTerminalOutput(prev => ({
        ...prev,
        [tabId]: (prev[tabId] || '') + `\r\n*** Failed to connect: ${err.message} ***\r\n`
      }));
    }
  };

  const handleSendInput = (textToSend: string) => {
    const ws = wsRef.current[activeTabId];
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'input', data: textToSend }));
    } else {
      onAddNotification('Connection not active. Cannot send input.', 'error');
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    // Send the input string with Carriage Return
    handleSendInput(inputText + '\r');
    
    // Track commands history
    setCommandHistory(prev => [inputText, ...prev].slice(0, 50));
    setInputText('');
    setHistoryIndex(-1);
  };

  const executeMacro = (cmd: string) => {
    handleSendInput(cmd + '\r');
    onAddNotification(`Macro executed: ${cmd}`, 'success');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        const nextIdx = historyIndex + 1;
        setHistoryIndex(nextIdx);
        setInputText(commandHistory[nextIdx]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const prevIdx = historyIndex - 1;
        setHistoryIndex(prevIdx);
        setInputText(commandHistory[prevIdx]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setInputText('');
      }
    }
  };

  const addNewTab = () => {
    const nextTabId = 'tab_' + Date.now();
    const newTabObj: TerminalTab = {
      id: nextTabId,
      name: `Shell #${tabs.length + 1}`,
      history: [],
      active: false
    };
    
    setTerminalOutput(prev => ({ ...prev, [nextTabId]: 'Establishing shell tunnel...\r\n' }));
    setTabs([...tabs, newTabObj]);
    setActiveTabId(nextTabId);
    onAddNotification('New SSH terminal session created.', 'info');
  };

  const closeTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (tabs.length === 1) {
      onAddNotification('Cannot close the only remaining active terminal shell.', 'warning');
      return;
    }

    if (wsRef.current[tabId]) {
      wsRef.current[tabId].close();
      delete wsRef.current[tabId];
    }

    const filteredTabs = tabs.filter(t => t.id !== tabId);
    setTabs(filteredTabs);

    if (activeTabId === tabId) {
      setActiveTabId(filteredTabs[filteredTabs.length - 1].id);
    }
    
    // clean logs
    setTerminalOutput(prev => {
      const next = { ...prev };
      delete next[tabId];
      return next;
    });
  };

  const triggerReconnect = () => {
    if (wsRef.current[activeTabId]) {
      wsRef.current[activeTabId].close();
    }
    setTerminalOutput(prev => ({ ...prev, [activeTabId]: 'Re-establishing SSH pipe connection...\r\n' }));
    connectWebSocket(activeTabId);
    onAddNotification('Reconnecting terminal shell...', 'info');
  };

  const clearTerminal = () => {
    setTerminalOutput(prev => ({ ...prev, [activeTabId]: '' }));
    onAddNotification('Terminal output cleared.', 'success');
  };

  return (
    <div id="vps-terminal-module" className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-full">
      {/* Terminal Work Area */}
      <div className="lg:col-span-3 flex flex-col h-[650px] lg:h-[720px] rounded-2xl glass-card border border-white/10 overflow-hidden shadow-2xl">
        {/* Terminal Tab Bar */}
        <div className="flex items-center justify-between bg-black/40 px-4 py-2 border-b border-white/5 select-none">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {tabs.map((tab) => (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all ${
                  activeTabId === tab.id
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent'
                }`}
              >
                <Terminal size={12} />
                <span>{tab.name}</span>
                <X
                  size={12}
                  className="hover:bg-red-500/30 hover:text-red-400 rounded-full p-0.5"
                  onClick={(e) => closeTab(tab.id, e)}
                />
              </div>
            ))}
            
            <button
              onClick={addNewTab}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all"
              title="New Terminal Session"
            >
              <Plus size={14} />
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Font Adjuster */}
            <div className="flex items-center gap-1 text-[10px] text-gray-400">
              <button 
                onClick={() => setFontSize(prev => Math.max(10, prev - 1))}
                className="px-1.5 py-0.5 rounded hover:bg-white/5"
              >
                A-
              </button>
              <span>{fontSize}px</span>
              <button 
                onClick={() => setFontSize(prev => Math.min(20, prev + 1))}
                className="px-1.5 py-0.5 rounded hover:bg-white/5"
              >
                A+
              </button>
            </div>
            
            <button
              onClick={triggerReconnect}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-white/5 transition-all"
              title="Reconnect Session"
            >
              <RefreshCw size={13} />
            </button>
            
            <button
              onClick={clearTerminal}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-white/5 transition-all"
              title="Clear Terminal Screen"
            >
              <Trash2 size={13} />
            </button>
          </div>
        </div>

        {/* Output Screen */}
        <div 
          className="flex-1 bg-slate-950/95 p-4 overflow-y-auto font-mono text-left select-text relative"
          style={{ fontSize: `${fontSize}px`, lineHeight: '1.4' }}
        >
          <pre className="text-emerald-400 whitespace-pre-wrap leading-relaxed select-text">
            {terminalOutput[activeTabId] || 'No terminal logs.'}
          </pre>
          <div ref={outputEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleFormSubmit} className="bg-slate-900 border-t border-white/5 p-3 flex items-center gap-2">
          <span className="font-mono text-xs text-blue-400 select-none font-semibold">root@hayabusa:~#</span>
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your Linux command here..."
            className="flex-1 bg-transparent border-none text-white focus:outline-none focus:ring-0 font-mono text-xs"
            autoFocus
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
          >
            <Play size={10} />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* DevOps Macro Box Sidebar */}
      <div className="flex flex-col gap-4 rounded-2xl glass-card border border-white/10 p-5 shadow-xl h-full lg:h-[720px]">
        <div>
          <h3 className="font-display font-semibold text-sm text-gray-800 dark:text-gray-200 flex items-center gap-2">
            <Settings2 size={16} className="text-blue-500" />
            <span>DevOps Toolbox</span>
          </h3>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Satu klik untuk mengirim makro perintah Linux standar tanpa harus mengetik.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto flex flex-col gap-2 mt-2">
          {MACROS.map((macro, i) => (
            <div
              key={i}
              onClick={() => executeMacro(macro.cmd)}
              className="group flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-blue-500/10 border border-white/5 hover:border-blue-500/20 cursor-pointer transition-all duration-200"
            >
              <div className="text-left">
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 group-hover:text-blue-400 transition-colors">
                  {macro.label}
                </p>
                <code className="text-[10px] text-gray-500 dark:text-gray-500 font-mono block mt-0.5 truncate max-w-[160px]">
                  {macro.cmd}
                </code>
              </div>
              <Play size={12} className="text-gray-400 group-hover:text-blue-400 transition-colors" />
            </div>
          ))}
        </div>

        <div className="bg-blue-500/5 rounded-xl border border-blue-500/10 p-3 text-left">
          <p className="text-[10px] font-semibold text-blue-500 uppercase tracking-wider">Webshell Tips</p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
            Gunakan tombol <kbd className="px-1 py-0.5 bg-black/20 dark:bg-white/10 rounded text-[9px] font-mono">ArrowUp</kbd> dan <kbd className="px-1 py-0.5 bg-black/20 dark:bg-white/10 rounded text-[9px] font-mono">ArrowDown</kbd> pada kolom input untuk menelusuri riwayat perintah yang pernah dimasukkan sebelumnya.
          </p>
        </div>
      </div>
    </div>
  );
}
