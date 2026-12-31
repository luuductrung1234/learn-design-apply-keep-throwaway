# Chợ Sushi Đêm

Mỗi người chơi là chủ một quán sushi trong khu chợ đêm pixel. Các quán tranh nhau nguyên liệu để được cấp phép nấu từng món, rồi đón khách bằng thực đơn của mình. Luật, món, khách và tranh đều làm riêng cho game này. Chơi 2 hoặc 3 người trên cùng một màn hình, hoặc đấu với 1 hay 2 máy. Cách chơi: xem [HUONG-DAN-CHOI.md](HUONG-DAN-CHOI.md).

Viết bằng HTML, CSS và JavaScript thuần. Không framework, không bước build, không máy chủ, chạy được trên GitHub Pages.

## Các file

| File | Việc |
|---|---|
| `public/data.js` | Món, khách và các con số để cân bằng |
| `public/engine.js` | Luật chơi, không đụng tới giao diện |
| `public/ai.js` | Máy chơi, hai mức dễ và khó, không nhìn các món chưa ra |
| `public/art.js` | Tranh pixel vẽ bằng mã |
| `public/scene.js` | Cảnh nền chợ đêm bên bãi biển: sóng, đèn lồng, khách và chủ quán |
| `public/fx.js` | Hiệu ứng bay, tia sáng, pháo hoa và âm thanh |
| `public/music.js` | Nhạc nền "Chợ bên biển", tạo bằng mã |
| `public/tips.js` | Lời giải thích và chế độ trợ giúp |
| `public/game.js` | Giao diện và lượt chơi |

## Chạy và kiểm tra

```bash
python3 -m http.server 8000 -d public   # mở http://localhost:8000
node tests/rules.js                     # kiểm tra luật
node tests/balance.js 300               # cho máy tự đấu để xem cân bằng
```

Có thể chạy từng phần cùng lúc: `node tests/balance.js 500 2`, `node tests/balance.js 500 3`, `node tests/balance.js 500 level`.

## Tự chỉnh

| Muốn | Sửa ở đâu |
|---|---|
| Điểm và nguyên liệu cần của món | `RECIPES` trong `data.js` |
| Điểm để thắng, giới hạn, số nguyên liệu | `RULES` trong `data.js` |
| Khách và bộ món họ thích | `VISITORS` trong `data.js` |
| Giai điệu, nhịp và âm lượng nhạc nền | `BPM`, `VOLUME` và phần "Bản nhạc" trong `music.js` |
| Màu sắc | dòng `:root` trong `style.css` |

Sau khi đổi số, chạy lại hai bài kiểm tra ở trên.
