# Claude Project: phiên cloud và laptop

Claude không đọc được cài đặt của Project, nên bằng chứng là việc thread làm được: mỗi loại thread push một file thử, `verify claude-project` đọc file đó trên GitHub. Tài liệu: https://code.claude.com/docs/en/claude-projects (kiểm tra lại nếu giao diện khác mô tả dưới đây).

Làm lần lượt:

1. **Kết nối GitHub cho phiên cloud.** Trong `claude` ở terminal gõ `/web-setup`, hoặc vào https://claude.ai/code. Cài Claude GitHub App cho repo: https://github.com/apps/claude.
2. **Tạo Project** tại https://claude.ai/code/projects, thêm repo, giữ cloud environment `Default`. Không thấy nút tạo Project thì gói hoặc tổ chức chưa bật tính năng: báo developer.
3. **Để Project tự cấu hình:** developer nhắn `Thiết lập Project` (English: `Set up the Project`) trong chat của Project. Thread đầu tiên chạy skill `onboard-project`: ghi memory, tạo tác vụ định kỳ, soạn tin nhắn để developer gửi vào chat chung (instructions, model mặc định của thread, repo), rồi liệt kê mục phải bấm tay (model của coordinator, cloud environment, thông báo, Remote Control). Làm các mục đó và kiểm tra lại ô Project instructions.
4. **Thread cloud:** chạy `setup.mjs probe-prompt cloud`, developer dán vào chat của Project.
5. **Thread laptop:** cần Claude Code từ v2.1.302, đăng nhập claude.ai. Trong thư mục repo chạy `claude remote-control`, hoặc bật Remote Control trong app desktop. Chạy `setup.mjs probe-prompt laptop`, developer chọn **Work locally** trong Project rồi dán.
6. `verify claude-project`. Ghi tên Project và cài đặt thật vào `.claude/claude-project.md`. Stack cần toolchain mà cloud environment chưa có thì developer thêm setup script ở Project settings > Environment.
