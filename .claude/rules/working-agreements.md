<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Thỏa thuận làm việc

Bổ sung cho `CLAUDE.md`, áp dụng cho mọi phiên Claude làm việc trong repo.

- Trả lời chủ repo bằng tiếng Việt. Tiêu đề commit và PR viết bằng tiếng Anh.
- PR gắn với issue và spec của công việc. Riêng PR intent, spec, plan chỉ gắn với tài liệu: issue được tạo khi PR plan được merge. Riêng phạm vi `repo`, issue `repo` và sub-issue được tạo khi mở PR plan.
- Mọi issue và PR phải có nhãn phân loại. Trước khi gắn, kiểm tra nhãn đã có chưa, chưa có thì tạo.
- Trước khi tạo issue, đánh giá yêu cầu thuộc cả repo hay một app. Chung cho mọi app thì gắn nhãn `repo`, issue không lên Projects. Của một app thì gắn nhãn tên app, workflow đưa issue lên board của app đó. Cách đánh giá ở skill `create-pull-request`.
- Đổi yêu cầu (functional hoặc non-functional requirement) thì cập nhật cả spec trong `docs/specs/` (spec cũ trong `docs/superpowers/specs/`), cùng các tài liệu nêu ở mục "Khi xong việc".
- Ghi rõ phần nào chưa kiểm tra.
- Repo công khai: không đưa secret hay thông tin cá nhân vào code, issue hoặc PR.
- Cấu hình Claude nào lưu được trong repo thì lưu trong repo, đổi qua pull request.
