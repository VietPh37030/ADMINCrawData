"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';

interface Genre {
    id: string;
    name: string;
    slug: string;
    story_count: number;
}

interface GenresTableProps {
    data: Genre[];
    isLoading?: boolean;
}

export default function GenresTable({ data, isLoading }: GenresTableProps) {
    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>🏷️ Thể Loại</CardTitle>
                    <CardDescription>Phân loại truyện</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-48 flex items-center justify-center text-white/30">
                        <div className="animate-pulse">Đang tải...</div>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!data || data.length === 0) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>🏷️ Thể Loại</CardTitle>
                    <CardDescription>Phân loại truyện</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-48 flex items-center justify-center text-white/30">
                        Chưa có thể loại nào
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>🏷️ Thể Loại</CardTitle>
                <CardDescription>{data.length} thể loại</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="max-h-64 overflow-y-auto">
                    <div className="flex flex-wrap gap-2">
                        {data.map(genre => (
                            <Badge
                                key={genre.id}
                                variant="secondary"
                                className="cursor-pointer hover:bg-white/20 transition-colors"
                            >
                                {genre.name}
                                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] bg-white/20 rounded-full">
                                    {genre.story_count}
                                </span>
                            </Badge>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
