# Skill thiết lập `setup-sdlc`

`.claude/skills/setup-sdlc/` đóng gói quy trình và cấu hình của repo này để dựng repo mới. Repo này là bản gốc.

- Yêu cầu mới nào đụng tới phần được đóng gói (quy trình SDLC, skill, quy tắc, cấu hình Claude Code hay Claude Project, MCP, GitHub Actions, cài đặt GitHub, secret, variable, board, unit test, e2e) thì **nhắc chủ repo cập nhật skill này**, và làm luôn trong cùng PR nếu chủ repo đồng ý.
- File mẫu sinh tự động: `node .claude/skills/setup-sdlc/scripts/sync.mjs`.
- File mẫu viết tay: sửa trong `assets/template/`, rồi `sync.mjs --accept`.
- Cài đặt chỉ có trên web (GitHub, claude.ai) thì sync không thấy: sửa `scripts/checks.mjs`, `scripts/setup.mjs` và `SKILL.md` bằng tay.
- Thêm MCP thì thêm vào `catalog.json`.
- Check `Setup skill` trong workflow `Checks` hỏng khi file mẫu lệch.
- Skill được phát hành qua npm (`npx @luuductrung10697/ai-sdlc-v1`) bằng workflow `Package`, xem `docs/PUBLISHING.md`. Thêm file chỉ dùng ở repo mẫu thì thêm vào `exclude` trong `package.meta.json`.
- Skill tạo dự án bằng tiếng Việt hoặc tiếng Anh. Đổi một file mẫu thì đổi cả bản tiếng Anh trong `.claude/skills/setup-sdlc/assets/en/`; `sync.mjs --check` báo lỗi nếu quên.
