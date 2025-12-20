"use client";

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import CrawlStatsChart from '@/components/CrawlStatsChart';
import GenresTable from '@/components/GenresTable';
import { BookOpen, Database, AlertCircle, Play, Square, RefreshCw, Zap, Activity, Wifi, WifiOff, Loader2, Trash2 } from 'lucide-react';
import { useRealtimeData } from '@/hooks/useRealtimeData';
import ChapterReader from '@/components/ChapterReader';
import ApiDocs from '@/components/ApiDocs';
import SystemMonitor from '@/components/SystemMonitor';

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
    const [lastUpdated, setLastUpdated] = useState<string>('');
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
                fetch(`${BACKEND_URL}/api/v1/novels?limit=20`),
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

            setLastUpdated(new Date().toLocaleTimeString('vi-VN'));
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
            const res = await fetch(`${BACKEND_URL}/api/v1/novels/${storyId}/chapters?limit=10000`);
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

    const clearAllData = async () => {
        const confirmed = window.confirm(
            '⚠️ CẢNH BÁO: XÓA TOÀN BỘ DATA!\n\n' +
            'Bạn có chắc chắn muốn xóa:\n' +
            '- Tất cả Truyện\n' +
            '- Tất cả Chương\n' +
            '- Tất cả Content trong Storage\n\n' +
            'Hành động này KHÔNG THỂ HOÀN TÁC!'
        );

        if (!confirmed) return;

        setLoading(true);
        try {
            const res = await fetch(`${BACKEND_URL}/api/v1/crawler/clear-data`, { method: 'POST' });
            const data = await res.json();
            if (data.status === 'success') {
                alert(`✅ Đã xóa thành công!\n\n- ${data.details?.stories_deleted || 0} truyện\n- ${data.details?.chapters_deleted || 0} chương\n- ${data.details?.storage_files_cleared || 0} files`);
                window.location.reload();
            } else {
                alert(`❌ Lỗi: ${data.detail || 'Không thể xóa data'}`);
            }
        } catch (e) {
            alert('❌ Lỗi kết nối server!');
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen md:h-screen flex flex-col md:flex-row bg-black text-white overflow-hidden">

            {/* Sidebar - Stories List (Hidden on Mobile) */}
            <aside className="hidden md:flex w-72 border-r border-white/20 flex-col bg-zinc-950 shrink-0">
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
            <main className="flex-1 flex flex-col overflow-hidden">

                {/* Header */}
                <header className="px-4 md:px-6 py-3 md:py-4 border-b border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-black shrink-0">
                    <div>
                        <h1 className="text-lg md:text-2xl font-black tracking-tighter uppercase flex items-center gap-2 md:gap-3">
                            <div className="w-6 h-6 md:w-8 md:h-8 bg-white flex items-center justify-center">
                                <Activity className="w-4 h-4 md:w-5 md:h-5 text-black" />
                            </div>
                            <span className="hidden sm:inline">Crawler.</span>Admin
                        </h1>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-end">
                            <span className="text-[10px] uppercase tracking-widest text-white/40">Thanh Khoản Realtime</span>
                            <span className="text-sm font-mono font-bold text-white">{lastUpdated || '--:--:--'}</span>
                        </div>
                        <div className="h-8 w-[1px] bg-white/10"></div>
                        <Badge variant={serverOnline ? 'success' : 'destructive'} className="rounded-none px-3 py-1 font-bold uppercase tracking-tight">
                            {serverOnline ? 'Hệ Thống Hoạt Động' : 'Hệ Thống Ngoại Tuyến'}
                        </Badge>
                    </div>
                </header>

                {/* Stats Cards - 2 cols on mobile, 4 on desktop */}
                <div className="px-3 md:px-4 py-2 border-b border-white/20 grid grid-cols-2 md:grid-cols-4 gap-2 shrink-0">
                    <Card>
                        <CardContent className="p-3">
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
                        <CardContent className="p-3">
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
                        <CardContent className="p-3">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-green-500/20">
                                    <Zap className="w-5 h-5 text-green-400" />
                                </div>
                                <div>
                                    <p className="text-xs text-white/50">Phiên Đã Lưu</p>
                                    <p className="text-2xl font-bold text-green-400">{scheduler?.stats?.chapters_saved || 0}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="p-3">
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
                {/* Main Content Area - Expansive and Scrollable */}
                <div className="flex-1 overflow-y-auto px-3 md:px-6 py-4 bg-zinc-950">
                    <Tabs defaultValue="controls" className="w-full">
                        {/* Tabs - Scrollable on mobile */}
                        <TabsList className="bg-white/5 border border-white/10 p-1 mb-4 md:mb-8 rounded-none overflow-x-auto flex w-full">
                            <TabsTrigger value="controls" className="data-[state=active]:bg-white data-[state=active]:text-black rounded-none px-3 md:px-8 py-2 font-bold uppercase text-[10px] md:text-xs tracking-widest transition-all whitespace-nowrap">⚙️ <span className="hidden sm:inline">Cấu Hình</span></TabsTrigger>
                            <TabsTrigger value="story" className="data-[state=active]:bg-white data-[state=active]:text-black rounded-none px-3 md:px-8 py-2 font-bold uppercase text-[10px] md:text-xs tracking-widest transition-all whitespace-nowrap hidden md:flex">📖 Truyện</TabsTrigger>
                            <TabsTrigger value="stats" className="data-[state=active]:bg-white data-[state=active]:text-black rounded-none px-3 md:px-8 py-2 font-bold uppercase text-[10px] md:text-xs tracking-widest transition-all whitespace-nowrap hidden md:flex">📈 <span className="hidden md:inline">Phân Tích</span></TabsTrigger>
                            <TabsTrigger value="system" className="data-[state=active]:bg-white data-[state=active]:text-black rounded-none px-3 md:px-8 py-2 font-bold uppercase text-[10px] md:text-xs tracking-widest transition-all whitespace-nowrap">🖥️ <span className="hidden sm:inline">Hệ Thống</span></TabsTrigger>
                            <TabsTrigger value="docs" className="data-[state=active]:bg-white data-[state=active]:text-black rounded-none px-3 md:px-8 py-2 font-bold uppercase text-[10px] md:text-xs tracking-widest transition-all whitespace-nowrap hidden md:flex">📑 API</TabsTrigger>
                        </TabsList>

                        {/* Tab: Controls */}
                        <TabsContent value="controls" className="space-y-4 md:space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-8">
                                <div className="w-full md:w-1/2 flex flex-col gap-4">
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
                                                    {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                                    Auto: {scheduler?.auto_enabled ? 'TẮT' : 'BẬT'}
                                                </Button>

                                                {scheduler?.is_crawling ? (
                                                    <Button
                                                        onClick={stopCrawl}
                                                        disabled={loading}
                                                        variant="destructive"
                                                        className="flex-1"
                                                    >
                                                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Square className="w-4 h-4 mr-2" />}
                                                        DỪNG
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        onClick={startCrawl}
                                                        disabled={loading}
                                                        className="flex-1"
                                                    >
                                                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}
                                                        CRAWL
                                                    </Button>
                                                )}
                                            </div>

                                            {/* Clear Data Button - Dangerous */}
                                            <Button
                                                onClick={clearAllData}
                                                disabled={loading || scheduler?.is_crawling}
                                                variant="outline"
                                                className="w-full border-red-500/50 text-red-400 hover:bg-red-500/20 hover:text-red-300"
                                            >
                                                <Trash2 className="w-4 h-4 mr-2" />
                                                Xóa Toàn Bộ & Crawl Lại
                                            </Button>

                                            {/* Progress Panel - Clean Green Theme */}
                                            {scheduler?.is_crawling && scheduler.current_story && (
                                                <div className="p-4 bg-zinc-900 border border-green-500/30 rounded-lg space-y-4">
                                                    {/* Header with loading spinner */}
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin" />
                                                        <div className="flex-1">
                                                            <p className="text-xs text-green-400 uppercase tracking-wider font-medium">Đang Crawl</p>
                                                            <p className="text-white font-bold text-lg truncate">
                                                                {scheduler.current_story_title || scheduler.current_story}
                                                            </p>
                                                        </div>
                                                        <div className="text-right">
                                                            <p className="text-3xl font-black text-green-400">{scheduler.progress?.percent || 0}%</p>
                                                        </div>
                                                    </div>

                                                    {/* Progress Bar - Single Green Color */}
                                                    <div className="space-y-2">
                                                        <div className="w-full h-4 bg-black rounded-full overflow-hidden">
                                                            <div
                                                                className="h-full bg-green-500 rounded-full transition-all duration-500 ease-out relative"
                                                                style={{ width: `${scheduler.progress?.percent || 0}%` }}
                                                            >
                                                                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse" />
                                                            </div>
                                                        </div>
                                                        <div className="flex justify-between text-sm">
                                                            <span className="text-white/60">
                                                                Chương {scheduler.progress?.current_chapter || 0} / {scheduler.progress?.total_chapters || 0}
                                                            </span>
                                                            <span className="text-green-400 font-medium">
                                                                {scheduler.progress?.status === 'saving_chapters' ? '📝 Đang lưu...' :
                                                                    scheduler.progress?.status === 'crawling_story' ? '🔍 Đang phân tích...' :
                                                                        scheduler.progress?.status === 'done' ? '✅ Hoàn tất!' : '⏳ Đang xử lý...'}
                                                            </span>
                                                        </div>
                                                    </div>

                                                    {/* Stats Row */}
                                                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
                                                        <div className="text-center">
                                                            <p className="text-2xl font-bold text-white">{scheduler.stats?.stories_crawled || 0}</p>
                                                            <p className="text-xs text-white/50">Truyện</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-2xl font-bold text-green-400">{scheduler.stats?.chapters_saved || 0}</p>
                                                            <p className="text-xs text-white/50">Chương Đã Lưu</p>
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-2xl font-bold text-red-400">{scheduler.stats?.errors || 0}</p>
                                                            <p className="text-xs text-white/50">Lỗi</p>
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
                                                    <p className="text-xs text-white/50">Đang Crawl</p>
                                                    <Badge variant={scheduler?.is_crawling ? 'warning' : 'secondary'}>
                                                        {scheduler?.is_crawling ? 'CÓ' : 'KHÔNG'}
                                                    </Badge>
                                                </div>
                                                <div className="p-2 bg-white/5 rounded">
                                                    <p className="text-xs text-white/50">Chương Đã Lưu</p>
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
                            </div>
                        </TabsContent>

                        {/* Tab: Story Details */}
                        <TabsContent value="story" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300 min-h-full">
                            {selectedStory ? (
                                <div className="space-y-6 max-w-5xl">
                                    {/* Story Info - Full Width Header */}
                                    <Card className="rounded-none border-white/10 shadow-2xl">
                                        <CardContent className="p-8">
                                            <div className="flex flex-col md:flex-row gap-8">
                                                {selectedStory.cover_url && (
                                                    <div className="w-full md:w-64 h-96 shrink-0 relative order-2 md:order-1">
                                                        <img
                                                            src={selectedStory.cover_url}
                                                            alt={selectedStory.title}
                                                            className="w-full h-full object-cover rounded-none border border-white/20"
                                                            onError={(e) => (e.currentTarget.style.display = 'none')}
                                                        />
                                                        <div className="absolute inset-0 border-[20px] border-black/20 pointer-events-none"></div>
                                                    </div>
                                                )}
                                                <div className="flex-1 flex flex-col justify-between order-1 md:order-2">
                                                    <div>
                                                        <div className="flex items-center gap-3 mb-2">
                                                            <div className="h-[1px] w-8 bg-white/40"></div>
                                                            <span className="text-[10px] tracking-[0.3em] font-bold uppercase text-white/50">Chi Tiết Tác Phẩm</span>
                                                        </div>
                                                        <h2 className="text-4xl lg:text-5xl font-black mb-4 tracking-tighter leading-none">{selectedStory.title}</h2>
                                                        <p className="text-xl text-white/60 mb-6 italic underline underline-offset-8 decoration-white/10">{selectedStory.author || 'Tác Giả Vô Danh'}</p>

                                                        <div className="flex flex-wrap gap-2 mb-8 uppercase tracking-tighter text-xs">
                                                            <Badge variant={selectedStory.status === 'Full' ? 'success' : 'warning'} className="rounded-none px-4 py-1.5 font-black text-[10px]">
                                                                TÌNH TRẠNG: {selectedStory.status}
                                                            </Badge>
                                                            {selectedStory.genres?.map((g, i) => (
                                                                <Badge key={i} variant="secondary" className="rounded-none px-4 py-1.5 font-black text-[10px] bg-white text-black">
                                                                    {g}
                                                                </Badge>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-6 border-y border-white/10">
                                                        <div>
                                                            <p className="text-[10px] uppercase font-bold text-white/30 tracking-widest mb-1">Tổng Số Chương</p>
                                                            <p className="text-3xl font-black">{selectedStory.total_chapters}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-[10px] uppercase font-bold text-white/30 tracking-widest mb-1">Dữ Liệu Local</p>
                                                            <p className="text-3xl font-black text-white/60">{storyChapters.length}</p>
                                                        </div>
                                                        <div className="col-span-2 flex items-center justify-end">
                                                            <Button
                                                                className="rounded-none bg-white text-black hover:bg-zinc-200 font-black uppercase text-xs tracking-widest px-8 py-6 h-auto"
                                                                onClick={() => {/* Triger full crawl for this story */ }}
                                                            >
                                                                Cập Nhật Dữ Liệu
                                                            </Button>
                                                        </div>
                                                    </div>

                                                    <div className="mt-6">
                                                        <p className="text-[10px] uppercase font-bold text-white/30 tracking-widest mb-2">Metadata Token</p>
                                                        <code className="text-[10px] text-white/30 font-mono block p-2 bg-black border border-white/5 truncate">{selectedStory.id}</code>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>

                                    {/* Chapter List - Full Width Below Info */}
                                    <div className="grid grid-cols-1 gap-6">
                                        <Card className="rounded-none border-white/10">
                                            <CardHeader className="border-b border-white/5 py-4">
                                                <CardTitle className="text-sm font-black uppercase tracking-widest flex items-center gap-3">
                                                    <BookOpen className="w-4 h-4" />
                                                    Lưu Trữ Chương Hồi
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="p-0">
                                                {loadingChapters ? (
                                                    <div className="py-20 flex flex-col items-center justify-center gap-4 text-white/30 italic">
                                                        <div className="w-12 h-[2px] bg-white/20 animate-pulse"></div>
                                                        <p className="text-xs tracking-widest uppercase">Đang truy xuất dữ liệu lưu trữ...</p>
                                                    </div>
                                                ) : storyChapters.length > 0 ? (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-x divide-y divide-white/5 border-b border-r border-white/5">
                                                        {storyChapters.map((ch, idx) => (
                                                            <div
                                                                key={ch.id || idx}
                                                                onClick={() => setReadingChapterId(ch.id)}
                                                                className="group flex items-center gap-4 p-4 hover:bg-white text-black cursor-pointer transition-all bg-black text-white"
                                                            >
                                                                <span className="text-[10px] font-mono opacity-40 group-hover:text-black">{ch.chapter_number.toString().padStart(3, '0')}</span>
                                                                <span className="text-sm font-bold truncate group-hover:text-black">{ch.title || `Chương ${ch.chapter_number}`}</span>
                                                                <div className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    <div className="w-4 h-[1px] bg-black"></div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="py-20 text-center text-white/20 italic text-xs uppercase tracking-widest">
                                                        Chưa phát hiện dữ liệu văn bản nội bộ
                                                    </div>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>
                                </div>
                            ) : (
                                <div className="h-96 flex flex-col items-center justify-center text-white border-2 border-dashed border-white/10 opacity-20 hover:opacity-100 transition-opacity p-20 text-center">
                                    <BookOpen className="w-16 h-16 mb-4 stroke-1" />
                                    <h3 className="text-xl font-black uppercase tracking-widest">Chưa Chọn Đối Tượng</h3>
                                    <p className="text-xs mt-2 italic">Sử dụng danh mục bên trái để bắt đầu truy xuất dữ liệu</p>
                                </div>
                            )}
                        </TabsContent>

                        {/* Tab: Stats */}
                        <TabsContent value="stats" className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="flex flex-col gap-6">
                                <section className="w-full">
                                    <CrawlStatsChart data={crawlStats} isLoading={false} />
                                </section>
                                <section className="w-full">
                                    <GenresTable data={genres} isLoading={false} />
                                </section>
                            </div>
                        </TabsContent>

                        {/* Tab: System Monitor */}
                        <TabsContent value="system" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <SystemMonitor backendUrl={BACKEND_URL} />
                        </TabsContent>

                        {/* Tab: API Docs */}
                        <TabsContent value="docs" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                            <div className="bg-zinc-900 border border-white/10 p-1">
                                <ApiDocs />
                            </div>
                        </TabsContent>
                    </Tabs>
                </div>
            </main>

            {/* Chapter Reader Modal */}
            {
                readingChapterId && selectedStory && (
                    <ChapterReader
                        chapterId={readingChapterId}
                        storyTitle={selectedStory.title}
                        onClose={() => setReadingChapterId(null)}
                        backendUrl={BACKEND_URL}
                    />
                )
            }
        </div>
    );
}
