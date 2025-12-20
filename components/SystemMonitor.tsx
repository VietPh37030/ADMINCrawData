"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Database, HardDrive, Server, Activity, RefreshCw } from 'lucide-react';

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

interface WaterTankProps {
    percent: number;
    label: string;
    usedMB: number;
    limitMB: number;
    status: string;
    icon: React.ReactNode;
    color: string;
}

function WaterTank({ percent, label, usedMB, limitMB, status, icon, color }: WaterTankProps) {
    const fillHeight = Math.min(percent, 100);

    // Status colors
    const statusColors = {
        healthy: 'from-green-500/80 to-green-600/80',
        warning: 'from-yellow-500/80 to-orange-500/80',
        critical: 'from-red-500/80 to-red-600/80',
    };

    const gradientClass = statusColors[status as keyof typeof statusColors] || statusColors.healthy;

    return (
        <div className="flex flex-col items-center">
            {/* Tank Container */}
            <div className="relative w-24 h-40 border-2 border-white/30 rounded-b-3xl rounded-t-lg bg-black/50 overflow-hidden">
                {/* Water Fill */}
                <div
                    className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t ${gradientClass} transition-all duration-1000 ease-out`}
                    style={{ height: `${fillHeight}%` }}
                >
                    {/* Wave Animation */}
                    <div className="absolute top-0 left-0 right-0 h-3">
                        <svg className="w-full h-full" viewBox="0 0 100 10" preserveAspectRatio="none">
                            <path
                                d="M0 5 Q 25 0, 50 5 T 100 5 V 10 H 0 Z"
                                fill="rgba(255,255,255,0.2)"
                                className="animate-pulse"
                            />
                        </svg>
                    </div>
                </div>

                {/* Percentage Text */}
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-2xl font-black text-white drop-shadow-lg">
                        {percent}%
                    </span>
                </div>

                {/* Tank Lines (measurement marks) */}
                <div className="absolute left-0 right-0 top-1/4 border-t border-white/10" />
                <div className="absolute left-0 right-0 top-1/2 border-t border-white/10" />
                <div className="absolute left-0 right-0 top-3/4 border-t border-white/10" />
            </div>

            {/* Label */}
            <div className="mt-3 text-center">
                <div className="flex items-center justify-center gap-2 text-white/80">
                    {icon}
                    <span className="text-xs font-bold uppercase tracking-wider">{label}</span>
                </div>
                <p className="text-[10px] text-white/50 mt-1">
                    {usedMB.toFixed(1)} / {limitMB} MB
                </p>
                <Badge
                    variant={status === 'healthy' ? 'success' : status === 'warning' ? 'warning' : 'destructive'}
                    className="mt-1 text-[8px] px-2 py-0"
                >
                    {status.toUpperCase()}
                </Badge>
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

    const fetchHealth = async () => {
        try {
            const res = await fetch(`${backendUrl}/api/v1/system/health`);
            if (res.ok) {
                const data = await res.json();
                setHealth(data);
                setLastUpdate(new Date());
            }
        } catch (e) {
            console.error('Failed to fetch system health:', e);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchHealth();
        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchHealth, 30000);
        return () => clearInterval(interval);
    }, [backendUrl]);

    if (loading) {
        return (
            <Card className="rounded-none border-white/10">
                <CardContent className="p-8 flex items-center justify-center">
                    <RefreshCw className="w-6 h-6 animate-spin text-white/30" />
                </CardContent>
            </Card>
        );
    }

    if (!health) {
        return (
            <Card className="rounded-none border-white/10">
                <CardContent className="p-8 text-center text-white/50">
                    Không thể kết nối server
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="rounded-none border-white/10 bg-gradient-to-br from-zinc-900 to-black">
            <CardHeader className="border-b border-white/5 py-4">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-3">
                        <Activity className="w-4 h-4 text-green-400" />
                        System Monitor
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] text-white/30">
                            {lastUpdate?.toLocaleTimeString()}
                        </span>
                        <button onClick={fetchHealth} className="p-1 hover:bg-white/10 rounded">
                            <RefreshCw className="w-3 h-3 text-white/50" />
                        </button>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="p-6">
                {/* Water Tanks Row */}
                <div className="flex justify-around items-end gap-8">
                    {/* Database Tank */}
                    <WaterTank
                        percent={health.database.percent_used}
                        label="Database"
                        usedMB={health.database.estimated_mb}
                        limitMB={health.database.limit_mb}
                        status={health.database.status}
                        icon={<Database className="w-4 h-4" />}
                        color="blue"
                    />

                    {/* Storage Tank */}
                    <WaterTank
                        percent={health.storage.percent_used}
                        label="Storage"
                        usedMB={health.storage.estimated_mb}
                        limitMB={health.storage.limit_mb}
                        status={health.storage.status}
                        icon={<HardDrive className="w-4 h-4" />}
                        color="green"
                    />

                    {/* Server Memory Tank */}
                    <WaterTank
                        percent={health.server.memory_percent}
                        label="Memory"
                        usedMB={health.server.memory_used_mb}
                        limitMB={512}
                        status={health.server.status}
                        icon={<Server className="w-4 h-4" />}
                        color="purple"
                    />
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-4 gap-4 mt-8 pt-6 border-t border-white/10">
                    <div className="text-center">
                        <p className="text-2xl font-black text-white">{health.database.stories}</p>
                        <p className="text-[10px] text-white/50 uppercase">Truyện</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-black text-white">{health.database.chapters.toLocaleString()}</p>
                        <p className="text-[10px] text-white/50 uppercase">Chương</p>
                    </div>
                    <div className="text-center">
                        <p className="text-2xl font-black text-green-400">{health.storage.archived_chapters.toLocaleString()}</p>
                        <p className="text-[10px] text-white/50 uppercase">Đã Lưu Offline</p>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-mono text-white/80">{health.server.uptime}</p>
                        <p className="text-[10px] text-white/50 uppercase">Uptime</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
