(function () {
  const STORAGE_THEME = "nhung_ngay_viet_voi_theme_v2";
  const STORAGE_READER_NAME = "nhung_ngay_viet_voi_reader_name_v1";
  const STORAGE_REACTED = "nhung_ngay_viet_voi_reacted_v1";
  const SESSION_VIEWED = "nhung_ngay_viet_voi_viewed_v1";

  const HERO_IMAGE_URL =
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=85";

  const REACTIONS = [
    { key: "thuong", icon: "♥", label: "Thương" },
    { key: "dong-cam", icon: "✿", label: "Đồng cảm" },
    { key: "cham", icon: "✧", label: "Chạm" }
  ];

  const appEl = document.getElementById("app");
  const titleText = document.getElementById("site-title-text");
  const taglineText = document.getElementById("site-tagline-text");
  const footerTitle = document.getElementById("footer-title");
  const footerOwner = document.getElementById("footer-owner");
  const themeToggle = document.getElementById("theme-toggle");

  let activeTopic = "Tất cả";
  let searchQuery = "";
  let selectedArchiveYear = "Tất cả";
  let toastTimer = null;

  // Tạo toast và modal nhập tên hiển thị một lần dùng chung
  const toastEl = document.createElement("div");
  toastEl.className = "toast";
  toastEl.setAttribute("role", "status");
  toastEl.setAttribute("aria-live", "polite");
  toastEl.hidden = true;
  document.body.appendChild(toastEl);

  const modalBackdrop = document.createElement("div");
  modalBackdrop.className = "modal-backdrop";
  modalBackdrop.hidden = true;
  modalBackdrop.innerHTML =
    '<div class="name-modal" role="dialog" aria-modal="true" aria-labelledby="name-modal-title">' +
    '<h3 id="name-modal-title">Bạn muốn hiển thị với tên gì?</h3>' +
    "<p>Không cần tạo tài khoản. Tên này sẽ hiện cạnh bình luận của bạn.</p>" +
    '<form class="name-modal-form" id="name-modal-form">' +
    '<input type="text" id="reader-name-input" class="field-input" maxlength="40" placeholder="Ví dụ: An, Minh, Một người qua đường..." required>' +
    '<div class="name-modal-actions">' +
    '<button type="button" class="btn-secondary" id="name-modal-cancel">Để sau</button>' +
    '<button type="submit" class="btn-primary" id="name-modal-submit">Đăng bình luận</button>' +
    "</div>" +
    "</form>" +
    "</div>";
  document.body.appendChild(modalBackdrop);

  const nameModalForm = document.getElementById("name-modal-form");
  const readerNameInput = document.getElementById("reader-name-input");
  const nameModalCancel = document.getElementById("name-modal-cancel");
  const nameModalSubmit = document.getElementById("name-modal-submit");
  let pendingCommentHandler = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function getSavedReaderName() {
    try {
      return localStorage.getItem(STORAGE_READER_NAME) || "";
    } catch (_) {
      return "";
    }
  }

  function setSavedReaderName(name) {
    try {
      localStorage.setItem(STORAGE_READER_NAME, name);
    } catch (_) {}
  }

  function getReactedMap() {
    try {
      const raw = localStorage.getItem(STORAGE_REACTED);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function hasReacted(postId, key) {
    const map = getReactedMap();
    return Boolean(map[postId] && map[postId][key]);
  }

  function setReacted(postId, key, active) {
    const map = getReactedMap();
    if (!map[postId]) map[postId] = {};
    if (active) {
      map[postId][key] = true;
    } else {
      delete map[postId][key];
    }
    try {
      localStorage.setItem(STORAGE_REACTED, JSON.stringify(map));
    } catch (_) {}
  }

  function getSupabaseConfig() {
    const cfg = window.BLOG_CONFIG || {};
    const url = String(cfg.supabaseUrl || "").trim().replace(/\/+$/, "");
    const key = String(cfg.supabaseAnonKey || "").trim();
    if (!url || !key) return null;
    return { url, key };
  }

  async function supaFetch(path, options) {
    const cfg = getSupabaseConfig();
    if (!cfg) throw new Error("NOT_CONFIGURED");
    const opts = options || {};
    const headers = Object.assign(
      {
        apikey: cfg.key,
        Authorization: "Bearer " + cfg.key,
        "Content-Type": "application/json"
      },
      opts.headers || {}
    );
    const res = await fetch(cfg.url + path, Object.assign({}, opts, { headers }));
    if (!res.ok) {
      throw new Error("HTTP_" + res.status);
    }
    if (res.status === 204) return null;
    return res.json();
  }

  function openNameModal(onSubmit) {
    pendingCommentHandler = onSubmit;
    readerNameInput.value = getSavedReaderName();
    nameModalSubmit.disabled = false;
    nameModalSubmit.textContent = "Đăng bình luận";
    modalBackdrop.hidden = false;
    setTimeout(() => readerNameInput.focus(), 20);
  }

  function closeNameModal() {
    modalBackdrop.hidden = true;
    pendingCommentHandler = null;
  }

  nameModalCancel.addEventListener("click", closeNameModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeNameModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalBackdrop.hidden) closeNameModal();
  });

  nameModalForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = readerNameInput.value.trim();
    if (!name) {
      readerNameInput.focus();
      return;
    }
    if (!pendingCommentHandler) return;
    setSavedReaderName(name);
    nameModalSubmit.disabled = true;
    nameModalSubmit.textContent = "Đang gửi...";
    const handler = pendingCommentHandler;
    try {
      await handler(name);
      closeNameModal();
    } catch (_) {
      nameModalSubmit.disabled = false;
      nameModalSubmit.textContent = "Đăng bình luận";
      showToast("Chưa gửi được bình luận. Bạn thử lại nhé.");
    }
  });

  function loadPosts() {
    return (window.DEFAULT_POSTS || [])
      .filter((p) => p && p.status !== "draft")
      .map((p) => Object.assign({}, p));
  }

  function loadSettings() {
    return Object.assign({}, window.DEFAULT_SETTINGS);
  }

  function applyTheme(theme) {
    const isNight = theme === "night";
    if (isNight) {
      document.documentElement.setAttribute("data-theme", "night");
      themeToggle.textContent = "Đọc ban ngày";
    } else {
      document.documentElement.removeAttribute("data-theme");
      themeToggle.textContent = "Đọc ban đêm";
    }
    try {
      localStorage.setItem(STORAGE_THEME, isNight ? "night" : "paper");
    } catch (_) {}
  }

  function applyBrand(settings) {
    titleText.textContent = settings.siteTitle;
    taglineText.textContent = settings.tagline || "";
    footerTitle.textContent = settings.siteTitle;
    footerOwner.textContent = settings.owner;
    document.title = settings.siteTitle;
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatShortDate(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return parts[2] + "." + parts[1] + "." + parts[0].slice(2);
  }

  function formatFullDate(isoDate) {
    if (!isoDate) return "";
    const parts = isoDate.split("-");
    if (parts.length !== 3) return isoDate;
    return parts[2] + " tháng " + Number(parts[1]) + ", " + parts[0];
  }

  function formatCommentTime(isoString) {
    if (!isoString) return "";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "";
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hour = String(d.getHours()).padStart(2, "0");
    const minute = String(d.getMinutes()).padStart(2, "0");
    return day + "/" + month + "/" + year + " lúc " + hour + ":" + minute;
  }

  function countWords(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return 0;
    return trimmed.split(/\s+/).length;
  }

  function estimateReadingTime(text) {
    const words = countWords(text);
    const minutes = Math.max(1, Math.round(words / 220));
    return minutes + " phút đọc";
  }

  function getExcerpt(content) {
    const clean =
      String(content || "")
        .split(/\n+/)
        .map((line) => line.replace(/^>\s*/, "").trim())
        .find((line) => line.length > 0) || "";
    const plain = clean
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1");
    if (plain.length <= 122) return plain;
    return plain.slice(0, 122).replace(/\s+\S*$/, "") + "...";
  }

  function formatInline(raw) {
    let safe = escapeHtml(raw);
    safe = safe.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    safe = safe.replace(/\*(.+?)\*/g, "<em>$1</em>");
    return safe;
  }

  function renderRichText(content) {
    const blocks = String(content || "")
      .trim()
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    return blocks
      .map((block) => {
        if (block.startsWith(">")) {
          const quoteText = block
            .split("\n")
            .map((line) => formatInline(line.replace(/^>\s?/, "")))
            .join("<br>");
          return "<blockquote>" + quoteText + "</blockquote>";
        }
        const paragraphText = block
          .split("\n")
          .map((line) => formatInline(line))
          .join("<br>");
        return "<p>" + paragraphText + "</p>";
      })
      .join("\n");
  }

  function sortPosts(posts) {
    return posts.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return a.title.localeCompare(b.title, "vi");
    });
  }

  function getAllTopics(posts) {
    const set = new Set(window.DEFAULT_TOPICS || []);
    posts.forEach((p) => {
      if (p.topic && p.topic.trim()) set.add(p.topic.trim());
    });
    return ["Tất cả"].concat(Array.from(set));
  }

  function hasMusic(post) {
    return Boolean(
      (post.musicUrl && post.musicUrl.trim()) ||
        (post.musicTitle && post.musicTitle.trim()) ||
        (post.musicArtist && post.musicArtist.trim()) ||
        (post.musicNote && post.musicNote.trim())
    );
  }

  function getMusicEmbed(raw) {
    if (!raw) return null;
    try {
      const u = new URL(raw);
      const host = u.hostname
        .toLowerCase()
        .replace(/^www\./, "")
        .replace(/^m\./, "");
      if (host === "youtu.be") {
        const id = u.pathname.split("/").filter(Boolean)[0];
        return id
          ? {
              type: "youtube",
              url: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id)
            }
          : null;
      }
      if (host === "youtube.com" || host === "music.youtube.com") {
        let id = u.searchParams.get("v");
        if (!id) {
          const parts = u.pathname.split("/").filter(Boolean);
          if (["embed", "shorts", "live"].includes(parts[0])) id = parts[1];
        }
        return id
          ? {
              type: "youtube",
              url: "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id)
            }
          : null;
      }
      if (host === "open.spotify.com") {
        const parts = u.pathname.split("/").filter(Boolean);
        if (["track", "album", "playlist", "episode", "show"].includes(parts[0]) && parts[1]) {
          return {
            type: "spotify",
            url:
              "https://open.spotify.com/embed/" +
              parts[0] +
              "/" +
              encodeURIComponent(parts[1])
          };
        }
      }
    } catch (_) {}
    return null;
  }

  function musicMarkup(post) {
    if (!hasMusic(post)) return "";
    const em = getMusicEmbed(post.musicUrl);
    const title = escapeHtml(post.musicTitle || "Một giai điệu được chọn");
    const artist = escapeHtml(post.musicArtist || "");
    const note = post.musicNote
      ? '<p class="music-note">' + escapeHtml(post.musicNote) + "</p>"
      : "";
    const link = post.musicUrl
      ? '<div class="music-links"><a href="' +
        escapeHtml(post.musicUrl) +
        '" target="_blank" rel="noopener noreferrer">Mở bài hát trên nền tảng gốc</a></div>'
      : "";
    const player = em
      ? '<iframe class="music-embed ' +
        em.type +
        '" src="' +
        em.url +
        '" title="Trình phát ' +
        title +
        '" loading="lazy" allow="clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>'
      : "";
    const unsupported =
      post.musicUrl && !em
        ? '<p class="music-hint">Liên kết này chưa hỗ trợ trình phát nhúng; bạn vẫn có thể mở trực tiếp bên dưới.</p>'
        : "";

    return (
      '<section class="music-card" aria-label="Giai điệu đi cùng bài viết">' +
      '<p class="music-label">Giai điệu đi cùng trang viết</p>' +
      '<div class="music-info">' +
      '<div class="music-art" aria-hidden="true">♫</div>' +
      "<div>" +
      '<div class="music-title">' +
      title +
      "</div>" +
      (artist ? '<div class="music-artist">' + artist + "</div>" : "") +
      "</div>" +
      "</div>" +
      note +
      player +
      unsupported +
      link +
      '<p class="music-hint">Nhạc không tự động phát. Bạn bấm nghe khi thấy hợp tâm trạng.</p>' +
      "</section>"
    );
  }

  function updateActiveNav(name) {
    document.querySelectorAll("[data-nav]").forEach((link) => {
      link.classList.toggle("active", link.dataset.nav === name);
    });
  }

  function buildPostRow(post) {
    const isPoem = post.topic === "Thơ";
    const musicMark = hasMusic(post)
      ? '<span class="music-dot" title="Có giai điệu kèm theo" aria-label="Có giai điệu kèm theo">♪</span>'
      : "";

    return (
      '<li class="post-row">' +
      '<div class="post-meta-col">' +
      '<span class="post-date">' +
      escapeHtml(formatShortDate(post.date)) +
      "</span>" +
      '<span class="post-topic-tag' +
      (isPoem ? " is-poem" : "") +
      '">' +
      escapeHtml(post.topic || "Ghi chép") +
      "</span>" +
      "</div>" +
      '<div class="post-body-col">' +
      '<div class="post-title-line">' +
      '<a class="post-link" href="#/bai/' +
      encodeURIComponent(post.id) +
      '">' +
      escapeHtml(post.title) +
      "</a>" +
      musicMark +
      "</div>" +
      '<p class="post-excerpt' +
      (isPoem ? " is-poem" : "") +
      '">' +
      escapeHtml(getExcerpt(post.content)) +
      "</p>" +
      "</div>" +
      "</li>"
    );
  }

  function renderHome(options) {
    const showHero = !(options && options.hideHero);
    const posts = sortPosts(loadPosts());
    const settings = loadSettings();
    const topics = getAllTopics(posts);

    if (showHero && activeTopic === "Tất cả") {
      updateActiveNav("home");
    } else if (activeTopic !== "Tất cả") {
      updateActiveNav("topic-" + activeTopic);
    } else {
      updateActiveNav("home");
    }

    const filtered = posts.filter((post) => {
      const matchTopic = activeTopic === "Tất cả" || post.topic === activeTopic;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        post.title.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q) ||
        (post.musicTitle && post.musicTitle.toLowerCase().includes(q)) ||
        (post.musicArtist && post.musicArtist.toLowerCase().includes(q));
      return matchTopic && matchSearch;
    });

    const yearCounts = new Map();
    posts.forEach((p) => {
      const y = (p.date || "").slice(0, 4) || "Khác";
      yearCounts.set(y, (yearCounts.get(y) || 0) + 1);
    });

    const yearLinks = yearCounts.size
      ? Array.from(yearCounts.entries())
          .map(
            ([year, count]) =>
              '<li><a href="#/luu-tru" data-year="' +
              escapeHtml(year) +
              '"><span>Năm ' +
              escapeHtml(year) +
              '</span><span class="archive-mini-count">' +
              count +
              " bài</span></a></li>"
          )
          .join("")
      : '<li class="section-count">Chưa có bài viết nào.</li>';

    const filterButtons = topics
      .map((topic) => {
        const isActive = topic === activeTopic ? " active" : "";
        return (
          '<button type="button" class="filter-btn' +
          isActive +
          '" data-topic="' +
          escapeHtml(topic) +
          '">' +
          escapeHtml(topic) +
          "</button>"
        );
      })
      .join("");

    const emptyMessage =
      posts.length === 0
        ? "Chưa có trang viết nào được đăng. Khi có điều muốn giữ lại, nó sẽ nằm ở đây."
        : "Chưa có trang viết nào khớp với bộ lọc này. Bạn thử chọn thể loại hoặc từ khóa khác nhé.";

    const listHtml = filtered.length
      ? '<ul class="post-list">' + filtered.map(buildPostRow).join("") + "</ul>"
      : '<div class="empty-state"><span class="empty-mark" aria-hidden="true">❧</span><span>' +
        emptyMessage +
        "</span></div>";

    const heroHtml = showHero
      ? '<section class="hero">' +
        '<div class="hero-copy">' +
        '<span class="hero-note-tag">Nhật ký của những điều bình thường</span>' +
        '<h1 class="hero-title">' +
        escapeHtml(settings.heroHeading) +
        "</h1>" +
        '<p class="hero-desc">' +
        escapeHtml(settings.heroIntro) +
        "</p>" +
        '<div class="hero-links">' +
        '<a class="under-link" href="#recent-list" id="scroll-recent">Đọc những trang viết</a>' +
        "</div>" +
        "</div>" +
        '<div class="hero-media">' +
        '<figure class="photo-print" style="margin:0">' +
        '<div class="photo-frame">' +
        '<img src="' +
        HERO_IMAGE_URL +
        '" alt="' +
        escapeHtml(settings.heroCaption || "Cuốn sổ mở trên bàn gỗ") +
        '" loading="eager">' +
        "</div>" +
        '<figcaption class="photo-caption">' +
        escapeHtml(settings.heroCaption || "Cuốn sổ mở trên bàn gỗ") +
        "</figcaption>" +
        "</figure>" +
        "</div>" +
        "</section>"
      : "";

    const headingText =
      activeTopic === "Tất cả" ? "Mới được viết" : activeTopic;

    const aboutLines = String(settings.about || "")
      .trim()
      .split(/\n{2,}/)
      .slice(0, 3)
      .map((p) => "<p>" + escapeHtml(p.trim()).replace(/\n/g, "<br>") + "</p>")
      .join("");

    appEl.innerHTML =
      heroHtml +
      '<div class="content-grid" id="recent-list">' +
      '<section aria-label="Danh sách bài viết">' +
      '<div class="section-head">' +
      '<h2 class="section-title">' +
      escapeHtml(headingText) +
      "</h2>" +
      '<span class="section-count">' +
      filtered.length +
      " trang viết</span>" +
      "</div>" +
      '<div class="list-controls">' +
      '<div class="filter-bar" role="tablist" aria-label="Lọc theo thể loại">' +
      filterButtons +
      "</div>" +
      '<input type="search" class="search-input" id="search-input" placeholder="Tìm tiêu đề, câu chữ..." value="' +
      escapeHtml(searchQuery) +
      '" aria-label="Tìm kiếm bài viết">' +
      "</div>" +
      listHtml +
      "</section>" +
      '<aside class="sidebar">' +
      '<div class="memo-card">' +
      "<h2>Đôi dòng về nơi này</h2>" +
      aboutLines +
      '<div class="signature">' +
      escapeHtml(settings.signature || "N.S (Nostalgic Soul)") +
      "</div>" +
      "</div>" +
      '<div class="archive-mini">' +
      "<h3>Theo năm</h3>" +
      '<ul class="archive-mini-list">' +
      yearLinks +
      "</ul>" +
      "</div>" +
      "</aside>" +
      "</div>";

    const scrollBtn = document.getElementById("scroll-recent");
    if (scrollBtn) {
      scrollBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const target = document.getElementById("recent-list");
        if (target) target.scrollIntoView({ behavior: "smooth" });
      });
    }

    appEl.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTopic = btn.dataset.topic;
        renderHome({ hideHero: activeTopic !== "Tất cả" });
      });
    });

    appEl.querySelectorAll("[data-year]").forEach((a) => {
      a.addEventListener("click", () => {
        selectedArchiveYear = a.dataset.year;
      });
    });

    const searchEl = document.getElementById("search-input");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        searchQuery = e.target.value;
        const pos = searchEl.selectionStart;
        renderHome({ hideHero: !showHero });
        const nextSearch = document.getElementById("search-input");
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(pos, pos);
        }
      });
    }
  }

  function renderArchive() {
    const posts = sortPosts(loadPosts());
    updateActiveNav("archive");

    const years = Array.from(
      new Set(posts.map((p) => (p.date || "").slice(0, 4) || "Khác"))
    ).sort((a, b) => (a < b ? 1 : -1));

    if (selectedArchiveYear !== "Tất cả" && !years.includes(selectedArchiveYear)) {
      selectedArchiveYear = "Tất cả";
    }

    const yearButtons = ["Tất cả"]
      .concat(years)
      .map((y) => {
        const isActive = y === selectedArchiveYear ? " active" : "";
        return (
          '<button type="button" class="filter-btn' +
          isActive +
          '" data-archive-year="' +
          escapeHtml(y) +
          '">' +
          (y === "Tất cả" ? "Tất cả các năm" : "Năm " + escapeHtml(y)) +
          "</button>"
        );
      })
      .join("");

    const visibleYears =
      selectedArchiveYear === "Tất cả" ? years : [selectedArchiveYear];

    let groupsHtml = "";
    visibleYears.forEach((y) => {
      const items = posts.filter((p) => ((p.date || "").slice(0, 4) || "Khác") === y);
      if (!items.length) return;
      groupsHtml +=
        '<section class="year-group">' +
        '<h2 class="year-heading">Năm ' +
        escapeHtml(y) +
        "</h2>" +
        '<ul class="post-list">' +
        items.map(buildPostRow).join("") +
        "</ul>" +
        "</section>";
    });

    if (!groupsHtml) {
      groupsHtml =
        '<div class="empty-state"><span class="empty-mark" aria-hidden="true">❧</span><span>Chưa có bài viết nào trong lưu trữ.</span></div>';
    }

    appEl.innerHTML =
      '<div class="archive-page">' +
      '<div class="section-head">' +
      '<h1 class="section-title">Lưu trữ theo thời gian</h1>' +
      '<span class="section-count">' +
      posts.length +
      " trang viết</span>" +
      "</div>" +
      '<div class="archive-years">' +
      yearButtons +
      "</div>" +
      groupsHtml +
      "</div>";

    appEl.querySelectorAll("[data-archive-year]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedArchiveYear = btn.dataset.archiveYear;
        renderArchive();
      });
    });
  }

  function renderCommentsListHtml(comments) {
    if (!comments.length) {
      return '<p class="comment-empty">Chưa có bình luận nào. Bạn có thể là người mở lời đầu tiên.</p>';
    }
    return (
      '<ul class="comments-list">' +
      comments
        .map(
          (c) =>
            '<li class="comment-item">' +
            '<div class="comment-meta">' +
            '<span class="comment-author">' +
            escapeHtml(c.author_name) +
            "</span>" +
            '<span class="comment-date">' +
            escapeHtml(formatCommentTime(c.created_at)) +
            "</span>" +
            "</div>" +
            '<p class="comment-body">' +
            escapeHtml(c.body) +
            "</p>" +
            "</li>"
        )
        .join("") +
      "</ul>"
    );
  }

  async function initInteractions(postId) {
    const cfg = getSupabaseConfig();
    const reactionsBar = document.getElementById("reactions-bar");
    const commentsBox = document.getElementById("comments-list-wrap");
    const commentsCount = document.getElementById("comments-count");
    const commentForm = document.getElementById("comment-form");
    const commentBodyInput = document.getElementById("comment-body-input");
    const commentSubmitBtn = document.getElementById("comment-submit-btn");
    const statusNote = document.getElementById("comment-config-note");

    if (!reactionsBar || !commentsBox || !commentForm) return;

    if (!cfg) {
      statusNote.hidden = false;
      commentBodyInput.disabled = true;
      commentSubmitBtn.disabled = true;
      reactionsBar.querySelectorAll(".reaction-btn").forEach((btn) => {
        btn.disabled = true;
      });
      commentsCount.textContent = "Chưa kết nối";
      commentsBox.innerHTML =
        '<p class="comment-empty">Phần bình luận và tương tác sẽ hoạt động ngay khi kết nối Supabase trong <code>config.js</code>.</p>';
      return;
    }

    // Tải lượt cảm xúc và bình luận song song
    let reactionCounts = {};
    let comments = [];

    try {
      const [rRows, cRows] = await Promise.all([
        supaFetch(
          "/rest/v1/post_reactions?post_id=eq." +
            encodeURIComponent(postId) +
            "&select=reaction,count"
        ),
        supaFetch(
          "/rest/v1/post_comments?post_id=eq." +
            encodeURIComponent(postId) +
            "&select=id,author_name,body,created_at&order=created_at.asc"
        )
      ]);
      if (Array.isArray(rRows)) {
        rRows.forEach((row) => {
          reactionCounts[row.reaction] = Number(row.count) || 0;
        });
      }
      if (Array.isArray(cRows)) {
        comments = cRows;
      }
    } catch (_) {
      commentsCount.textContent = "Lỗi tải";
      commentsBox.innerHTML =
        '<p class="comment-empty">Chưa tải được bình luận lúc này. Bạn tải lại trang thử nhé.</p>';
      return;
    }

    // Cập nhật số lượng cảm xúc
    reactionsBar.querySelectorAll(".reaction-btn").forEach((btn) => {
      const key = btn.dataset.reaction;
      const countEl = btn.querySelector(".reaction-count");
      countEl.textContent = String(reactionCounts[key] || 0);
      btn.classList.toggle("active", hasReacted(postId, key));

      btn.addEventListener("click", async () => {
        const wasActive = hasReacted(postId, key);
        const delta = wasActive ? -1 : 1;
        btn.disabled = true;
        try {
          const updatedCount = await supaFetch("/rest/v1/rpc/toggle_reaction", {
            method: "POST",
            body: JSON.stringify({
              p_post_id: postId,
              p_reaction: key,
              p_delta: delta
            })
          });
          setReacted(postId, key, !wasActive);
          btn.classList.toggle("active", !wasActive);
          countEl.textContent = String(
            typeof updatedCount === "number"
              ? updatedCount
              : Math.max(0, (reactionCounts[key] || 0) + delta)
          );
          reactionCounts[key] = Number(countEl.textContent) || 0;
        } catch (_) {
          showToast("Chưa ghi nhận được cảm xúc. Bạn thử lại nhé.");
        } finally {
          btn.disabled = false;
        }
      });
    });

    function refreshComments() {
      commentsCount.textContent = comments.length + " bình luận";
      commentsBox.innerHTML = renderCommentsListHtml(comments);
    }

    refreshComments();

    commentForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const body = commentBodyInput.value.trim();
      if (!body) {
        commentBodyInput.focus();
        showToast("Bạn viết vài chữ trước khi gửi nhé.");
        return;
      }

      openNameModal(async (displayName) => {
        const rows = await supaFetch("/rest/v1/post_comments", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({
            post_id: postId,
            author_name: displayName,
            body
          })
        });
        const created = Array.isArray(rows) && rows[0] ? rows[0] : {
          author_name: displayName,
          body,
          created_at: new Date().toISOString()
        };
        comments.push(created);
        commentBodyInput.value = "";
        refreshComments();
        showToast("Đã đăng bình luận của bạn.");
      });
    });
  }

  function renderPost(postId) {
    const posts = sortPosts(loadPosts());
    const idx = posts.findIndex((p) => p.id === postId);
    updateActiveNav("home");

    if (idx === -1) {
      appEl.innerHTML =
        '<div class="empty-state"><span class="empty-mark" aria-hidden="true">❧</span><span>Không tìm thấy bài viết này. <a href="#/">Quay lại danh sách bài viết</a>.</span></div>';
      return;
    }

    const post = posts[idx];
    const newerPost = idx > 0 ? posts[idx - 1] : null;
    const olderPost = idx < posts.length - 1 ? posts[idx + 1] : null;
    const isPoem = post.topic === "Thơ";
    const imageUrl = post.imageUrl ? post.imageUrl.trim() : "";
    const imageCaption = post.imageCaption ? post.imageCaption.trim() : "";
    const illustrationHtml = imageUrl
      ? '<figure class="article-illustration">' +
        '<img src="' +
        escapeHtml(imageUrl) +
        '" alt="' +
        escapeHtml(imageCaption || post.title) +
        '" loading="lazy">' +
        (imageCaption
          ? "<figcaption>" + escapeHtml(imageCaption) + "</figcaption>"
          : "") +
        "</figure>"
      : "";

    const reactionButtonsHtml = REACTIONS.map(
      (r) =>
        '<button type="button" class="reaction-btn" data-reaction="' +
        r.key +
        '">' +
        '<span class="reaction-icon" aria-hidden="true">' +
        r.icon +
        "</span>" +
        "<span>" +
        escapeHtml(r.label) +
        "</span>" +
        '<span class="reaction-count">0</span>' +
        "</button>"
    ).join("");

    let neighborsHtml = "";
    if (newerPost || olderPost) {
      neighborsHtml =
        '<nav class="article-neighbors" aria-label="Bài viết liên kề">';
      if (olderPost) {
        neighborsHtml +=
          '<a class="neighbor-link prev" href="#/bai/' +
          encodeURIComponent(olderPost.id) +
          '">' +
          '<span class="neighbor-label">Bài cũ hơn</span>' +
          '<span class="neighbor-title">' +
          escapeHtml(olderPost.title) +
          "</span></a>";
      }
      if (newerPost) {
        neighborsHtml +=
          '<a class="neighbor-link next" href="#/bai/' +
          encodeURIComponent(newerPost.id) +
          '">' +
          '<span class="neighbor-label">Bài mới hơn</span>' +
          '<span class="neighbor-title">' +
          escapeHtml(newerPost.title) +
          "</span></a>";
      }
      neighborsHtml += "</nav>";
    }

    appEl.innerHTML =
      '<div class="article-wrap">' +
      '<a href="#/" class="article-back">Trở về trang viết</a>' +
      '<article class="article-sheet">' +
      '<header class="article-header">' +
      '<div class="article-meta">' +
      '<span class="post-topic-tag' +
      (isPoem ? " is-poem" : "") +
      '">' +
      escapeHtml(post.topic || "Ghi chép") +
      "</span>" +
      "<span>" +
      escapeHtml(formatFullDate(post.date)) +
      "</span>" +
      "<span>" +
      escapeHtml(estimateReadingTime(post.content)) +
      "</span>" +
      "</div>" +
      '<h1 class="article-title">' +
      escapeHtml(post.title) +
      "</h1>" +
      "</header>" +
      illustrationHtml +
      '<div class="article-content' +
      (isPoem ? " is-poem" : "") +
      '">' +
      renderRichText(post.content) +
      "</div>" +
      musicMarkup(post) +
      '<div class="reactions-bar" id="reactions-bar" aria-label="Cảm xúc về bài viết">' +
      '<span class="reactions-label">Đọc xong thấy:</span>' +
      reactionButtonsHtml +
      "</div>" +
      '<div class="article-actions">' +
      '<a href="#/" class="text-btn">Về danh sách bài viết</a>' +
      '<span class="section-count">' +
      escapeHtml(loadSettings().signature || "N.S (Nostalgic Soul)") +
      "</span>" +
      "</div>" +
      "</article>" +
      '<section class="comments-section" aria-label="Bình luận">' +
      '<div class="comments-head">' +
      '<h2 class="comments-title">Để lại vài dòng</h2>' +
      '<span class="section-count" id="comments-count">Đang tải...</span>' +
      "</div>" +
      '<p class="comment-status" id="comment-config-note" hidden>Đang chờ kết nối Supabase (điền <code>supabaseUrl</code> và <code>supabaseAnonKey</code> trong <code>config.js</code>).</p>' +
      '<div id="comments-list-wrap"><p class="comment-empty">Đang tải bình luận...</p></div>' +
      '<form class="comment-form" id="comment-form">' +
      '<textarea id="comment-body-input" class="comment-textarea" maxlength="1000" placeholder="Bạn nghĩ gì sau khi đọc trang này?"></textarea>' +
      '<div class="comment-form-foot">' +
      '<p class="comment-notice">Khi bấm gửi, bạn sẽ nhập tên muốn hiển thị.</p>' +
      '<button type="submit" class="btn-primary" id="comment-submit-btn">Gửi bình luận</button>' +
      "</div>" +
      "</form>" +
      "</section>" +
      neighborsHtml +
      "</div>";

    initInteractions(post.id);
    recordPostView(post.id);
  }

  async function recordPostView(postId) {
    const cfg = getSupabaseConfig();
    if (!cfg || !postId) return;
    let viewed = {};
    try {
      const raw = sessionStorage.getItem(SESSION_VIEWED);
      viewed = raw ? JSON.parse(raw) : {};
    } catch (_) {}
    if (viewed[postId]) return;
    try {
      await supaFetch("/rest/v1/rpc/increment_view", {
        method: "POST",
        body: JSON.stringify({ p_post_id: postId })
      });
      viewed[postId] = true;
      try {
        sessionStorage.setItem(SESSION_VIEWED, JSON.stringify(viewed));
      } catch (_) {}
    } catch (_) {}
  }

  async function renderStats() {
    updateActiveNav("");
    const posts = sortPosts(loadPosts());
    const cfg = getSupabaseConfig();

    appEl.innerHTML =
      '<div class="stats-wrap">' +
      '<div class="section-head">' +
      '<h1 class="section-title">Thống kê blog</h1>' +
      '<span class="section-count">Đường dẫn riêng</span>' +
      "</div>" +
      '<p class="stats-note">Trang này không gắn trên thanh điều hướng công khai. Bạn lưu dấu trang để tiện xem lại.</p>' +
      '<div id="stats-content"><div class="comment-status">Đang tải số liệu từ Supabase...</div></div>' +
      "</div>";

    const box = document.getElementById("stats-content");
    if (!cfg) {
      box.innerHTML =
        '<div class="comment-status">Chưa kết nối Supabase trong <code>config.js</code>.</div>';
      return;
    }

    let viewMap = {};
    let reactionByPost = {};
    let commentByPost = {};
    let recentComments = [];
    let viewsUnavailable = false;

    try {
      const [vRes, rRes, cRes] = await Promise.all([
        supaFetch("/rest/v1/post_views?select=post_id,views").catch(() => {
          viewsUnavailable = true;
          return [];
        }),
        supaFetch("/rest/v1/post_reactions?select=post_id,reaction,count"),
        supaFetch(
          "/rest/v1/post_comments?select=id,post_id,author_name,body,created_at&order=created_at.desc"
        )
      ]);

      if (Array.isArray(vRes)) {
        vRes.forEach((row) => {
          viewMap[row.post_id] = Number(row.views) || 0;
        });
      }
      if (Array.isArray(rRes)) {
        rRes.forEach((row) => {
          reactionByPost[row.post_id] =
            (reactionByPost[row.post_id] || 0) + (Number(row.count) || 0);
        });
      }
      if (Array.isArray(cRes)) {
        recentComments = cRes.slice(0, 10);
        cRes.forEach((row) => {
          commentByPost[row.post_id] = (commentByPost[row.post_id] || 0) + 1;
        });
      }
    } catch (_) {
      box.innerHTML =
        '<div class="comment-status">Chưa tải được dữ liệu lúc này. Bạn thử tải lại trang nhé.</div>';
      return;
    }

    const postMap = {};
    posts.forEach((p) => {
      postMap[p.id] = p;
    });

    const rows = posts
      .map((p) => ({
        id: p.id,
        title: p.title,
        topic: p.topic || "Ghi chép",
        date: p.date || "",
        views: viewMap[p.id] || 0,
        reactions: reactionByPost[p.id] || 0,
        comments: commentByPost[p.id] || 0
      }))
      .sort((a, b) => b.views - a.views || b.reactions - a.reactions);

    const totalViews = rows.reduce((sum, r) => sum + r.views, 0);
    const totalReactions = rows.reduce((sum, r) => sum + r.reactions, 0);
    const totalComments = rows.reduce((sum, r) => sum + r.comments, 0);
    const maxViews = rows.reduce((m, r) => Math.max(m, r.views), 1);
    const topPost = rows.length ? rows[0] : null;

    const viewsNotice = viewsUnavailable
      ? '<div class="comment-status">Chưa có bảng <code>post_views</code> trên Supabase. Bạn chạy file <code>supabase-views-setup.sql</code> trong SQL Editor để bắt đầu đếm lượt xem.</div>'
      : "";

    const topHtml = topPost
      ? '<div class="stats-top-post">Bài được xem nhiều nhất: <strong>' +
        escapeHtml(topPost.title) +
        "</strong> (" +
        topPost.views +
        " lượt xem, " +
        topPost.reactions +
        " cảm xúc, " +
        topPost.comments +
        " bình luận)</div>"
      : "";

    const rankingHtml = rows.length
      ? '<ul class="stats-table">' +
        rows
          .map((r) => {
            const pct = r.views > 0 ? Math.max(4, Math.round((r.views / maxViews) * 100)) : 0;
            return (
              '<li class="stats-row">' +
              '<div class="stats-row-top">' +
              '<a class="stats-post-link" href="#/bai/' +
              encodeURIComponent(r.id) +
              '">' +
              escapeHtml(r.title) +
              "</a>" +
              '<div class="stats-row-nums">' +
              "<span><strong>" +
              r.views +
              "</strong> lượt xem</span>" +
              "<span>" +
              r.reactions +
              " cảm xúc</span>" +
              "<span>" +
              r.comments +
              " bình luận</span>" +
              "</div>" +
              "</div>" +
              '<div class="stats-bar-track"><div class="stats-bar-fill" style="width:' +
              pct +
              '%"></div></div>' +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : '<p class="comment-empty">Chưa có bài viết nào được đăng.</p>';

    const recentCommentsHtml = recentComments.length
      ? '<ul class="stats-table">' +
        recentComments
          .map((c) => {
            const postTitle = postMap[c.post_id] ? postMap[c.post_id].title : c.post_id;
            return (
              '<li class="stats-comment-item">' +
              '<div class="stats-comment-meta">' +
              "<strong>" +
              escapeHtml(c.author_name) +
              "</strong>" +
              '<span>ở bài <a class="text-btn" href="#/bai/' +
              encodeURIComponent(c.post_id) +
              '">' +
              escapeHtml(postTitle) +
              "</a></span>" +
              "<span>" +
              escapeHtml(formatCommentTime(c.created_at)) +
              "</span>" +
              "</div>" +
              '<p class="stats-comment-body">' +
              escapeHtml(c.body) +
              "</p>" +
              "</li>"
            );
          })
          .join("") +
        "</ul>"
      : '<p class="comment-empty">Chưa có bình luận nào.</p>';

    box.innerHTML =
      viewsNotice +
      '<div class="stats-summary">' +
      '<div class="stats-box"><div class="stats-box-label">Tổng lượt xem</div><div class="stats-box-value">' +
      totalViews +
      "</div></div>" +
      '<div class="stats-box"><div class="stats-box-label">Tổng cảm xúc</div><div class="stats-box-value">' +
      totalReactions +
      "</div></div>" +
      '<div class="stats-box"><div class="stats-box-label">Tổng bình luận</div><div class="stats-box-value">' +
      totalComments +
      "</div></div>" +
      "</div>" +
      topHtml +
      '<section class="stats-panel">' +
      "<h2>Xếp hạng bài viết theo lượt xem</h2>" +
      rankingHtml +
      "</section>" +
      '<section class="stats-panel">' +
      "<h2>Bình luận mới nhất</h2>" +
      recentCommentsHtml +
      "</section>";
  }

  function renderAbout() {
    const settings = loadSettings();
    updateActiveNav("about");

    appEl.innerHTML =
      '<div class="about-wrap">' +
      '<div class="about-content">' +
      renderRichText(settings.about) +
      '<div class="signature">' +
      escapeHtml(settings.signature || "N.S (Nostalgic Soul)") +
      "</div>" +
      "</div>" +
      "</div>";
  }

  function route() {
    const hash = location.hash || "#/";
    if (hash.startsWith("#/chu-de/")) {
      activeTopic = decodeURIComponent(hash.slice("#/chu-de/".length)) || "Tất cả";
      searchQuery = "";
      renderHome({ hideHero: activeTopic !== "Tất cả" });
    } else if (hash.startsWith("#/bai/")) {
      const id = decodeURIComponent(hash.slice("#/bai/".length));
      renderPost(id);
    } else if (hash === "#/luu-tru") {
      renderArchive();
    } else if (hash === "#/doi-dong") {
      renderAbout();
    } else if (hash === "#/thong-ke") {
      renderStats();
    } else {
      activeTopic = "Tất cả";
      renderHome({ hideHero: false });
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  themeToggle.addEventListener("click", () => {
    const current =
      document.documentElement.getAttribute("data-theme") === "night"
        ? "night"
        : "paper";
    applyTheme(current === "night" ? "paper" : "night");
  });

  window.addEventListener("hashchange", route);

  let savedTheme = "paper";
  try {
    savedTheme = localStorage.getItem(STORAGE_THEME) || "paper";
  } catch (_) {}
  applyTheme(savedTheme);
  applyBrand(loadSettings());
  route();
})();
