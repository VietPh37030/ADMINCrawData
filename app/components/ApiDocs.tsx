"use client";

const BACKEND_URL = "https://crawldataapi.onrender.com";

export default function ApiDocs() {
    return (
        <div className="p-4 lg:p-6 max-w-4xl mx-auto">
            <h1 className="text-2xl font-bold mb-6">📚 Tài Liệu API</h1>

            <div className="space-y-8">

                {/* Base URL */}
                <Section title="🔗 Base URL">
                    <code className="block bg-white/10 p-3 rounded font-mono text-green-400">
                        {BACKEND_URL}
                    </code>
                    <p className="text-white/60 text-sm mt-2">
                        Swagger UI: <a href={`${BACKEND_URL}/docs`} target="_blank" className="text-blue-400 underline">{BACKEND_URL}/docs</a>
                    </p>
                </Section>

                {/* Reader APIs */}
                <Section title="📖 API Đọc Truyện (Reader)">

                    <Endpoint
                        method="GET"
                        path="/api/v1/novels"
                        description="Lấy danh sách truyện"
                        params={[
                            { name: "page", type: "number", desc: "Trang (mặc định: 1)" },
                            { name: "limit", type: "number", desc: "Số lượng (mặc định: 20, tối đa: 100)" },
                            { name: "sort", type: "string", desc: "newest | popular" },
                        ]}
                        response={`{
  "data": [
    {
      "id": "uuid",
      "title": "Tên truyện",
      "author": "Tác giả",
      "cover_url": "https://...",
      "latest_chapter": 100,
      "status": "Đang ra"
    }
  ],
  "pagination": {
    "total_items": 500,
    "total_pages": 25,
    "current_page": 1
  }
}`}
                    />

                    <Endpoint
                        method="GET"
                        path="/api/v1/novels/{novel_id}"
                        description="Lấy chi tiết truyện"
                        response={`{
  "id": "uuid",
  "title": "Tên truyện",
  "description": "Mô tả...",
  "author": "Tác giả",
  "cover_url": "https://...",
  "source_url": "https://...",
  "status": "Full",
  "total_chapters": 682,
  "categories": ["Tiên Hiệp", "Huyền Huyễn"]
}`}
                    />

                    <Endpoint
                        method="GET"
                        path="/api/v1/novels/{novel_id}/chapters"
                        description="Lấy danh sách chương"
                        params={[
                            { name: "page", type: "number", desc: "Trang" },
                            { name: "limit", type: "number", desc: "Số lượng (tối đa: 200)" },
                        ]}
                        response={`{
  "data": [
    {
      "id": "uuid",
      "chapter_number": 1,
      "title": "Chương 1: Mở đầu"
    }
  ],
  "total_chapters": 682
}`}
                    />

                    <Endpoint
                        method="GET"
                        path="/api/v1/chapters/{chapter_id}"
                        description="Đọc nội dung chương"
                        response={`{
  "id": "uuid",
  "novel_id": "uuid",
  "chapter_number": 1,
  "title": "Chương 1: Mở đầu",
  "content": "Nội dung chương...",
  "navigation": {
    "prev_chapter_id": null,
    "next_chapter_id": "uuid"
  }
}`}
                    />

                    <Endpoint
                        method="GET"
                        path="/api/v1/search"
                        description="Tìm kiếm truyện"
                        params={[
                            { name: "q", type: "string", desc: "Từ khóa (bắt buộc)" },
                            { name: "page", type: "number", desc: "Trang" },
                            { name: "limit", type: "number", desc: "Số lượng" },
                        ]}
                        response={`{
  "data": [...],
  "pagination": {...}
}`}
                    />
                </Section>

                {/* Crawler APIs */}
                <Section title="🕷️ API Crawler (Admin)">

                    <Endpoint
                        method="POST"
                        path="/api/v1/crawler/init"
                        description="Crawl 1 truyện cụ thể"
                        body={`{
  "url": "https://truyenfull.vision/ten-truyen/",
  "crawl_chapters": true
}`}
                        response={`{
  "status": 200,
  "message": "Đã tiếp nhận yêu cầu",
  "task_id": "task_abc123"
}`}
                    />

                    <Endpoint
                        method="POST"
                        path="/api/v1/crawler/bulk-crawl"
                        description="Crawl hàng loạt từ danh sách"
                        body={`{
  "categories": ["hot", "new", "completed"],
  "max_pages": 5,
  "crawl_chapters": true
}`}
                    />

                    <Endpoint
                        method="GET"
                        path="/api/v1/scheduler/status"
                        description="Trạng thái crawler"
                        response={`{
  "auto_enabled": false,
  "is_crawling": true,
  "interval_minutes": 15,
  "last_run": "2024-01-01T12:00:00",
  "current_story": "truyen-dau-pha",
  "stats": {
    "stories_crawled": 50,
    "chapters_saved": 1000,
    "errors": 2
  },
  "logs": [
    {"time": "12:00:01", "message": "✅ Crawl xong"}
  ]
}`}
                    />

                    <Endpoint
                        method="POST"
                        path="/api/v1/scheduler/auto/start"
                        description="Bật auto-crawl (15 phút/lần)"
                    />

                    <Endpoint
                        method="POST"
                        path="/api/v1/scheduler/auto/stop"
                        description="Tắt crawler / Dừng crawl thủ công"
                    />

                    <Endpoint
                        method="POST"
                        path="/api/v1/scheduler/manual"
                        description="Bắt đầu crawl thủ công"
                        body={`{
  "categories": ["hot", "new"],
  "max_pages": 5
}`}
                    />
                </Section>

                {/* Data Models */}
                <Section title="📦 Cấu Trúc Dữ Liệu">
                    <div className="space-y-4">
                        <Model
                            name="Story (Truyện)"
                            fields={[
                                { name: "id", type: "UUID", desc: "ID duy nhất" },
                                { name: "slug", type: "string", desc: "URL slug (ten-truyen)" },
                                { name: "title", type: "string", desc: "Tên truyện" },
                                { name: "author", type: "string?", desc: "Tác giả" },
                                { name: "description", type: "text?", desc: "Mô tả" },
                                { name: "cover_url", type: "string?", desc: "Ảnh bìa" },
                                { name: "genres", type: "string[]", desc: "Thể loại" },
                                { name: "status", type: "string", desc: "Full | Đang ra" },
                                { name: "total_chapters", type: "number", desc: "Tổng số chương" },
                                { name: "source_url", type: "string", desc: "Link gốc" },
                            ]}
                        />

                        <Model
                            name="Chapter (Chương)"
                            fields={[
                                { name: "id", type: "UUID", desc: "ID duy nhất" },
                                { name: "story_id", type: "UUID", desc: "ID truyện" },
                                { name: "chapter_number", type: "number", desc: "Số chương" },
                                { name: "title", type: "string", desc: "Tiêu đề" },
                                { name: "content", type: "text", desc: "Nội dung HTML" },
                                { name: "source_url", type: "string", desc: "Link gốc" },
                            ]}
                        />
                    </div>
                </Section>

                {/* Example Code */}
                <Section title="💻 Code Mẫu (JavaScript)">
                    <pre className="bg-black/50 p-4 rounded overflow-x-auto text-sm">
                        {`// Lấy danh sách truyện
const response = await fetch('${BACKEND_URL}/api/v1/novels?page=1&limit=20');
const data = await response.json();
console.log(data.data); // Mảng truyện

// Lấy chi tiết truyện
const novel = await fetch('${BACKEND_URL}/api/v1/novels/{id}');
const novelData = await novel.json();

// Đọc chương
const chapter = await fetch('${BACKEND_URL}/api/v1/chapters/{id}');
const chapterData = await chapter.json();
console.log(chapterData.content); // Nội dung chương

// Tìm kiếm
const search = await fetch('${BACKEND_URL}/api/v1/search?q=tu+tien');
const results = await search.json();`}
                    </pre>
                </Section>

            </div>
        </div>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="border border-white/20 rounded-lg p-4">
            <h2 className="text-lg font-bold mb-4 border-b border-white/10 pb-2">{title}</h2>
            {children}
        </section>
    );
}

function Endpoint({ method, path, description, params, body, response }: {
    method: string;
    path: string;
    description: string;
    params?: { name: string; type: string; desc: string }[];
    body?: string;
    response?: string;
}) {
    return (
        <div className="mb-6 last:mb-0">
            <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-1 rounded text-xs font-bold ${method === 'GET' ? 'bg-blue-600' : 'bg-green-600'
                    }`}>{method}</span>
                <code className="text-sm font-mono">{path}</code>
            </div>
            <p className="text-white/70 text-sm mb-2">{description}</p>

            {params && (
                <div className="ml-4 mb-2">
                    <div className="text-xs text-white/50 mb-1">Query Parameters:</div>
                    {params.map(p => (
                        <div key={p.name} className="text-xs">
                            <code className="text-yellow-400">{p.name}</code>
                            <span className="text-white/40"> ({p.type})</span>
                            <span className="text-white/60"> - {p.desc}</span>
                        </div>
                    ))}
                </div>
            )}

            {body && (
                <div className="ml-4 mb-2">
                    <div className="text-xs text-white/50 mb-1">Body:</div>
                    <pre className="bg-black/30 p-2 rounded text-xs overflow-x-auto">{body}</pre>
                </div>
            )}

            {response && (
                <div className="ml-4">
                    <div className="text-xs text-white/50 mb-1">Response:</div>
                    <pre className="bg-black/30 p-2 rounded text-xs overflow-x-auto">{response}</pre>
                </div>
            )}
        </div>
    );
}

function Model({ name, fields }: {
    name: string;
    fields: { name: string; type: string; desc: string }[];
}) {
    return (
        <div className="bg-white/5 p-3 rounded">
            <h4 className="font-bold mb-2">{name}</h4>
            <div className="space-y-1">
                {fields.map(f => (
                    <div key={f.name} className="text-sm flex gap-2">
                        <code className="text-yellow-400 w-32">{f.name}</code>
                        <span className="text-white/40 w-20">{f.type}</span>
                        <span className="text-white/60">{f.desc}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
