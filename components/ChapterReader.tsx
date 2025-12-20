"use client";

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { X, Loader2, BookOpen, ArrowLeft, ArrowRight } from 'lucide-react';

interface ChapterContent {
    id: string;
    novel_id: string;
    chapter_number: number;
    title: string;
    content: string;
    navigation: {
        prev_chapter_id: string | null;
        next_chapter_id: string | null;
    };
}

interface ChapterReaderProps {
    chapterId: string;
    storyTitle: string;
    onClose: () => void;
    backendUrl: string;
}

export default function ChapterReader({ chapterId, storyTitle, onClose, backendUrl }: ChapterReaderProps) {
    const [chapter, setChapter] = useState<ChapterContent | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentChapterId, setCurrentChapterId] = useState(chapterId);

    // Fetch chapter content
    const fetchChapter = async (id: string) => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`${backendUrl}/api/v1/chapters/${id}`);
            if (!res.ok) {
                throw new Error('Không thể tải chương');
            }
            const data = await res.json();
            setChapter(data);
            setCurrentChapterId(id);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Lỗi không xác định');
        }
        setLoading(false);
    };

    // Load chapter on mount and when id changes
    useState(() => {
        fetchChapter(currentChapterId);
    });

    // Navigate to prev/next chapter
    const goToPrev = () => {
        if (chapter?.navigation.prev_chapter_id) {
            fetchChapter(chapter.navigation.prev_chapter_id);
        }
    };

    const goToNext = () => {
        if (chapter?.navigation.next_chapter_id) {
            fetchChapter(chapter.navigation.next_chapter_id);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-gray-900 rounded-xl border border-white/10 shadow-2xl overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/30">
                    <div className="flex-1">
                        <h2 className="text-sm text-white/50 truncate">{storyTitle}</h2>
                        <h3 className="text-lg font-bold truncate">
                            {loading ? 'Đang tải...' : chapter?.title || 'Chương không xác định'}
                        </h3>
                    </div>
                    <div className="flex items-center gap-2">
                        {chapter && (
                            <Badge variant="secondary">
                                Chương {chapter.chapter_number}
                            </Badge>
                        )}
                        <Button variant="ghost" size="icon" onClick={onClose}>
                            <X className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <Loader2 className="w-10 h-10 animate-spin text-blue-400" />
                            <p className="text-white/50">Đang tải nội dung chương...</p>
                            <p className="text-xs text-white/30">(Lần đầu sẽ mất vài giây để crawl nội dung)</p>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <div className="text-red-400 text-6xl">❌</div>
                            <p className="text-red-400">{error}</p>
                            <Button variant="outline" onClick={() => fetchChapter(currentChapterId)}>
                                Thử lại
                            </Button>
                        </div>
                    ) : chapter?.content ? (
                        <div
                            className="prose prose-invert prose-lg max-w-none"
                            style={{
                                whiteSpace: 'pre-wrap',
                                lineHeight: '1.8',
                                fontSize: '16px'
                            }}
                        >
                            {chapter.content}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <BookOpen className="w-16 h-16 text-white/20" />
                            <p className="text-white/50">Không có nội dung</p>
                            <p className="text-xs text-white/30">Có thể source URL đã thay đổi hoặc bị chặn</p>
                        </div>
                    )}
                </div>

                {/* Footer - Navigation */}
                <div className="flex items-center justify-between p-4 border-t border-white/10 bg-black/30">
                    <Button
                        variant="outline"
                        disabled={!chapter?.navigation.prev_chapter_id || loading}
                        onClick={goToPrev}
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Chương trước
                    </Button>

                    <span className="text-white/50 text-sm">
                        {chapter?.content ? `${chapter.content.length.toLocaleString()} ký tự` : ''}
                    </span>

                    <Button
                        variant="outline"
                        disabled={!chapter?.navigation.next_chapter_id || loading}
                        onClick={goToNext}
                    >
                        Chương sau
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
