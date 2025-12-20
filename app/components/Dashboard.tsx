"use client";

import { useEffect, useState, useCallback } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StatsChart from '@/components/StatsChart';
import GenresTable from '@/components/GenresTable';
import { BookOpen, Database, AlertCircle, Play, Square, RefreshCw, Zap, Activity, Wifi, WifiOff } from 'lucide-react';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import ChapterReader from '@/components/ChapterReader';
import ApiDocs from '@/components/ApiDocs';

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

interface LogEntry {
    time: string;
    message: string;
}

interface SchedulerStatus {
    auto_enabled: boolean;
    is_crawling: boolean;
    current_story: string;
    current_story_title: string;
    progress: {
        current_chapter: number;
        total_chapters: number;
        percent: number;
        status: 'idle' | 'crawling_list' | 'crawling_story' | 'saving_chapters' | 'done';
    };
    stats: {
        stories_crawled: number;
        chapters_saved: number;
        errors: number;
    };
    logs: LogEntry[];
}

const BACKEND_URL = "https://crawldataapi.onrender.com";

export default function Dashboard() {
    // Supabase Realtime data (no polling needed!)
    const {
        stories: realtimeStories,
        crawlStats,
        genres,
        isConnected,
        totalStories,
        totalChapters,
        fetchChaptersForStory
    } = useRealtimeData();

    const [scheduler, setScheduler] = useState<SchedulerStatus | null>(null);
    const [serverOnline, setServerOnline] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [selectedStory, setSelectedStory] = useState<Story | null>(null);
    const [storyChapters, setStoryChapters] = useState<Chapter[]>([]);
    const [loadingChapters, setLoadingChapters] = useState(false);
    const [loading, setLoading] = useState(false);
    const [readingChapterId, setReadingChapterId] = useState<string | null>(null);

    // Convert realtime stories to local format OR use fallback
    const [apiStories, setApiStories] = useState<Story[]>([]);

    // Use realtime stories if available, otherwise use API fallback
    const allStories: Story[] = realtimeStories.length > 0
        ? realtimeStories.map(s => ({
            id: s.id,
            title: s.title,
            author: s.author || '',
            total_chapters: s.total_chapters,
            status: s.status,
            cover_url: s.cover_url || undefined,
            genres: s.genres,
            created_at: s.created_at,
        }))
        : apiStories;

    // Fetch scheduler status AND stories from API (fallback for when Supabase not configured)
    const fetchData = useCallback(async () => {
        try {
            const [schedulerRes, storiesRes] = await Promise.all([
                fetch(`${BACKEND_URL}/api/v1/scheduler/status`),
                fetch(`${BACKEND_URL}/api/v1/novels?limit=100`),
            ]);

            if (schedulerRes.ok) {
                setScheduler(await schedulerRes.json());
                setServerOnline(true);
            }

            // Always fetch stories from API as fallback
            if (storiesRes.ok) {
                const data = await storiesRes.json();
                setApiStories(data.data || []);
            }

            setLastUpdated(new Date());
        } catch (e) {
            setServerOnline(false);
        }
    }, []);

    // Auto refresh
    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 3000);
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

    const toggleAuto = async () => {
        setLoading(true);
        const endpoint = scheduler?.auto_enabled ? 'stop' : 'start';
        await fetch(`${BACKEND_URL}/api/v1/scheduler/auto/${endpoint}`, { method: 'POST' });
        await fetchSchedulerStatus();
        setLoading(false);
    };

    const startCrawl = async () => {
        setLoading(true);
        await fetch(`${BACKEND_URL}/api/v1/scheduler/manual`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categories: ["hot", "new", "completed"], max_pages: 5 })
        });
        await fetchSchedulerStatus();
        setLoading(false);
    };

    const stopCrawl = async () => {
        setLoading(true);
        await fetch(`${BACKEND_URL}/api/v1/scheduler/auto/stop`, { method: 'POST' });
        await fetchSchedulerStatus();
        setLoading(false);
    };

    return (
        <div className="min-h-screen flex bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">

            {/* Sidebar - Stories List */}
            <aside className="w-80 border-r border-white/10 flex flex-col bg-black/20">
                <div className="p-4 border-b border-white/10">
                    <h2 className="font-bold text-lg flex items-center gap-2">
                        <BookOpen className="w-5 h-5" />
                        Danh Sách Truyện
                    </h2>
                    <p className="text-xs text-white/50 mt-1">{allStories.length} truyện</p>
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
                                <Badge variant={story.status === 'Full' ? 'success' : 'warning'} className="text-[10px]">
                                    {story.total_chapters} ch
                                </Badge>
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
                <header className="p-4 border-b border-white/10 flex justify-between items-center bg-black/20">
                    <div>
                        <h1 className="text-xl font-bold flex items-center gap-2">
                            <Activity className="w-6 h-6 text-green-400" />
                            Crawler Dashboard
                        </h1>
                        <p className="text-xs text-white/50 flex items-center gap-1 mt-1">
                            <RefreshCw className="w-3 h-3" />
                            Cập nhật: {format(lastUpdated, 'HH:mm:ss')}
                        </p>
                    </div>
                    <Badge variant={serverOnline ? 'success' : 'destructive'}>
                        {serverOnline ? '● ONLINE' : '● OFFLINE'}
                    </Badge>
                </header>

                {/* Stats Cards */}
                <div className="p-4 border-b border-white/10 grid grid-cols-4 gap-3">
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-blue-500/20">
                                    <BookOpen className="w-5 h-5 text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-white/50">Truyện</p>
                                    <p className="text-2xl font-bold">{totalStories}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-purple-500/20">
                                    <Database className="w-5 h-5 text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-white/50">Chương</p>
                                    <p className="text-2xl font-bold">{totalChapters}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-green-500/20">
                                    <Zap className="w-5 h-5 text-green-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-white/50">Đã Crawl</p>
                                    <p className="text-2xl font-bold text-green-400">{scheduler?.stats?.stories_crawled || 0}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-red-500/20">
                                    <AlertCircle className="w-5 h-5 text-red-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-white/50">Lỗi</p>
                                    <p className="text-2xl font-bold text-red-400">{scheduler?.stats?.errors || 0}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Content Area with Tabs */}
                <div className="flex-1 p-4 overflow-hidden">
                    <Tabs defaultValue="controls" className="h-full flex flex-col">
                        <TabsList className="mb-4">
                            <TabsTrigger value="controls">⚙️ Điều Khiển</TabsTrigger>
                            <TabsTrigger value="story">📖 Chi Tiết Truyện</TabsTrigger>
                            <TabsTrigger value="stats">📈 Thống Kê</TabsTrigger>
                            <TabsTrigger value="docs">📑 Tài Liệu API</TabsTrigger>
                        </TabsList>

                        {/* Tab: Controls */}
                        <TabsContent value="controls" className="flex-1 flex gap-4">
                            <div className="w-1/2 flex flex-col gap-4">
                                {/* Control Buttons */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Điều Khiển Crawler</CardTitle>
                                        <CardDescription>Bật/tắt auto-crawl hoặc chạy thủ công</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={toggleAuto}
                                                disabled={loading}
                                                variant={scheduler?.auto_enabled ? 'destructive' : 'success'}
                                                className="flex-1"
                                            >
                                                Auto: {scheduler?.auto_enabled ? 'TẮT' : 'BẬT'}
                                            </Button>

                                            {scheduler?.is_crawling ? (
                                                <Button
                                                    onClick={stopCrawl}
                                                    disabled={loading}
                                                    variant="destructive"
                                                    className="flex-1"
                                                >
                                                    <Square className="w-4 h-4 mr-2" /> DỪNG
                                                </Button>
                                            ) : (
                                                <Button
                                                    onClick={startCrawl}
                                                    disabled={loading}
                                                    className="flex-1"
                                                >
                                                    <Play className="w-4 h-4 mr-2" /> CRAWL
                                                </Button>
                                            )}
                                        </div>

                                        {/* Progress Panel */}
                                        {scheduler?.is_crawling && scheduler.current_story && (
                                            <div className="p-4 bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/30 rounded-lg space-y-3">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-blue-400 font-medium">🔄 Đang crawl:</span>
                                                    <Badge variant="secondary">
                                                        {scheduler.progress?.status === 'crawling_story' ? 'Phân tích' :
                                                            scheduler.progress?.status === 'saving_chapters' ? 'Lưu chapters' :
                                                                scheduler.progress?.status === 'done' ? 'Hoàn tất' : 'Đang xử lý'}
                                                    </Badge>
                                                </div>

                                                <div className="text-white font-bold truncate">
                                                    {scheduler.current_story_title || scheduler.current_story}
                                                </div>

                                                {/* Progress Bar */}
                                                <div className="space-y-1">
                                                    <div className="flex justify-between text-xs text-white/60">
                                                        <span>Chương {scheduler.progress?.current_chapter || 0} / {scheduler.progress?.total_chapters || 0}</span>
                                                        <span className="font-bold text-green-400">{scheduler.progress?.percent || 0}%</span>
                                                    </div>
                                                    <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-300 ease-out"
                                                            style={{ width: `${scheduler.progress?.percent || 0}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>

                                {/* Status */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Trạng Thái</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="grid grid-cols-3 gap-2 text-center">
                                            <div className="p-2 bg-white/5 rounded">
                                                <p className="text-xs text-white/50">Auto</p>
                                                <Badge variant={scheduler?.auto_enabled ? 'success' : 'secondary'}>
                                                    {scheduler?.auto_enabled ? 'ON' : 'OFF'}
                                                </Badge>
                                            </div>
                                            <div className="p-2 bg-white/5 rounded">
                                                <p className="text-xs text-white/50">Crawling</p>
                                                <Badge variant={scheduler?.is_crawling ? 'warning' : 'secondary'}>
                                                    {scheduler?.is_crawling ? 'YES' : 'NO'}
                                                </Badge>
                                            </div>
                                            <div className="p-2 bg-white/5 rounded">
                                                <p className="text-xs text-white/50">Chapters Saved</p>
                                                <p className="text-lg font-bold text-green-400">
                                                    {scheduler?.stats?.chapters_saved || 0}
                                                </p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Realtime Log */}
                            <Card className="w-1/2 flex flex-col">
                                <CardHeader>
                                    <CardTitle>📜 Log Realtime</CardTitle>
                                    <CardDescription>Cập nhật tự động mỗi 3 giây</CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 overflow-hidden">
                                    <div className="h-full overflow-y-auto font-mono text-xs space-y-1 bg-black/30 rounded-lg p-3">
                                        {scheduler?.logs?.length ? (
                                            [...scheduler.logs].reverse().map((log, i) => (
                                                <div key={i} className={`flex gap-2 ${log.message.includes('❌') ? 'text-red-400' :
                                                    log.message.includes('✅') ? 'text-green-400' :
                                                        log.message.includes('⚠️') ? 'text-yellow-400' : 'text-white/70'
                                                    }`}>
                                                    <span className="text-white/30 flex-shrink-0">{log.time}</span>
                                                    <span>{log.message}</span>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-white/30 text-center py-4">Chưa có log</div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>

                        {/* Tab: Story Detail */}
                        <TabsContent value="story" className="flex-1 overflow-y-auto">
                            {selectedStory ? (
                                <div className="grid grid-cols-2 gap-4">
                                    {/* Story Info */}
                                    <Card>
                                        <CardHeader>
                                            <div className="flex gap-4">
                                                {selectedStory.cover_url && (
                                                    <img
                                                        src={selectedStory.cover_url}
                                                        alt={selectedStory.title}
                                                        className="w-20 h-28 object-cover rounded-lg"
                                                        onError={(e) => (e.currentTarget.style.display = 'none')}
                                                    />
                                                )}
                                                <div>
                                                    <CardTitle className="text-lg">{selectedStory.title}</CardTitle>
                                                    <CardDescription>Tác giả: {selectedStory.author || 'Không rõ'}</CardDescription>
                                                    <div className="mt-2">
                                                        <Badge variant={selectedStory.status === 'Full' ? 'success' : 'warning'}>
                                                            {selectedStory.status}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-3">
                                            <div className="grid grid-cols-2 gap-3">
                                                <div className="bg-white/5 p-3 rounded-lg">
                                                    <p className="text-xs text-white/50">Tổng chương</p>
                                                    <p className="text-2xl font-bold text-green-400">{selectedStory.total_chapters}</p>
                                                </div>
                                                <div className="bg-white/5 p-3 rounded-lg">
                                                    <p className="text-xs text-white/50">Đã lưu DB</p>
                                                    <p className="text-2xl font-bold text-blue-400">{storyChapters.length}</p>
                                                </div>
                                            </div>
                                            <div className="bg-white/5 p-3 rounded-lg">
                                                <p className="text-xs text-white/50 mb-1">Thể loại</p>
                                                <div className="flex flex-wrap gap-1">
                                                    {selectedStory.genres?.map((g, i) => (
                                                        <Badge key={i} variant="secondary" className="text-xs">{g}</Badge>
                                                    )) || <span className="text-white/30">Không rõ</span>}
                                                </div>
                                            </div>
                                            <div className="bg-white/5 p-3 rounded-lg">
                                                <p className="text-xs text-white/50 mb-1">ID</p>
                                                <code className="text-xs font-mono break-all">{selectedStory.id}</code>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {/* Chapter List */}
                                    <Card className="flex flex-col">
                                        <CardHeader>
                                            <CardTitle className="flex justify-between">
                                                <span>📖 Danh Sách Chương</span>
                                                <Badge variant="secondary">
                                                    {loadingChapters ? '...' : `${storyChapters.length} chương`}
                                                </Badge>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="flex-1 overflow-hidden">
                                            {loadingChapters ? (
                                                <div className="h-full flex items-center justify-center text-white/30">
                                                    <div className="animate-pulse">⏳ Đang tải chapters...</div>
                                                </div>
                                            ) : storyChapters.length > 0 ? (
                                                <div className="h-64 overflow-y-auto space-y-1">
                                                    {storyChapters.map((ch, idx) => (
                                                        <div
                                                            key={ch.id || idx}
                                                            onClick={() => setReadingChapterId(ch.id)}
                                                            className="flex gap-2 py-1.5 px-2 rounded hover:bg-white/10 text-xs cursor-pointer transition-colors"
                                                        >
                                                            <Badge variant="outline" className="flex-shrink-0">
                                                                Ch.{ch.chapter_number}
                                                            </Badge>
                                                            <span className="text-white/70 truncate">
                                                                {ch.title || `Chương ${ch.chapter_number}`}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <div className="h-full flex items-center justify-center text-white/30 text-sm">
                                                    Chưa có chương nào được lưu
                                                </div>
                                            )}
                                        </CardContent>
                                    </Card>
                                </div>
                            ) : (
                                <div className="h-full flex items-center justify-center text-white/30">
                                    <div className="text-center">
                                        <div className="text-4xl mb-2">👈</div>
                                        <p>Chọn truyện từ sidebar để xem chi tiết</p>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        {/* Tab: Stats */}
                        <TabsContent value="stats" className="flex-1 grid grid-cols-2 gap-4">
                            <StatsChart data={crawlStats} isLoading={false} />
                            <GenresTable data={genres} isLoading={false} />
                        </TabsContent>

                        {/* Tab: API Docs */}
                        <TabsContent value="docs" className="flex-1 overflow-hidden">
                            <ApiDocs />
                        </TabsContent>
                    </Tabs>
                </div>
            </main>

            {/* Chapter Reader Modal */}
            {readingChapterId && selectedStory && (
                <ChapterReader
                    chapterId={readingChapterId}
                    storyTitle={selectedStory.title}
                    onClose={() => setReadingChapterId(null)}
                    backendUrl={BACKEND_URL}
                />
            )}
        </div>
    );
}
