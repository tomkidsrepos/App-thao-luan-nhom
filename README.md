# Ứng dụng Thảo luận Nhóm Trực tuyến (Thay thế giấy A0)

Ứng dụng web gọn nhẹ giúp thay thế giấy A0 trong các buổi đào tạo:
- **Học viên (Điện thoại / Máy tính):** Quét QR hoặc mở link phòng thảo luận, chọn hoặc tự nhập Tên nhóm & Câu hỏi/Nhiệm vụ, gõ kết quả thảo luận với tính năng **tự động lưu nháp (Auto-save)** liên tục và bấm gửi nộp bài.
- **Giảng viên (Admin):** Đăng nhập bằng mã PIN (mặc định `1234`), tạo phiên & mã QR tham gia, theo dõi bài nộp **realtime**, **trình chiếu máy chiếu** (1 nhóm phóng to hoặc so sánh nhiều nhóm cạnh nhau), và **xuất file Word (`.docx`) / PDF**.

---

## 1. Chạy thử ngay trên máy (Chế độ Demo)

```bash
npm install
npm run dev
```

Khi chưa cấu hình Firebase, ứng dụng tự chạy ở **Chế độ Demo (Offline)** dùng `localStorage` và `BroadcastChannel` (bạn có thể mở 2 tab cùng trình duyệt: 1 tab Giảng viên, 1 tab Nhóm làm bài để thử nghiệm ngay lập tức).

---

## 2. Cấu hình Firebase Firestore (Để dùng online nhiều điện thoại)

1. Truy cập [Firebase Console](https://console.firebase.google.com/) -> tạo Project mới (miễn phí).
2. Vào **Build -> Firestore Database -> Create database** -> chọn **Start in test mode** (hoặc cấu hình Rules cho phép đọc/ghi collection `sessions` và `submissions`).
3. Vào **Project Settings -> General -> Your apps -> Add app (`</> Web`)** để lấy thông số cấu hình (`apiKey`, `projectId`, `authDomain`, `appId`,...).
4. **Cách dùng trên máy:** Tạo file `.env` từ `.env.example` và điền các giá trị `VITE_FIREBASE_*` vào.

---

## 3. Đẩy lên GitHub & Bật GitHub Pages (Online)

1. Tạo repository mới trên GitHub và đẩy toàn bộ mã nguồn lên nhánh `main`:
   ```bash
   git init
   git add .
   git commit -m "Khoi tao app thao luan nhom"
   git branch -M main
   git remote add origin <URL_REPO_CUA_BAN>
   git push -u origin main
   ```
2. Trên GitHub Repository:
   - Vào **Settings -> Secrets and variables -> Actions -> New repository secret**, thêm các secret tương ứng với file `.env.example`:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_ADMIN_PIN` (mã PIN trang Giảng viên, VD: `1234` hoặc mã riêng của bạn)
   - Vào **Settings -> Pages -> Build and deployment -> Source**, chọn **GitHub Actions**.
3. Sau khi Action `Deploy to GitHub Pages` chạy xong, bạn sẽ nhận được đường link online `https://<ten-github>.github.io/<ten-repo>/` để dùng cho mọi buổi đào tạo!
