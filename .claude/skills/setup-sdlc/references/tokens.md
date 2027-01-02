# Hai token

Developer tự tạo và tự dán. Không đưa giá trị vào chat, issue hay file được git theo dõi. Cả hai là classic token, vì fine-grained token không truy cập được Projects của tài khoản cá nhân.

| Token | Nơi tạo (đã chọn sẵn scope) | Nơi đặt |
|---|---|---|
| `GITHUB_PAT` (GitHub MCP) | https://github.com/settings/tokens/new?scopes=repo&description=claude-mcp (repo public: `public_repo` là đủ) | `.env` ở gốc repo |
| `PROJECTS_TOKEN` (board) | https://github.com/settings/tokens/new?scopes=project,public_repo&description=projects-as-code (repo private: đổi `public_repo` thành `repo`) | `gh secret set PROJECTS_TOKEN` |

Chọn **Expiration** (ví dụ 90 ngày) và ghi ngày vào `.claude/tokens.json`. `PROJECTS_TOKEN` phải của tài khoản sở hữu board. Owner là organization thì token cần quyền với Projects của org đó, và org có thể phải duyệt token (chưa thử ở repo mẫu).
