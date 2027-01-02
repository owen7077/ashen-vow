# The Ashen Vow — Lời thề tàn tro

> “Khi tiếng chuông thứ mười ba vang lên, đừng để ai gọi tên mình.”

Eiren tỉnh dậy ở Tu viện Avelorn với một chiếc nhẫn bạc và cuốn sổ tang bị xé trang. Ngoài cửa sổ, cả khu rừng đã hóa tro. Trong sổ đăng ký của tu viện, không có tên anh.

Bản demo **Chương I — Người không tên** chạy ngoại tuyến trên Electron. Người chơi có thể đi qua bảy khu vực, trò chuyện với bảy nhân vật và khám phá hai câu đố liên hoàn. Các chương sau chưa có trong bản này.

## Tải bản chơi thử trên Windows 64 bit

1. Đăng nhập GitHub và mở [Actions → Windows Portable](https://github.com/owen7077/ashen-vow/actions/workflows/portable.yml).
2. Chọn lần chạy mới nhất có dấu tích xanh trên nhánh `main`. Bấm vào tên lần chạy để mở **Summary**.
3. Kéo xuống **Artifacts**, tải **The-Ashen-Vow-Windows-x64** và giải nén ZIP. Mở tệp kết thúc bằng **-Portable.exe** trong thư mục đã giải nén.

Nếu tệp đã hết hạn, chủ kho có thể chọn **Run workflow** trên nhánh `main` rồi đợi dấu tích xanh. **Code → Download ZIP** chỉ tải mã nguồn.

## Chạy từ mã nguồn

Cài Node.js và npm, sau đó chạy trong thư mục dự án.

```sh
npm ci
npm test
npm start
```

Dùng `npm run build:exe` để đóng gói Windows x64. Tệp portable nằm trong `dist/`. Không cần mạng khi chơi.

## Bản 0.2.1

Cảnh mở đầu có thêm các lớp chuyển động riêng cho nhân vật và đạo cụ. Hai giọng Việt mới đọc lời dẫn và lời Eiren. Tên Le Quoc Tuan xuất hiện cùng tựa game ở cuối phim.

Chọn **Bắt đầu** để xem đoạn mở đầu 90 giây. **Bỏ qua** hoặc Esc sẽ đưa bạn đến Phòng Ngủ Cũ. **Tắt tiếng** chỉ áp dụng cho đoạn phim. **Tiếp tục hành trình** và **Tải bản lưu** mở thẳng tiến trình đã lưu. Bạn có thể chỉnh cỡ phụ đề và giảm chuyển động trong **Tùy chọn**.

[Danh sách 10 cảnh, nguồn tranh, nhạc, lời thoại và cách kiểm thử](INTRO.md)

<details>
<summary>Điều khiển</summary>

| Thao tác | Cách dùng |
| --- | --- |
| Di chuyển | WASD hoặc phím mũi tên |
| Tương tác | E hoặc bấm vào tên hiện lên khi đến gần |
| Đọc tiếp | E, Space, Enter hoặc bấm vào khung thoại |
| Chọn lời đáp | Chuột hoặc Tab rồi Enter |
| Nhật ký | J hoặc nút Nhật ký |
| Tạm dừng, lưu và tải | Esc hoặc nút Menu |
| Xem tranh | Bấm vào tranh trong hội thoại hoặc nhật ký |

</details>

## Thay đổi trong Chương I

- Eiren tránh nội thất và người đứng trong phòng. Khi tải bản lưu cũ, vị trí trùng vật cản được dời tới điểm trống gần nhất trong cùng phòng.
- Lời khai và di vật mở thêm nhánh điều tra. Một số manh mối phụ thuộc vào niềm tin. Muốn trao trang sổ cho ai, Eiren phải gặp người ấy. Cả bảy nhân vật đều phản ứng với tiếng chuông đầu tiên.
- Trên bản đồ chỉ hiện tên mục tiêu gần nhất. Nhật ký giữ các suy nghĩ của Eiren. Sau ba lần thử sai, cơ cấu bị kẹt trong 12 giây.
- Menu, hộp thoại, nhật ký và tranh sự kiện dùng tài nguyên cục bộ. Bản đồ giữ pixel art và ánh sáng WebGL. Chế độ đồ họa nhẹ dùng Canvas 2D.
- Bản lưu tự động và ba ô lưu tay nằm trong `ashen-vow-data/` thuộc thư mục dữ liệu người dùng của Electron. Rương đã mở trong bản 0.1.0 vẫn mở. Để trải nghiệm đủ hai câu đố, hãy chơi từ đầu sau khi lưu riêng tiến trình cũ.

## Kiểm thử và tài nguyên

`npm test` kiểm tra điều kiện hội thoại, hai câu đố, các nhánh trao trang sổ, phản ứng sau tiếng chuông, lưu và tải, cùng đường đi từ điểm xuất phát tới cả 23 mục tiêu.

- `src/shared/chapter1Data.js` chứa dữ liệu phòng, vật cản, nhân vật, câu đố và hội thoại.
- `src/shared/storyEngine.js` xử lý tiến trình và trạng thái điều tra.
- `src/renderer/` chứa giao diện, bản đồ và âm thanh. Tranh nền menu, các bộ chân dung, năm tranh sự kiện mới và mẫu âm thanh OGG được tạo bằng công cụ AI. Các lớp tranh và giọng đọc của phim mở đầu được ghi trong [INTRO.md](INTRO.md).
- Mã nguồn dùng giấy phép MIT. Các phông Cinzel, Cormorant Garamond và Literata có giấy phép SIL Open Font License trong [thư mục phông chữ](src/renderer/assets/fonts/).
