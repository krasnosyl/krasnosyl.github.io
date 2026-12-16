document.addEventListener("DOMContentLoaded", () => {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  let siteData = null;

  // 1. Завантаження конфігурації з menu.json
  fetch("menu.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Помилка завантаження menu.json (${response.status})`);
      }
      return response.json();
    })
    .then((data) => {
      siteData = data;
      renderSchoolInfo(data.schoolInfo);
      renderAnnouncements(data.announcements);
      renderNavigation(data.sections);
      renderSections(data.sections);
      renderContacts(data.schoolInfo.contacts);
      renderFacebookWidget(data.schoolInfo.facebookPageUrl);
    })
    .catch((err) => {
      console.error(err);
      document.getElementById("sections-container").innerHTML = `
        <div class="card">
          <h2 class="section-heading">Помилка завантаження даних</h2>
          <p>Не вдалося прочитати файл <code>menu.json</code>. Якщо ви відкрили сайт локально на комп'ютері, запустіть його через локальний вебсервер (наприклад, Live Server або <code>python -m http.server</code>).</p>
        </div>
      `;
    });

  // 2. Рендер основної інформації та візитівки
  function renderSchoolInfo(info) {
    if (!info) return;
    document.title = `${info.name} — Офіційний сайт`;
    document.getElementById("school-name").textContent = info.name;
    document.getElementById("footer-school-name").textContent = info.officialFullName || info.name;

    if (info.subtitle) {
      document.getElementById("school-subtitle").textContent = info.subtitle;
    }

    const heroImg = document.getElementById("school-hero-img");
    if (heroImg && info.heroImage) {
      heroImg.src = info.heroImage;
    }

    if (info.officialFullName) {
      document.getElementById("passport-official-name").textContent = info.officialFullName;
    }
    if (info.institutionType) {
      document.getElementById("passport-type").textContent = info.institutionType;
    }
    if (info.settlement) {
      document.getElementById("passport-settlement").textContent = info.settlement;
    }
    if (info.contacts) {
      if (info.contacts.address) {
        document.getElementById("passport-address").textContent = info.contacts.address;
      }
      if (info.contacts.email) {
        const emailCell = document.getElementById("passport-email");
        emailCell.innerHTML = `<a href="mailto:${escapeHtml(info.contacts.email)}">${escapeHtml(info.contacts.email)}</a>`;
      }
    }
  }

  // 3. Рендер оголошень
  function renderAnnouncements(announcements) {
    const block = document.getElementById("announcements-block");
    const list = document.getElementById("announcements-list");
    if (!announcements || announcements.length === 0) {
      block.classList.add("hidden");
      return;
    }

    list.innerHTML = announcements
      .map(
        (item) => `
        <article class="announcement-item">
          <div class="announcement-date">${escapeHtml(item.date)}</div>
          <div class="announcement-title">${escapeHtml(item.title)}</div>
          <p>${escapeHtml(item.text)}</p>
        </article>
      `
      )
      .join("");
  }

  // 4. Рендер меню навігації
  function renderNavigation(sections) {
    const navList = document.getElementById("nav-list");
    const sectionLinks = sections
      .map((sec) => `<li><a href="#${escapeHtml(sec.id)}">${escapeHtml(sec.title)}</a></li>`)
      .join("");

    navList.innerHTML = `
      <li><a href="#school-passport">Головна</a></li>
      ${sectionLinks}
      <li><a href="#contacts">Контакти</a></li>
    `;
  }

  // 5. Рендер розділів та документів
  function renderSections(sections) {
    const container = document.getElementById("sections-container");
    container.innerHTML = sections
      .map(
        (sec) => `
        <section id="${escapeHtml(sec.id)}" class="card">
          <h2 class="section-heading">${escapeHtml(sec.title)}</h2>
          ${sec.description ? `<p class="section-desc">${escapeHtml(sec.description)}</p>` : ""}
          <ul class="doc-list">
            ${sec.items.map((item) => renderItemHtml(item)).join("")}
          </ul>
        </section>
      `
      )
      .join("");
  }

  function renderItemHtml(item) {
    if (item.type === "info") {
      return `
        <li class="doc-item">
          <div class="info-block-title">${escapeHtml(item.title)}</div>
          <div class="info-block-text">${escapeHtml(item.content || "")}</div>
        </li>
      `;
    }

    const badgeText = item.badge || (item.type === "pdf" ? "PDF" : "Відкрити");
    return `
      <li class="doc-item">
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="doc-link">
          <span class="doc-title">${escapeHtml(item.title)}</span>
          <span class="doc-badge">${escapeHtml(badgeText)}</span>
        </a>
      </li>
    `;
  }

  // 6. Рендер контактів
  function renderContacts(contacts) {
    if (!contacts) return;
    const container = document.getElementById("contacts-content");
    const phoneHtml =
      contacts.phone && contacts.phone !== "не вказано"
        ? `<a href="tel:${escapeHtml(contacts.phone)}">${escapeHtml(contacts.phone)}</a>`
        : escapeHtml(contacts.phone || "не вказано");

    container.innerHTML = `
      <div class="contact-box">
        <div class="contact-label">Адреса</div>
        <div class="contact-value">${escapeHtml(contacts.address)}</div>
      </div>
      <div class="contact-box">
        <div class="contact-label">Телефон</div>
        <div class="contact-value">${phoneHtml}</div>
      </div>
      <div class="contact-box">
        <div class="contact-label">Електронна пошта</div>
        <div class="contact-value"><a href="mailto:${escapeHtml(contacts.email)}">${escapeHtml(contacts.email)}</a></div>
      </div>
      <div class="contact-box">
        <div class="contact-label">Графік роботи</div>
        <div class="contact-value">${escapeHtml(contacts.workHours)}</div>
      </div>
    `;
  }

  // 7. Інтеграція офіційного віджета Facebook Page Plugin
  function renderFacebookWidget(pageUrl) {
    const container = document.getElementById("fb-widget-container");
    if (!pageUrl) {
      container.innerHTML = "<p>Посилання на сторінку Facebook не вказано.</p>";
      return;
    }

    const encodedUrl = encodeURIComponent(pageUrl);
    const width = Math.min(Math.max(container.offsetWidth || 340, 280), 500);
    const height = 650;

    container.innerHTML = `
      <iframe
        src="https://www.facebook.com/plugins/page.php?href=${encodedUrl}&tabs=timeline&width=${width}&height=${height}&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false"
        width="${width}"
        height="${height}"
        scrolling="no"
        frameborder="0"
        allowfullscreen="true"
        allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
        title="Стрічка новин Красносільського ліцею у Facebook">
      </iframe>
    `;
  }

  // 8. Миттєвий пошук по документах та розділах
  const searchInput = document.getElementById("doc-search");
  const searchResultsBlock = document.getElementById("search-results-block");
  const searchResultsList = document.getElementById("search-results-list");
  const sectionsContainer = document.getElementById("sections-container");
  const passportSection = document.getElementById("school-passport");
  const clearSearchBtn = document.getElementById("clear-search");

  searchInput.addEventListener("input", (e) => {
    const query = e.target.value.trim().toLowerCase();
    if (!siteData) return;

    if (query.length < 2) {
      searchResultsBlock.classList.add("hidden");
      sectionsContainer.classList.remove("hidden");
      if (passportSection) passportSection.classList.remove("hidden");
      return;
    }

    const matches = [];
    siteData.sections.forEach((sec) => {
      sec.items.forEach((item) => {
        const textToSearch = `${item.title} ${item.content || ""} ${sec.title}`.toLowerCase();
        if (textToSearch.includes(query)) {
          matches.push({ sectionTitle: sec.title, item });
        }
      });
    });

    sectionsContainer.classList.add("hidden");
    if (passportSection) passportSection.classList.add("hidden");
    searchResultsBlock.classList.remove("hidden");

    if (matches.length === 0) {
      searchResultsList.innerHTML = `<p class="info-block-text">За запитом «${escapeHtml(query)}» нічого не знайдено.</p>`;
    } else {
      searchResultsList.innerHTML = `
        <ul class="doc-list">
          ${matches
            .map(
              (m) => `
              <div>
                <small style="color: var(--text-muted);">${escapeHtml(m.sectionTitle)}</small>
                ${renderItemHtml(m.item)}
              </div>
            `
            )
            .join("")}
        </ul>
      `;
    }
  });

  clearSearchBtn.addEventListener("click", () => {
    searchInput.value = "";
    searchResultsBlock.classList.add("hidden");
    sectionsContainer.classList.remove("hidden");
    if (passportSection) passportSection.classList.remove("hidden");
  });

  // 9. Режим для людей із порушеннями зору (контраст + розмір шрифту)
  const toggleContrastBtn = document.getElementById("toggle-contrast");
  const fontControls = document.getElementById("font-controls");
  const fontBtns = document.querySelectorAll(".btn-font");

  if (localStorage.getItem("highContrast") === "true") {
    enableContrast(true);
  }

  const savedFont = localStorage.getItem("fontSize");
  if (savedFont) {
    setFontSize(savedFont);
  }

  toggleContrastBtn.addEventListener("click", () => {
    const isEnabled = !document.body.classList.contains("high-contrast");
    enableContrast(isEnabled);
    localStorage.setItem("highContrast", isEnabled);
  });

  fontBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const size = btn.dataset.font;
      setFontSize(size);
      localStorage.setItem("fontSize", size);
    });
  });

  function enableContrast(enable) {
    document.body.classList.toggle("high-contrast", enable);
    toggleContrastBtn.setAttribute("aria-pressed", enable);
    fontControls.classList.toggle("hidden", !enable);
  }

  function setFontSize(size) {
    document.body.classList.remove("font-large", "font-xlarge");
    if (size === "large") document.body.classList.add("font-large");
    if (size === "xlarge") document.body.classList.add("font-xlarge");

    fontBtns.forEach((b) => b.classList.toggle("active", b.dataset.font === size));
  }

  // Захист від XSS при виводі тексту з JSON
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
});