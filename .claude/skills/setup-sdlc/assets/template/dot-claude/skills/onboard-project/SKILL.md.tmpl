---
name: onboard-project
description: Tự cấu hình một Claude Project mới trên repo này. Dùng khi đang là thread của Project mà project memory còn trống, hoặc khi được bảo "thiết lập Project".
---

# Thiết lập Claude Project mới

Giá trị mong muốn nằm ở `.claude/claude-project.md`. Claude không đọc được cài đặt đang đặt trên claude.ai, nên không bao giờ ghi "đã đặt" cho thứ mình không tự đặt và không được người dùng xác nhận.

Chỉ dùng thông tin trong repo này và Project này. Không mang ghi nhớ, app hay quy ước của repo khác vào.

## 1. Nạp ngữ cảnh

Đọc `README.md`, `CLAUDE.md`, `.claude/rules/`, `docs/sdlc-profile.md` và `.claude/claude-project.md`. Memory đã có `project-setup.md` thì chỉ làm các mục còn ghi là chờ.

## 2. Làm được từ chat

| Mục | Làm |
|---|---|
| Project instructions | Nhờ Claude điều phối của Project (chat chung) đặt đúng khối chữ trong `claude-project.md`. Không nhờ được thì đưa khối đó cho người dùng dán |
| Repo | Thiếu repo thì nhờ thêm |
| Tác vụ định kỳ | Tạo đúng các dòng trong bảng, không tạo trùng. Bảng ghi "Không có" thì không tạo, kể cả khi claude.ai gợi ý |
| Project memory | Ghi `project-setup.md`: ngày thiết lập, mục đã đặt, mục người dùng xác nhận, mục còn chờ. Không chép lại nội dung đã có trong repo |

## 3. Chỉ người dùng đặt được trên claude.ai

Lấy bảng "Chỉ người dùng đặt được" trong `claude-project.md`, đưa một lần: từng mục, giá trị, đường bấm. Hỏi họ đã đặt mục nào và ghi đúng câu trả lời vào memory.

## 4. Máy local

Chỉ khi thread chạy trên laptop (biến `CLAUDE_CODE_REMOTE` không phải `true`). Chạy và báo mục thiếu, không đọc nội dung `.env`:

```bash
node --version; test -f .env && echo "co .env" || echo "thieu .env"; gh auth status; npm ci --ignore-scripts
```

Thiếu `.env` thì người dùng tự `cp .env.example .env` và điền token. Thread cloud thì bỏ qua bước này.

## 5. Báo cáo

Một bảng ba loại: đã tự đặt, người dùng xác nhận, còn chờ. Sau đó làm tiếp việc người dùng đã yêu cầu.
