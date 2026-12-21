// Thông tin hiển thị và danh sách bài viết của trang.
// Chỉ chủ repository mới có quyền sửa file này trên GitHub.

window.DEFAULT_SETTINGS = {
  siteTitle: "Những ngày viết vội",
  tagline: "Một góc nhỏ để giữ lại những điều đã nghĩ.",
  heroHeading: "Có những điều, chỉ khi viết xuống mới thôi ở lại trong lòng.",
  heroIntro: "Đây là nơi tôi giữ lại những bài thơ, những dòng tản văn và cả những suy nghĩ vụn vặt của một người bình thường.",
  heroCaption: "Cuốn sổ mở trên bàn gỗ",
  owner: "Lưu giữ những điều bé nhỏ, bằng con chữ.",
  signature: "N.S (Nostalgic Soul)",
  about:
    "Chào bạn,\n\nCảm ơn bạn đã ghé thăm góc nhỏ này.\n\nNơi đây, tôi viết về những điều mình yêu: có thể là một bài thơ, một đoạn văn, một suy nghĩ thoáng qua, hay đơn giản chỉ là những cảm xúc rất đỗi bình thường trong cuộc sống.\n\nN.S (Nostalgic Soul) là bản thể thơ văn nơi tôi gửi gắm những dòng này. Mỗi trang viết đều lấy chất liệu từ đời sống thật, rồi được phóng tác thêm đôi chút cho trọn vẹn cảm xúc.\n\nHy vọng bạn sẽ tìm thấy chút đồng điệu trong những trang viết này."
};

window.DEFAULT_TOPICS = ["Thơ", "Tản văn", "Ghi chép"];

// Thêm bài viết mới vào mảng bên dưới theo mẫu:
// {
//   id: "ten-bai-khong-dau",
//   title: "Tên bài viết",
//   date: "2026-12-20",
//   topic: "Tản văn", // Thơ | Tản văn | Ghi chép
//   status: "published",
//   imageUrl: "", // Link ảnh hoặc đường dẫn file trong thư mục images/ (ví dụ: "images/ten-anh.jpg")
//   imageCaption: "", // Chú thích nhỏ dưới ảnh (không bắt buộc)
//   content: `Đoạn 1...
//
// Đoạn 2...`,
//   musicTitle: "",
//   musicArtist: "",
//   musicUrl: "",
//   musicNote: ""
// }
window.DEFAULT_POSTS = [];
