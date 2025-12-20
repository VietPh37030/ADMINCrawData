"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from "@/components/ui/chart";
import { TrendingUp, BookOpen, FileText, AlertCircle } from "lucide-react";

interface CrawlStat {
    id?: string;
    date: string;
    stories_crawled: number;
    chapters_crawled: number;
    content_fetched?: number;
    errors: number;
}

interface CrawlStatsChartProps {
    data: CrawlStat[];
    isLoading?: boolean;
}

const chartConfig = {
    stories_crawled: {
        label: "Truyện",
        color: "#22c55e",
    },
    chapters_crawled: {
        label: "Chương",
        color: "#3b82f6",
    },
    errors: {
        label: "Lỗi",
        color: "#ef4444",
    },
} satisfies ChartConfig;

export default function CrawlStatsChart({ data, isLoading }: CrawlStatsChartProps) {
    // Format data for chart
    const chartData = data
        .slice(0, 7)
        .reverse()
        .map((item) => ({
            date: new Date(item.date).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit' }),
            stories_crawled: item.stories_crawled,
            chapters_crawled: item.chapters_crawled,
            errors: item.errors,
        }));

    // Calculate totals
    const totalStories = data.reduce((acc, item) => acc + item.stories_crawled, 0);
    const totalChapters = data.reduce((acc, item) => acc + item.chapters_crawled, 0);
    const totalErrors = data.reduce((acc, item) => acc + item.errors, 0);

    if (isLoading) {
        return (
            <Card className="h-full">
                <CardHeader>
                    <CardTitle>📊 Thống Kê Crawl</CardTitle>
                </CardHeader>
                <CardContent className="flex items-center justify-center h-64">
                    <div className="animate-pulse text-white/30">Đang tải...</div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="h-full">
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-green-400" />
                    Thống Kê Crawl Backend
                </CardTitle>
                <CardDescription>7 ngày gần nhất</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* Summary Stats */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-center">
                        <BookOpen className="w-4 h-4 text-green-400 mx-auto mb-1" />
                        <p className="text-xl font-bold text-green-400">{totalStories}</p>
                        <p className="text-xs text-white/50">Truyện</p>
                    </div>
                    <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-center">
                        <FileText className="w-4 h-4 text-blue-400 mx-auto mb-1" />
                        <p className="text-xl font-bold text-blue-400">{totalChapters.toLocaleString()}</p>
                        <p className="text-xs text-white/50">Chương</p>
                    </div>
                    <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-center">
                        <AlertCircle className="w-4 h-4 text-red-400 mx-auto mb-1" />
                        <p className="text-xl font-bold text-red-400">{totalErrors}</p>
                        <p className="text-xs text-white/50">Lỗi</p>
                    </div>
                </div>

                {/* Chart */}
                {chartData.length > 0 ? (
                    <ChartContainer config={chartConfig} className="h-48 w-full">
                        <AreaChart data={chartData} margin={{ left: 0, right: 0, top: 10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                                tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                            />
                            <YAxis
                                tickLine={false}
                                axisLine={false}
                                tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
                                width={30}
                            />
                            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                            <Area
                                dataKey="chapters_crawled"
                                type="monotone"
                                fill="#3b82f6"
                                fillOpacity={0.3}
                                stroke="#3b82f6"
                                strokeWidth={2}
                            />
                            <Area
                                dataKey="stories_crawled"
                                type="monotone"
                                fill="#22c55e"
                                fillOpacity={0.3}
                                stroke="#22c55e"
                                strokeWidth={2}
                            />
                            <Area
                                dataKey="errors"
                                type="monotone"
                                fill="#ef4444"
                                fillOpacity={0.3}
                                stroke="#ef4444"
                                strokeWidth={2}
                            />
                            <ChartLegend content={<ChartLegendContent />} />
                        </AreaChart>
                    </ChartContainer>
                ) : (
                    <div className="h-48 flex items-center justify-center text-white/30">
                        Chưa có dữ liệu thống kê
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
