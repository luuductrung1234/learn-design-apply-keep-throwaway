# Chiếc Bè

Game cờ chiến thuật trên trình duyệt: đấu máy, đấu hai người trên cùng thiết bị, câu đố mỗi ngày, tự chỉnh luật và chế độ Đại Chiến trên bàn 9x9 (phải bật trong Cài đặt). Viết bằng HTML, CSS và JavaScript thuần: không framework, không bước build, không backend, không cơ sở dữ liệu.

## Cấu trúc

```
chiec-be/
├── public/            <- chỉ cần deploy thư mục này
│   ├── index.html     bố cục trang và phần luật chơi
│   ├── style.css      bố cục và màu của từng giao diện
│   ├── themes.js      hình quân cờ của từng giao diện
│   ├── engine.js      luật chơi và AI, không phụ thuộc giao diện
│   ├── puzzles.js     100 câu đố
│   ├── music.js       nhạc nền "Gió đảo", tạo bằng mã
│   └── game.js        vẽ bàn cờ, chế độ chơi, cài đặt, mod
├── tests/
│   ├── balance.js     cho máy tự đấu để kiểm tra cân bằng
│   ├── puzzles.js     kiểm tra lời giải của câu đố
│   └── battle.js      kiểm tra luật Đại Chiến
├── HUONG-DAN-CHOI.md
└── README.md
```

## Chạy trên máy

Mở thẳng `public/index.html` bằng trình duyệt, hoặc chạy một server nhỏ:

```bash
cd public
python3 -m http.server 8000
# mở http://localhost:8000
```

## Deploy

### Cách 1: Netlify Drop (nhanh nhất, không cần Git)

1. Giải nén file zip.
2. Mở https://app.netlify.com/drop
3. Kéo thư mục `public` vào trang. Bạn nhận được một link `netlify.app`.
4. Đăng nhập và nhận (claim) trang đó để giữ lại lâu dài.

Muốn cập nhật: mở dự án trên Netlify, phần Production deploys, rồi kéo thư mục `public` mới vào.

### Cách 2: GitHub Pages (hợp khi muốn quản lý bằng Git)

GitHub Pages chỉ nhận thư mục gốc hoặc thư mục `docs`, nên đổi tên `public` thành `docs`:

```bash
cd chiec-be
mv public docs
sed -i.bak 's#../public/#../docs/#' tests/*.js && rm tests/*.bak
git init -b main
git add .
git commit -m "Chiec Be"
git remote add origin https://github.com/TEN-BAN/chiec-be.git
git push -u origin main
```

Trên GitHub: **Settings > Pages > Branch**, chọn `main` và `/docs`, bấm **Save**. Tài khoản miễn phí cần repo công khai. Trang có thể mất đến 10 phút để hiện.

### Cách 3: Cloudflare Pages

Trong Cloudflare, vào **Workers & Pages**, tạo dự án Pages bằng cách kéo thả, rồi tải thư mục `public` lên. Lưu ý: dự án tạo bằng cách tải lên trực tiếp không chuyển sang kết nối Git được sau này.

### Cách 4: Spring Boot

Chép nội dung của `public` vào `src/main/resources/static/chiec-be/`, rồi mở `/chiec-be/index.html`. Nếu dùng Spring Security, nhớ cho phép truy cập đường dẫn `/chiec-be/**`.

### Cách 5: Nginx trên VPS

```nginx
server {
    listen 80;
    server_name game.example.com;
    root /var/www/chiec-be;   # chép nội dung thư mục public vào đây
    index index.html;
}
```

Bật HTTPS trước khi chia sẻ cho người khác.

## Chỉnh luật

Trong `public/engine.js`:

| Muốn đổi | Sửa ở đâu |
|---|---|
| Luật mặc định (Vịt đi mấy ô, số vạch lúc đầu, bản đồ) | `STANDARD` |
| Trọng lượng quân | `WEIGHT` (ô trống, Thuyền trưởng, Trâu, Vịt, Cua) |
| Khi nào bè trượt, siêu bão | `limitAt` |
| Bè vỡ dần: bắt đầu, nhịp, ảnh hưởng của độ mòn | `BREAK_FROM`, `BREAK_EVERY`, `WEAR` |
| Số ô nứt mỗi đợt | `batch` |
| Cách đi của từng quân | `reachOf` |
| Số nước để hòa | `QUIET` |
| Độ khó của máy | `LEVELS` (số nước tính trước, độ ngẫu nhiên, tỉ lệ đi đại, giới hạn suy nghĩ) |
| Đại Chiến: số nước khai cuộc, số vạch, số nước để hòa | `BATTLE` |
| Đại Chiến: thế xếp quân | `BACK`, `FRONT` |
| Đại Chiến: cách đi của quân | `BATTLE_MOVES`, `shove` |

Phần luật chơi trong `index.html` và vài câu chữ trong `game.js` ghi sẵn các con số này, nên nhớ sửa theo. Sau đó kiểm tra lại độ cân bằng (cần Node.js):

```bash
node tests/balance.js 100                          # luật chuẩn
node tests/balance.js 100 CB1-134-01000100020200   # một mã mod
node tests/puzzles.js                              # câu đố
node tests/battle.js                               # luật Đại Chiến
node tests/balance.js 100 daichien                 # cân bằng của Đại Chiến, chạy lâu
```

Nếu đổi luật chuẩn, các câu đố có thể không còn đúng. `tests/puzzles.js` sẽ báo câu nào bị lỗi.

Giao diện ghi sẵn nhịp 5 nước và mốc 25 (`toBreak` và `brkT` trong `public/game.js`), nên nhớ sửa theo nếu đổi các hằng số bè vỡ.

`balance.js` bỏ qua mức Cao thủ khi chạy hơn 20 ván, vì mức này nghĩ lâu.

Mod có sẵn nằm ở `PRESETS` trong `public/game.js`.

Đại Chiến dùng luật cố định `BATTLE`, không theo Cài đặt hay mod, để giữ độ cân bằng đã đo. Đổi số liệu thì chạy lại `balance.js ... daichien`.

## Lưu ý

- Ván đang chơi, số ván thắng, chuỗi câu đố và cài đặt chỉ lưu trong trình duyệt của từng người (`localStorage`).
- Phông chữ tải từ Google Fonts. Khi không có mạng, game vẫn chạy với phông mặc định.
- Chế độ Hai người dùng chung một thiết bị, hai người ngồi đối diện nên quân xanh được vẽ xoay 180°. Chơi online giữa hai người sẽ cần thêm backend, và nên hỏi luật sư về giấy phép game G1 trước khi phát hành ở Việt Nam.
