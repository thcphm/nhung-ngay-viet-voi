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
window.DEFAULT_POSTS = [
  {
    id: "lan-cuoi-cung-khong-bao-gio-bao-truoc",
    title: "Lần cuối cùng không bao giờ báo trước",
    date: "2026-12-21",
    topic: "Tản văn",
    status: "published",
    imageUrl: "images/lan-cuoi-cung.jpg",
    imageCaption: "Bởi vì, mình đâu thể biết, liệu lần gặp đó, có phải, lần cuối hay không.",
    content: `Hồi tối tôi lướt thấy một đoạn video ngắn của kênh Lời Văn Còn Lại, nói về chuyện mấy lần cuối cùng trong đời chẳng bao giờ có tiếng chuông nào báo trước. Video chưa tới hai phút, giọng đọc AI đều đều, nhạc nền cũng chỉ là cái sound quen tai trên TikTok, chẳng có gì đặc biệt. Vậy mà xem xong tôi tắt điện thoại, nằm yên một lúc lâu trong bóng tối, đầu óc cứ nghĩ mãi về một vài cái tên cũ. Có cái tên lâu lắm rồi tôi không gọi lên thành tiếng.

Bình thường mình hay tưởng chuyện gì quan trọng thì lúc kết thúc phải có dấu hiệu. Một buổi nói chuyện hẳn hoi, một cái ôm lâu hơn mọi khi. Không thì ít ra cũng có cái gì nhói lên trong ngực, nhắc là sắp hết rồi đấy, nhìn cho kỹ vào.

Nhưng ngoài đời hầu như chẳng bao giờ như thế.

Cái tối cuối cùng bạn còn ngồi ăn chung bàn với một người, có khi bữa đó chẳng có món gì ngon. Canh hơi nhạt, cá chiên khô. Chuyện trên bàn cũng toàn chuyện ông này bà kia, chuyện nhà hàng xóm. Ăn xong rồi thôi, ai về nhà nấy. Trong đầu vẫn mặc định tuần sau lại gặp, lại một bữa y vậy.

Hay lần cuối cùng còn được ba mẹ hỏi han mấy câu lặp đi lặp lại. Ăn cơm chưa. Dạo này có mệt không. Bên đó trời có mưa nhiều không con. Tiền nhà tháng này đóng chưa. Mình thấy phiền, vẫn ậm ừ cho qua, mắt còn dán vào cái việc đang làm dở, hẹn "để hôm khác con gọi lại" rồi vội cúp máy.

Lần cuối còn ngồi cười thoải mái với đứa bạn thân hồi cấp ba. Hai đứa ngồi ở cái quán lề đường quen, nói đủ thứ chuyện trên trời dưới đất, cười tới mức bàn bên quay qua nhìn. Tan buổi đứa nào cũng vội, đứng bên xe vẫy tay "bữa nào rảnh cà phê tiếp nha".

Rồi cái "hôm khác" đó chẳng bao giờ tới nữa.

Chẳng ai cãi nhau, chẳng ai nói lời chia tay. Trời cũng chẳng đổ cơn mưa nào cho giống trong phim. Mọi chuyện cứ trôi đi, người đổi chỗ làm, người lấy vợ lấy chồng rồi dọn đi xa, số điện thoại vẫn nằm trong danh bạ mà tháng này qua tháng khác chẳng ai bấm. Tới một ngày rất lâu sau, ngồi dọn lại tủ đồ thấy cái áo đồng phục còn chữ ký bằng bút bi, hay vô tình mở lại tấm ảnh cũ trong điện thoại, tôi mới sực hiểu. À, hóa ra hồi đó là lần cuối rồi.

Cái tiếc kiểu này không đau quặn ngay lúc xảy ra, vì lúc đó mình đâu có biết. Tới khi biết thì chuyện đã nằm yên ở quá khứ từ đời nào, muốn sửa cũng chẳng biết sửa chỗ nào. Rồi mình tiếc toàn mấy điều vớ vẩn. Tiếc sao hôm ấy cắm mặt vào điện thoại, sao không hỏi thêm một câu. Sao lúc tạm biệt ở cổng trường lại quay lưng đi nhanh thế. Muốn quay lại thêm đúng một lần thôi, không cần nói gì lớn lao, chỉ để nghe kỹ lại giọng người ta một chút, cũng không có cách nào nữa.

Cái tên tôi không gọi lên thành tiếng hồi tối là tên em.

Tôi từng tin có thứ tình cảm cứ để yên đó là được. Tôi chủ quan, ỷ y, cứ nghĩ trời có sập đất có nứt thì giữa hai người vẫn y nguyên như vậy.

Tôi sai.

Chẳng cần chuyện gì kinh thiên động địa. Một chiều bình thường, lúc đứng đợi xe sau giờ tan làm, em không còn thương tôi nữa.

Hồi trước ra đường em hay nắm tay tôi. Chỗ nào đông người thì em choàng tay qua, nép sát vô người tôi. Em nói chuyện với tôi bằng cái giọng nhỏ nhẹ, hỏi hôm nay ăn gì, làm có mệt không. Điện thoại tôi hay réo lên mấy tin "anh iu ơi", "anh ơi". Mở ra chẳng có việc gì. Em chỉ muốn biết tôi vẫn còn ở đó.

Tối nào hai đứa cũng gọi video, kể nhau nghe một ngày đi làm gì. Trước khi ngủ còn mấy câu chúc, mấy câu thương nhau, lần nào cũng gần giống lần trước mà chẳng ai chịu bỏ.

Mấy chuyện đó tôi coi như cơm ăn nước uống, ngày nào cũng có.

Giờ tôi cứ nghĩ hoài về lần cuối mình còn được em thương như thế. Hôm đó là hôm nào, tôi cũng chẳng nhớ nổi. Tới giờ hay gọi, điện thoại nằm im trên bàn. Có đổi bằng gì, tôi cũng chẳng nhận lại được một tin "anh ơi" nữa.

Thói quen tệ nhất của tôi chắc là hai chữ "để sau". Mệt quá thì để sau. Bận quá thì để sau. Có câu muốn hỏi, có quán cũ muốn rủ ai đó ghé lại, cứ nghĩ người ta còn ở đó, thời gian còn dài, việc gì phải vội. Đợi cuối tuần, đợi xong đợt việc này. Đợi tới lúc lòng mình ổn hơn chút rồi tính. Có tin nhắn tôi soạn xong để nằm trong ô chat cả tháng, đọc lại thấy sến, xóa đi, rồi thôi luôn.

Mà tôi cũng chẳng biết sao mình lại tự tin đến thế, cứ mặc định cái "sau này" sẽ ngoan ngoãn giữ nguyên mọi thứ cho mình chờ. Cứ làm như đời là cái tủ lạnh, cất vô đó rồi hôm nào lấy ra vẫn còn tươi.

Người ta già đi lúc nào mình không để ý. Con đường quen sửa lại, hàng cây hai bên đường chặt mất, đi ngang mà phải nhìn số nhà mới chắc mình không lạc. Cái quán từng ngồi bao nhiêu buổi chiều bỗng dưng đóng cửa trả mặt bằng, biển hiệu cũ cũng gỡ mất, giờ dán tờ giấy cho thuê với số điện thoại viết tay. Đứa bạn hồi trước chuyện gì cũng kể nhau nghe, giờ mỗi năm gặp đúng một lần, ngồi đối diện mà mất cả nửa buổi mới bớt ngại, câu chuyện lúc nào cũng phải bắt đầu bằng "dạo này sao rồi". Ngay cả giọng ba mẹ ở đầu dây bên kia, lâu lâu nghe kỹ mới giật mình thấy chậm hơn trước nhiều rồi.

Nhắc tới mấy chuyện kiểu "lần cuối cõng con trên lưng" hay "lần cuối nói tạm biệt ở cửa", nghe thì hơi nặng lòng, mà ngẫm lại thì đúng thật. Hồi bé tôi cũng từng có một ngày như thế, ngày cuối cùng còn đủ nhẹ để người lớn bế lên tay, ngày cuối cùng chạy về nhà gọi mẹ chỉ vì trầy đầu gối. Sau hôm đó chắc tôi vẫn té, vẫn trầy, nhưng tự đứng dậy phủi quần rồi đi tiếp, chẳng thấy cần gọi ai. Chẳng ai nhớ nổi ngày đó rơi vào hôm nào, trời nắng hay mưa.

Nhiều khi ngồi nhớ lại, tôi thấy xót cả mấy buổi hồi đó mình từng cho là chán ngắt. Một buổi chiều chẳng có gì để nói, quạt trần quay đều đều, cánh quạt dính lớp bụi mỏng chẳng ai chịu leo lên lau. Dưới bếp có mùi cơm sôi, nắp nồi kêu lạch cạch. Rồi mấy câu cằn nhằn nghe hoài thuộc lòng, đi đâu nhớ khóa cửa, ăn xong để chén vô bồn. Hồi ở ngay trong đó thì thấy bình thường, có bữa còn ngán, chỉ mong mau tới giờ được ra khỏi nhà.

Biết vậy rồi, tôi cũng không dám nói mấy câu kiểu "hãy trân trọng từng giây phút" nghe lớn lao quá. Thật ra khó lắm. Ngày nào cũng đi làm mệt nhoài, đầu óc còn bao nhiêu thứ cơm áo phải lo, có hôm về tới nhà chẳng còn sức mở miệng nói chuyện với ai. Làm sao con người ta sống mà ngày nào cũng căng lên như sắp chia ly được. Sống vậy chắc chưa kịp tiếc ai đã kiệt sức trước.

Chỉ là thỉnh thoảng, tự dưng sực nhớ ra chuyện đó, tôi tập bớt vội hơn một chút.

Có người gọi điện tới thì ráng nghe thêm vài phút, đừng vừa nghe vừa lướt cái khác. Ba mẹ hỏi ăn cơm chưa thì kể luôn hôm nay ăn món gì, ngon hay dở, thay vì "rồi" một tiếng là xong. Bữa nào rảnh, thay vì nằm dài ở nhà tới khuya rồi tự hẹn "để mai", thì nhắn rủ người mình muốn gặp ra ngồi chút. Không cần nói gì sâu xa, cũng chẳng cần chụp tấm ảnh nào cho ra dáng kỷ niệm. Ngồi đó, uống xong ly nước, nghe người ta kể mấy chuyện linh tinh trong tuần. Tới lúc về, đứng lại ở đầu ngõ thêm chút, đợi người ta quẹo khuất rồi mới quay vô.

Bởi vì, mình đâu thể biết, liệu lần gặp đó, có phải, lần cuối hay không.

N.S`,
    musicTitle: "LẦN CUỐI (đi bên em xót xa người ơi)",
    musicArtist: "Ngọt",
    musicUrl: "https://youtu.be/kSjj0LlsqnI?si=pFrJsKAIODN6Nq0R",
    musicNote: ""
  }
];
