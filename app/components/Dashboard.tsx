"use client";

import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';

interface Chapter {
    id: string;
    chapter_number: number;
    title: string;
    source_url: string;
    created_at?: string;
}

interface Story {
    id: string;
    title: string;
    author: string;
    total_chapters: number;
    status: string;
    cover_url?: string;
    genres?: string[];
    created_at?: string;
}

interface Stats {
    total_stories: number;
    total_chapters: number;
    completed_tasks: number;
    processing_tasks: number;
    recent_stories: Story[];
}

interface LogEntry {
    time: string;
    message: string;
}

interface SchedulerStatus {
    auto_enabled: boolean;
    is_crawling: boolean;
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
    const [allStories, setAllStories] = useState<Story[]>([]);
    const [scheduler, setScheduler] = useState<SchedulerStatus | null>(null);
    const [serverOnline, setServerOnline] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [selectedStory, setSelectedStory] = useState<Story | null>(null);
    const [storyChapters, setStoryChapters] = useState<Chapter[]>([]);
    const [loadingChapters, setLoadingChapters] = useState(false);
    const [loading, setLoading] = useState(false);


    // Fetch all data
    const fetchData = useCallback(async () => {
        try {
            const [statsRes, schedulerRes, storiesRes] = await Promise.all([
                fetch(`${BACKEND_URL}/admin/stats`),
                fetch(`${BACKEND_URL}/api/v1/scheduler/status`),
                fetch(`${BACKEND_URL}/api/v1/novels?limit=100`),
            ]);

            if (statsRes.ok) {
                setStats(await statsRes.json());
                setServerOnline(true);
            }
            if (schedulerRes.ok) {
                setScheduler(await schedulerRes.json());
            }
            if (storiesRes.ok) {
                const data = await storiesRes.json();
                setAllStories(data.data || []);
            }
            setLastUpdated(new Date());
        } catch (e) {
            setServerOnline(false);
        }
    }, []);

    // Auto refresh
    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 2000); // 2s cho mượt
        return () => clearInterval(interval);
    }, [fetchData]);

    // Fetch chapters when story is selected
    const fetchChapters = useCallback(async (storyId: string) => {
        setLoadingChapters(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/v1/novels/${storyId}/chapters?limit=200`);
            if (res.ok) {
                const data = await res.json();
                setStoryChapters(data.data || []);
            }
        } catch (e) {
            console.error('Error fetching chapters:', e);
        }
        setLoadingChapters(false);
    }, []);

    // Handle story selection
    const handleSelectStory = (story: Story) => {
        setSelectedStory(story);
        setStoryChapters([]);
        fetchChapters(story.id);
    };

    // Actions
    const toggleAuto = async () => {
        setLoading(true);
        const endpoint = scheduler?.auto_enabled ? 'stop' : 'start';
        await fetch(`${BACKEND_URL}/api/v1/scheduler/auto/${endpoint}`, { method: 'POST' });
        await fetchData();
        setLoading(false);
    };

    const startCrawl = async () => {
        setLoading(true);
        await fetch(`${BACKEND_URL}/api/v1/scheduler/manual`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categories: ["hot", "new", "completed"], max_pages: 5 })
        });
        await fetchData();
        setLoading(false);
    };

    const stopCrawl = async () => {
        setLoading(true);
        await fetch(`${BACKEND_URL}/api/v1/scheduler/auto/stop`, { method: 'POST' });
        await fetchData();
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex">

            {/* Sidebar - Stories List */}
            <aside className="w-80 border-r border-white/10 flex flex-col">
                <div className="p-4 border-b border-white/10">
                    <h2 className="font-bold text-lg">📚 Danh Sách Truyện</h2>
                    <p className="text-xs text-white/50">{allStories.length} truyện</p>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {allStories.map(story => (
                        <div
                            key={story.id}
                            onClick={() => handleSelectStory(story)}
                            className={`p-3 border-b border-white/5 cursor-pointer transition-all hover:bg-white/5 ${selectedStory?.id === story.id ? 'bg-white/10 border-l-2 border-l-green-500' : ''
                                }`}
                        >
                            <div className="font-medium text-sm truncate">{story.title}</div>
                            <div className="flex justify-between text-xs text-white/50 mt-1">
                                <span>{story.author || 'Không rõ'}</span>
                                <span className="text-green-400">{story.total_chapters} chương</span>
                            </div>
                        </div>
                    ))}
                    {allStories.length === 0 && (
                        <div className="p-4 text-center text-white/30">Chưa có truyện</div>
                    )}
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col">

                {/* Header */}
                <header className="p-4 border-b border-white/10 flex justify-between items-center">
                    <div>
                        <h1 className="text-xl font-bold">📊 Crawler Dashboard</h1>
                        <p className="text-xs text-white/50">Cập nhật: {format(lastUpdated, 'HH:mm:ss')}</p>
                    </div>
                    <div className={`px-3 py-1 rounded text-xs font-mono ${serverOnline ? 'bg-green-900 text-green-400' : 'bg-red-900 text-red-400'
                        }`}>
                        {serverOnline ? '● ONLINE' : '● OFFLINE'}
                    </div>
                </header>

                {/* Stats Bar */}
                <div className="p-4 border-b border-white/10 grid grid-cols-4 gap-3">
                    <StatBox label="Truyện" value={stats?.total_stories || 0} />
                    <StatBox label="Chương" value={stats?.total_chapters || 0} />
                    <StatBox label="Đã crawl" value={scheduler?.stats?.stories_crawled || 0} color="green" />
                    <StatBox label="Lỗi" value={scheduler?.stats?.errors || 0} color="red" />
                </div>

                {/* Content Area */}
                <div className="flex-1 flex overflow-hidden">

                    {/* Left: Controls + Logs */}
                    <div className="w-1/2 p-4 border-r border-white/10 flex flex-col gap-4">

                        {/* Controls */}
                        <div className="bg-white/5 rounded-lg p-4">
                            <h3 className="font-bold mb-3">⚙️ Điều Khiển</h3>
                            <div className="flex gap-2">
                                <button
                                    onClick={toggleAuto}
                                    disabled={loading}
                                    className={`flex-1 py-2 rounded font-medium text-sm ${scheduler?.auto_enabled
                                        ? 'bg-red-600 hover:bg-red-700'
                                        : 'bg-green-600 hover:bg-green-700'
                                        } disabled:opacity-50`}
                                >
                                    Auto: {scheduler?.auto_enabled ? 'TẮT' : 'BẬT'}
                                </button>

                                {scheduler?.is_crawling ? (
                                    <button
                                        onClick={stopCrawl}
                                        disabled={loading}
                                        className="flex-1 py-2 rounded font-medium text-sm bg-red-600 hover:bg-red-700 disabled:opacity-50"
                                    >
                                        ⏹ DỪNG
                                    </button>
                                ) : (
                                    <button
                                        onClick={startCrawl}
                                        disabled={loading}
                                        className="flex-1 py-2 rounded font-medium text-sm bg-white text-black hover:bg-gray-200 disabled:opacity-50"
                                    >
                                        ▶ CRAWL
                                    </button>
                                )}
                            </div>

                            {scheduler?.current_story && (
                                <div className="mt-3 p-2 bg-yellow-900/30 border border-yellow-600/50 rounded text-sm">
                                    <span className="text-yellow-400">Đang crawl: </span>
                                    <span className="font-mono">{scheduler.current_story}</span>
                                </div>
                            )}
                        </div>

                        {/* Realtime Log */}
                        <div className="flex-1 bg-black/50 rounded-lg p-3 overflow-hidden flex flex-col">
                            <h3 className="font-bold mb-2 text-sm">📜 Log Realtime</h3>
                            <div className="flex-1 overflow-y-auto font-mono text-xs space-y-1">
                                {scheduler?.logs?.length ? (
                                    [...scheduler.logs].reverse().map((log, i) => (
                                        <div key={i} className={`flex gap-2 ${log.message.includes('❌') ? 'text-red-400' :
                                            log.message.includes('✅') ? 'text-green-400' : 'text-white/70'
                                            }`}>
                                            <span className="text-white/30">{log.time}</span>
                                            <span>{log.message}</span>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-white/30 text-center py-4">Chưa có log</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right: Story Detail */}
                    <div className="w-1/2 p-4 overflow-y-auto">
                        {selectedStory ? (
                            <div className="space-y-4">
                                <div className="flex gap-4">
                                    {selectedStory.cover_url && (
                                        <img
                                            src={selectedStory.cover_url}
                                            alt={selectedStory.title}
                                            className="w-24 h-32 object-cover rounded"
                                            onError={(e) => (e.currentTarget.style.display = 'none')}
                                        />
                                    )}
                                    <div className="flex-1">
                                        <h2 className="text-xl font-bold">{selectedStory.title}</h2>
                                        <p className="text-white/60 text-sm mt-1">Tác giả: {selectedStory.author || 'Không rõ'}</p>
                                        <div className="flex gap-2 mt-2">
                                            <span className={`px-2 py-1 rounded text-xs ${selectedStory.status === 'Full' ? 'bg-green-900 text-green-400' : 'bg-yellow-900 text-yellow-400'
                                                }`}>
                                                {selectedStory.status}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-white/5 p-3 rounded">
                                        <div className="text-white/50 text-xs">Tổng số chương</div>
                                        <div className="text-2xl font-bold text-green-400">{selectedStory.total_chapters}</div>
                                    </div>
                                    <div className="bg-white/5 p-3 rounded">
                                        <div className="text-white/50 text-xs">Đã lưu trong DB</div>
                                        <div className="text-2xl font-bold text-blue-400">{storyChapters.length}</div>
                                    </div>
                                </div>

                                <div className="bg-white/5 p-3 rounded">
                                    <div className="text-white/50 text-xs">Thể loại</div>
                                    <div className="text-sm mt-1">{selectedStory.genres?.join(', ') || 'Không rõ'}</div>
                                </div>

                                {/* Chapters List */}
                                <div className="bg-black/30 rounded-lg p-3">
                                    <div className="flex justify-between items-center mb-3">
                                        <h3 className="font-bold text-sm">📖 Danh Sách Chương</h3>
                                        <span className="text-xs text-white/50">
                                            {loadingChapters ? 'Đang tải...' : `${storyChapters.length} chương`}
                                        </span>
                                    </div>

                                    {loadingChapters ? (
                                        <div className="text-center py-4 text-white/30">
                                            <div className="animate-pulse">⏳ Đang tải chapters...</div>
                                        </div>
                                    ) : storyChapters.length > 0 ? (
                                        <div className="max-h-60 overflow-y-auto space-y-1">
                                            {storyChapters.map((ch, idx) => (
                                                <div
                                                    key={ch.id || idx}
                                                    className="flex gap-2 py-1 px-2 rounded hover:bg-white/5 text-xs"
                                                >
                                                    <span className="text-green-400 w-16 flex-shrink-0">
                                                        Ch.{ch.chapter_number}
                                                    </span>
                                                    <span className="text-white/70 truncate">
                                                        {ch.title || `Chương ${ch.chapter_number}`}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-4 text-white/30 text-sm">
                                            Chưa có chương nào được lưu
                                        </div>
                                    )}
                                </div>

                                <div className="bg-white/5 p-3 rounded">
                                    <div className="text-white/50 text-xs mb-1">ID</div>
                                    <code className="text-xs font-mono break-all">{selectedStory.id}</code>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex items-center justify-center text-white/30">
                                <div className="text-center">
                                    <div className="text-4xl mb-2">👈</div>
                                    <p>Chọn truyện để xem chi tiết</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

function StatBox({ label, value, color }: { label: string; value: number; color?: 'green' | 'red' }) {
    return (
        <div className={`p-3 rounded border ${color === 'green' ? 'border-green-600/50 bg-green-900/20' :
            color === 'red' ? 'border-red-600/50 bg-red-900/20' :
                'border-white/10 bg-white/5'
            }`}>
            <div className="text-xs text-white/50">{label}</div>
            <div className={`text-xl font-bold font-mono ${color === 'green' ? 'text-green-400' :
                color === 'red' ? 'text-red-400' : ''
                }`}>{value.toLocaleString()}</div>
        </div>
    );
}
