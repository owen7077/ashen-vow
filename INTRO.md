# Lời mở đầu · Chương I

Phim chạy ngoại tuyến khi chọn **Bắt đầu**. Mở một bản lưu sẽ dùng trạng thái của bản lưu đó. Bỏ qua và xem hết cùng đưa Eiren vào Phòng Ngủ Cũ, nơi đoạn thoại mở đầu trao manh mối trên cổ tay. Phim không ghi vào bản lưu. Sau đoạn thoại, game tự lưu theo cơ chế của Chương I.

## Nguồn hình ảnh và lời thoại

Kịch bản đạo diễn 90 giây do chủ dự án cung cấp. Cảnh 9 đổi câu hỏi cuối thành “Sao mình cứ thấy nơi này quen đến thế?” và chỉ cho thấy một phần trang giấy mờ. Các tranh WebP trong [thư mục intro](src/renderer/assets/intro/) được tạo mới bằng OpenAI Image Generation cho bản này. Tham chiếu mỹ thuật là menu Avelorn và bảng chân dung của dự án, đặc biệt là Eiren và Giám viện. Tệp xuất được tách thành các khung riêng rồi nén WebP.

| Cảnh | Giây | Tranh | Chuyển động và âm thanh chính |
| --- | --- | --- | --- |
| 1 | 0–8 | vareth, roofs | Tuyết rơi, mái nhà trôi khỏi tầm mắt, quạ bay qua máy quay |
| 2 | 8–17 | cradle, nursery | Cửa sổ trượt khỏi khung hình, nôi chao rồi ngừng hẳn |
| 3 | 17–26 | descent, stairs | Đoàn người cầm đuốc đi xuống, khuất dần sau lan can |
| 4 | 26–36 | spring, roots, crypt | Bướm và cánh hoa, rễ cây che cú cắt xuống chuông ngầm |
| 5 | 36–45 | avelorn | Cành thông cận cảnh, quạ bay qua cửa hoa hồng, rừng mất màu trong tro |
| 6 | 45–54 | ledger, erased | Nét mực và chân dung lần lượt tan thành tro |
| 7 | 54–63 | silver, hand, awake, asleep | Chuông bạc rung, Eiren mở mắt, hít vào, gọi Liora |
| 8 | 63–72 | ring | Nhấc nhẫn bên ánh nến, lật trang giấy rách |
| 9 | 72–81 | window, glass, omen | Giọt mưa và bóng phản chiếu trên kính, ngón tay lần theo trang mờ từ giây 76 đến 78 |
| 10 | 81–90 | nave, bronze, hollow | Lửa và bụi sáng, quả lắc đồng, tiêu đề và Le Quoc Tuan từ giây 87 |

Bản 0.2.1 bổ sung bảy tranh bằng OpenAI Image Generation dựa trên các tranh gốc của trò chơi. Sáu nền trống là `nursery`, `stairs`, `erased`, `hand`, `glass`, `hollow`. Tranh `asleep` thể hiện Eiren nhắm mắt. Mỗi tranh được lưu riêng để có thể vẽ các lớp ở các độ sâu khác nhau. Tham khảo [bài viết của họa sĩ làm đoạn mở đầu Farthest Frontier](https://forums.crateentertainment.com/t/journey-log-06-before-the-frontier/114940) về cách tổ chức lớp tranh và canh nhịp theo lời kể. Toàn bộ hình và âm thanh dùng trong phim được tạo cho The Ashen Vow.

[Trình phát](src/renderer/intro.js) căn hình và phụ đề theo đồng hồ âm thanh. Các chi tiết chuyển động vẽ bằng Canvas 2D gồm [đàn quạ và cành cây](src/renderer/introFlight.js), [bàn tay, nhẫn và trang sổ](src/renderer/introBook.js) cùng [các cảnh còn lại](src/renderer/introMotion.js). Chế độ giảm chuyển động chỉ tải tranh chính. Huy hiệu chuông, Cinzel, Cormorant Garamond và Literata được dùng lại từ menu. Giấy phép phông chữ trong [assets/fonts](src/renderer/assets/fonts/).

## Nguồn âm thanh

Các bản Ogg Vorbis 48 kHz được trộn trước theo thời gian của phim. Thanh âm lượng tổng áp dụng cho cả ba, thanh nhạc và hiệu ứng điều chỉnh từng lớp tương ứng. Nút tắt tiếng chỉ áp dụng cho phim. Phụ đề tự hiện khi tắt tiếng, khi âm lượng tổng bằng 0 hoặc khi thiếu bản thoại.

- **score.ogg** dùng nhạc nền nguyên bản tạo cho dự án bằng OpenAI Sound. Dây, cello, piano và hợp xướng không lời. Cắt nhạc ở giây 59 và 87.
- **effects.ogg** được dựng từ hai bản hiệu ứng gốc tạo bằng OpenAI Sound. Gồm chuông đồng, gió, bước chân, đuốc, chim, kim loại, chuông bạc, hơi thở, giấy và nhịp tim. Hiệu ứng đã được cắt, đổi tốc độ, căn âm lượng và đặt thời điểm riêng.
- **voices.ogg** dùng lời Việt tổng hợp ngoại tuyến bằng [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) của Phạm Nguyễn Ngọc Bảo, SDK 3.9.2, với giọng Đức Trí cho người dẫn và Xuân Vĩnh cho Eiren. Các bản thu được chọn theo từng câu rồi chỉnh tốc độ, khoảng nghỉ, hơi thở, âm sắc, mức âm và độ vang để khớp 19 đoạn phụ đề. Mô hình và giọng mẫu có giấy phép [Apache 2.0](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo/blob/main/LICENSE). Game chỉ chứa bản thu thành phẩm. Không cần cài công cụ tạo giọng hay kết nối mạng.

## Kiểm tra bản Portable

Sau khi đóng gói, có thể chạy kiểm tra tích hợp từ PowerShell trong thư mục dự án với Node.js 22 và `playwright-core` được cài riêng cho kiểm thử.

```powershell
npm install --no-save --package-lock=false playwright-core@1.55.1
node tests/portable.cjs .\dist\The-Ashen-Vow-v0.2.1-Portable.exe
```

Bài kiểm tra dùng thư mục dữ liệu tạm. Nó thử bỏ qua ngay khi đang nạp, ở giây 46 và 88, mở lại bản lưu bằng hai đường, bật tắt tiếng, thử tạm dừng và khôi phục âm thanh, kiểm tra tên ở cảnh cuối, đếm số lần vẽ hình và theo dõi phụ đề trong một lượt phát thực, rồi so sánh bản lưu tay với trạng thái ban đầu.
