# GitHub Projects as Code

Sửa [`projects.json`](projects.json) để đổi cách board hoạt động. Workflow [`projects.yml`](workflows/projects.yml) chạy [`scripts/projects.mjs`](scripts/projects.mjs) để thực thi.

## Luật

| Khóa | Khi nào | Làm gì |
|---|---|---|
| `spec_added` | Spec có việc trong `## Tasks` vào `main`, thường là khi merge PR plan (xem [Viết spec](#viết-spec)) | Tạo issue và sub-issue, đặt status ban đầu |
| `issue_labeled` | Issue được gắn nhãn trùng tên board | Thêm issue vào board đó, đặt status ban đầu nếu chưa có |
| `pr_opened` | Mở hoặc sửa PR có nhắc tới issue | Đổi status của issue đó |
| `pr_merged` | Merge PR có `Part of #n` hoặc `Refs #n` | Đổi status của issue đó |
| `issue_closed` | Đóng issue | Đổi status của issue |

Xóa một khóa trong `rules` là tắt luật đó.

- `owner`: tài khoản sở hữu board.
- `template`: board được sao chép khi tạo board cho app mới.
- `no_board`: nhãn không phải app, không bao giờ có board.
- `apps` (không bắt buộc): danh sách tên app. Có khóa này thì không dò app theo thư mục.
- `status`: phải trùng một lựa chọn trong field **Status** của board (không phân biệt hoa thường).
- `create`: `"issue+sub-issues"` hoặc `"issue"`.

### `Closes` hay `Part of`

- `Part of #n`: merge xong, issue vẫn mở và sang **In review**. Bạn kiểm tra, đóng issue, nó sang **Done**.
- `Closes #n`: merge xong, issue tự đóng và sang thẳng **Done**.

## Issue nào lên board

Chỉ issue của một app nhất định mới lên board của app đó. Workflow thêm issue dựa vào nhãn, nên không cần ai chạy `gh project` trên máy. Yêu cầu chung cho mọi app thì issue mang nhãn `repo` và không đưa vào Projects. Spec cho yêu cầu chung thì không ghi `app:`.

## Board của app mới

Mỗi app có một board cùng tên (không phân biệt hoa thường). App là thư mục có `index.html` (ngay trong đó hoặc trong `public/`), hoặc tên ở `app:` của spec.

Workflow tạo board còn thiếu khi:

- spec của app vào `main` và workflow tạo issue, gắn nhãn;
- một issue được gắn nhãn là tên thư mục app;
- một PR thêm app mới (`index.html` mới, hoặc spec của app chưa có code).

Không tạo được (thiếu hoặc hết hạn `PROJECTS_TOKEN`, token thiếu quyền, không thấy board mẫu...) thì job báo **fail** và comment vào PR yêu cầu tạo board. Lượt chạy do gắn nhãn issue thì comment vào issue đó. Nhánh chưa mở PR thì chỉ báo fail; mở PR sau đó sẽ có comment.

Muốn PR bị chặn merge khi job này hỏng thì phải thêm check `sync` vào branch protection của `main`.

### Phải đặt tay sau khi board được tạo

Board mới là bản sao của `template`: có sẵn field, cột Status, view và workflow của board mẫu. GitHub **không sao chép Auto-add** và API cũng không tạo được nó. Workflow này tự thêm issue theo nhãn nên không bắt buộc. Nếu muốn có Auto-add như board mẫu: ⋯ → Workflows → **Auto-add to project**, chọn repo, bộ lọc `is:issue label:<tên app>`, rồi bật.

Board mới ở chế độ private. Muốn công khai thì đổi trong Settings của board.

### Tạo board bằng tay

1. Mở board mẫu, chọn ⋯ → **Make a copy**, đặt tên đúng bằng tên app, owner là `luuductrung1234`.
2. Làm các bước ở mục "Chỉnh board".
3. Mở lần chạy đã hỏng trong tab **Actions**, bấm **Re-run failed jobs**.

## Viết spec

Workflow đọc spec ở hai nơi:

| Nơi | File nào là spec | Dùng cho |
|---|---|---|
| `docs/specs/NNNNN-ten/` | chỉ `spec.md` (`intent.md`, `plan.md`, `design.md` bị bỏ qua) | spec mới, do skill `write-spec` tạo |
| `docs/superpowers/specs/` | mọi file `.md` nằm trực tiếp trong đó | spec cũ |

Giữ spec cũ ở chỗ cũ: chuyển file sang chỗ mới thì issue mới được tạo.

```markdown
---
app: night-sushi-market
---
# Tên tính năng

Mô tả...

## Tasks
- [ ] Việc thứ nhất
- [ ] Việc thứ hai
```

- Spec không có `app:` thì bị bỏ qua.
- Spec chưa có việc nào trong `## Tasks` cũng bị bỏ qua, nên PR intent và PR spec không tạo issue. Issue được tạo khi PR plan được merge vào `main`.
- Dòng `# ...` đầu tiên làm tên issue. Mỗi dòng `- [ ]` dưới `## Tasks` thành một sub-issue. Với spec mới, skill `write-plan` điền mỗi slice một dòng.
- Push lại không tạo trùng. Thêm việc mới vào `## Tasks` thì có thêm sub-issue.
- Đổi tên file spec, hoặc sửa chữ của một việc, thì issue mới được tạo và issue cũ phải đóng tay.

## Thiết lập `PROJECTS_TOKEN`

`GITHUB_TOKEN` có sẵn của Actions không truy cập được Projects, và fine-grained token không truy cập được Projects của tài khoản cá nhân. Vì vậy cần **classic token**.

1. Đăng nhập bằng tài khoản sở hữu board, mở <https://github.com/settings/tokens/new?scopes=project,public_repo&description=projects-as-code>
   (hoặc: ảnh đại diện → Settings → Developer settings → Personal access tokens → Tokens (classic) → Generate new token (classic)).
2. Chọn **Expiration**, ví dụ 90 ngày. Đánh dấu đúng hai scope **`project`** và **`public_repo`**.
3. Bấm **Generate token** và copy token. Đừng dán vào chat, issue hay file trong repo.
4. Mở <https://github.com/luuductrung1234/learn-design-apply-keep-throwaway/settings/secrets/actions/new>
   (hoặc: repo → Settings → Secrets and variables → Actions → Secrets → New repository secret).
5. **Name**: `PROJECTS_TOKEN`. **Secret**: dán token. Bấm **Add secret**.

`project` để tạo và sửa board, `public_repo` để liên kết board mới với repo. Thiếu `public_repo` thì board vẫn được tạo và job vẫn qua, nhưng không hiện ở tab Projects của repo, log chỉ có cảnh báo `Chưa liên kết được board`. Tài liệu GitHub dùng `repo`, nhưng repo này công khai nên `public_repo` là đủ.

Workflow chỉ liên kết lúc tạo board, chạy lại không liên kết bù.

Token hết hạn thì workflow báo lỗi 401: tạo token mới và cập nhật secret.

## Chỉnh board

Với mỗi board:

1. Field **Status** phải có `Backlog`, `In progress`, `In review`, `Done` (hoặc sửa `projects.json` cho khớp tên cột đang có).
2. Vào ⋯ → Workflows, tắt **Item added to project**. Workflow này đặt status mặc định và có thể ghi đè `Backlog`.
3. Cũng ở đó, tắt **Auto-add to project**, hoặc đặt bộ lọc `is:issue label:<tên app>`. Bộ lọc rộng hơn sẽ đưa cả issue `repo` lên board.

## Kiểm tra

Mở tab **Actions** → **Projects board** → lần chạy gần nhất. Log liệt kê từng board tìm được và các lựa chọn Status của nó. Vừa thêm secret xong thì bấm **Re-run jobs**. Sau khi workflow có trên `main`, có thể chạy tay bằng **Run workflow**.

## Giới hạn

- Kéo thẻ trên board không kích hoạt Actions.
- `issue_labeled`, `issue_closed` và **Run workflow** chỉ hoạt động sau khi workflow có trên `main`.
- PR từ fork bị bỏ qua.
- Workflow có sẵn của GitHub Projects không tạo hay sửa được qua API.
