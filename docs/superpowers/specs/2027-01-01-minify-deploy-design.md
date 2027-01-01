<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Minify mã khi deploy

Áp dụng cho mọi app trong repo, nên không ghi `app:`.

## Yêu cầu

Mã nguồn xem trên trang GitHub Pages (DevTools của trình duyệt) phải khó đọc, và các app vẫn chạy như cũ.

## Quyết định

- Repo giữ công khai. Mã gốc vẫn đọc được trên GitHub: đây chỉ là làm khó đọc bản deploy, không phải bảo vệ mã.
- Chỉ minify, không làm rối mạnh (mã hoá chuỗi, xáo luồng chạy), để không làm game chậm hay khó sửa lỗi.
- Không thể chặn hẳn việc xem mã: trình duyệt phải tải mã về mới chạy được.

## Thiết kế

- `home/build.mjs` gom `_site/` như cũ, không cần cài gì.
- `home/minify.mjs` minify tại chỗ mọi `.js`, `.css` trong `_site/` bằng esbuild (phiên bản ghim trong `package.json`).
- Không bundle, không đặt `format`: tên ở cấp ngoài cùng được giữ, vì các script của một app dùng chung.
- Dòng bản quyền đầu file được giữ lại.
- Workflow deploy chỉ minify khi xuất bản lên Pages. Khi kiểm tra PR, trang được build không minify.
- CodeQL chạy ở workflow riêng, không build, nên luôn phân tích mã gốc.
- `npm run build` chạy cả hai bước để xem thử bản minify trên máy.

## Giới hạn

- HTML (kể cả script nằm trong HTML) không được minify.
- Chuỗi chữ, tên thuộc tính và tên ở cấp ngoài cùng vẫn đọc được.
