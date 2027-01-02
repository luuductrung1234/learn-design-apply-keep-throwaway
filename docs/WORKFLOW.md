<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Workflow của repo

Một thay đổi đi từ yêu cầu tới GitHub Pages như sau. Đổi quy trình thì sửa sơ đồ trong cùng PR.

Nguồn: [`CLAUDE.md`](../CLAUDE.md), [`.claude/`](../.claude/), [`.github/workflows/`](../.github/workflows/), [`.github/PROJECTS.md`](../.github/PROJECTS.md).

1. [Toàn cảnh](#1-toàn-cảnh)
2. [Bắt đầu phiên Claude](#2-bắt-đầu-phiên-claude)
3. [Viết code và mở PR](#3-viết-code-và-mở-pr)
4. [GitHub Actions: sự kiện nào chạy gì](#4-github-actions-sự-kiện-nào-chạy-gì)
5. [Spec thành issue trên board](#5-spec-thành-issue-trên-board)
6. [Board cho app mới](#6-board-cho-app-mới)
7. [Review, merge và deploy](#7-review-merge-và-deploy)
8. [Trạng thái của issue](#8-trạng-thái-của-issue)
9. [Từ ý tưởng tới slice](#9-từ-ý-tưởng-tới-slice)
10. [Thiết kế UI và sơ đồ kiến trúc](#10-thiết-kế-ui-và-sơ-đồ-kiến-trúc)

## 1. Toàn cảnh

```mermaid
flowchart TD
    A([Chủ repo nêu yêu cầu]) --> B[Claude mở phiên, đọc CLAUDE.md và rules]
    B --> C{Lối đi?}
    C -- "chuẩn, rủi ro cao" --> D["Nhánh feat, intent, spec, plan (sơ đồ 9). Merge PR plan thì workflow tạo issue"]
    C -- nhanh --> E[Nhánh feat, fix hoặc chore từ origin/main]
    D --> F[Sửa code, chạy kiểm tra, commit, push]
    E --> F
    F --> G[Mở PR bằng skill create-pull-request]
    G --> H[CI: build trang, CodeQL, Checks, Projects board]
    H --> I{Check qua và hết thread?}
    I -- chưa --> J[Skill follow-up-pr sửa và trả lời]
    J --> H
    I -- rồi --> K[Thông báo: PR sẵn sàng merge]
    K --> L([Chủ repo review và merge])
    L --> M[Deploy GitHub Pages]
    L --> N[Issue sang In review hoặc Done trên board]
```

## 2. Bắt đầu phiên Claude

```mermaid
flowchart TD
    S([Phiên Claude bắt đầu]) --> H{Chạy hook SessionStart?}
    H -- "có (máy cá nhân)" --> T[check-tokens.mjs đọc .claude/tokens.json]
    H -- "không (thread cloud của Project)" --> M[Claude tự chạy check-tokens.mjs]
    M --> T
    T --> W{Token hết hạn, sắp hết hạn, chưa rõ ngày hoặc chưa khai báo?}
    W -- có --> R[Báo chủ repo trong câu trả lời đầu tiên]
    W -- không --> Q[Không nhắc gì]
    R --> X[Đọc CLAUDE.md, AGENTS.md, .claude/rules và README của app]
    Q --> X
    X --> O{"Thread của Claude Project, memory còn trống?"}
    O -- có --> OB["onboard-project: instructions, memory, tác vụ định kỳ, liệt kê mục phải bấm tay"]
```

Claude dùng GitHub qua GitHub MCP ([`.mcp.json`](../.mcp.json), token `GITHUB_PAT` trong `.env`) hoặc `gh`, tuỳ nơi chạy. Xem [`.claude/claude-project.md`](../.claude/claude-project.md).

## 3. Viết code và mở PR

```mermaid
flowchart TD
    A[git fetch origin main] --> B["Tạo nhánh feat/, fix/ hoặc chore/"]
    B --> C[Đọc mục Lỗi đã lặp lại, rồi sửa code]
    C --> D[Cập nhật README, hướng dẫn, spec khi đổi yêu cầu]
    D --> E[Chạy bài kiểm tra của app và test giao diện]
    E --> F{Qua?}
    F -- không --> C
    F -- có --> G["Commit: app: mô tả, rồi push"]
    G --> H{"Phạm vi của yêu cầu?"}
    H -- một app --> I[Nhãn là tên app]
    H -- cả repo --> J[Nhãn repo, không lên board]
    I --> K[Tìm issue theo nhãn, chưa có thì tạo]
    J --> K
    K --> L[Tạo hoặc cập nhật PR, gắn nhãn]
    L --> M[Yêu cầu review, hoặc gán assignee]
    M --> N[Theo dõi bằng skill follow-up-pr]
```

## 4. GitHub Actions: sự kiện nào chạy gì

```mermaid
flowchart LR
    P1[Push vào main có sửa spec] --> PB[Projects board]
    P2[PR mở, sửa, push thêm, đóng] --> PB
    I1[Issue được gắn nhãn hoặc đóng] --> PB
    MAN[Run workflow bằng tay] --> PB

    PR[PR vào main] --> DP[Deploy Pages: chỉ build]
    MAIN[Push vào main] --> DPD[Deploy Pages: build và deploy]
    MAN --> DPD

    PR --> CK["Checks: ESLint, bài kiểm tra từng app, test giao diện"]
    PR --> PK["Package: đóng gói và cài thử setup-sdlc"]
    MAIN --> PKG["Package: publish npm, khi NPM_PUBLISH bật"]
    MAN --> CK

    PR --> CQ["CodeQL: actions, javascript-typescript"]
    MAIN --> CQ
    CRON["Lịch: thứ Bảy 21:29 giờ Việt Nam"] --> CQ
```

- Deploy chỉ xảy ra trên nhánh `main`. `node home/build.mjs` gom trang chủ và mọi thư mục có `index.html` vào `_site/`, Khi deploy (không phải khi kiểm tra PR), `node home/minify.mjs` minify `.js` và `.css` trong đó. CodeQL luôn đọc mã gốc.
- CodeQL dùng bộ query `security-and-quality`. Ruleset của `main` chặn merge khi PR thêm cảnh báo mức `error` hoặc cảnh báo bảo mật từ `high`.
- ESLint trong `Checks` chỉ cảnh báo (hiện thành annotation trên PR), không tự chặn merge. CodeQL mức `error`, cảnh báo ESLint và bài kiểm tra hỏng thì Claude sửa ngay, trước khi báo PR sẵn sàng merge.
- Projects board bỏ qua PR từ fork, và chạy lần lượt từng lượt một.
- Issue do workflow tạo bằng `GITHUB_TOKEN` không kích hoạt lại workflow, nên workflow tự đặt chúng lên board.

## 5. Spec thành issue trên board

```mermaid
sequenceDiagram
    actor Dev as Chủ repo hoặc Claude
    participant GH as GitHub
    participant WF as Projects board
    participant BD as GitHub Projects
    Dev->>GH: merge PR plan vào main (spec.md có Tasks)
    GH->>WF: sự kiện push
    WF->>WF: đọc app, tiêu đề, mục Tasks
    alt không có app
        WF-->>GH: bỏ qua spec
    else Tasks còn trống và chưa có issue
        WF-->>GH: bỏ qua spec
    else có app
        WF->>GH: tạo nhãn app (nếu chưa có)
        WF->>GH: tạo issue cha (nếu chưa có)
        WF->>BD: tìm board của app, chưa có thì tạo (sơ đồ 6)
        WF->>BD: thêm issue, status Backlog
        loop mỗi việc trong Tasks
            WF->>GH: tạo sub-issue (nếu chưa có) và gắn vào issue cha
            WF->>BD: thêm sub-issue, status Backlog
        end
    end
```

## 6. Board cho app mới

App là thư mục có `index.html` (hoặc `public/index.html`), hoặc tên ở `app:` của spec. `repo`, `home`, `docs` không bao giờ có board.

```mermaid
flowchart TD
    A[Spec có Tasks vào main] --> E
    B[Issue được gắn nhãn tên app] --> E
    C[PR thêm index.html mới, hoặc spec của app chưa có code] --> E
    E{App đã có board?}
    E -- có --> OK([Dùng board đó])
    E -- "chưa, hoặc không đọc được" --> T{Có PROJECTS_TOKEN còn hạn?}
    T -- không --> X
    T -- có --> CP[Sao chép board mẫu night-sushi-market]
    CP --> R{Thành công?}
    R -- có --> LN[Liên kết board với repo]
    LN --> OK
    R -- không --> X[Job báo fail]
    X --> CM{Có PR hoặc issue?}
    CM -- có --> Y[Comment yêu cầu tạo board, mỗi app một lần]
    CM -- "chưa mở PR" --> Z[Chỉ báo fail, mở PR sau sẽ có comment]
    Y --> H([Chủ repo tạo board, bấm Re-run failed jobs])
```

Bản sao không có workflow **Auto-add** của board mẫu, vì GitHub không sao chép nó. Xem [phải đặt tay gì](../.github/PROJECTS.md#phải-đặt-tay-sau-khi-board-được-tạo).

## 7. Review, merge và deploy

```mermaid
flowchart TD
    A[PR mở] --> B[Comment, review, kết quả CI]
    B --> C{Từ ai?}
    C -- "chủ repo, collaborator, CodeQL" --> D[Kiểm tra góp ý có đúng không]
    C -- người khác --> E[Báo lại chủ repo, không tự làm]
    D -- đúng --> F[Sửa, kiểm tra, push]
    D -- sai --> G[Trả lời lý do, để thread mở]
    F --> H{Đã đạt?}
    H -- "chưa, dưới 3 lần" --> F
    H -- "chưa, đủ 3 lần" --> I[Dừng và báo chủ repo]
    H -- rồi --> J[Trả lời và resolve thread]
    J --> K{"Lỗi lặp ở từ 2 PR?"}
    K -- có --> L[Ghi vào CLAUDE.md]
    K -- không --> M
    L --> M{"Mở, không draft, clean, CI qua, hết thread?"}
    M -- chưa --> B
    M -- rồi --> N[PushNotification cho chủ repo]
    N --> O([Chủ repo merge, Claude không tự merge])
    O --> P[Push vào main: build và deploy Pages, chạy CodeQL]
    O --> Q[Nhánh tự xoá nếu repo đã bật]
```

## 8. Trạng thái của issue

Chỉ áp dụng cho issue của một app, theo [`.github/projects.json`](../.github/projects.json).

```mermaid
stateDiagram-v2
    state "In progress" as P
    state "In review" as R
    [*] --> Backlog: merge PR plan, hoặc gắn nhãn app
    Backlog --> P: mở PR có nhắc issue
    P --> R: merge PR có Part of hoặc Refs
    R --> P: mở PR khác nhắc issue
    P --> Done: merge PR có Closes
    R --> Done: đóng issue sau khi kiểm tra
    Backlog --> Done: đóng issue
    Done --> [*]
```

## 9. Từ ý tưởng tới slice

Dùng cho lối chuẩn và rủi ro cao. Lối nhanh bỏ qua sơ đồ này, xem mục "Quy trình SDLC" trong [`CLAUDE.md`](../CLAUDE.md).

```mermaid
flowchart TD
    A([Ý tưởng]) --> B["capture-intent (hoặc grill-me-to-capture-intent): intent.md"]
    B --> C{Chủ repo nhận?}
    C -- chưa --> B
    C -- rồi --> C1{Hỏi: tạo PR intent?}
    C1 -- có --> C2[PR intent] --> D
    C1 -- không --> D["write-spec: spec.md, design, prototype"]
    D --> E{Chủ repo duyệt?}
    E -- chưa --> D
    E -- rồi --> E1{Hỏi: tạo PR spec?}
    E1 -- có --> E2[PR spec] --> F
    E1 -- không --> F["write-plan: plan.md, điền Tasks trong spec"]
    F --> G{Chủ repo nhận plan?}
    G -- chưa --> F
    G -- rồi --> G1[Tạo PR plan, không cần hỏi]
    G1 --> G2([Chủ repo merge PR plan])
    G2 --> G3[Workflow tạo issue và sub-issue trên board]
    G3 --> H["build-slice: test trước, code, chứng minh"]
    H --> I[PR theo sơ đồ 3 và 7]
    I --> J{Còn slice?}
    J -- "có, làm lần lượt" --> H
    J -- "có, nhiều slice độc lập" --> K["split-work: mỗi nhóm một worktree"]
    K --> H
    J -- hết --> L([Spec: Implemented])
    M([Đổi yêu cầu sau khi duyệt]) --> N["change-requirement: spec, plan, test, code"]
    N --> H
```

PR intent, spec và plan là PR giai đoạn: không tạo hay đóng issue. Ngoại lệ: spec không có `app:` (phạm vi `repo`) thì khi mở PR plan, skill `create-pull-request` tạo một issue `repo` và mỗi slice một sub-issue, không lên board. PR trước còn mở thì giai đoạn sau cập nhật luôn PR đó; đã merge thì dựng lại nhánh cùng tên từ `origin/main`.

Mỗi bước nên chạy trong một phiên mới và đọc file của bước trước. `build-slice`, `split-work` và `grill-me-to-capture-intent` chỉ chạy khi chủ repo gõ lệnh.

## 10. Thiết kế UI và sơ đồ kiến trúc

Vẽ ở bước `write-spec`. Figma và Miro đều tuỳ chọn, không có thì quy trình vẫn chạy. Quy tắc đầy đủ: [`design-tools.md`](../.claude/skills/write-spec/assets/design-tools.md).

```mermaid
flowchart TD
    A([write-spec: phần thiết kế]) --> S{Thay đổi cỡ nào?}
    S -- nhỏ --> N[Chỉ mô tả trong spec]
    S -- "màn hình mới" --> U[Prototype các trạng thái]
    S -- "luồng hoặc app mới" --> F[UI/UX đầy đủ và sơ đồ so sánh phương án]
    U --> T{"Figma kết nối và còn lượt?"}
    F --> T
    T -- có --> FG[Vẽ trên Figma]
    T -- không --> H["prototype.html trong docs/specs/NNNNN-ten/"]
    F --> M{"Miro kết nối?"}
    M -- có --> MR[Sơ đồ trên Miro]
    M -- không --> MM[Mermaid trong repo]
    FG --> R["spec.md và ADR ghi quyết định bằng chữ, kèm link"]
    H --> R
    MR --> R
    MM --> R
    N --> R
    R --> D{Chủ repo duyệt spec và thiết kế?}
    D -- rồi --> P["write-plan ghi link vào slice, build-slice đối chiếu"]
```

- Repo là bản chuẩn: người không mở được Figma hay Miro vẫn phải code được từ spec.
- `capture-intent` có thể dùng Miro cho hành trình người dùng, không thiết kế UI ở bước này.
- Đổi thiết kế đã duyệt thì đi qua `change-requirement`.
