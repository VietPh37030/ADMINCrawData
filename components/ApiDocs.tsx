"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';

const API_BASE = "https://crawldataapi.onrender.com";

const endpoints = [
    {
        method: "GET",
        path: "/api/v1/novels",
        description: "Lấy danh sách tất cả truyện",
        params: "?limit=10&offset=0",
        example: `${API_BASE}/api/v1/novels?limit=10`,
    },
    {
        method: "GET",
        path: "/api/v1/novels/{id}",
        description: "Lấy chi tiết 1 truyện theo ID",
        params: "id: UUID của truyện",
        example: `${API_BASE}/api/v1/novels/abc123`,
    },
    {
        method: "GET",
        path: "/api/v1/novels/{id}/chapters",
        description: "Lấy danh sách chương của truyện",
        params: "?limit=50&offset=0",
        example: `${API_BASE}/api/v1/novels/abc123/chapters?limit=50`,
    },
    {
        method: "GET",
        path: "/api/v1/chapters/{id}",
        description: "Lấy nội dung chương (tự động crawl nếu chưa có)",
        params: "id: UUID của chương",
        example: `${API_BASE}/api/v1/chapters/xyz789`,
    },
    {
        method: "GET",
        path: "/api/v1/scheduler/status",
        description: "Lấy trạng thái crawler hiện tại",
        params: "Không có",
        example: `${API_BASE}/api/v1/scheduler/status`,
    },
    {
        method: "POST",
        path: "/api/v1/scheduler/manual",
        description: "Chạy crawl thủ công",
        params: "Body: { categories: ['hot', 'new'], max_pages: 5 }",
        example: "POST với JSON body",
    },
];

export default function ApiDocs() {
    return (
        <div className="space-y-4 h-full overflow-y-auto">
            <Card>
                <CardHeader>
                    <CardTitle>📚 API Documentation</CardTitle>
                    <CardDescription>
                        Base URL: <code className="bg-black/30 px-2 py-1 rounded">{API_BASE}</code>
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg text-sm">
                        <p className="text-blue-400 font-medium mb-2">💡 Cách sử dụng:</p>
                        <ol className="list-decimal list-inside space-y-1 text-white/70">
                            <li>Gọi <code>/api/v1/novels</code> để lấy danh sách truyện</li>
                            <li>Lấy <code>id</code> của truyện muốn đọc</li>
                            <li>Gọi <code>/api/v1/novels/{'{id}'}/chapters</code> để lấy danh sách chương</li>
                            <li>Lấy <code>id</code> của chương và gọi <code>/api/v1/chapters/{'{id}'}</code> để đọc nội dung</li>
                        </ol>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>🔗 Endpoints</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                    {endpoints.map((ep, idx) => (
                        <div key={idx} className="p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="flex items-center gap-2 mb-2">
                                <Badge variant={ep.method === 'GET' ? 'success' : 'warning'}>
                                    {ep.method}
                                </Badge>
                                <code className="text-sm font-mono text-blue-400">{ep.path}</code>
                            </div>
                            <p className="text-sm text-white/70 mb-2">{ep.description}</p>
                            <div className="text-xs text-white/50">
                                <span className="text-white/30">Params: </span>{ep.params}
                            </div>
                            <div className="text-xs mt-1">
                                <span className="text-white/30">Example: </span>
                                <code className="text-green-400 break-all">{ep.example}</code>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>📖 Response Format</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div>
                            <p className="text-sm text-white/50 mb-2">Truyện (Novel):</p>
                            <pre className="bg-black/40 p-3 rounded-lg text-xs overflow-x-auto">
                                {`{
  "id": "uuid",
  "title": "Tên truyện",
  "author": "Tác giả",
  "status": "Full" | "Đang ra",
  "total_chapters": 100,
  "cover_url": "https://...",
  "genres": ["Tiên Hiệp", "Huyền Huyễn"]
}`}
                            </pre>
                        </div>
                        <div>
                            <p className="text-sm text-white/50 mb-2">Chương (Chapter):</p>
                            <pre className="bg-black/40 p-3 rounded-lg text-xs overflow-x-auto">
                                {`{
  "id": "uuid",
  "novel_id": "uuid",
  "chapter_number": 1,
  "title": "Chương 1: Abc",
  "content": "Nội dung chương...",
  "navigation": {
    "prev_chapter_id": null,
    "next_chapter_id": "uuid"
  }
}`}
                            </pre>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>🔧 Swagger UI</CardTitle>
                </CardHeader>
                <CardContent>
                    <a
                        href={`${API_BASE}/docs`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                    >
                        📄 Mở Swagger Documentation
                    </a>
                    <p className="text-sm text-white/50 mt-2">
                        Xem đầy đủ API và test trực tiếp tại Swagger UI
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
