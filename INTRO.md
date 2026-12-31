# Lời mở đầu · Chương I

Phim chạy ngoại tuyến khi chọn **Bắt đầu**. Mở một bản lưu sẽ dùng trạng thái của bản lưu đó. Bỏ qua và xem hết cùng đưa Eiren vào Phòng Ngủ Cũ, nơi đoạn thoại mở đầu trao manh mối trên cổ tay. Phim không ghi vào bản lưu. Sau đoạn thoại, game tự lưu theo cơ chế của Chương I.

## Nguồn hình ảnh và lời thoại

Kịch bản đạo diễn 90 giây do chủ dự án cung cấp. Cảnh 9 đổi câu hỏi cuối thành “Sao mình cứ thấy nơi này quen đến thế?” và chỉ cho thấy một phần trang giấy mờ. Các tranh WebP trong [thư mục intro](src/renderer/assets/intro/) được tạo mới bằng OpenAI Image Generation cho bản này. Tham chiếu mỹ thuật là menu Avelorn và bảng chân dung của dự án, đặc biệt là Eiren và Giám viện. Tệp xuất được tách thành các khung riêng rồi nén WebP.

| Cảnh | Giây | Tranh | Chuyển động và âm thanh chính |
| --- | --- | --- | --- |
| 1 | 0–8 | vareth, roofs | Chuông trầm, tuyết xiên qua mái nhà và Vareth |
| 2 | 8–17 | cradle | Máy tiến qua cửa sổ, gió và cello |
| 3 | 17–26 | descent | Ánh đuốc trên cầu thang, tiếng chân trên đá |
| 4 | 26–36 | spring, roots, crypt | Rễ cây che cú cắt từ đồng hoa xuống chuông, chim và tiếng kim loại |
| 5 | 36–45 | avelorn | Rừng thông mất màu, tro rơi, gió |
| 6 | 45–54 | ledger, roots | Vết tro che chân dung, trang giấy khô |
| 7 | 54–63 | silver, awake | Chuông bạc, cắt đen ở giây 59, tiếng hít vào |
| 8 | 63–72 | ring | Nhẫn bạc và sổ rách, tiếng kim loại và lật giấy |
| 9 | 72–81 | window, omen | Nhịp tim, cận cảnh ngón tay từ giây 76 đến 78 |
| 10 | 81–90 | nave, bronze | Ánh nến, quả lắc, cắt sang tiêu đề ở giây 87 |

[Trình dựng](src/renderer/intro.js) và [các lớp hình](src/renderer/intro.css) sử dụng mặt phẳng tranh nền, lớp cận lấy từ tranh bằng mặt nạ hoặc tranh riêng, lớp hạt Canvas và ánh sáng. Chuyển động của người và đạo cụ chủ yếu được gợi qua bố cục, dịch máy, lớp phủ và cắt cảnh. Huy hiệu chuông, Cinzel, Cormorant Garamond và Literata được dùng lại từ menu. Giấy phép phông chữ trong [assets/fonts](src/renderer/assets/fonts/).

## Nguồn âm thanh

Các bản Ogg Vorbis 48 kHz được trộn trước theo thời gian của phim. Thanh âm lượng tổng áp dụng cho cả ba, thanh nhạc và hiệu ứng điều chỉnh từng lớp tương ứng. Nút tắt tiếng chỉ áp dụng cho phim. Phụ đề tự hiện khi tắt tiếng, khi âm lượng tổng bằng 0 hoặc khi thiếu bản thoại.

- **score.ogg** dùng nhạc nền nguyên bản tạo cho dự án bằng OpenAI Sound. Dây, cello, piano và hợp xướng không lời. Cắt nhạc ở giây 59 và 87.
- **effects.ogg** được dựng từ hai bản hiệu ứng gốc tạo bằng OpenAI Sound. Gồm chuông đồng, gió, bước chân, đuốc, chim, kim loại, chuông bạc, hơi thở, giấy và nhịp tim. Hiệu ứng đã được cắt, đổi tốc độ, căn âm lượng và đặt thời điểm riêng.
- **voices.ogg** dùng lời Việt tổng hợp ngoại tuyến bằng [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) của Phạm Nguyễn Ngọc Bảo, SDK 3.9.2, với giọng Anh Khôi cho người dẫn và Minh Quân cho Eiren. Điều chỉnh cao độ, tốc độ, khoảng nghỉ và tiếng vang khi dựng. Mô hình và giọng mẫu có giấy phép [Apache 2.0](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo/blob/main/LICENSE). Game chỉ chứa bản thu thành phẩm. Không cần cài công cụ tạo giọng hay kết nối mạng.

## Kiểm tra bản Portable

Sau khi đóng gói, có thể chạy kiểm tra tích hợp từ PowerShell trong thư mục dự án với Node.js 22 và `playwright-core` được cài riêng cho kiểm thử.

```powershell
npm install --no-save --package-lock=false playwright-core@1.55.1
node tests/portable.cjs .\dist\The-Ashen-Vow-v0.2.0-Portable.exe
```

Bài kiểm tra dùng thư mục dữ liệu tạm. Nó thử bỏ qua ngay khi đang nạp, ở giây 46 và 88, mở lại bản lưu bằng hai đường, bật tắt tiếng, theo dõi tranh và phụ đề trong một lượt phát thực, rồi so sánh bản lưu tay với trạng thái ban đầu.
