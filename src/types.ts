export interface VPSSettings {
  host: string;
  port: number;
  username: string;
  password?: string;
  privateKey?: string;
}

export interface AuthSession {
  username: string;
  role: 'admin' | 'user';
  twoFactorEnabled: boolean;
  twoFactorSecret?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  username: string;
  action: string;
  ip: string;
  details: string;
  status: 'success' | 'failed';
}

export interface LoginHistory {
  id: string;
  timestamp: string;
  username: string;
  ip: string;
  userAgent: string;
  status: 'success' | 'failed';
}

export interface MetricPoint {
  time: string;
  cpu: number;
  ram: number;
  disk: number;
  netIn: number;
  netOut: number;
}

export interface VPSStatus {
  hostname: string;
  os: string;
  kernel: string;
  uptime: string;
  uptimeSeconds: number;
  cpuModel: string;
  cpuCores: number;
  cpuUsage: number;
  ramTotal: number;
  ramUsed: number;
  ramUsage: number;
  diskTotal: number;
  diskUsed: number;
  diskUsage: number;
  netInSec: number;
  netOutSec: number;
  loadAvg: [number, number, number];
  runningProcessesCount: number;
  onlineUsersCount: number;
  temperature: number | null;
  history: MetricPoint[];
}

export interface ProcessItem {
  pid: string;
  user: string;
  cpu: string;
  mem: string;
  command: string;
}

export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  permissions: string;
  owner: string;
  group: string;
  mtime: string;
}

export interface DockerContainer {
  id: string;
  name: string;
  image: string;
  status: string;
  state: string; // running, exited, etc.
  ports: string;
}

export interface DockerImage {
  id: string;
  repository: string;
  tag: string;
  size: string;
  created: string;
}

export interface DockerVolume {
  name: string;
  driver: string;
  scope: string;
}

export interface DockerNetwork {
  id: string;
  name: string;
  driver: string;
  scope: string;
}

export interface ServiceItem {
  name: string;
  description: string;
  status: 'active' | 'inactive' | 'failed' | 'unknown';
  enabled: boolean;
}

export interface DatabaseItem {
  name: string;
  size: string;
  engine: 'postgresql' | 'mysql';
}

export interface WebsiteItem {
  id: string;
  domain: string;
  ssl: boolean;
  sslExpiry?: string;
  type: 'static' | 'proxy' | 'nodejs' | 'python' | 'php';
  rootPath: string;
  portOrTarget?: string;
  active: boolean;
}

export interface FirewallRule {
  id: string;
  to: string;
  action: string;
  from: string;
  protocol: string;
}

export interface LinuxUser {
  username: string;
  uid: string;
  gid: string;
  home: string;
  shell: string;
}

export interface BackupItem {
  id: string;
  name: string;
  size: number;
  timestamp: string;
  type: 'web' | 'database' | 'docker' | 'folder';
  source: string;
}

export interface SystemNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  message: string;
  timestamp: string;
  read: boolean;
}
