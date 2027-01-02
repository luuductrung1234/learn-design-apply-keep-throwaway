# Bước `stack`: công nghệ của dự án

Không có mẫu app. Developer chọn công nghệ, bạn dựng nó bằng công cụ chính thức của công nghệ đó. Tra tài liệu hiện hành trước khi viết lệnh, phiên bản action và cấu hình, đừng dựa vào trí nhớ.

## Hỏi

1. Loại ứng dụng: web, API, CLI, thư viện, mobile, desktop, dữ liệu, hạ tầng, khác.
2. Ngôn ngữ, framework, trình quản lý gói, phiên bản.
3. Một app hay nhiều app trong repo, tên và thư mục của từng app.
4. Khung unit test và test end-to-end. Không phải web thì e2e là test chạy cả chương trình từ bên ngoài (gọi API, chạy CLI). Không làm được thì để trống và ghi lý do.
5. Deploy: chưa deploy, GitHub Pages, hay nơi khác; cần secret và variable nào.

## Làm

1. Tạo app đầu tiên đủ nhỏ, có một hành vi thật, một unit test và một e2e kiểm tra hành vi đó. Viết `README.md` của app.
2. Cấu hình lint để cảnh báo cũng làm lệnh hỏng, nếu công cụ cho phép. Cho lint và test bỏ qua `.claude/`, vì skill setup nằm ở đó.
3. Điền `.github/sdlc.json`:

| Khóa | Ý nghĩa |
|---|---|
| `commands.setup` | Cài dependency từ lock file, không chạy script lạ nếu trình quản lý gói cho tắt |
| `commands.lint`, `commands.unit` | Bắt buộc |
| `commands.e2e`, `commands.build` | Để `""` nếu không có |
| `codeql` | Danh sách `{"language","build-mode"}`. Luôn giữ `actions`. Ngôn ngữ CodeQL không hỗ trợ thì bỏ qua và báo developer |
| `deploy` | `type`: `none`, `pages` hoặc `other`; `workflow`: tên file trong `.github/workflows`; `url`: địa chỉ để kiểm tra sau deploy |
| `secrets`, `variables` | Tên (không phải giá trị) mà workflow cần |

`codeql`: `actions`, `javascript-typescript`, `python`, `ruby`, `rust` dùng `none`. `c-cpp`, `csharp` dùng `none`, `autobuild` hoặc `manual`. `java-kotlin` dùng `none` chỉ quét Java; có Kotlin thì `autobuild` hoặc `manual`. `go`, `swift` dùng `autobuild` hoặc `manual`. Repo private cần GitHub Code Security; không có thì để `[]`.

4. `.github/workflows/checks.yml`: thay mỗi dòng `STACK:` bằng bước cài toolchain, đổi `runs-on` nếu cần (ví dụ macOS cho iOS). Giữ tên ba job `Lint`, `Unit tests`, `E2E tests`.
5. Có deploy thì viết workflow deploy: quyền tối thiểu, chỉ chạy trên `main`, ghim phiên bản action. Thêm token mới vào `.claude/tokens.json`.
6. Bổ sung `.gitignore`.
7. Thay các chỗ `STACK:` trong `CLAUDE.md`, `docs/sdlc-profile.md`, `.claude/claude-project.md`. Thêm app vào `apps` trong `.github/projects.json`.
8. `node .github/scripts/run.mjs setup lint unit build e2e`, sửa tới khi qua. Cho developer xem rồi `confirm stack stack <lời họ>`, sau đó `verify stack`.
