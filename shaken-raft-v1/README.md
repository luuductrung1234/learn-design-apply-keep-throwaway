# Chiếc Bè

Game cờ chiến thuật chơi với máy trên trình duyệt. Viết bằng HTML, CSS và JavaScript thuần: không framework, không bước build, không backend, không cơ sở dữ liệu.

## Cấu trúc

```
chiec-be/
├── public/            <- chỉ cần deploy thư mục này
│   ├── index.html     bố cục trang và phần luật chơi
│   ├── style.css      giao diện
│   ├── engine.js      luật chơi và AI, không phụ thuộc giao diện
│   ├── music.js       nhạc nền "Ru bè", tạo bằng mã
│   └── game.js        vẽ bàn cờ, hiệu ứng, xử lý thao tác
├── tests/balance.js   cho máy tự đấu để kiểm tra cân bằng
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
sed -i.bak 's#../public/#../docs/#' tests/balance.js && rm tests/balance.js.bak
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
| Vịt đi xa bao nhiêu | `REACH` |
| Trọng lượng quân | `WEIGHT` (ô trống, Thuyền trưởng, Trâu, Vịt) |
| Khi nào bè trượt | `limitAt` |
| Số nước để hòa | `QUIET` |
| Độ khó của máy | `LEVELS` (số nước tính trước, độ ngẫu nhiên) |

Phần luật chơi trong `index.html` và vài câu chữ trong `game.js` ghi sẵn các con số này, nên nhớ sửa theo. Sau đó kiểm tra lại độ cân bằng (cần Node.js):

```bash
node tests/balance.js 100
```

## Lưu ý

- Số ván thắng và mức độ khó chỉ lưu trong trình duyệt của từng người (`localStorage`).
- Phông chữ tải từ Google Fonts. Khi không có mạng, game vẫn chạy với phông mặc định.
- Bản này chỉ chơi với máy. Chơi online giữa hai người sẽ cần thêm backend, và nên hỏi luật sư về giấy phép game G1 trước khi phát hành ở Việt Nam.
