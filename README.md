# Những ngày viết vội

Một góc nhỏ để giữ lại thơ, tản văn, ghi chép vụn vặt và những giai điệu đi cùng ngày thường.

## Đặc điểm
- Giao diện chỉ đọc cho người ghé thăm, không hiện nút viết, sửa hay xóa bài.
- Lọc bài viết theo thể loại (`Thơ`, `Tản văn`, `Ghi chép`), tìm kiếm nhanh và xem lưu trữ theo năm.
- Hỗ trợ chèn một ảnh minh họa (`imageUrl`, `imageCaption`) và đính kèm đường dẫn YouTube hoặc Spotify cho từng bài (nhạc không tự phát).
- Thả cảm xúc (`Thương`, `Đồng cảm`, `Chạm`) và gửi bình luận qua pop-up nhập tên hiển thị (không cần tài khoản), đồng bộ qua Supabase.
- Chế độ đọc ban ngày và ban đêm dịu mắt.

## Bật bình luận và cảm xúc với Supabase
1. Tạo một project miễn phí trên Supabase.
2. Mở **SQL Editor** và chạy toàn bộ nội dung file `supabase-setup.sql`.
3. Vào **Project Settings → API**, lấy `Project URL` và `anon public key` rồi dán vào `config.js`.
4. Commit và push `config.js` lên GitHub.

## Cách đăng bài mới (dành cho chủ blog)
- Mở file `posts.js` trên GitHub, thêm một mục bài viết mới vào mảng `window.DEFAULT_POSTS` rồi bấm **Commit changes**.
- Nếu muốn chèn ảnh riêng, tải ảnh lên thư mục `images/` rồi điền `imageUrl: "images/ten-anh.jpg"` (hoặc dán thẳng đường dẫn ảnh). Chỉ tài khoản chủ repository mới có quyền cập nhật bài viết.
