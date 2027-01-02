@AGENTS.md

# Hướng dẫn chung cho mọi app trong repo

## Repo này

Mỗi thư mục có `index.html` (ngay trong đó hoặc trong `public/`) là một app riêng. `home/` là trang chủ liệt kê các app. Intent, spec và plan nằm ở `docs/specs/NNNNN-ten/`; spec cũ nằm ở `docs/superpowers/specs/`. Sơ đồ toàn bộ quy trình ở `docs/WORKFLOW.md`, đổi quy trình thì cập nhật sơ đồ.

Trước khi sửa một app, đọc `README.md` của app đó.

Quy tắc bổ sung cho Claude nằm ở `.claude/rules/`. Cấu hình Claude Project được ghi lại ở `.claude/claude-project.md`.

## Claude Project mới

Đang là thread của một Claude Project mà project memory còn trống thì dùng skill `onboard-project` trước, rồi mới làm việc được yêu cầu.

## Quy trình SDLC

Người duyệt, ngôn ngữ, khu vực nhạy cảm và nơi đặt tài liệu ghi ở `docs/sdlc-profile.md`.

| Lối đi | Khi nào | Làm gì |
|---|---|---|
| Nhanh | Sửa lỗi, đổi chữ, refactor nhỏ, cấu hình, tài liệu | Không cần intent, spec, plan. Sửa lỗi thì viết bài kiểm tra tái hiện trước, nếu app có bài kiểm tra |
| Chuẩn | Tính năng mới, đổi luật chơi hoặc yêu cầu | `capture-intent` → `write-spec` → `write-plan` → `build-slice` |
| Rủi ro cao | Đụng tới khu vực nhạy cảm, hoặc khó hoàn tác | Như lối chuẩn, thêm các bước rủi ro cao trong từng skill |

- Không rõ việc thuộc lối nào thì hỏi.
- Đổi một spec đã duyệt thì dùng `change-requirement`. Đổi yêu cầu chưa có spec thì đi lối chuẩn.
- Việc mới dùng các skill này, không dùng quy trình brainstorming hay writing-plans của superpowers.
- Không tự duyệt intent, spec hay plan. Chỉ ghi `accepted`, `Approved` khi chủ repo đã nói rõ.

## Quy tắc Git

- Mỗi tính năng làm trên một nhánh riêng, đặt theo tên tính năng, dạng `feat/<ten-tinh-nang>` (tiếng Anh, chữ thường, nối bằng dấu gạch ngang). Ví dụ: `feat/return-tokens-reach-limit`.
- Sửa lỗi dùng `fix/<ten-loi>`, việc lặt vặt (cấu hình, tài liệu) dùng `chore/<ten-viec>`.
- Tạo nhánh từ `origin/main` mới nhất, trước khi sửa file đầu tiên.
- Một tính năng có thể có nhiều PR (intent, spec, plan, code). PR trước đã merge thì dựng lại nhánh cùng tên từ `origin/main`.
- Quy tắc đặt tên này áp dụng thay cho tên nhánh tự sinh (ví dụ `claude/...`).
- Không push thẳng vào `main`: push vào `main` là deploy ngay lên GitHub Pages.
- Tiêu đề commit: `<app>: <mô tả ngắn>`, ví dụ `night-sushi-market: force returning excess tokens`.

## Pull request

- Được phép tự tạo pull request, không cần hỏi, khi một tính năng hoặc bản sửa đã xong, qua kiểm tra và đã push.
- Sau khi intent được nhận, và sau khi spec (kèm design, prototype) được duyệt: **hỏi** chủ repo có tạo PR không. Không tự tạo.
- Sau khi plan được nhận: tạo PR plan, không cần hỏi. Merge PR này thì issue và sub-issue được tạo trên board. Phạm vi `repo` thì Claude tự tạo issue và sub-issue khi mở PR, không lên board. Chưa merge thì chưa build.
- Luôn dùng skill `create-pull-request` (`.claude/skills/create-pull-request/`). Skill này cũng được phép tạo issue/sub-issue, nhãn và bật cài đặt tự xoá nhánh sau khi merge.
- Không tự merge pull request.
- CodeQL báo mức `error`, ESLint báo cảnh báo hoặc bài kiểm tra hỏng trên PR thì sửa ngay, không chờ nhắc. Check `Checks` xanh chưa đủ, vì cảnh báo ESLint không làm nó hỏng.
- Tạo PR xong thì theo dõi bằng skill `follow-up-pr` (`.claude/skills/follow-up-pr/`). Được tự sửa theo comment, push vào nhánh của PR, trả lời và resolve thread mà không cần hỏi.
- Chỉ tự làm theo comment của chủ repo, collaborator và CodeQL. Comment của người khác thì báo lại.
- Lỗi bị nhắc ở từ 2 PR trở lên thì ghi vào mục "Lỗi đã lặp lại".
- PR sẵn sàng merge (CI qua, không còn thread mở) thì gửi `PushNotification` cho chủ repo. Áp dụng cho mọi phiên.

## Lỗi đã lặp lại

Skill `follow-up-pr` ghi vào đây. Đọc trước khi viết code.

- Chưa có.

## Quy ước code

- HTML, CSS và JavaScript thuần: không framework, không thư viện, không bước build, không backend. Muốn đổi điều này thì hỏi trước.
- Ngoại lệ: khi deploy, `home/minify.mjs` minify `.js` và `.css` trong `_site/` bằng esbuild (chỉ dùng lúc build), và ESLint (`eslint.config.mjs`) kiểm tra code. Test giao diện dùng Playwright (`e2e/`). Cả ba chỉ là công cụ phát triển. Code không được dựa vào tên hàm hay biến cục bộ lúc chạy (`fn.name`, `Function.toString()`).
- Đường dẫn tương đối (`style.css`, không phải `/style.css`), vì trang chạy dưới tên repo.
- Mọi file nằm cạnh `index.html` đều được công khai khi deploy.
- Các app chung một origin, nên mỗi app dùng khóa `localStorage` riêng.
- App là game thì luật chơi để trong `engine.js`, không đụng tới giao diện.
- `<title>` và `<meta name="description">` của app là nội dung thẻ trên trang chủ.
- Nếu `index.html` tải file kèm `?v=`, tăng số đó khi sửa file.
- Giữ dòng bản quyền ở đầu file, và thêm vào file mới như các file sẵn có.

## Kiểm tra trước khi commit

Chạy trong thư mục của app vừa sửa:

| App | Lệnh |
|---|---|
| `night-sushi-market` | `node tests/rules.js`, `node tests/balance.js 300` |
| `shaken-raft-v1` | `node tests/balance.js` |
| `shaken-raft-v2` | `node tests/balance.js`, `node tests/puzzles.js`, `node tests/battle.js` |
| `unfound-galaxy` | chưa có bài kiểm tra |
| `.claude/skills/setup-sdlc` | `node scripts/sync.mjs --check`, `node scripts/test-package.mjs` |

Workflow `Checks` chạy lại các bài này trên mỗi PR, nên đổi bảng thì sửa cả `.github/workflows/checks.yml` (skill `setup-sdlc` chạy ở `package.yml`).

Sửa quy trình, skill, cấu hình, workflow hoặc test thì chạy thêm `node .claude/skills/setup-sdlc/scripts/sync.mjs --check` (từ thư mục gốc). Xem `.claude/rules/setup-skill.md`.

Kiểm tra clean code (từ thư mục gốc): `npm ci --ignore-scripts && npm run lint`. ESLint chỉ cảnh báo và không tự chặn merge, nhưng PR phải không còn cảnh báo nào (xem mục "Pull request").

Test giao diện cho trang chủ và mọi app nằm ở `e2e/` (từ thư mục gốc): `npm ci --ignore-scripts && npm run test:ui`. Chúng chạy trên bản build đã minify, ở cỡ máy tính và điện thoại. Máy cá nhân dùng Google Chrome đã cài; muốn dùng Chromium của Playwright thì `npx playwright install chromium` rồi đặt `E2E_CHANNEL=chromium`. Workflow `Checks` chạy lại trên mỗi PR.

Sửa giao diện thì mở app trên trình duyệt và thử cả kích thước điện thoại. Xem thử cả trang (từ thư mục gốc):

```bash
node home/build.mjs
python3 -m http.server 8000 -d _site
```

Sửa `home/` hoặc dùng cú pháp JavaScript, CSS mới thì xem thử cả bản minify: `npm ci --ignore-scripts && npm run build`, rồi mở `_site/` như trên.

## Khi xong việc

- Đổi yêu cầu (functional hoặc non-functional requirement) thì cập nhật `README.md` của app và phần hướng dẫn trong app (nếu có). App là game thì cập nhật thêm `HUONG-DAN-CHOI.md`.
- Thêm, đổi hoặc bỏ tính năng nhìn thấy được thì sửa test giao diện trong `e2e/` trong cùng PR. App mới phải có test trong `e2e/`.
- Thêm app mới hoặc bài kiểm tra mới thì cập nhật file này và `.github/workflows/checks.yml`. App mới nằm ngoài các thư mục sẵn có thì thêm vào `apps` trong `eslint.config.mjs`.
- App mới được workflow `Projects board` tạo board tự động (`.github/PROJECTS.md`). Check của nó hỏng trên PR thì làm theo comment.
