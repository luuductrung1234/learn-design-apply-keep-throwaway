# Thiên Hà Độc Bản

Game thẻ bài chiến tranh thiên hà chạy trên trình duyệt. Không có bộ bài và không có kho lá nào được tạo sẵn: mỗi lá, từ chỉ số, hiệu ứng, tên đến tranh pixel, được thuật toán tạo ra đúng lúc bốc.

Viết bằng HTML, CSS và JavaScript thuần. Không framework, không thư viện, không bước build, không backend.

## Các file

| File | Việc |
|---|---|
| `cards.js` | Thuật toán tạo lá: ngữ pháp hiệu ứng, tính giá, đặt tên, ghép lá, năm hệ và phản ứng |
| `art.js` | Thuật toán vẽ tranh pixel |
| `engine.js` | Luật đấu và máy chơi |
| `music.js` | Nhạc nền "Trôi giữa các vì sao", tạo bằng mã |
| `game.js` | Giao diện và thao tác |
| `index.html`, `style.css` | Bố cục và kiểu dáng |

## Thuật toán hoạt động thế nào

1. **Bốc số ngẫu nhiên.** `newCode()` lấy số ngẫu nhiên từ trình duyệt (`crypto.getRandomValues`) để tạo mã 12 ký tự, tức 2^60 khả năng. Cùng một mã luôn cho ra cùng một lá.
2. **Ghép hiệu ứng.** Mỗi hiệu ứng là một câu: khi nào, điều kiện, làm gì, với ai, bao nhiêu. Câu vô nghĩa bị loại bởi `makesSense()`.
3. **Cân bằng.** Mỗi phần có điểm giá trị. Lá giá `c` có tổng điểm `points(c)`. Phần điểm còn lại sau hiệu ứng và từ khóa được chia cho công và thủ. Lá dưới giá 5 có điều kiện khó khi xuất kích thì được cộng thêm điểm. Lá từ giá 5, kể cả lá ghép, luôn phải trả giá đắt ngoài năng lượng và có tổng công thủ ít nhất bằng 1,5 lần giá. Hiệu ứng cực mạnh (từ 5 điểm) chỉ có ở các lá này, và chỉ khi đó phần trả giá mới được bù thêm điểm.
4. **Vẽ tranh.** Hệ quyết định màu, hiệu ứng quyết định bộ phận (khiên, nòng pháo, băng, nanh vuốt). Hình khối được tô lên lưới 84 x 70 điểm ảnh, phồng lên như vật thật rồi chiếu sáng từ góc trên trái, thêm viền, tinh vân và quầng sáng.
5. **Chống trùng.** Trình duyệt nhớ dấu vân tay của 20.000 lá gần nhất. Nếu lá mới trùng cả chỉ số lẫn hiệu ứng, thuật toán tạo lá khác.

## Tự chỉnh

| Muốn | Sửa ở đâu |
|---|---|
| Thêm hiệu ứng | Thêm một dòng vào `DO` trong `cards.js`, và một `case` trong hàm `act` của `engine.js` |
| Thêm điều kiện | `IF` trong `cards.js` và `holds` trong `engine.js` |
| Đổi phản ứng khi ghép | `REACT` trong `cards.js` |
| Tỉ lệ lá hiếm | dòng `rare = r.weigh(...)` trong `makeCard` |
| Cái giá phải trả của lá mạnh | `NEED`, `HEAVY` (giá 5 đến 6) và `DIRE` (từ giá 7) trong `cards.js`; `canPlay` và `deploy` trong `engine.js` |
| Công thủ tối thiểu của lá mạnh | `FLOOR` trong `cards.js` |
| Lá mạnh hay yếu hơn theo giá | `points` trong `cards.js` |
| Máu, số lá trên tay, số quân, bão mặt trời | dòng đầu của `engine.js` |
| Tỉ lệ các ấn bản sưu tầm | `FINISH` trong `cards.js` |
| Giai điệu, nhịp và âm lượng nhạc nền | `BPM`, `VOLUME` và phần "Bản nhạc" trong `music.js` |
| Màu giao diện | dòng `:root` đầu file `style.css` |
| Thêm từ vào tên lá | `BODY`, `TONE`, `DEED` trong `cards.js` |

Đổi thuật toán thì mã lá cũ có thể dựng ra lá khác. Lá trong bảo tàng không bị ảnh hưởng, vì được lưu đầy đủ.

## Lưu ý

- Trận đang chơi, bảo tàng và số ván thắng chỉ lưu trong trình duyệt của từng người (`localStorage`).
- Chế độ Hai người dùng chung một màn hình. Chơi qua mạng cần thêm máy chủ.
- Phông chữ tải từ Google Fonts. Không có mạng thì game vẫn chạy với phông mặc định.
