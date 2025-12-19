"use client";

import { useEffect, useState } from 'react';
import { format } from 'date-fns';

interface Stats {
    total_stories: number;
    total_chapters: number;
    completed_tasks: number;
    processing_tasks: number;
    recent_stories: any[];
    recent_tasks: any[];
}

interface LogEntry {
    time: string;
    message: string;
}

interface SchedulerStatus {
    auto_enabled: boolean;
    is_crawling: boolean;
    interval_minutes: number;
    last_run: string | null;
    current_story: string;
    stats: {
        stories_crawled: number;
        chapters_saved: number;
        errors: number;
    };
    logs: LogEntry[];
}

const BACKEND_URL = "https://crawldataapi.onrender.com";

export default function Dashboard() {
    const [stats, setStats] = useState<Stats | null>(null);
    const [scheduler, setScheduler] = useState<SchedulerStatus | null>(null);
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [actionLoading, setActionLoading] = useState(false);
    const [serverStatus, setServerStatus] = useState<'online' | 'offline' | 'checking'>('checking');

    const fetchBackendStats = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/admin/stats`);
            if (res.ok) {
                const data = await res.json();
                setStats(data);
                setServerStatus('online');
            }
        } catch (e) {
            setServerStatus('offline');
        }
    };

    const fetchSchedulerStatus = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/v1/scheduler/status`);
            const data = await res.json();
            setScheduler(data);
        } catch (e) {
            console.error("Scheduler fetch error", e);
        }
    };

    const toggleAutoCrawl = async () => {
        setActionLoading(true);
        try {
            const endpoint = scheduler?.auto_enabled
                ? `${BACKEND_URL}/api/v1/scheduler/auto/stop`
                : `${BACKEND_URL}/api/v1/scheduler/auto/start`;
            await fetch(endpoint, { method: 'POST' });
            await fetchSchedulerStatus();
        } catch (e) {
            console.error("Toggle error", e);
        }
        setActionLoading(false);
    };

    const startManualCrawl = async () => {
        setActionLoading(true);
        try {
            await fetch(`${BACKEND_URL}/api/v1/scheduler/manual`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ categories: ["hot", "new", "completed"], max_pages: 5 })
            });
            await fetchSchedulerStatus();
        } catch (e) {
            console.error("Manual crawl error", e);
        }
        setActionLoading(false);
    };

    const stopCrawl = async () => {
        setActionLoading(true);
        try {
            await fetch(`${BACKEND_URL}/api/v1/scheduler/auto/stop`, { method: 'POST' });
            await fetchSchedulerStatus();
        } catch (e) {
            console.error("Stop error", e);
        }
        setActionLoading(false);
    };

    const refreshData = async () => {
        await Promise.all([fetchBackendStats(), fetchSchedulerStatus()]);
        setLastUpdated(new Date());
        setLoading(false);
    };

    useEffect(() => {
        refreshData();
        const interval = setInterval(refreshData, 3000);
        return () => clearInterval(interval);
    }, []);

    if (loading && !stats) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-xl">Đang tải...</div>
            </div>
        );
    }

    return (
        <div className="p-4 lg:p-6">
            <div className="max-w-7xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-2xl font-bold">Bảng Điều Khiển</h1>
                        <p className="text-white/50 text-sm">Quản lý thu thập dữ liệu truyện</p>
                    </div>
                    <div className="text-right">
                        <div className={`px-2 py-1 rounded text-xs font-mono ${serverStatus === 'online' ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'
                            }`}>
                            {serverStatus === 'online' ? '● ONLINE' : '● OFFLINE'}
                        </div>
                        <p className="text-xs text-white/30 mt-1">{format(lastUpdated, 'HH:mm:ss')}</p>
                    </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <StatCard label="Truyện" value={stats?.total_stories || 0} />
                    <StatCard label="Chương" value={stats?.total_chapters || 0} />
                    <StatCard label="Đã crawl" value={scheduler?.stats?.stories_crawled || 0} highlight />
                    <StatCard label="Lỗi" value={scheduler?.stats?.errors || 0} error />
                </div>

                {/* Control + Logs */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                    {/* Controls */}
                    <div className="border border-white/20 rounded-lg p-4">
                        <h2 className="font-bold mb-4">⚙️ Điều Khiển</h2>

                        <div className="space-y-3">
                            <div className="flex items-center justify-between bg-white/5 p-3 rounded">
                                <div>
                                    <div className="font-medium">Tự động (15 phút)</div>
                                    <div className="text-xs text-white/50">Crawl truyện mới định kỳ</div>
                                </div>
                                <button
                                    onClick={toggleAutoCrawl}
                                    disabled={actionLoading}
                                    className={`px-4 py-2 rounded text-sm font-medium ${scheduler?.auto_enabled
                                            ? 'bg-red-600 hover:bg-red-700'
                                            : 'bg-green-600 hover:bg-green-700'
                                        } disabled:opacity-50`}
                                >
                                    {scheduler?.auto_enabled ? 'TẮT' : 'BẬT'}
                                </button>
                            </div>

                            <div className="flex items-center justify-between bg-white/5 p-3 rounded">
                                <div>
                                    <div className="font-medium">Thủ công</div>
                                    <div className="text-xs text-white/50">Crawl ngay lập tức</div>
                                </div>
                                {scheduler?.is_crawling ? (
                                    <button
                                        onClick={stopCrawl}
                                        disabled={actionLoading}
                                        className="px-4 py-2 rounded text-sm font-medium bg-red-600 hover:bg-red-700 disabled:opacity-50"
                                    >
                                        ⏹ DỪNG
                                    </button>
                                ) : (
                                    <button
                                        onClick={startManualCrawl}
                                        disabled={actionLoading}
                                        className="px-4 py-2 rounded text-sm font-medium bg-white text-black hover:bg-gray-200 disabled:opacity-50"
                                    >
                                        ▶ BẮT ĐẦU
                                    </button>
                                )}
                            </div>
                        </div>

                        {scheduler?.current_story && (
                            <div className="mt-4 p-3 bg-yellow-900/30 border border-yellow-600/50 rounded">
                                <div className="text-xs text-yellow-400 mb-1">ĐANG CRAWL</div>
                                <div className="font-mono text-sm truncate">{scheduler.current_story}</div>
                            </div>
                        )}
                    </div>

                    {/* Logs */}
                    <div className="border border-white/20 rounded-lg p-4">
                        <h2 className="font-bold mb-4">📜 Log Realtime</h2>
                        <div className="h-48 overflow-y-auto bg-black/50 rounded p-2 font-mono text-xs space-y-1">
                            {scheduler?.logs?.length ? (
                                [...scheduler.logs].reverse().map((log, i) => (
                                    <div key={i} className="flex gap-2">
                                        <span className="text-white/40">{log.time}</span>
                                        <span className={log.message.includes('❌') ? 'text-red-400' :
                                            log.message.includes('✅') ? 'text-green-400' :
                                                'text-white/80'}>{log.message}</span>
                                    </div>
                                ))
                            ) : (
                                <div className="text-white/30 text-center py-4">Chưa có log</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Progress + Stories */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="border border-white/20 rounded-lg p-4">
                        <h3 className="font-bold mb-4">📈 Tiến Độ</h3>
                        <div className="space-y-3">
                            <BarItem label="Truyện trong DB" value={stats?.total_stories || 0} max={500} />
                            <BarItem label="Chương trong DB" value={stats?.total_chapters || 0} max={10000} />
                            <BarItem label="Session này" value={scheduler?.stats?.chapters_saved || 0} max={1000} />
                        </div>
                    </div>

                    <div className="border border-white/20 rounded-lg p-4">
                        <h3 className="font-bold mb-4">📖 Truyện Mới</h3>
                        <div className="space-y-2 max-h-36 overflow-y-auto">
                            {stats?.recent_stories?.slice(0, 5).map((s: any, i: number) => (
                                <div key={s.id || i} className="flex justify-between text-sm py-1 border-b border-white/10">
                                    <span className="truncate flex-1">{s.title}</span>
                                    <span className="text-white/40 ml-2">{s.total_chapters}</span>
                                </div>
                            ))}
                            {!stats?.recent_stories?.length && (
                                <div className="text-white/30 text-center py-2">Chưa có</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ label, value, highlight, error }: { label: string; value: number; highlight?: boolean; error?: boolean }) {
    return (
        <div className={`border rounded-lg p-3 ${error ? 'border-red-600/50 bg-red-900/20' :
                highlight ? 'border-green-600/50 bg-green-900/20' :
                    'border-white/20'
            }`}>
            <div className="text-white/50 text-xs mb-1">{label}</div>
            <div className={`text-2xl font-bold font-mono ${error ? 'text-red-400' : highlight ? 'text-green-400' : ''}`}>
                {value.toLocaleString()}
            </div>
        </div>
    );
}

function BarItem({ label, value, max }: { label: string; value: number; max: number }) {
    const percent = Math.min((value / max) * 100, 100);
    return (
        <div>
            <div className="flex justify-between text-xs mb-1">
                <span className="text-white/50">{label}</span>
                <span className="font-mono">{value.toLocaleString()}</span>
            </div>
            <div className="bg-white/10 rounded h-2">
                <div className="bg-white h-2 rounded transition-all" style={{ width: `${percent}%` }}></div>
            </div>
        </div>
    );
}
