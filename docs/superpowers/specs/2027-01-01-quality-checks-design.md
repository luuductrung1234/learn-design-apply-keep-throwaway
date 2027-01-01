<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Kiểm tra chất lượng trên pull request

Áp dụng cho mọi app trong repo, nên không ghi `app:`.

## Yêu cầu

- CodeQL quét thêm chất lượng code, không chỉ bảo mật.
- Có kiểm tra clean code trên mỗi PR, chỉ cảnh báo, không chặn merge bằng máy.
- CodeQL mức `error`, cảnh báo ESLint và bài kiểm tra hỏng trên PR phải được sửa ngay, trước khi PR được coi là sẵn sàng merge (`CLAUDE.md`, skill `follow-up-pr`).
- Bài kiểm tra sẵn có của các app chạy trên mỗi PR.

## Thiết kế

- `codeql.yml` dùng bộ query `security-and-quality`.
- `eslint.config.mjs`: bộ `recommended` cùng vài rule clean code (độ phức tạp, độ sâu, số tham số, độ dài file và hàm, `eqeqeq`, `prefer-const`). Mọi rule ở mức `warn`, nên chỉ lỗi cú pháp làm job hỏng.
- Các script của một app dùng chung tên ở cấp ngoài cùng, nên cấu hình tự đọc các tên đó từ mã nguồn để `no-undef` không báo nhầm.
- `checks.yml`: job `Lint` và một job `Test` cho mỗi app có bài kiểm tra.
- Hai script của một app khai báo trùng một tên ở cấp ngoài cùng thì trang hỏng mà không rule nào thấy, nên cấu hình báo lỗi và làm job `Lint` hỏng.
- ESLint là công cụ phát triển, ghim phiên bản trong `package.json`. App không phụ thuộc vào nó và không đổi gì khi chạy.

## Ảnh hưởng tới merge

Ruleset của `main` chặn PR khi CodeQL báo cảnh báo mức `error`, hoặc cảnh báo bảo mật từ `high` trở lên. Bộ query mới có thêm rule ở các mức này, nên PR thêm code vi phạm sẽ bị chặn. Cảnh báo `warning` và `note` không chặn. Ruleset không yêu cầu check `Checks`.

## Giới hạn

- Script nằm trong HTML không được lint.
- `unfound-galaxy` chưa có bài kiểm tra luật. Giao diện của mọi app được test theo [spec test giao diện](2027-01-02-ui-tests-design.md).
