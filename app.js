document.addEventListener("DOMContentLoaded", () => {
  initAccessibility();
  initMobileMenu();
  initYear();
  loadMenuData();
  initNewsSystem();
});

/* === 1. РЕЖИМ ДЛЯ СЛАБКОЗОРИХ === */
function initAccessibility() {
  const btn = document.getElementById("a11y-toggle");
  if (!btn) return;

  if (localStorage.getItem("highContrast") === "true") {
    document.body.classList.add("high-contrast");
    btn.setAttribute("aria-pressed", "true");
  }

  btn.addEventListener("click", () => {
    const isEnabled = document.body.classList.toggle("high-contrast");
    btn.setAttribute("aria-pressed", String(isEnabled));
    localStorage.setItem("highContrast", String(isEnabled));
  });
}

/* === 2. МОБІЛЬНЕ МЕНЮ === */
function initMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");
  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });
}

/* === 3. ПОТОЧНИЙ РІК === */
function initYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

/* === 4. ЗАВАНТАЖЕННЯ MENU.JSON === */
async function loadMenuData() {
  try {
    const response = await fetch("menu.json");
    if (!response.ok) throw new Error("Не вдалося завантажити menu.json");
    const data = await response.json();

    renderNavigation(data.navigation || []);
    renderPassport(data.passport || []);
    renderDocuments(data.documents || []);
    initSearch(data.documents || []);
  } catch (err) {
    console.error(err);
  }
}

function renderNavigation(items) {
  const navList = document.getElementById("nav-list");
  if (!navList) return;

  const isNewsPage = window.location.pathname.endsWith("news.html");

  const resolveUrl = (url) => {
    if (!url) return "#";
    return isNewsPage && url.startsWith("#") ? `index.html${url}` : url;
  };

  navList.innerHTML = items
    .map(item => {
      const hasChildren = Array.isArray(item.children) && item.children.length > 0;
      const href = resolveUrl(item.url);
      const activeStyle = isNewsPage && item.url === "news.html" ? 'style="background: rgba(255,255,255,0.2);"' : "";

      if (!hasChildren) {
        return `<li class="nav-item"><a href="${escapeHtml(href)}" ${activeStyle}>${escapeHtml(item.title)}</a></li>`;
      }

      const subItems = item.children
        .map(sub => `<li><a href="${escapeHtml(resolveUrl(sub.url))}">${escapeHtml(sub.title)}</a></li>`)
        .join("");

      return `
        <li class="nav-item has-dropdown">
          <a href="${escapeHtml(href)}" ${activeStyle}>
            ${escapeHtml(item.title)} <span aria-hidden="true" style="font-size: 0.75rem;">▾</span>
          </a>
          <ul class="dropdown-menu">${subItems}</ul>
        </li>
      `;
    })
    .join("");
}

function renderPassport(rows) {
  const tbody = document.getElementById("passport-body");
  if (!tbody) return;

  tbody.innerHTML = rows
    .map(row => `
      <tr>
        <td>${escapeHtml(row.label)}</td>
        <td>${escapeHtml(row.value)}</td>
      </tr>
    `)
    .join("");
}

function renderDocuments(categories) {
  const container = document.getElementById("docs-container");
  if (!container) return;

  if (!categories.length) {
    container.innerHTML = `<p class="muted">За вашим запитом документів не знайдено.</p>`;
    return;
  }

  container.innerHTML = categories
    .map(cat => `
      <div class="doc-category">
        <h3>${escapeHtml(cat.category)}</h3>
        <ul class="doc-list">
          ${cat.items.map(doc => `
            <li class="doc-item">
              <a href="${escapeHtml(doc.url)}" target="_blank" rel="noopener noreferrer">
                📄 ${escapeHtml(doc.title)}
              </a>
              ${doc.date ? `<span class="doc-date">Оновлено: ${escapeHtml(doc.date)}</span>` : ""}
            </li>
          `).join("")}
        </ul>
      </div>
    `)
    .join("");
}

function initSearch(allCategories) {
  const input = document.getElementById("doc-search");
  if (!input) return;

  input.addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    if (!query) {
      renderDocuments(allCategories);
      return;
    }

    const filtered = allCategories
      .map(cat => {
        const categoryMatches = cat.category.toLowerCase().includes(query);
        const matchingItems = cat.items.filter(doc =>
          doc.title.toLowerCase().includes(query) ||
          (doc.date && doc.date.toLowerCase().includes(query))
        );
        if (categoryMatches) return cat;
        if (matchingItems.length > 0) return { ...cat, items: matchingItems };
        return null;
      })
      .filter(Boolean);

    renderDocuments(filtered);
  });
}

/* === 5. СИСТЕМА НОВИН (NEWS-DATA.JS) === */
function initNewsSystem() {
  const rawNews = Array.isArray(window.SCHOOL_NEWS) ? window.SCHOOL_NEWS : [];
  if (!rawNews.length) return;

  const normalized = rawNews
    .map((item, idx) => {
      const postUrl = extractFacebookPostUrl(item.url || item.embed || item.code || "");
      if (!postUrl) return null;
      return {
        id: idx,
        date: item.date || "1970-01-01",
        timestamp: Date.parse(item.date || "1970-01-01") || 0,
        url: postUrl
      };
    })
    .filter(Boolean);

  if (!normalized.length) return;

  // 1) Прев'ю найсвіжішого посту на головній сторінці (index.html)
  const previewCard = document.getElementById("latest-news-preview");
  const previewFrame = document.getElementById("latest-news-frame");
  const previewDate = document.getElementById("latest-news-date");
  const previewFallback = document.getElementById("latest-news-fallback");

  if (previewCard && previewFrame) {
    const newest = [...normalized].sort((a, b) => b.timestamp - a.timestamp)[0];
    previewCard.hidden = false;
    if (previewDate) previewDate.textContent = formatUaDate(newest.date);

    previewFrame.innerHTML = createFbPostTag(newest.url, 350);
    if (previewFallback) {
      previewFallback.innerHTML = `<a href="${escapeHtml(newest.url)}" target="_blank" rel="noopener noreferrer" class="muted" style="font-size: 0.85rem; text-decoration: none;">Відкрити оригінал у Facebook ↗</a>`;
    }
    reparseFacebookWidgets(previewFrame);
  }

  // 2) Повна стрічка новин на сторінці news.html
  const newsGrid = document.getElementById("news-grid");
  if (!newsGrid) return;

  const countEl = document.getElementById("news-count");
  const sortSelect = document.getElementById("news-sort");
  const paginationBox = document.getElementById("news-pagination");
  const loadMoreBtn = document.getElementById("load-more-news");

  if (countEl) countEl.textContent = String(normalized.length);

  let currentSort = "newest";
  let visibleCount = 6;
  const STEP = 6;

  function renderNewsGrid() {
    const sorted = [...normalized].sort((a, b) => {
      return currentSort === "newest"
        ? b.timestamp - a.timestamp
        : a.timestamp - b.timestamp;
    });

    const slice = sorted.slice(0, visibleCount);
    const isMobile = window.innerWidth < 540;
    const postWidth = isMobile ? 350 : 500;

    newsGrid.innerHTML = slice
      .map(post => `
        <article class="news-item-card">
          <div class="news-item-meta">
            <span>📅 <strong>${formatUaDate(post.date)}</strong></span>
            <a href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer">Оригінал у Facebook ↗</a>
          </div>
          <div class="fb-embed-responsive">
            ${createFbPostTag(post.url, postWidth)}
          </div>
        </article>
      `)
      .join("");

    if (paginationBox) {
      paginationBox.hidden = visibleCount >= sorted.length;
    }

    reparseFacebookWidgets(newsGrid);
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", (e) => {
      currentSort = e.target.value;
      visibleCount = STEP;
      renderNewsGrid();
    });
  }

  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {
      visibleCount += STEP;
      renderNewsGrid();
    });
  }

  renderNewsGrid();
}

function extractFacebookPostUrl(raw) {
  const str = String(raw).trim();
  if (!str) return null;

  if (str.includes("<iframe")) {
    const srcMatch = str.match(/src=["']([^"']+)["']/i);
    if (!srcMatch) return null;
    try {
      const iframeUrl = new URL(srcMatch[1]);
      const hrefParam = iframeUrl.searchParams.get("href");
      return hrefParam ? decodeURIComponent(hrefParam) : null;
    } catch {
      return null;
    }
  }

  if (str.startsWith("http")) {
    return str;
  }

  return null;
}

function createFbPostTag(postUrl, width = 500) {
  return `<div class="fb-post" data-href="${escapeHtml(postUrl)}" data-width="${width}" data-show-text="true" data-lazy="true"></div>`;
}

function reparseFacebookWidgets(container) {
  if (window.FB && window.FB.XFBML) {
    window.FB.XFBML.parse(container);
  }
}

function formatUaDate(isoDate) {
  if (!isoDate || isoDate === "1970-01-01") return "Без дати";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}