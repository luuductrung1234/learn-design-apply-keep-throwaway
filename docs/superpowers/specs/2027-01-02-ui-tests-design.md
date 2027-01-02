<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Test giao diện tự động

Áp dụng cho mọi app trong repo, nên không ghi `app:`.

## Yêu cầu

- Có test giao diện tự động cho trang chủ và mọi app, phủ các tính năng người dùng thấy được và xác nhận app chạy bình thường.
- Chạy được trên máy cá nhân và trên GitHub Actions bằng cùng một lệnh.
- App không phải đổi gì để được test.

## Thiết kế

- Playwright, ghim phiên bản trong `package.json`, chỉ dùng khi phát triển.
- Test chạy trên bản build đã minify (`npm run build`), tức là đúng những file GitHub Pages phục vụ.
- Hai cỡ màn hình: máy tính và điện thoại.
- Mỗi test được cấp cùng một dãy số ngẫu nhiên, chặn mọi yêu cầu ra ngoài (phông chữ), tua nhanh đồng hồ để bỏ qua hoạt ảnh, và hỏng khi trang ghi lỗi ra console.
- Để tới được thắng, thua, hòa và các tình huống hiếm, test dựng sẵn thế cờ: ghép thêm vào `engine.js` của Chiếc Bè lúc tải, còn Chợ Sushi Đêm và Thiên Hà Độc Bản thì ghi ván đã lưu vào `localStorage`.
- Máy cá nhân dùng Google Chrome đã cài, GitHub Actions dùng Chromium của Playwright. Báo cáo và ảnh chụp của test hỏng được tải lên dưới dạng artifact.

## Giới hạn

- Không so ảnh chụp: màu, bố cục và hoạt ảnh vẫn phải nhìn bằng mắt. Riêng tràn ngang ở màn hình chính của mỗi app có được kiểm tra.
- Không nghe nhạc: chỉ kiểm tra `AudioContext` chạy hay dừng.
- Chỉ chạy trên Chromium, chưa có Safari và Firefox.
- Nhấn giữ để xem chú thích trên điện thoại chưa được test.
