"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';

interface CrawlStat {
    date: string;
    stories_crawled: number;
    chapters_crawled: number;
    content_fetched: number;
    errors: number;
}

interface StatsChartProps {
    data: CrawlStat[];
    isLoading?: boolean;
}

export default function StatsChart({ data, isLoading }: StatsChartProps) {
    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>📈 Thống Kê Crawl</CardTitle>
                    <CardDescription>7 ngày gần nhất</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-64 flex items-center justify-center text-white/30">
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
                    <CardTitle>📈 Thống Kê Crawl</CardTitle>
                    <CardDescription>7 ngày gần nhất</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="h-64 flex items-center justify-center text-white/30">
                        Chưa có dữ liệu thống kê
                    </div>
                </CardContent>
            </Card>
        );
    }

    // Format date for display
    const formattedData = data.map(d => ({
        ...d,
        displayDate: new Date(d.date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })
    })).reverse();

    return (
        <Card>
            <CardHeader>
                <CardTitle>📈 Thống Kê Crawl</CardTitle>
                <CardDescription>7 ngày gần nhất</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={formattedData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                            <XAxis
                                dataKey="displayDate"
                                stroke="rgba(255,255,255,0.5)"
                                fontSize={12}
                            />
                            <YAxis stroke="rgba(255,255,255,0.5)" fontSize={12} />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'rgba(0,0,0,0.8)',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                    borderRadius: '8px'
                                }}
                                labelStyle={{ color: 'white' }}
                            />
                            <Legend />
                            <Bar
                                dataKey="stories_crawled"
                                name="Truyện"
                                fill="#22c55e"
                                radius={[4, 4, 0, 0]}
                            />
                            <Bar
                                dataKey="chapters_crawled"
                                name="Chương"
                                fill="#3b82f6"
                                radius={[4, 4, 0, 0]}
                            />
                            <Bar
                                dataKey="content_fetched"
                                name="Nội dung"
                                fill="#a855f7"
                                radius={[4, 4, 0, 0]}
                            />
                            <Bar
                                dataKey="errors"
                                name="Lỗi"
                                fill="#ef4444"
                                radius={[4, 4, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
