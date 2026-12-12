/* Personal site interactions: theme, navigation, reading, small utilities. */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("has-site-js");

  /* Theme ---------------------------------------------------------------- */
  var themeMeta = document.getElementById("theme-color-meta");
  var themeToggle = document.getElementById("theme-toggle");
  var systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  var explicitTheme = false;
  try {
    var savedTheme = localStorage.getItem("theme");
    explicitTheme = savedTheme === "light" || savedTheme === "dark";
  } catch (error) {}

  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.content = theme === "dark" ? "#151915" : "#f9f8f4";
    if (themeToggle) themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  }

  setTheme(root.getAttribute("data-theme") || "light");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      explicitTheme = true;
      setTheme(next);
      try { localStorage.setItem("theme", next); } catch (error) {}
    });
  }
  systemTheme.addEventListener("change", function (event) {
    if (!explicitTheme) setTheme(event.matches ? "dark" : "light");
  });

  /* Header state and article reading progress ----------------------------- */
  var header = document.getElementById("site-header");
  var bar = document.getElementById("progress-bar");
  var noteContent = document.getElementById("note-content");
  var nav = document.getElementById("site-nav");
  var navSections = nav ? Array.from(nav.querySelectorAll('a[href*="#"]')).map(function (link) {
    return { link: link, section: document.getElementById(link.hash.slice(1)) };
  }).filter(function (item) { return item.section; }) : [];

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      var y = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", y > 8);
      if (bar && noteContent) {
        var article = noteContent.getBoundingClientRect();
        var start = header ? header.offsetHeight : 0;
        var percentage = Math.max(0, Math.min(100, (start - article.top) / article.height * 100));
        bar.style.width = percentage.toFixed(2) + "%";
      }
      var active = null;
      navSections.forEach(function (item) {
        if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.32) active = item;
      });
      if (navSections.length && y > 8 && y + window.innerHeight >= root.scrollHeight - 4) {
        active = navSections[navSections.length - 1];
      }
      navSections.forEach(function (item) {
        if (item === active) item.link.setAttribute("aria-current", "location");
        else item.link.removeAttribute("aria-current");
      });
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* Mobile navigation ---------------------------------------------------- */
  var navToggle = document.getElementById("nav-toggle");
  var navLabel = navToggle ? navToggle.querySelector(".nav-toggle__label") : null;
  if (navToggle && nav) {
    var setNavOpen = function (open) {
      nav.classList.toggle("is-open", open);
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (navLabel) {
        var attr = open ? "data-label-open" : "data-label-closed";
        navLabel.textContent = navToggle.getAttribute(attr);
      }
    };
    navToggle.addEventListener("click", function () {
      setNavOpen(!nav.classList.contains("is-open"));
    });
    nav.addEventListener("click", function (event) {
      var link = event.target.closest("a");
      if (!link || !nav.classList.contains("is-open")) return;
      setNavOpen(false);
      if (link.pathname === location.pathname && link.hash) {
        var section = document.getElementById(link.hash.slice(1));
        if (section) section.focus({ preventScroll: true });
      }
    });
    window.matchMedia("(max-width: 760px)").addEventListener("change", function () {
      setNavOpen(false);
    });
    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(event.target) || navToggle.contains(event.target)) return;
      setNavOpen(false);
    });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });
  }

  /* Project and manuscript links can open a collapsed project. ----------- */
  if (document.querySelector(".home")) {
    function openLinkedProject() {
      var id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch (error) { return; }
      var target = document.getElementById(id);
      var project = target && target.closest("details.project-item");
      if (!project || project.open) return;
      project.open = true;
      target.scrollIntoView();
    }
    window.addEventListener("hashchange", openLinkedProject);
    openLinkedProject();

    var languageLink = document.querySelector(".lang-switch");
    if (languageLink) {
      var translatedHome = new URL(languageLink.href);
      var syncLanguageLink = function () {
        translatedHome.hash = location.hash;
        languageLink.href = translatedHome.href;
      };
      window.addEventListener("hashchange", syncLanguageLink);
      syncLanguageLink();
    }
  }

  /* Toast ---------------------------------------------------------------- */
  var toast;
  var toastTimer;
  function showToast(message) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  /* Copy email ----------------------------------------------------------- */
  document.querySelectorAll("[data-copy-email]").forEach(function (button) {
    button.addEventListener("click", async function () {
      var email = button.getAttribute("data-copy-email");
      try {
        await navigator.clipboard.writeText(email);
        showToast(button.getAttribute("data-copy-label") + email);
      } catch (error) {
        var link = button.closest(".contact-panel").querySelector(".contact-panel__email");
        var range = document.createRange();
        range.selectNodeContents(link);
        var selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        showToast(button.getAttribute("data-copy-error"));
      }
    });
  });

  /* Print ---------------------------------------------------------------- */
  document.querySelectorAll("[data-print]").forEach(function (button) {
    button.addEventListener("click", function () { window.print(); });
  });

  /* Filterable lists (notes by topic, library by type) ------------------- */
  document.querySelectorAll("[data-filter-bar]").forEach(function (bar) {
    var scope = bar.closest("[data-filter-scope]") || document;
    var items = Array.prototype.slice.call(scope.querySelectorAll("[data-filter-item]"));
    var countEl = scope.querySelector("[data-filter-count]");
    var emptyEl = scope.querySelector("[data-filter-empty]");
    var chips = Array.prototype.slice.call(bar.querySelectorAll("[data-filter]"));
    var param = bar.getAttribute("data-filter-param") || "tag";
    var noun = bar.getAttribute("data-filter-noun") || "item";
    var nounMany = bar.getAttribute("data-filter-noun-many") || (noun + "s");

    var applyFilter = function (value, remember) {
      var visible = 0;
      items.forEach(function (item) {
        var tags = (item.getAttribute("data-filter-tags") || "").split(" ").filter(Boolean);
        var show = value === "all" || tags.indexOf(value) !== -1;
        item.hidden = !show;
        if (show) visible += 1;
      });
      chips.forEach(function (chip) {
        var active = chip.getAttribute("data-filter") === value;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (emptyEl) emptyEl.hidden = visible !== 0;
      if (countEl) countEl.textContent = visible + " " + (visible === 1 ? noun : nounMany);
      if (remember) {
        var url = new URL(window.location.href);
        if (value === "all") url.searchParams.delete(param);
        else url.searchParams.set(param, value);
        window.history.replaceState({}, "", url);
      }
    };

    bar.addEventListener("click", function (event) {
      var chip = event.target.closest("[data-filter]");
      if (!chip) return;
      applyFilter(chip.getAttribute("data-filter"), true);
    });

    var requested = new URLSearchParams(window.location.search).get(param);
    if (requested && chips.some(function (chip) { return chip.getAttribute("data-filter") === requested; })) {
      applyFilter(requested, false);
    }
  });

  /* Notes: table of contents --------------------------------------------- */
  var toc = document.querySelector("[data-toc]");
  var tocNav = document.querySelector("[data-toc-nav]");
  if (toc && tocNav && noteContent) {
    var headings = Array.prototype.slice.call(noteContent.querySelectorAll("h2, h3"));
    if (headings.length >= 3) {
      var tocLinks = headings.map(function (heading, index) {
        if (!heading.id) heading.id = "section-" + (index + 1);
        var link = document.createElement("a");
        link.className = "note-toc__link" + (heading.tagName === "H3" ? " note-toc__link--h3" : "");
        link.href = "#" + heading.id;
        link.textContent = heading.textContent;
        tocNav.appendChild(link);
        return link;
      });
      toc.hidden = false;

      var setActiveHeading = function () {
        var current = null;
        headings.forEach(function (heading) {
          if (heading.getBoundingClientRect().top <= window.innerHeight * 0.35) current = heading;
        });
        tocLinks.forEach(function (link) {
          link.classList.toggle("is-active", !!current && link.getAttribute("href") === "#" + current.id);
        });
      };
      var tocTick = false;
      window.addEventListener("scroll", function () {
        if (tocTick) return;
        tocTick = true;
        window.requestAnimationFrame(function () { setActiveHeading(); tocTick = false; });
      }, { passive: true });
      setActiveHeading();
    }
  }
})();
