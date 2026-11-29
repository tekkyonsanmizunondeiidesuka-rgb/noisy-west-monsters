(function () {
  const data = window.NWM_DATA;
  if (!data) return;

  document.documentElement.classList.add("js-ready");

  const ICON_PLAY =
    '<svg class="ui-icon" viewBox="0 0 16 16" aria-hidden="true"><polygon points="4,2 14,8 4,14" fill="currentColor" /></svg>';

  function isPlainLeftClick(e) {
    return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
  }

  // 0. Accessible YouTube Video Modal
  function openVideoModal(title, youtubeId, youtubeUrl) {
    let modal = document.getElementById("nwm-video-modal");
    if (!modal) {
      modal = document.createElement("dialog");
      modal.id = "nwm-video-modal";
      modal.setAttribute("aria-labelledby", "nwm-modal-title");
      modal.innerHTML = `
        <div class="nwm-modal-backdrop" data-close="1" aria-hidden="true"></div>
        <div class="nwm-modal-card">
          <div class="nwm-modal-head">
            <span id="nwm-modal-title"></span>
            <button type="button" id="nwm-modal-close" aria-label="閉じる" autofocus>✕</button>
          </div>
          <div class="nwm-modal-body" id="nwm-modal-body"></div>
          <div class="nwm-modal-foot">
            <a id="nwm-modal-ext" href="#" target="_blank" rel="noopener noreferrer">YouTubeで開く ↗</a>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      modal.addEventListener("click", (e) => {
        if (e.target.dataset.close || e.target.id === "nwm-modal-close") {
          modal.close();
        }
      });
      modal.addEventListener("close", () => {
        if (!modal.open) document.getElementById("nwm-modal-body").replaceChildren();
      });
    }
    if (modal.open) return;

    document.getElementById("nwm-modal-title").textContent = title;
    const ext = document.getElementById("nwm-modal-ext");
    ext.href = youtubeUrl;
    const body = document.getElementById("nwm-modal-body");

    if (youtubeId) {
      const wrap = document.createElement("div");
      wrap.className = "nwm-iframe-wrap";
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0`;
      iframe.title = title;
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      wrap.appendChild(iframe);
      body.replaceChildren(wrap);
    } else {
      body.innerHTML = `
        <div class="nwm-no-embed">
          <p>この楽曲はYouTubeチャンネル「@Nahmas-Ma」の公開動画ページから視聴できます。</p>
          <a class="nwm-no-embed-btn" href="${youtubeUrl}" target="_blank" rel="noopener noreferrer">YouTubeで見る ↗</a>
        </div>
      `;
    }
    modal.showModal();
  }

  // Global delegated modal trigger for progressive-enhanced YouTube links
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-youtube-id]");
    if (!trigger) return;
    if (trigger.tagName === "A" && !isPlainLeftClick(e)) return;
    e.preventDefault();
    const ytId = trigger.dataset.youtubeId;
    const ytUrl = trigger.getAttribute("href") || trigger.dataset.youtubeUrl || "";
    const title = trigger.dataset.modalTitle || trigger.getAttribute("aria-label") || "Noisy West Monsters";
    openVideoModal(title, ytId, ytUrl);
  });

  // 1. Scroll progress (GPU scaleX via rAF), header state, section reveal & mobile drawer
  const header = document.getElementById("site-header");
  const progress = document.getElementById("scroll-progress");
  const nav = document.getElementById("header-nav");
  const burger = document.getElementById("nav-burger");
  const backdrop = document.getElementById("drawer-backdrop");

  let scrollTicking = false;
  function updateScroll() {
    scrollTicking = false;
    header.classList.toggle("is-scrolled", window.scrollY > 36);
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }
  window.addEventListener(
    "scroll",
    () => {
      if (!scrollTicking) {
        scrollTicking = true;
        window.requestAnimationFrame(updateScroll);
      }
    },
    { passive: true }
  );
  updateScroll();

  function setDrawer(open, restoreFocus) {
    nav.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    document.body.classList.toggle("drawer-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.textContent = open ? "CLOSE" : "MENU";
    if (!open && restoreFocus) {
      burger.focus();
    }
  }
  burger.addEventListener("click", () => setDrawer(!nav.classList.contains("open"), false));
  backdrop.addEventListener("click", () => setDrawer(false, true));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setDrawer(false, false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) setDrawer(false, true);
  });

  // Staggered section reveal
  const revealEls = document.querySelectorAll("[data-reveal]");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const revObs = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.04, rootMargin: "0px 0px -20px 0px" }
    );
    revealEls.forEach((el) => revObs.observe(el));
  }

  // Active section tracking
  const sections = ["news", "videos", "discography", "members", "biography"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  if ("IntersectionObserver" in window) {
    const navObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            nav.querySelectorAll("[data-nav]").forEach((a) => {
              a.classList.toggle("is-current", a.dataset.nav === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );
    sections.forEach((s) => navObs.observe(s));
  }

  // 2. VIDEOS THEATER (progressive enhancement over static HTML)
  let activeVideoId = data.videos[0].id;
  const mvTheater = document.getElementById("mv-theater");
  const mvStrip = document.getElementById("mv-strip");

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderActiveVideo() {
    const v = data.videos.find((x) => x.id === activeVideoId) || data.videos[0];
    mvTheater.innerHTML = `
      <a class="mv-stage-thumb" id="mv-stage-play" href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer" data-youtube-id="${escapeHtml(v.youtubeId)}" data-modal-title="${escapeHtml(v.fullTitle)}" aria-label="${escapeHtml(v.title)}を再生">
        <img src="${escapeHtml(v.thumb)}" alt="${escapeHtml(v.fullTitle)}" decoding="async" />
        <div class="mv-stage-play"><span class="mv-play-pill">${ICON_PLAY}<span>PLAY (${escapeHtml(v.duration)})</span></span></div>
      </a>
      <div class="mv-stage-info">
        <div class="mv-meta-row">
          <span>${escapeHtml(v.published)}</span>
          <span>${escapeHtml(v.duration)}</span>
          <span>${escapeHtml(v.release)}</span>
        </div>
        <h3>${escapeHtml(v.title)}</h3>
        <p>${escapeHtml(v.summary)}</p>
        <div class="mv-info-actions">
          <a class="btn-gold" id="mv-info-play" href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer" data-youtube-id="${escapeHtml(v.youtubeId)}" data-modal-title="${escapeHtml(v.fullTitle)}">${ICON_PLAY}<span>再生</span></a>
          <a class="mv-ext-link" href="${escapeHtml(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
          ${v.originalUrl ? `<a class="mv-ext-link" href="${escapeHtml(v.originalUrl)}" target="_blank" rel="noopener noreferrer">Original ↗</a>` : ""}
        </div>
      </div>
    `;

    mvStrip.querySelectorAll("[data-vid]").forEach((btn) => {
      const active = btn.dataset.vid === activeVideoId;
      btn.setAttribute("aria-pressed", String(active));
      const card = btn.closest(".mv-pick");
      if (card) card.classList.toggle("is-active", active);
    });
  }

  mvStrip.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vid]");
    if (!b) return;
    if (e.target.closest("a")) return;
    const hadFocus = document.activeElement === b;
    activeVideoId = b.dataset.vid;
    renderActiveVideo();
    if (hadFocus) {
      const next = mvStrip.querySelector(".mv-pick.is-active [data-vid]");
      if (next) next.focus({ preventScroll: true });
    }
  });

  // 3. DISCOGRAPHY TABS (all release panels exist statically in HTML)
  let activeRelId = data.releases[0].id;
  const swEl = document.getElementById("release-switcher");
  const discPanels = document.querySelectorAll("[data-release-panel]");

  function syncDiscographyTabs() {
    swEl.querySelectorAll("[data-rid]").forEach((btn) => {
      const active = btn.dataset.rid === activeRelId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    discPanels.forEach((panel) => {
      panel.hidden = panel.dataset.releasePanel !== activeRelId;
    });
  }

  swEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rid]");
    if (!b) return;
    const hadFocus = document.activeElement === b;
    activeRelId = b.dataset.rid;
    syncDiscographyTabs();
    if (hadFocus) {
      const next = swEl.querySelector(".is-active");
      if (next) next.focus({ preventScroll: true });
    }
  });
  syncDiscographyTabs();

  // 4. MEMBERS & IN-PLACE PICKUP CAROUSEL (all member panels exist statically in HTML)
  let activeMemId = data.members[0].id;
  const pGrid = document.getElementById("portrait-grid");
  const memberPanels = document.querySelectorAll("[data-member-panel]");
  const memberSlideIndex = new Map();

  function getMemberById(id) {
    return data.members.find((x) => x.id === id) || data.members[0];
  }

  function getMemberGallery(m) {
    return m.gallery && m.gallery.length ? m.gallery : [{ src: m.promoImage, label: m.name, fit: "cover" }];
  }

  function updatePanelSlide(panel, nextIdx) {
    const memId = panel.dataset.memberPanel;
    const m = getMemberById(memId);
    const gallery = getMemberGallery(m);
    const idx = ((nextIdx % gallery.length) + gallery.length) % gallery.length;
    memberSlideIndex.set(memId, idx);
    const item = gallery[idx];
    const numStr = `${String(idx + 1).padStart(2, "0")} / ${String(gallery.length).padStart(2, "0")}`;

    const stageImg = panel.querySelector(".mi-carousel-stage img");
    const countEl = panel.querySelector(".mi-count");
    const labelEl = panel.querySelector(".mi-label");
    const thumbsWrap = panel.querySelector(".mi-thumbs");

    if (stageImg) {
      stageImg.src = item.src;
      stageImg.alt = `${m.name} — ${item.label}`;
      stageImg.className = item.fit === "contain" ? "fit-contain" : "fit-cover";
    }
    if (countEl) countEl.textContent = numStr;
    if (labelEl) labelEl.textContent = item.label;

    if (thumbsWrap) {
      const thumbs = thumbsWrap.querySelectorAll(".mi-thumb");
      thumbs.forEach((btn, i) => {
        const active = i === idx;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      const activeThumb = thumbs[idx];
      if (activeThumb) {
        const left = activeThumb.offsetLeft - thumbsWrap.clientWidth / 2 + activeThumb.clientWidth / 2;
        thumbsWrap.scrollLeft = Math.max(0, left);
      }
    }
  }

  memberPanels.forEach((panel) => {
    const memId = panel.dataset.memberPanel;
    memberSlideIndex.set(memId, 0);
    panel.setAttribute("tabindex", "0");

    panel.addEventListener("click", (e) => {
      const cur = memberSlideIndex.get(memId) || 0;
      if (e.target.closest(".mi-prev")) {
        updatePanelSlide(panel, cur - 1);
      } else if (e.target.closest(".mi-next")) {
        updatePanelSlide(panel, cur + 1);
      } else {
        const th = e.target.closest("[data-sidx]");
        if (th) {
          updatePanelSlide(panel, Number(th.dataset.sidx));
        }
      }
    });

    panel.addEventListener("keydown", (e) => {
      const cur = memberSlideIndex.get(memId) || 0;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        updatePanelSlide(panel, cur - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        updatePanelSlide(panel, cur + 1);
      }
    });

    const stage = panel.querySelector(".mi-carousel-stage");
    if (stage) {
      let touchStartX = 0;
      let touchStartY = 0;
      stage.addEventListener(
        "touchstart",
        (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
          }
        },
        { passive: true }
      );
      stage.addEventListener(
        "touchend",
        (e) => {
          if (e.changedTouches.length !== 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            const cur = memberSlideIndex.get(memId) || 0;
            updatePanelSlide(panel, dx < 0 ? cur + 1 : cur - 1);
          }
        },
        { passive: true }
      );
    }
  });

  function syncMemberTabs() {
    pGrid.querySelectorAll("[data-mid]").forEach((btn) => {
      const active = btn.dataset.mid === activeMemId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    memberPanels.forEach((panel) => {
      panel.hidden = panel.dataset.memberPanel !== activeMemId;
    });
  }

  pGrid.addEventListener("click", (e) => {
    const c = e.target.closest("[data-mid]");
    if (!c) return;
    const hadFocus = document.activeElement === c;
    activeMemId = c.dataset.mid;
    syncMemberTabs();
    if (hadFocus) {
      const next = pGrid.querySelector(".is-active");
      if (next) next.focus({ preventScroll: true });
    }
  });
  syncMemberTabs();
})();
