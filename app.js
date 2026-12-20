(function () {
  const STORAGE_POSTS = "nhung_ngay_viet_voi_posts_v2";
  const STORAGE_SETTINGS = "nhung_ngay_viet_voi_settings_v2";
  const STORAGE_THEME = "nhung_ngay_viet_voi_theme_v2";

  const HERO_IMAGE_URL =
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=85";

  const appEl = document.getElementById("app");
  const titleText = document.getElementById("site-title-text");
  const taglineText = document.getElementById("site-tagline-text");
  const footerTitle = document.getElementById("footer-title");
  const footerOwner = document.getElementById("footer-owner");
  const themeToggle = document.getElementById("theme-toggle");
  const toastEl = document.getElementById("toast");

  let activeTopic = "Tất cả";
  let searchQuery = "";
  let selectedArchiveYear = "Tất cả";
  let toastTimer = null;

  function loadPosts() {
    try {
      const raw = localStorage.getItem(STORAGE_POSTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return window.DEFAULT_POSTS.map((p) => Object.assign({}, p));
  }

  function savePosts(posts) {
    localStorage.setItem(STORAGE_POSTS, JSON.stringify(posts));
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_SETTINGS);
      if (raw) {
        return Object.assign({}, window.DEFAULT_SETTINGS, JSON.parse(raw));
      }
    } catch (_) {}
    return Object.assign({}, window.DEFAULT_SETTINGS);
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
  }

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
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
    localStorage.setItem(STORAGE_THEME, isNight ? "night" : "paper");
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

  function slugify(text) {
    return (
      String(text || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "bai-viet-" + Date.now()
    );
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
    const set = new Set(window.DEFAULT_TOPICS);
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

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function buildPostRow(post) {
    const isPoem = post.topic === "Thơ";
    const draftBadge =
      post.status === "draft" ? '<span class="draft-tag">Nháp</span>' : "";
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
      draftBadge +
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

    const yearLinks = Array.from(yearCounts.entries())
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
      .join("");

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

    const listHtml = filtered.length
      ? '<ul class="post-list">' + filtered.map(buildPostRow).join("") + "</ul>"
      : '<div class="empty-state">Chưa có trang viết nào khớp với bộ lọc này. <a href="#/viet-moi">Viết một trang mới</a> hoặc thử chọn thể loại khác.</div>';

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
        '<a class="text-btn" href="#/viet-moi">Thêm một trang mới</a>' +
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
        '<div class="empty-state">Chưa có bài viết nào trong lưu trữ. <a href="#/viet-moi">Bắt đầu viết trang đầu tiên</a>.</div>';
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

  function renderPost(postId) {
    const posts = sortPosts(loadPosts());
    const idx = posts.findIndex((p) => p.id === postId);
    updateActiveNav("home");

    if (idx === -1) {
      appEl.innerHTML =
        '<div class="empty-state">Không tìm thấy bài viết này. <a href="#/">Quay lại danh sách bài viết</a>.</div>';
      return;
    }

    const post = posts[idx];
    const newerPost = idx > 0 ? posts[idx - 1] : null;
    const olderPost = idx < posts.length - 1 ? posts[idx + 1] : null;
    const isPoem = post.topic === "Thơ";
    const draftBadge =
      post.status === "draft" ? '<span class="draft-tag">Bản nháp</span>' : "";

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
      draftBadge +
      "</div>" +
      '<h1 class="article-title">' +
      escapeHtml(post.title) +
      "</h1>" +
      "</header>" +
      '<div class="article-content' +
      (isPoem ? " is-poem" : "") +
      '">' +
      renderRichText(post.content) +
      "</div>" +
      musicMarkup(post) +
      '<div class="article-actions">' +
      '<div class="article-manage">' +
      '<button type="button" class="text-btn" id="edit-post-btn">Chỉnh sửa</button>' +
      '<button type="button" class="text-btn" id="export-md-btn">Tải file .md</button>' +
      '<button type="button" class="text-btn danger" id="delete-post-btn">Xóa bài</button>' +
      "</div>" +
      '<a href="#/" class="text-btn">Về danh sách</a>' +
      "</div>" +
      "</article>" +
      neighborsHtml +
      "</div>";

    document.getElementById("edit-post-btn").addEventListener("click", () => {
      location.hash = "#/sua/" + encodeURIComponent(post.id);
    });

    document.getElementById("export-md-btn").addEventListener("click", () => {
      const md =
        "---\n" +
        "title: " +
        post.title +
        "\n" +
        "date: " +
        post.date +
        "\n" +
        "topic: " +
        (post.topic || "") +
        "\n" +
        (post.musicTitle ? "musicTitle: " + post.musicTitle + "\n" : "") +
        (post.musicArtist ? "musicArtist: " + post.musicArtist + "\n" : "") +
        (post.musicUrl ? "musicUrl: " + post.musicUrl + "\n" : "") +
        "---\n\n" +
        post.content +
        "\n";
      downloadFile(post.id + ".md", md, "text/markdown;charset=utf-8");
      showToast("Đã tải file " + post.id + ".md");
    });

    document.getElementById("delete-post-btn").addEventListener("click", () => {
      const ok = window.confirm(
        'Xóa bài "' +
          post.title +
          '"? Bạn có thể xuất file sao lưu trước nếu muốn giữ lại.'
      );
      if (!ok) return;
      const next = loadPosts().filter((p) => p.id !== post.id);
      savePosts(next);
      showToast("Đã xóa bài viết");
      location.hash = "#/";
    });
  }

  function renderEditor(editId) {
    const posts = loadPosts();
    const editing = editId ? posts.find((p) => p.id === editId) : null;
    updateActiveNav("editor");

    const titleVal = editing ? editing.title : "";
    const dateVal = editing ? editing.date : todayIso();
    const topicVal = editing ? editing.topic : window.DEFAULT_TOPICS[0];
    const contentVal = editing ? editing.content : "";
    const musicTitleVal = editing ? editing.musicTitle || "" : "";
    const musicArtistVal = editing ? editing.musicArtist || "" : "";
    const musicUrlVal = editing ? editing.musicUrl || "" : "";
    const musicNoteVal = editing ? editing.musicNote || "" : "";

    const topics = Array.from(
      new Set(window.DEFAULT_TOPICS.concat(posts.map((p) => p.topic).filter(Boolean)))
    );

    const topicOptions = topics
      .map(
        (t) =>
          '<option value="' +
          escapeHtml(t) +
          '"' +
          (t === topicVal ? " selected" : "") +
          ">" +
          escapeHtml(t) +
          "</option>"
      )
      .join("");

    appEl.innerHTML =
      '<div class="editor-wrap">' +
      '<div class="editor-sheet">' +
      '<h1 class="editor-heading">' +
      (editing ? "Chỉnh sửa trang viết" : "Thêm một trang viết") +
      "</h1>" +
      '<form class="editor-form" id="editor-form">' +
      '<input type="text" id="post-title" class="editor-title-input" placeholder="Đặt tên cho những dòng chữ..." value="' +
      escapeHtml(titleVal) +
      '" required>' +
      '<div class="editor-meta-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="post-topic">Thể loại</label>' +
      '<select id="post-topic" class="field-select">' +
      topicOptions +
      "</select>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="post-date">Ngày viết</label>' +
      '<input type="date" id="post-date" class="field-input" value="' +
      escapeHtml(dateVal) +
      '">' +
      "</div>" +
      "</div>" +
      '<textarea id="post-content" class="editor-textarea" placeholder="Cứ viết như cách bạn vẫn nghĩ...">' +
      escapeHtml(contentVal) +
      "</textarea>" +
      '<div class="editor-hint">' +
      "<span>Gõ trống một dòng để sang đoạn mới. Dùng **đậm**, *nghiêng*, hoặc &gt; để trích dẫn.</span>" +
      '<span id="word-count">0 chữ</span>' +
      "</div>" +
      '<fieldset class="music-fieldset">' +
      '<legend class="music-fieldset-title">Giai điệu đi cùng trang viết (không bắt buộc)</legend>' +
      '<div class="editor-meta-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="music-title">Tên bài hát</label>' +
      '<input type="text" id="music-title" class="field-input" placeholder="Tên bài hát" value="' +
      escapeHtml(musicTitleVal) +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="music-artist">Nghệ sĩ</label>' +
      '<input type="text" id="music-artist" class="field-input" placeholder="Tên ca sĩ hoặc ban nhạc" value="' +
      escapeHtml(musicArtistVal) +
      '">' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="music-url">Đường dẫn YouTube hoặc Spotify</label>' +
      '<input type="url" id="music-url" class="field-input" placeholder="Dán link bài hát hoặc video tại đây" value="' +
      escapeHtml(musicUrlVal) +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="music-note">Đôi dòng về bài hát này</label>' +
      '<textarea id="music-note" class="field-textarea" rows="2" placeholder="Vì sao giai điệu này hợp với trang viết?">' +
      escapeHtml(musicNoteVal) +
      "</textarea>" +
      "</div>" +
      '<p class="music-fieldset-note">Trình phát sẽ hiện ở trang đọc bài nếu liên kết được hỗ trợ. Nhạc không tự động phát.</p>' +
      "</fieldset>" +
      '<div class="editor-actions">' +
      '<button type="submit" class="btn-primary" id="publish-btn">' +
      (editing ? "Lưu cập nhật" : "Đăng trang viết") +
      "</button>" +
      '<button type="button" class="btn-secondary" id="draft-btn">Lưu nháp</button>' +
      '<button type="button" class="text-btn" id="cancel-btn">Để sau</button>' +
      "</div>" +
      "</form>" +
      "</div>" +
      "</div>";

    const contentEl = document.getElementById("post-content");
    const wordCountEl = document.getElementById("word-count");

    function updateWordCount() {
      wordCountEl.textContent = countWords(contentEl.value) + " chữ";
    }
    updateWordCount();
    contentEl.addEventListener("input", updateWordCount);

    function persist(status) {
      const title = document.getElementById("post-title").value.trim();
      const topic = document.getElementById("post-topic").value;
      const date = document.getElementById("post-date").value || todayIso();
      const content = contentEl.value.trim();
      const musicTitle = document.getElementById("music-title").value.trim();
      const musicArtist = document.getElementById("music-artist").value.trim();
      const musicUrl = document.getElementById("music-url").value.trim();
      const musicNote = document.getElementById("music-note").value.trim();

      if (!title) {
        showToast("Nhập tựa đề trước khi lưu");
        document.getElementById("post-title").focus();
        return;
      }
      if (!content) {
        showToast("Chưa có nội dung bài viết");
        contentEl.focus();
        return;
      }

      const list = loadPosts();
      if (editing) {
        const next = list.map((p) =>
          p.id === editing.id
            ? {
                id: p.id,
                title,
                date,
                topic,
                status,
                content,
                musicTitle,
                musicArtist,
                musicUrl,
                musicNote
              }
            : p
        );
        savePosts(next);
        showToast(status === "draft" ? "Đã lưu bản nháp" : "Đã cập nhật trang viết");
        location.hash = "#/bai/" + encodeURIComponent(editing.id);
      } else {
        let newId = slugify(title);
        if (list.some((p) => p.id === newId)) {
          newId = newId + "-" + Date.now().toString().slice(-4);
        }
        list.unshift({
          id: newId,
          title,
          date,
          topic,
          status,
          content,
          musicTitle,
          musicArtist,
          musicUrl,
          musicNote
        });
        savePosts(list);
        showToast(status === "draft" ? "Đã lưu bản nháp" : "Đã đăng trang viết mới");
        location.hash = "#/bai/" + encodeURIComponent(newId);
      }
    }

    document.getElementById("editor-form").addEventListener("submit", (e) => {
      e.preventDefault();
      persist("published");
    });

    document.getElementById("draft-btn").addEventListener("click", () => {
      persist("draft");
    });

    document.getElementById("cancel-btn").addEventListener("click", () => {
      if (editing) {
        location.hash = "#/bai/" + encodeURIComponent(editing.id);
      } else {
        location.hash = "#/";
      }
    });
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
      '<section class="about-section">' +
      "<h2>Chỉnh thông tin trang</h2>" +
      "<p>Mọi thay đổi được lưu ngay trên trình duyệt này (localStorage).</p>" +
      '<form class="settings-form" id="settings-form">' +
      '<div class="editor-meta-row">' +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-title">Tên trang</label>' +
      '<input type="text" id="setting-title" class="field-input" value="' +
      escapeHtml(settings.siteTitle) +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-signature">Chữ ký</label>' +
      '<input type="text" id="setting-signature" class="field-input" value="' +
      escapeHtml(settings.signature || "N.S (Nostalgic Soul)") +
      '">' +
      "</div>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-tagline">Dòng phụ dưới tên trang</label>' +
      '<input type="text" id="setting-tagline" class="field-input" value="' +
      escapeHtml(settings.tagline || "") +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-hero-heading">Câu mở đầu ở trang chủ</label>' +
      '<input type="text" id="setting-hero-heading" class="field-input" value="' +
      escapeHtml(settings.heroHeading || "") +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-hero-intro">Lời giới thiệu ngắn dưới câu mở đầu</label>' +
      '<input type="text" id="setting-hero-intro" class="field-input" value="' +
      escapeHtml(settings.heroIntro || "") +
      '">' +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-about">Nội dung trang Đôi dòng</label>' +
      '<textarea id="setting-about" class="settings-textarea">' +
      escapeHtml(settings.about) +
      "</textarea>" +
      "</div>" +
      '<div class="field-group">' +
      '<label class="field-label" for="setting-owner">Dòng ngắn chân trang</label>' +
      '<input type="text" id="setting-owner" class="field-input" value="' +
      escapeHtml(settings.owner) +
      '">' +
      "</div>" +
      '<div><button type="submit" class="btn-primary">Lưu thay đổi</button></div>' +
      "</form>" +
      "</section>" +
      '<section class="about-section">' +
      "<h2>Sao lưu bài viết</h2>" +
      "<p>Xuất toàn bộ bài viết thành một file JSON để cất giữ, hoặc nạp lại khi đổi thiết bị.</p>" +
      '<div class="backup-actions">' +
      '<button type="button" class="btn-secondary" id="export-json-btn">Xuất file sao lưu (.json)</button>' +
      '<label class="btn-secondary file-label">Nhập từ file (.json)<input type="file" id="import-json-input" accept="application/json,.json" hidden></label>' +
      "</div>" +
      "</section>" +
      "</div>";

    document.getElementById("settings-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const next = Object.assign({}, settings, {
        siteTitle:
          document.getElementById("setting-title").value.trim() ||
          "Những ngày viết vội",
        signature:
          document.getElementById("setting-signature").value.trim() || "N.S (Nostalgic Soul)",
        tagline: document.getElementById("setting-tagline").value.trim(),
        heroHeading: document.getElementById("setting-hero-heading").value.trim(),
        heroIntro: document.getElementById("setting-hero-intro").value.trim(),
        about: document.getElementById("setting-about").value.trim(),
        owner: document.getElementById("setting-owner").value.trim()
      });
      saveSettings(next);
      applyBrand(next);
      showToast("Đã lưu thông tin trang");
      renderAbout();
    });

    document.getElementById("export-json-btn").addEventListener("click", () => {
      const payload = {
        settings: loadSettings(),
        posts: loadPosts()
      };
      downloadFile(
        "nhung-ngay-viet-voi-sao-luu-" + todayIso() + ".json",
        JSON.stringify(payload, null, 2),
        "application/json;charset=utf-8"
      );
      showToast("Đã xuất file sao lưu");
    });

    document.getElementById("import-json-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (Array.isArray(data.posts)) {
            savePosts(data.posts);
          }
          if (data.settings && typeof data.settings === "object") {
            const merged = Object.assign({}, window.DEFAULT_SETTINGS, data.settings);
            saveSettings(merged);
            applyBrand(merged);
          }
          showToast("Đã nạp lại bài viết");
          renderAbout();
        } catch (_) {
          showToast("File sao lưu không hợp lệ");
        }
      };
      reader.readAsText(file, "utf-8");
    });
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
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
    } else if (hash.startsWith("#/sua/")) {
      const id = decodeURIComponent(hash.slice("#/sua/".length));
      renderEditor(id);
    } else if (hash === "#/viet-moi") {
      renderEditor(null);
    } else if (hash === "#/luu-tru") {
      renderArchive();
    } else if (hash === "#/doi-dong") {
      renderAbout();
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

  const savedTheme = localStorage.getItem(STORAGE_THEME) || "paper";
  applyTheme(savedTheme);
  applyBrand(loadSettings());
  route();
})();
