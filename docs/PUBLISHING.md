<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Publish package `setup-sdlc`

Workflow `Package` đóng gói skill `setup-sdlc`, cài thử bằng `npx` vào thư mục trống, rồi publish lên npm. Nó dùng [trusted publishing](https://docs.npmjs.com/trusted-publishers) (OIDC), nên không có token nào để lưu hay hết hạn. Job publish chỉ chạy trên `main` khi biến `NPM_PUBLISH` là `true`.

Package công khai: ai cũng tải được, nhưng [LICENSE](../LICENSE) vẫn là "All rights reserved". Bản đã publish khó gỡ (xem [chính sách unpublish của npm](https://docs.npmjs.com/policies/unpublish)).

Tên, phần đầu của phiên bản và quyền truy cập nằm ở `.claude/skills/setup-sdlc/package.meta.json`. Mỗi lần publish có phiên bản `<versionBase>.<số lần chạy workflow>`.

## Thiết lập một lần (chủ repo làm)

1. Có tài khoản https://www.npmjs.com và bật 2FA.
2. Publish bản đầu tiên bằng tay, vì phải có package rồi mới cấu hình được trusted publisher. Từ thư mục gốc của repo, trên `main`:

```bash
node .claude/skills/setup-sdlc/scripts/pack.mjs /tmp/setup-sdlc-package
```

```bash
npm login
```

```bash
npm publish /tmp/setup-sdlc-package
```

3. Trên npmjs.com, mở package, **Settings > Trusted publishing > GitHub Actions**:

| Ô | Giá trị |
|---|---|
| Organization or user | `luuductrung1234` |
| Repository | `learn-design-apply-keep-throwaway` |
| Workflow filename | `package.yml` |
| Environment name | để trống |
| Allowed actions | chọn thêm `npm publish` (mặc định chỉ có `npm stage publish`, khi đó mỗi bản phải duyệt tay) |

4. Bật publish rồi chạy workflow ngay. npm huỷ cấu hình mới nếu sau 2 ngày chưa có lần publish nào thành công.

```bash
gh variable set NPM_PUBLISH --body true
```

```bash
gh workflow run package.yml --ref main
```

5. Nên đặt **Settings > Publishing access** của package thành "Require two-factor authentication and disallow tokens".

## Kiểm tra trên máy

```bash
node .claude/skills/setup-sdlc/scripts/test-package.mjs
```
