<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Cấu hình Claude Project

Claude Project không đọc cài đặt của chính nó từ file trong repo. File này ghi lại những gì đang đặt trên claude.ai để theo dõi được. Đổi cài đặt thì sửa file này trong cùng lúc.

## Project mới tự nhận gì

Tạo New Project tại https://claude.ai/code/projects (hoặc app desktop), thêm repo GitHub ở mục Context, rồi nhắn bất kỳ việc gì. Thư mục local tải lên Context chỉ là bản sao; muốn làm trên file ở máy thì dùng thread laptop (Work locally).

| Thứ | Cách có |
|---|---|
| Ngữ cảnh, quy tắc, skill | Thread tự nạp từ repo |
| Memory, tác vụ định kỳ | Thread đầu tiên chạy skill `onboard-project` (xem `CLAUDE.md`) |
| Instructions, model mặc định của thread mới, repo | Người dùng yêu cầu ở chat chung của Project, bằng tin nhắn do `onboard-project` soạn |
| Model của coordinator, cloud environment, thông báo, Remote Control | Người dùng đặt tay, theo bảng dưới |

Việc đổi instructions và model từ chat chung chưa được thử trên một Project mới.

## Chỉ người dùng đặt được

Project: Keep or Throwaway Apps, repo `learn-design-apply-keep-throwaway`. Network, biến môi trường và setup script thuộc cloud environment. Connector và plugin thuộc tài khoản claude.ai. Project memory nằm trong Project.

| Mục | Giá trị | Đường bấm |
|---|---|---|
| Model mặc định của thread mới | Mặc định của tài khoản | Yêu cầu ở chat chung, hoặc Project settings > General |
| Model của coordinator | Mặc định của tài khoản | Project settings > General |
| Cloud environment | `Default`, không cần setup script hay biến môi trường | Project settings > Environment |
| Thông báo | Bật cả khi thread làm xong một lượt | App desktop: menu của Project ở thanh bên > Notifications |
| Chạy trên laptop | Bật Remote Control, chọn Work locally khi giao việc | Terminal: `claude remote-control` trong thư mục repo, hoặc dropdown Remote Control của app desktop |

## Tác vụ định kỳ

| Tên | Lịch | Việc |
|---|---|---|
| Không có | | |

## Nằm trong repo

| File | Nội dung | Thread của Project trên cloud |
|---|---|---|
| `CLAUDE.md`, `AGENTS.md` | Hướng dẫn chung | Được nạp |
| `.claude/rules/` | Quy tắc bổ sung | Được nạp |
| `.claude/skills/` | Skill của repo | Được nạp |
| `.claude/agents/`, `.claude/commands/` | Chưa có | Được nạp nếu thêm |
| `.claude/settings.json` | Cài đặt Claude Code | `hooks`, quyền và `env` không được áp dụng |
| `.mcp.json` | MCP server GitHub, Figma, Miro | Không được nạp |

Nguồn: [Projects: What threads pick up from your repositories](https://code.claude.com/docs/en/claude-projects#what-threads-pick-up-from-your-repositories).

## GitHub MCP

`.mcp.json` dùng cho Claude Code trên máy, thread chạy qua Remote Control và phiên cloud ngoài Project. Thread cloud của Project không nạp file này.

Thiết lập một lần, dùng được trong VS Code (extension Claude Code) và terminal:

1. Chạy `cp .env.example .env` ở thư mục gốc, rồi điền `GITHUB_PAT` (GitHub personal access token). Git không theo dõi `.env`.
2. Mở repo, chấp nhận hộp thoại tin cậy thư mục và server `github`.
3. Gõ `/mcp` để kiểm tra kết nối.

Claude Code chạy `.claude/scripts/github-mcp-headers.sh` mỗi lần kết nối để đọc token từ `.env`. Đổi token thì kết nối lại trong `/mcp`.

## Figma và Miro MCP

Khai báo trong `.mcp.json`, đăng nhập bằng OAuth trên trình duyệt, không dùng PAT nên không có gì phải thêm vào `.env` hay `.claude/tokens.json`.

Thiết lập một lần trên mỗi máy: mở repo, chấp nhận server `figma` và `miro`, gõ `/mcp`, chọn từng server rồi đăng nhập. Miro hỏi chọn một team. Tổ chức Miro gói Enterprise có thể cần admin bật MCP.

Thread cloud của Project không nạp `.mcp.json`. Muốn dùng ở đó thì bật connector Figma và Miro tại https://claude.ai/customize/connectors.

Nguồn: [Figma](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/), [Miro](https://developers.miro.com/docs/miro-mcp-server-frequently-asked-questions).

Figma và Miro được dùng ở bước nào: xem [`design-tools.md`](skills/write-spec/assets/design-tools.md).

## Project instructions

Quy tắc nằm trong repo, nên ô này chỉ trỏ vào đó. Riêng dòng cuối chọn máy chạy thread, là việc đặt trên claude.ai. Nội dung để dán vào **Project settings > General > Project instructions**:

```text
- Trả lời bằng tiếng Việt.
- Làm theo CLAUDE.md, AGENTS.md và .claude/rules/ trong repo.
- Muốn đổi quy tắc thì sửa trong repo qua pull request.
- Mặc định chạy mọi thread mới trên laptop của Thomas, trong thư mục local của repo này. Chỉ dùng cloud khi laptop đang ngủ, mất kết nối hoặc đã thoát app.
```
