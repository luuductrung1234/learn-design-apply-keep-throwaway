<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Cấu hình Claude Project

Claude Project không đọc cài đặt của chính nó từ file trong repo. File này ghi lại những gì đang đặt trên claude.ai để theo dõi được. Đổi cài đặt thì sửa file này trong cùng lúc.

## Nằm trong repo

| File | Nội dung | Thread của Project trên cloud |
|---|---|---|
| `CLAUDE.md`, `AGENTS.md` | Hướng dẫn chung | Được nạp |
| `.claude/rules/` | Quy tắc bổ sung | Được nạp |
| `.claude/skills/` | Skill của repo | Được nạp |
| `.claude/agents/`, `.claude/commands/` | Chưa có | Được nạp nếu thêm |
| `.claude/settings.json` | Cài đặt Claude Code | `hooks`, quyền và `env` không được áp dụng |
| `.mcp.json` | GitHub MCP server | Không được nạp |

Nguồn: [Projects: What threads pick up from your repositories](https://code.claude.com/docs/en/claude-projects#what-threads-pick-up-from-your-repositories).

## GitHub MCP

`.mcp.json` dùng cho Claude Code trên máy, thread chạy qua Remote Control và phiên cloud ngoài Project. Thread cloud của Project không nạp file này.

Thiết lập một lần, dùng được trong VS Code (extension Claude Code) và terminal:

1. Chạy `cp .env.example .env` ở thư mục gốc, rồi điền `GITHUB_PAT` (GitHub personal access token). Git không theo dõi `.env`.
2. Mở repo, chấp nhận hộp thoại tin cậy thư mục và server `github`.
3. Gõ `/mcp` để kiểm tra kết nối.

Claude Code chạy `.claude/scripts/github-mcp-headers.sh` mỗi lần kết nối để đọc token từ `.env`. Đổi token thì kết nối lại trong `/mcp`.

## Chỉ đặt được trên claude.ai (Project settings)

| Cài đặt | Giá trị hiện tại |
|---|---|
| Tên | Keep or Throwaway Apps |
| Repo | `learn-design-apply-keep-throwaway` |
| Cloud environment | `Default`, không cần setup script |
| Tác vụ định kỳ | Không có |
| Model, effort | Chưa ghi lại |
| Project instructions | Xem bên dưới |

Network, biến môi trường và setup script thuộc cloud environment. Connector và plugin thuộc tài khoản claude.ai. Project memory nằm trong Project.

## Project instructions

Quy tắc nằm trong repo, nên ô này chỉ trỏ vào đó. Riêng dòng cuối chọn máy chạy thread, là việc đặt trên claude.ai. Nội dung để dán vào **Project settings > General > Project instructions**:

```text
- Trả lời bằng tiếng Việt.
- Làm theo CLAUDE.md, AGENTS.md và .claude/rules/ trong repo.
- Muốn đổi quy tắc thì sửa trong repo qua pull request.
- Mặc định chạy mọi thread mới trên laptop của Thomas, trong thư mục local của repo này. Chỉ dùng cloud khi laptop đang ngủ, mất kết nối hoặc đã thoát app.
```
