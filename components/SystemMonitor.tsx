"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import {
    Database, HardDrive, Server, Activity, RefreshCw,
    Cloud, Wifi, WifiOff, CheckCircle, AlertTriangle, XCircle,
    Cpu, MemoryStick, Clock, TrendingUp, Zap
} from 'lucide-react';

interface SystemHealth {
    status: string;
    timestamp: string;
    database: {
        stories: number;
        chapters: number;
        archived_chapters: number;
        estimated_mb: number;
        limit_mb: number;
        percent_used: number;
        status: string;
    };
    storage: {
        archived_chapters: number;
        estimated_mb: number;
        limit_mb: number;
        percent_used: number;
        status: string;
    };
    server: {
        uptime: string;
        memory_percent: number;
        memory_used_mb: number;
        status: string;
    };
}

// Ring Chart Component (Donut Progress)
function RingChart({
    percent,
    size = 120,
    strokeWidth = 10,
    color = "cyan",
    label,
    sublabel
}: {
    percent: number;
    size?: number;
    strokeWidth?: number;
    color?: string;
    label: string;
    sublabel?: string;
}) {
    const radius = (size - strokeWidth) / 2;
    const circumference = radius * 2 * Math.PI;
    const offset = circumference - (percent / 100) * circumference;

    const colorMap: Record<string, string> = {
        cyan: '#22d3ee',
        green: '#22c55e',
        orange: '#f97316',
        red: '#ef4444',
        purple: '#a855f7',
        blue: '#3b82f6',
    };

    const strokeColor = colorMap[color] || color;

    return (
        <div className="flex flex-col items-center">
            <div className="relative" style={{ width: size, height: size }}>
                <svg className="transform -rotate-90" width={size} height={size}>
                    {/* Background ring */}
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth={strokeWidth}
                    />
                    {/* Progress ring */}
                    <circle
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={offset}
                        className="transition-all duration-1000 ease-out"
                        style={{ filter: `drop-shadow(0 0 8px ${strokeColor})` }}
                    />
                </svg>
                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-white">{percent}%</span>
                </div>
            </div>
            <p className="mt-2 text-sm font-semibold text-white/80">{label}</p>
            {sublabel && <p className="text-xs text-white/40">{sublabel}</p>}
        </div>
    );
}

// Status Badge Component
function StatusBadge({ status }: { status: string }) {
    const config = {
        healthy: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'HOẠT ĐỘNG' },
        warning: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'CẢNH BÁO' },
        critical: { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', label: 'NGUY HIỂM' },
    }[status] || { icon: Activity, color: 'text-gray-400', bg: 'bg-gray-500/20', label: 'KHÔNG RÕ' };

    const Icon = config.icon;

    return (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${config.bg}`}>
            <Icon className={`w-4 h-4 ${config.color}`} />
            <span className={`text-xs font-bold tracking-wider ${config.color}`}>{config.label}</span>
        </div>
    );
}

// Glass Card Component
function GlassCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={`
            relative overflow-hidden rounded-2xl
            bg-gradient-to-br from-white/10 to-white/5
            backdrop-blur-xl
            border border-white/10
            shadow-2xl
            ${className}
        `}>
            {/* Glow effect */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/20 rounded-full blur-3xl" />
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl" />
            <div className="relative z-10">{children}</div>
        </div>
    );
}

// Stat Card Component
function StatCard({
    icon: Icon,
    label,
    value,
    subvalue,
    trend,
    color = "cyan"
}: {
    icon: React.ElementType;
    label: string;
    value: string | number;
    subvalue?: string;
    trend?: "up" | "down" | "stable";
    color?: string;
}) {
    const colorMap: Record<string, string> = {
        cyan: 'text-cyan-400',
        green: 'text-green-400',
        orange: 'text-orange-400',
        purple: 'text-purple-400',
        blue: 'text-blue-400',
    };

    return (
        <GlassCard className="p-4">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-medium text-white/40 uppercase tracking-wider mb-1">{label}</p>
                    <p className={`text-3xl font-black ${colorMap[color] || 'text-white'}`}>{value}</p>
                    {subvalue && <p className="text-xs text-white/50 mt-1">{subvalue}</p>}
                </div>
                <div className={`p-2 rounded-lg bg-white/5 ${colorMap[color] || 'text-white/60'}`}>
                    <Icon className="w-5 h-5" />
                </div>
            </div>
        </GlassCard>
    );
}

// Service Status Row
function ServiceStatus({
    name,
    status,
    latency,
    icon: Icon
}: {
    name: string;
    status: "online" | "offline" | "degraded";
    latency?: string;
    icon: React.ElementType;
}) {
    const config = {
        online: { dot: 'bg-green-400', text: 'text-green-400', label: 'Online' },
        offline: { dot: 'bg-red-400', text: 'text-red-400', label: 'Offline' },
        degraded: { dot: 'bg-yellow-400', text: 'text-yellow-400', label: 'Degraded' },
    }[status];

    return (
        <div className="flex items-center justify-between py-3 border-b border-white/5 last:border-0">
            <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-white/5">
                    <Icon className="w-4 h-4 text-white/60" />
                </div>
                <div>
                    <p className="text-sm font-medium text-white">{name}</p>
                    {latency && <p className="text-xs text-white/40">{latency}</p>}
                </div>
            </div>
            <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${config.dot} animate-pulse`} />
                <span className={`text-xs font-medium ${config.text}`}>{config.label}</span>
            </div>
        </div>
    );
}

interface SystemMonitorProps {
    backendUrl: string;
}

export default function SystemMonitor({ backendUrl }: SystemMonitorProps) {
    const [health, setHealth] = useState<SystemHealth | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
    const [apiStatus, setApiStatus] = useState<"online" | "offline">("offline");

    const fetchHealth = async () => {
        try {
            const res = await fetch(`${backendUrl}/api/v1/system/health`);
            if (res.ok) {
                const data = await res.json();
                setHealth(data);
                setApiStatus("online");
                setLastUpdate(new Date());
            } else {
                setApiStatus("offline");
            }
        } catch (e) {
            console.error('Failed to fetch system health:', e);
            setApiStatus("offline");
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchHealth();
        const interval = setInterval(fetchHealth, 30000);
        return () => clearInterval(interval);
    }, [backendUrl]);

    // Default values when loading or no data
    const db = health?.database || { stories: 0, chapters: 0, archived_chapters: 0, estimated_mb: 0, limit_mb: 500, percent_used: 0, status: 'healthy' };
    const storage = health?.storage || { archived_chapters: 0, estimated_mb: 0, limit_mb: 1024, percent_used: 0, status: 'healthy' };
    const server = health?.server || { uptime: '0:00:00', memory_percent: 0, memory_used_mb: 0, status: 'healthy' };

    const getColor = (percent: number) => {
        if (percent > 90) return 'red';
        if (percent > 70) return 'orange';
        return 'cyan';
    };

    return (
        <div className="space-y-6 p-2">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/30">
                        <Activity className="w-6 h-6 text-cyan-400" />
                    </div>
                    <div>
                        <h2 className="text-2xl font-black text-white tracking-tight">System Monitor</h2>
                        <p className="text-sm text-white/40">Real-time infrastructure health</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <StatusBadge status={apiStatus === "online" ? (health?.status || "healthy") : "critical"} />
                    <button
                        onClick={fetchHealth}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                    >
                        <RefreshCw className={`w-4 h-4 text-white/60 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Ring Charts Row */}
            <GlassCard className="p-6">
                <div className="flex items-center justify-around">
                    <RingChart
                        percent={db.percent_used}
                        color={getColor(db.percent_used)}
                        label="Database"
                        sublabel={`${db.estimated_mb.toFixed(1)} / ${db.limit_mb} MB`}
                    />
                    <RingChart
                        percent={storage.percent_used}
                        color={getColor(storage.percent_used)}
                        label="Storage"
                        sublabel={`${storage.estimated_mb.toFixed(1)} / ${storage.limit_mb} MB`}
                    />
                    <RingChart
                        percent={server.memory_percent}
                        color={getColor(server.memory_percent)}
                        label="Memory"
                        sublabel={`${server.memory_used_mb} MB used`}
                    />
                    <RingChart
                        percent={db.chapters > 0 ? Math.round((db.archived_chapters / db.chapters) * 100) : 0}
                        color="green"
                        label="Offline Sync"
                        sublabel={`${db.archived_chapters.toLocaleString()} / ${db.chapters.toLocaleString()}`}
                    />
                </div>
            </GlassCard>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    icon={Database}
                    label="Total Stories"
                    value={db.stories.toLocaleString()}
                    color="cyan"
                />
                <StatCard
                    icon={TrendingUp}
                    label="Total Chapters"
                    value={db.chapters.toLocaleString()}
                    color="blue"
                />
                <StatCard
                    icon={HardDrive}
                    label="Offline Chapters"
                    value={db.archived_chapters.toLocaleString()}
                    subvalue={db.chapters > 0 ? `${Math.round((db.archived_chapters / db.chapters) * 100)}% synced` : "0% synced"}
                    color="green"
                />
                <StatCard
                    icon={Clock}
                    label="Server Uptime"
                    value={server.uptime.split(':')[0] + 'h'}
                    subvalue={server.uptime}
                    color="purple"
                />
            </div>

            {/* Services Status */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <GlassCard className="p-5">
                    <h3 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        Trạng Thái Dịch Vụ
                    </h3>
                    <div className="space-y-1">
                        <ServiceStatus
                            name="API Server"
                            status={apiStatus}
                            latency={apiStatus === "online" ? "~200ms" : undefined}
                            icon={Server}
                        />
                        <ServiceStatus
                            name="Supabase Database"
                            status={apiStatus === "online" ? "online" : "offline"}
                            latency={apiStatus === "online" ? "~50ms" : undefined}
                            icon={Database}
                        />
                        <ServiceStatus
                            name="Supabase Storage"
                            status={apiStatus === "online" ? "online" : "offline"}
                            latency={apiStatus === "online" ? "~100ms" : undefined}
                            icon={HardDrive}
                        />
                        <ServiceStatus
                            name="Cloudinary CDN"
                            status={apiStatus === "online" ? "online" : "offline"}
                            icon={Cloud}
                        />
                    </div>
                </GlassCard>

                <GlassCard className="p-5">
                    <h3 className="text-sm font-bold text-white/60 uppercase tracking-wider mb-4 flex items-center gap-2">
                        <Cpu className="w-4 h-4" />
                        Phân Bổ Tài Nguyên
                    </h3>
                    <div className="space-y-4">
                        {/* DB Progress Bar */}
                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-white/60">Cơ Sở Dữ Liệu</span>
                                <span className="text-cyan-400 font-mono">{db.estimated_mb.toFixed(1)} / {db.limit_mb} MB</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-cyan-500 to-cyan-400 rounded-full transition-all duration-1000"
                                    style={{ width: `${Math.min(db.percent_used, 100)}%` }}
                                />
                            </div>
                        </div>

                        {/* Storage Progress Bar */}
                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-white/60">Bộ Nhớ Lưu Trữ</span>
                                <span className="text-green-400 font-mono">{storage.estimated_mb.toFixed(1)} / {storage.limit_mb} MB</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-1000"
                                    style={{ width: `${Math.min(storage.percent_used, 100)}%` }}
                                />
                            </div>
                        </div>

                        {/* Memory Progress Bar */}
                        <div>
                            <div className="flex justify-between text-xs mb-1">
                                <span className="text-white/60">Bộ Nhớ RAM</span>
                                <span className="text-purple-400 font-mono">{server.memory_percent}%</span>
                            </div>
                            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-purple-500 to-purple-400 rounded-full transition-all duration-1000"
                                    style={{ width: `${Math.min(server.memory_percent, 100)}%` }}
                                />
                            </div>
                        </div>
                    </div>
                </GlassCard>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between text-xs text-white/30 px-2">
                <span>Tự cập nhật: 30 giây</span>
                <span>Lần cuối: {lastUpdate?.toLocaleTimeString() || 'Chưa có'}</span>
            </div>
        </div>
    );
}
