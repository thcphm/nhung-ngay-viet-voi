(function () {
  const STORAGE_THEME = "nhung_ngay_viet_voi_theme_v2";

  const HERO_IMAGE_URL =
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=85";

  const appEl = document.getElementById("app");
  const titleText = document.getElementById("site-title-text");
  const taglineText = document.getElementById("site-tagline-text");
  const footerTitle = document.getElementById("footer-title");
  const footerOwner = document.getElementById("footer-owner");
  const themeToggle = document.getElementById("theme-toggle");

  let activeTopic = "Tất cả";
  let searchQuery = "";
  let selectedArchiveYear = "Tất cả";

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
        '<div class="empty-state">Chưa có bài viết nào trong lưu trữ.</div>';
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
      '<div class="article-actions">' +
      '<a href="#/" class="text-btn">Về danh sách bài viết</a>' +
      '<span class="section-count">' +
      escapeHtml(loadSettings().signature || "N.S (Nostalgic Soul)") +
      "</span>" +
      "</div>" +
      "</article>" +
      neighborsHtml +
      "</div>";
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
