---
name: create-pull-request
description: Tạo hoặc cập nhật pull request cho nhánh hiện tại, gán người review, viết mô tả kèm checklist, tìm hoặc tạo issue/sub-issue, gắn nhãn app để workflow đưa issue lên GitHub Projects board của app đó. Dùng khi một tính năng hoặc bản sửa đã xong, hoặc khi được yêu cầu tạo PR.
---

# Tạo pull request

Gọi GitHub bằng REST (`gh api`, với `{owner}/{repo}` để `gh` tự điền), vì phiên cloud không dùng được GraphQL. Skill không đụng tới Projects board: workflow `Projects board` lo việc đó theo nhãn của issue.

Repo này công khai: không đưa khóa bí mật, thông tin cá nhân hay đường dẫn trên máy vào PR và issue.

## 1. Chuẩn bị

1. Nhánh hiện tại không được là `main`. Nhánh đặt tên theo quy tắc trong `CLAUDE.md`.
2. Chạy các bài kiểm tra trong `CLAUDE.md` cho app đã sửa. Có bài hỏng thì dừng và báo lại, không tạo PR.
3. Commit hết thay đổi của công việc này, rồi push nhánh.
4. Đọc toàn bộ thay đổi, không chỉ commit cuối:
   ```bash
   git fetch origin main
   git log origin/main..HEAD
   git diff origin/main...HEAD --stat
   git diff origin/main...HEAD
   ```
5. Xác định phạm vi của **yêu cầu**, trước khi đụng tới issue hay board. Xét yêu cầu áp dụng cho ai, các file đã đổi chỉ để đối chiếu:

   | Phạm vi | Ví dụ | Tên dùng cho nhãn và tiêu đề | Projects board |
   |---|---|---|---|
   | Cả repo: áp dụng chung cho mọi app | quy tắc làm việc, skill, CI, quy ước code chung | `repo` | Không lên board |
   | Một app nhất định | đổi luật chơi của `night-sushi-market` | tên thư mục của app (`home` cho trang chủ) | Workflow đưa lên board của app đó |

   - Yêu cầu chung vẫn là cả repo dù phải sửa file trong từng app: tạo một issue `repo`, không tách theo app.
   - Quy tắc hay tài liệu nằm ở file chung nhưng chỉ nói về một app thì thuộc app đó.
   - Yêu cầu nói riêng về vài app thì làm bước 2 và 3 cho từng app.
   - Không chắc phạm vi thì hỏi người dùng.
6. Tìm PR đang mở của nhánh. Có rồi thì cập nhật PR đó, không tạo PR mới:
   ```bash
   gh api "repos/{owner}/{repo}/pulls?head=<owner>:<branch>&state=open"
   ```

### PR giai đoạn (intent, spec, plan)

PR chỉ chứa tài liệu của quy trình SDLC trong `docs/specs/` (kèm glossary, ADR, prototype) là PR giai đoạn:

| Giai đoạn | Khi nào mở | Tiêu đề |
|---|---|---|
| Intent | Sau khi intent được nhận **và** chủ repo đồng ý mở PR | `<app>: intent for <feature>` |
| Spec, design, prototype | Sau khi được duyệt **và** chủ repo đồng ý mở PR | `<app>: spec for <feature>` |
| Plan | Ngay sau khi plan được nhận, không cần hỏi | `<app>: plan for <feature>` |

- **Bỏ qua bước 2 và 3:** không tìm, không tạo issue. Spec có `app:` thì merge PR plan, workflow `Projects board` tạo issue và sub-issue từ `## Tasks`. Tạo tay ở đây sẽ bị trùng.
- **Ngoại lệ, PR plan của phạm vi `repo`** (spec không có `app:`): workflow bỏ qua spec này, nên khi mở PR plan thì tự làm bước 2 và 3: một issue `repo` cho tính năng và mỗi dòng trong `## Tasks` một sub-issue, tiêu đề `repo: <việc>`. Đã có thì dùng lại. Không đưa lên Projects board.
- Mô tả PR không dùng `Closes`, `Part of` hay `Refs`. Mục `Related` ghi link tới intent, spec, plan.
- Vẫn gắn nhãn phạm vi, yêu cầu review và theo dõi như mọi PR.
- PR giai đoạn trước còn mở thì không tạo PR mới: cập nhật tiêu đề và mô tả của PR đó.
- PR giai đoạn trước đã merge thì dựng lại nhánh cùng tên từ `origin/main` trước khi làm giai đoạn tiếp theo.

## 2. Tìm issue/sub-issue

Mỗi issue mang một nhãn phạm vi (tên app hoặc `repo`), và issue mang nhãn app thì nằm trên board của app đó. Vì vậy tìm trong issue của repo là đủ để không tạo trùng, không cần đọc board.

1. Tìm theo nhãn và từ khóa, cả issue đang mở lẫn đã đóng:
   ```bash
   gh api -X GET search/issues -f q='repo:<owner>/<repo> is:issue label:<nhãn> <từ khóa>'
   ```
2. Không thấy thì đọc hết tiêu đề của nhãn đó, vì cùng một việc có thể được viết bằng từ khác:
   ```bash
   gh api "repos/{owner}/{repo}/issues?labels=<nhãn>&state=all&per_page=100" --paginate --jq '.[] | select(.pull_request | not) | "#\(.number) \(.state) \(.title)"'
   ```
3. Xem sub-issue của các issue liên quan: `gh api repos/{owner}/{repo}/issues/<n>/sub_issues`.
4. Chỉ link issue nói đúng về công việc này. Ưu tiên sub-issue cụ thể hơn issue cha. Không chắc là issue nào thì hỏi người dùng.

## 3. Tạo issue nếu chưa có

1. Tìm intent hoặc spec của công việc: `git ls-files docs`, rồi đọc file có liên quan (spec mới nằm ở `docs/specs/NNNNN-ten/`, spec cũ ở `docs/superpowers/specs/`).
2. Kiểm tra nhãn phạm vi (tên app hoặc `repo`) đã có chưa, chưa có thì tạo:
   ```bash
   gh api repos/{owner}/{repo}/labels/<nhãn> || gh api repos/{owner}/{repo}/labels -f name=<nhãn> -f color=ededed
   ```
3. Viết nội dung vào một file tạm ngoài repo: vấn đề, việc cần làm, tiêu chí hoàn thành, và link tới intent/spec dạng `https://github.com/<owner>/<repo>/blob/<commit-sha>/<đường-dẫn>` (commit đã push). Không có intent/spec thì ghi rõ là không có, đừng tự bịa ra.
   ```bash
   gh api repos/{owner}/{repo}/issues -f title='<app>: <công việc>' -F body=@<file> -f 'labels[]=<nhãn>' --jq '{number,id,html_url}'
   ```
4. Nếu có issue cha bao trùm công việc này, gắn issue mới làm sub-issue (`sub_issue_id` là `id`, không phải số issue):
   ```bash
   gh api repos/{owner}/{repo}/issues/<cha>/sub_issues -F sub_issue_id=<id>
   ```
5. Không tự thêm issue hay tạo board. Workflow `Projects board` thêm issue khi nó được gắn nhãn trùng tên app, và tự tạo board cho app mới. Workflow comment yêu cầu tạo board thì báo người dùng, xem `.github/PROJECTS.md`.

## 4. Tạo PR

Tiêu đề: `<app>: <mô tả ngắn>`, tiếng Anh, giống tiêu đề commit.

Mô tả viết tiếng Anh vào một file tạm ngoài repo. Nếu repo có `pull_request_template.md` thì theo mẫu đó. Nếu không:

```markdown
## Summary
Why this change exists, and what the user will notice.

## Changes
Every change in the branch, grouped by app or area. Include rule changes, config and docs.

## Related
Closes #<n>
Spec: <link, or "none">

## Verification
- [ ] Tests for each changed app pass (list the commands and results)
- [ ] UI checked in a browser, including phone size (or "not applicable")
- [ ] Spec and app docs updated for changed functional or non-functional requirements (or "not applicable")
- [ ] `?v=` bumped where `index.html` uses it (or "not applicable")
- [ ] Copyright headers kept and added to new files
- [ ] No secrets or personal data in the diff
- [ ] Acceptance criteria of the linked issue met

## Not done / risks
Anything left out, unverified, or worth a closer look.
```

- Chỉ đánh dấu `[x]` cho mục đã thật sự kiểm tra trong phiên này. Mục chưa kiểm tra để trống và ghi lý do.
- Thêm các mục checklist riêng cho tính năng, mô tả hành vi cần thử.
- Dùng `Closes #<n>` khi PR làm xong cả issue. Mới làm một phần thì dùng `Part of #<n>`.
- Giữ dòng ghi nguồn mà phiên làm việc yêu cầu (nếu có) ở cuối mô tả.

```bash
gh api repos/{owner}/{repo}/pulls -f title='<title>' -f head=<branch> -f base=main -F body=@<file> --jq '{number,html_url,user:.user.login}'
# Cập nhật PR đã có:
gh api -X PATCH repos/{owner}/{repo}/pulls/<n> -f title='<title>' -F body=@<file>
```

### Gắn nhãn cho PR

PR nào cũng phải có nhãn phạm vi giống issue của nó. Kiểm tra và tạo nhãn như bước 3.2, rồi gắn. PR đụng nhiều app thì gắn đủ nhãn:

```bash
gh api repos/{owner}/{repo}/issues/<n>/labels -f 'labels[]=<nhãn>'
```

### Xoá nhánh sau khi merge

GitHub không có lựa chọn này cho từng PR, chỉ có cài đặt chung của repo. Mỗi lần tạo PR, kiểm tra và bật nếu đang tắt:

```bash
gh api repos/{owner}/{repo} --jq .delete_branch_on_merge
gh api -X PATCH repos/{owner}/{repo} -F delete_branch_on_merge=true --jq .delete_branch_on_merge
```

Lệnh bị từ chối thì không tìm cách khác. Báo người dùng tự bật ở Settings > General > Pull Requests > "Automatically delete head branches".

## 5. Gán người review

1. Tìm người có role tên `Review` (không phân biệt hoa thường):
   ```bash
   gh api repos/{owner}/{repo}/collaborators --jq '.[] | select(.role_name|ascii_downcase=="review") | .login'
   ```
   Không có, hoặc lệnh bị từ chối, thì dùng `luuductrung1234`.
2. Yêu cầu review:
   ```bash
   gh api repos/{owner}/{repo}/pulls/<n>/requested_reviewers -f 'reviewers[]=<login>'
   ```
3. GitHub không cho yêu cầu chính tác giả PR review (lỗi 422). Khi đó gán người đó làm assignee và nói rõ với người dùng:
   ```bash
   gh api repos/{owner}/{repo}/issues/<n>/assignees -f 'assignees[]=<login>'
   ```

## 6. Theo dõi

Tạo hoặc cập nhật PR xong thì dùng skill `follow-up-pr` để theo dõi comment và CI.

## 7. Báo cáo

Trả về: link PR, link issue, người review hoặc assignee, phạm vi đã đánh giá (cả repo hay app nào) và nhãn của issue và PR, nhánh có tự xoá sau khi merge không, và mục checklist nào còn trống. Bước nào không làm được thì nói rõ.

Không tự merge: merge vào `main` là deploy ngay.
