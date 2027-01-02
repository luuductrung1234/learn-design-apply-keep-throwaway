<!-- Copyright (c) 2026 Trung Luu. All rights reserved. See LICENSE in the repository. -->

# Hồ sơ dự án

Các skill của quy trình SDLC đọc file này. Dùng repo này làm mẫu cho repo mới thì điền lại toàn bộ.

## Dự án

- Tên: learn-design-apply-keep-throwaway
- Làm gì, cho ai: nơi chủ repo học và thử quy trình AI-native SDLC trên các app nhỏ chạy trong trình duyệt
- Loại: cá nhân, đang chạy thật trên GitHub Pages
- Một "app" (`app:` trong spec): tên thư mục của app, `home` là trang chủ

## Người quyết định

Một người làm. Lối mặc định là lối chuẩn cho tính năng, lối nhanh cho việc nhỏ.

| Quyết định | Ai |
|---|---|
| Nhận intent, duyệt spec, nhận plan | Chủ repo, nói rõ trong chat |
| Duyệt và merge PR | Chủ repo |
| Phát hành | Merge vào `main` là deploy |

Rủi ro cao thì "technical approver" cũng là chủ repo.

## Khu vực nhạy cảm (luôn đi lối rủi ro cao)

- Secret, token và workflow GitHub Actions có quyền ghi
- Quyền của repo, ruleset và cấu hình deploy
- Dữ liệu người chơi đã lưu trong `localStorage` khi đổi định dạng
- Thu thập dữ liệu cá nhân hoặc gọi ra dịch vụ ngoài

## Quy ước

- Ngôn ngữ của intent, spec, plan: tiếng Việt. Giữ nguyên tiêu đề mục `## Tasks`, mã `REQ-`, `NFR-`, `AC-` và các giá trị status
- Công nghệ, lệnh chạy và kiểm tra: xem `CLAUDE.md`
- Mã tính năng (`NNNNN`, dùng chung cho intent, spec, plan), slice (`S00001`) và ADR đều có 5 chữ số, bắt đầu từ `00001`. Số thứ tự cuối của `REQ-`, `NFR-`, `AC-` giữ nguyên, ví dụ `REQ-00001-01`
- Intent, spec, plan: `docs/specs/NNNNN-ten/`. Spec cũ: `docs/superpowers/specs/`, giữ nguyên chỗ
- Issue: workflow `Projects board` tạo từ `spec.md`, xem `.github/PROJECTS.md`
- Skill chính sách riêng (security, API, UX): chưa có. Áp dụng `CLAUDE.md` và `.claude/rules/`
