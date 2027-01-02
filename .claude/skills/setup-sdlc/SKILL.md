---
name: setup-sdlc
description: Thiết lập tương tác toàn bộ quy trình AI SDLC cho một repo mới hoặc trống - GitHub, Issues, Projects board, Actions, unit test, e2e, Claude Code, MCP và Claude Project (hỗ trợ thread chạy trên cloud environment và local laptop), cho mọi loại ứng dụng và công nghệ. Chỉ chạy khi developer gõ /setup-sdlc.
argument-hint: "[tên repo hoặc bỏ trống]"
disable-model-invocation: true
---

# Thiết lập AI SDLC cho một repo

Dẫn developer đi từ thư mục trống tới lúc họ và stakeholder bắt đầu dự án được, mỗi lần một bước.

## Ngôn ngữ / Language

**Việc đầu tiên, trước mọi lệnh khác:** nếu `.claude/sdlc-setup.json` chưa có `config.language`, hỏi bằng công cụ hỏi, viết cả hai thứ tiếng: "Bạn muốn dùng ngôn ngữ nào? / Which language do you want to use?" với hai lựa chọn `Tiếng Việt` và `English`. Không tự chọn theo ngôn ngữ developer đang gõ. Rồi ghi:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" language vi   # hoặc en
```

Từ đó mọi câu hỏi, giải thích và báo cáo dùng ngôn ngữ đã chọn. File hướng dẫn và đầu ra của script viết bằng tiếng Việt: chọn English thì dịch khi nói với developer. Quy tắc, tài liệu, skill và thông báo của workflow trong repo mới được tạo bằng ngôn ngữ đã chọn. Đổi ngôn ngữ sau bước `scaffold` thì không được.

Mọi lệnh chạy ở thư mục gốc của repo đang thiết lập:

```bash
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" status
```

## Luật

1. **Bắt đầu bằng `status`.** Đã làm dở thì tiếp tục từ bước tiếp theo, trạng thái nằm ở `.claude/sdlc-setup.json`.
2. **Không qua bước khi `verify <bước>` chưa đạt.** Không tự sửa file trạng thái, không bỏ bước, không sửa script để qua.
3. **Mục `? CẦN XÁC NHẬN`** là thứ máy không đọc được. Nói rõ vì sao, đưa link và từng thao tác, hỏi developer. Chỉ chạy `confirm` sau khi họ trả lời, ghi đúng lời họ. Khi báo cáo, gọi đó là "developer xác nhận", không gọi là "đã kiểm tra".
4. **Token:** developer tự gõ vào `.env` hoặc `gh secret set`. Không bao giờ yêu cầu dán vào chat, không đọc `.env`, không in giá trị.
5. **Hỏi trước** khi tạo repo, đổi cài đặt GitHub (`apply`), push, mở PR, tạo board hoặc xoá nhánh. Nói rõ sẽ đổi gì. Không tự merge PR.
6. Lệnh developer phải tự chạy (đăng nhập, dán token) thì đưa từng lệnh trong một khối riêng.
7. Lỗi không có trong hướng dẫn này: đọc thông báo, tra tài liệu chính thức, báo developer. Không đoán.

## Các bước

Với mỗi bước: giải thích ngắn bước này làm gì, làm, rồi chạy `verify <id>`.

| id | Làm gì |
|---|---|
| `language` | Xem [Ngôn ngữ](#ngôn-ngữ--language) |
| `tools` | Chạy `verify tools`. Cài hoặc đăng nhập thứ còn thiếu. Scope của `gh` thêm bằng `gh auth refresh -h github.com -s project,workflow` |
| `config` | Xem [Hỏi developer](#hỏi-developer) |
| `repo` | Chưa có repo thì hỏi rồi `git init -b main`, commit đầu tiên chỉ gồm một `README.md`, `gh repo create <owner>/<repo> --public|--private --source . --push`. Đây là lần duy nhất push thẳng vào `main` |
| `scaffold` | `git switch -c chore/sdlc-setup`, rồi `setup.mjs render`. File đã có mà khác mẫu thì cho developer xem khác biệt và hỏi: giữ, gộp, hay `render --force <file>`. `README.md` chỉ có một dòng do bước `repo` tạo thì `--force README.md` |
| `stack` | Theo [references/stack.md](references/stack.md): hỏi công nghệ, tạo app đầu tiên, lint, unit test, e2e, CI, deploy, rồi khai báo vào `.github/sdlc.json` |
| `local` | `verify local` chạy các lệnh trong `.github/sdlc.json`. Đọc đầu ra để chắc có bài test thật đã chạy |
| `token` | Developer tạo token theo [references/tokens.md](references/tokens.md), rồi `cp .env.example .env` và tự điền |
| `mcp` | Xem [MCP](#mcp) |
| `claude-code` | Ghi ngày hết hạn của token vào `.claude/tokens.json` (hỏi developer ngày của `PROJECTS_TOKEN`, token này tạo ở đây theo references/tokens.md). Developer mở lại Claude Code trong repo và chấp nhận tin cậy |
| `github-settings` | Hỏi rồi `apply github-settings`. Secret và variable mà deploy cần thì developer tự đặt (`gh secret set`, `gh variable set`). Lệnh nào bị từ chối thì đưa developer tới Settings tương ứng |
| `board` | `apply template-board`. Developer tự chạy `gh secret set PROJECTS_TOKEN` và dán token. Tắt hai workflow của board mẫu trên web |
| `first-pr` | Commit (gồm `.claude/sdlc-setup.json` và lock file của stack), push `chore/sdlc-setup`, mở PR vào `main`. Đợi check, sửa tới khi xanh, **developer** merge. Đợi deploy xong |
| `ruleset` | Hỏi rồi `apply ruleset` |
| `e2e-board` | `git switch -c chore/setup-smoke origin/main`, `apply smoke`, commit, push. Đợi workflow `Projects board`. Đây là bằng chứng `PROJECTS_TOKEN` dùng được và board app do workflow tạo: không tạo board app bằng tay |
| `claude-project` | Theo [references/claude-project.md](references/claude-project.md) |
| `handover` | Hỏi rồi đóng issue thử, xoá nhánh `chore/setup-smoke` và `claude/sdlc-probe-*`. Mở PR cuối với các file còn thay đổi (`.claude/`, `.mcp.json`), developer merge |

## Hỏi developer

Dùng `setup.mjs catalog` và công cụ hỏi. Lựa chọn `supported: false` vẫn hiện, ghi "chưa hỗ trợ" và không cho chọn; developer đòi chọn thì nói lại là chưa làm được.

1. Repo tracker: GitHub (GitLab chưa hỗ trợ).
2. Task tracker: GitHub Issues, board của từng app bằng GitHub Projects (Jira chưa hỗ trợ).
3. Hồ sơ: `owner`, `repo`, `visibility` (khuyên `public`: gói Free chỉ có Pages, ruleset, CodeQL cho repo public), `projectName`, `description` (một câu), `holder` (tên trên dòng bản quyền), `app` (tên app đầu tiên), `reviewer` (login GitHub duyệt spec và PR).

```bash
node "${CLAUDE_SKILL_DIR}/scripts/setup.mjs" config tracker=github tasks=github-issues owner=... repo=... visibility=public "projectName=..." "description=..." "holder=..." app=... reviewer=...
```

Skill dùng được cho mọi loại ứng dụng. Phần lõi (quy trình, skill, board, Claude, MCP) được chép từ mẫu. Phần phụ thuộc công nghệ thì tạo ở bước `stack`, theo lựa chọn của developer. Máy vẫn cần Node.js 22 cho công cụ của quy trình, kể cả khi dự án không dùng JavaScript.

File mẫu dùng giấy phép "All rights reserved"; muốn giấy phép khác thì sửa `LICENSE`, `AGENTS.md` và dòng đầu file sau bước `scaffold`.

## MCP

1. Liệt kê MCP trong catalog kèm `purpose`, `status`, `auth`, cho developer chọn nhiều. `github` bắt buộc.
2. `config mcps=github,...`
3. Làm **lần lượt từng cái**: `apply mcp <id>`, developer xác thực, mở lại Claude Code, chấp nhận server, `/mcp`. Rồi tự gọi một tool chỉ đọc của server đó và `confirm mcp tool-<id> <kết quả>`. Xong cái này mới sang cái sau.
4. `verify mcp`. Thread cloud của Project không đọc `.mcp.json`; cần MCP đó trên cloud thì developer bật connector tại https://claude.ai/customize/connectors.

## Kết thúc

Khi `status` báo đã xong: tóm tắt bảng từng bước, tách rõ mục máy kiểm tra và mục developer xác nhận, đưa link repo, trang, board, và `docs/GETTING-STARTED.md` để gửi stakeholder.

Skill này thuộc repo mẫu và theo [LICENSE](https://github.com/luuductrung1234/learn-design-apply-keep-throwaway/blob/main/LICENSE) của repo đó: chỉ chủ repo và người được chủ repo cho phép mới dùng.
