# Crawler Admin Dashboard

Admin dashboard để quản lý hệ thống thu thập dữ liệu truyện.

## Tính Năng

- 📊 **Dashboard Realtime**: Theo dõi số liệu thống kê trực tiếp
- ⚙️ **Điều Khiển Crawler**: Bật/tắt auto-crawl, crawl thủ công
- 📜 **Log Realtime**: Xem tiến trình crawl theo thời gian thực
- 📚 **Tài Liệu API**: Hướng dẫn sử dụng API chi tiết cho frontend

## Công Nghệ

- Next.js 14 (App Router)
- TypeScript
- TailwindCSS

## Cài Đặt

```bash
npm install
npm run dev
```

Mở http://localhost:3000

## API Backend

Base URL: `https://crawldataapi.onrender.com`

Xem chi tiết tại tab "Tài Liệu API" trong dashboard.

## Deploy Vercel

1. Push code lên GitHub
2. Vào vercel.com → Import Project
3. Deploy (không cần config gì thêm)
