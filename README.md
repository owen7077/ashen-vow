# THE ASHEN VOW — LỜI THỀ TÀN TRO

Game indie single-player offline thuộc thể loại **Dark Fantasy – Psychological Horror – Mystery – Tragedy**, xây dựng trên nền tảng Electron + 2.5D Pixel Art + WebGL Lighting kế thừa có chọn lọc từ *AI Ma Sói v6.5*.

> *“Khi tiếng chuông thứ mười ba vang lên, đừng để ai gọi tên mình.”*

---

## Trạng thái triển khai hiện tại

- **Giai đoạn 1 (Hoàn tất):** Thiết lập dự án độc lập tại `d:\ASHEN_GAME` (`appId: com.ashenvow.game`, lưu dữ liệu tách biệt hoàn toàn trong `ashen-vow-data/`), loại bỏ 100% mã nguồn AI/LLM, API key, quản trò, auto-chat, hộp chat, OBS audience và Hall of Fame.
- **Giai đoạn 2 (Hoàn tất — Vertical Slice Chương I: *Người Không Tên*):**
  - Bản đồ 2.5D Tu Viện Avelorn gồm 7 khu vực liên thông (Phòng Ngủ Cũ, Phòng Trống IV, Hành Lang Tây, Phòng Y Tế, Đại Sảnh Nến, Thư Viện Cổ, Nhà Nguyện Tro) + Cửa Ký Túc Xá Đông & Hầm Chuông niêm phong chờ Chương II–IV.
  - 7 NPC có thể tương tác trực tiếp (Soren, Caelan, Mara, Ilyas, Aldric, Vesper, Orin) + dấu vết của Liora và Sổ Đăng Ký 12 cái tên.
  - Điều tra chiếc giường còn ấm ở Phòng IV, Sổ Đăng Ký 12 tên, câu đố Khóa Ba Vòng La Mã (Rương Hồ Sơ Giao Ước), 3 lựa chọn niềm tin/bí mật có hệ quả trực tiếp trong cuối Chương I và được lưu sang các chương sau.
  - Sự kiện kết Chương I: Tiếng Chuông Thứ Nhất ngân lên, ánh sáng chuyển lạnh, bức chân dung Giám viện mất khuôn mặt ngay trên bản đồ & khung thoại.
  - Hệ thống Nhật ký điều tra, Di vật, Save/Load (Auto-checkpoint + 3 ô lưu tay), Settings (tắt shader nặng, giảm nhấp nháy, phụ đề, âm lượng) và âm thanh tổng hợp Web Audio API 100% offline.
- **Giai đoạn 3 (Sẵn sàng mở rộng):** Kiến trúc `StoryEngine` + `chapter*Data.js` thống nhất sẵn sàng nối tiếp Chương II–V và 3 kết thúc (*Lời Thề*, *Tàn Tro*, *Người Giữ Chuông*).

## Điều khiển

| Phím | Chức năng |
| --- | --- |
| `W A S D` / `Phím mũi tên` | Di chuyển Eiren trong tu viện |
| `E` (hoặc `Space` / Click trong hội thoại) | Tương tác vật thể / Nói chuyện / Tiếp tục thoại |
| `J` | Mở / Đóng Nhật ký điều tra (Manh mối, Di vật, Sổ 12 tên, Lựa chọn) |
| `ESC` | Tạm dừng, Lưu / Tải tiến trình hoặc mở Tùy chọn |

## Chạy, kiểm thử & đóng gói (Windows)

```powershell
# 1. Cài đặt Electron & electron-builder
npm install

# 2. Chạy bộ test tự động (cốt truyện, lưu/tải, va chạm & tương tác bản đồ)
npm test

# 3. Khởi chạy game ở chế độ phát triển (100% offline)
npm start

# 4. Đóng gói bản Windows Portable (.exe)
npm run build:exe
```

Bản đóng gói sẽ xuất ra tại `dist\The-Ashen-Vow-v0.1.0-Portable.exe`.

## Kế thừa & Loại bỏ so với AI Ma Sói v6.5

- **Kế thừa có chọn lọc (đã viết lại sạch cho bối cảnh Gothic Dark Fantasy):**
  - Kỹ thuật dựng chân dung pixel art 24×24 (`src/renderer/portraits.js`) — thay toàn bộ dàn nhân vật bằng cast nguyên bản của *The Ashen Vow*.
  - Kỹ thuật 2.5D offscreen world buffer + WebGL dynamic lighting shader (`src/renderer/abbeyMap.js`) & WebGL main menu shader (`src/renderer/mainMenu.js`) — chuyển sang bảng màu xám tro, xanh đen, đỏ rượu vang và ánh vàng nến.
  - Mô hình lưu JSON cục bộ (`src/main/saveStore.js`) — dùng schema mới & thư mục `ashen-vow-data` tách biệt hoàn toàn.
- **Đã loại bỏ hoàn toàn:** Toàn bộ AI/LLM client, prompt, API key, token counter, persona AI, chế độ Quản trò, auto-chat, hộp chat, OBS audience, Hall of Fame, chia phe và bỏ phiếu.
