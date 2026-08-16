(function () {
  "use strict";

  /* ---------------------------------------------------------
   * Localization
   * --------------------------------------------------------- */
  var root = document.documentElement;
  var SUPPORTED_LOCALES = ["en", "zh-CN", "ja", "ko"];
  var LOCALE_NAMES = {
    en: "English",
    "zh-CN": "简体中文",
    ja: "日本語",
    ko: "한국어",
  };
  var LOCALE_CODES = {
    en: "EN",
    "zh-CN": "简",
    ja: "日",
    ko: "한",
  };

  function isSupportedLocale(locale) {
    return SUPPORTED_LOCALES.indexOf(locale) !== -1;
  }

  function browserLocale() {
    var languages = window.navigator.languages && window.navigator.languages.length
      ? window.navigator.languages
      : [window.navigator.language || "en"];

    for (var i = 0; i < languages.length; i += 1) {
      var language = String(languages[i]).toLowerCase();
      if (language.indexOf("zh") === 0) return "zh-CN";
      if (language.indexOf("ja") === 0) return "ja";
      if (language.indexOf("ko") === 0) return "ko";
      if (language.indexOf("en") === 0) return "en";
    }
    return "en";
  }

  function initialLocale() {
    var requested = new URLSearchParams(window.location.search).get("lang");
    return isSupportedLocale(requested) ? requested : browserLocale();
  }

  var currentLocale = initialLocale();

  function message(key, values) {
    var parts = key.split(".");
    var value = APP_TRANSLATIONS[currentLocale] || APP_TRANSLATIONS.en;
    var fallback = APP_TRANSLATIONS.en;

    parts.forEach(function (part) {
      value = value && value[part];
      fallback = fallback && fallback[part];
    });

    var text = typeof value === "string" ? value : fallback;
    if (typeof text !== "string") return key;

    return text.replace(/\{(\w+)\}/g, function (_, token) {
      return values && values[token] !== undefined ? values[token] : "{" + token + "}";
    });
  }

  function criterionLabel(criterion) {
    return message("criteria." + criterion.key);
  }

  function shortCriterionLabel(criterion) {
    return message("criteriaShort." + criterion.key);
  }

  function regionLabel(region) {
    return message("regions." + region);
  }

  function coastName(region) {
    return message("coastName", { region: regionLabel(region) });
  }

  function beachText(beach) {
    var translations = BEACH_TRANSLATIONS[beach.id] || {};
    var localized = translations[currentLocale] || {};
    return {
      name: localized.name || (currentLocale === "ko" ? beach.nameKr : beach.name),
      blurb: localized.blurb || beach.blurb,
    };
  }

  function applyStaticTranslations() {
    var values = {
      count: Array.isArray(window.BEACHES) ? window.BEACHES.length : 0,
    };
    root.lang = currentLocale;
    document.title = message("meta.title");
    document.querySelector('meta[name="description"]').setAttribute("content", message("meta.description"));

    document.querySelectorAll("[data-i18n]").forEach(function (element) {
      element.textContent = message(element.getAttribute("data-i18n"), values);
    });
    document.querySelectorAll("[data-i18n-aria-label]").forEach(function (element) {
      element.setAttribute("aria-label", message(element.getAttribute("data-i18n-aria-label")));
    });
  }

  /* ---------------------------------------------------------
   * Theme
   * --------------------------------------------------------- */
  var themeToggleBtn = document.querySelector("[data-theme-toggle]");

  function getInitialTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  var currentTheme = getInitialTheme();

  function renderThemeToggle() {
    themeToggleBtn.innerHTML =
      currentTheme === "dark"
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>';
    themeToggleBtn.setAttribute(
      "aria-label",
      currentTheme === "dark" ? message("theme.toLight") : message("theme.toDark")
    );
  }

  function applyTheme() {
    root.setAttribute("data-theme", currentTheme);
    renderThemeToggle();
  }

  themeToggleBtn.addEventListener("click", function () {
    currentTheme = currentTheme === "dark" ? "light" : "dark";
    applyTheme();
  });

  /* ---------------------------------------------------------
   * Language menu
   * --------------------------------------------------------- */
  var languageToggle = document.getElementById("languageToggle");
  var languageMenu = document.getElementById("languageMenu");
  var languageCode = document.getElementById("languageCode");

  function setLanguageMenu(open) {
    languageMenu.hidden = !open;
    languageToggle.setAttribute("aria-expanded", String(open));
  }

  function renderLanguagePicker() {
    languageCode.textContent = LOCALE_CODES[currentLocale];
    languageToggle.setAttribute(
      "aria-label",
      message("language.current", { language: LOCALE_NAMES[currentLocale] })
    );
    languageMenu.setAttribute("aria-label", message("language.choose"));
    languageMenu.querySelectorAll("[data-language]").forEach(function (button) {
      var active = button.getAttribute("data-language") === currentLocale;
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function updateLanguageUrl() {
    var url = new URL(window.location.href);
    url.searchParams.set("lang", currentLocale);
    window.history.replaceState({}, "", url);
  }

  languageToggle.addEventListener("click", function () {
    setLanguageMenu(languageMenu.hidden);
  });

  languageMenu.querySelectorAll("[data-language]").forEach(function (button) {
    button.addEventListener("click", function () {
      var locale = button.getAttribute("data-language");
      if (!isSupportedLocale(locale)) return;
      currentLocale = locale;
      updateLanguageUrl();
      applyStaticTranslations();
      renderThemeToggle();
      renderLanguagePicker();
      renderCriteria();
      renderLegend();
      renderTableHeader();
      update();
      setLanguageMenu(false);
      languageToggle.focus();
    });
  });

  document.addEventListener("click", function (event) {
    if (!languageMenu.hidden && !languageMenu.parentElement.contains(event.target)) {
      setLanguageMenu(false);
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !languageMenu.hidden) {
      setLanguageMenu(false);
      languageToggle.focus();
    }
  });

  applyStaticTranslations();
  applyTheme();
  renderLanguagePicker();

  /* ---------------------------------------------------------
   * Mobile sidebar toggle
   * --------------------------------------------------------- */
  var sidebar = document.getElementById("sidebar");
  var sidebarToggle = document.getElementById("sidebarToggle");
  sidebarToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
  });
  document.addEventListener("click", function (event) {
    if (
      sidebar.classList.contains("open") &&
      !sidebar.contains(event.target) &&
      !sidebarToggle.contains(event.target)
    ) {
      sidebar.classList.remove("open");
    }
  });

  /* ---------------------------------------------------------
   * Filter state
   * --------------------------------------------------------- */
  var state = {
    region: "All",
    criteria: {},
    sort: { key: "name", dir: "asc" },
  };
  CRITERIA.forEach(function (criterion) {
    state.criteria[criterion.key] = false;
  });

  function selectedCriteriaKeys() {
    return CRITERIA.filter(function (criterion) {
      return state.criteria[criterion.key];
    }).map(function (criterion) {
      return criterion.key;
    });
  }

  function matchesFilters(beach) {
    if (state.region !== "All" && beach.region !== state.region) return false;
    return selectedCriteriaKeys().every(function (key) {
      return beach[key] === true;
    });
  }

  function matchCount(beach, keys) {
    return keys.filter(function (key) {
      return beach[key] === true;
    }).length;
  }

  function regionMatches(beach) {
    return state.region === "All" || beach.region === state.region;
  }

  /* ---------------------------------------------------------
   * Criteria controls
   * --------------------------------------------------------- */
  var criteriaListEl = document.getElementById("criteriaList");

  function renderCriteria() {
    criteriaListEl.innerHTML = "";
    CRITERIA.forEach(function (criterion) {
      var label = document.createElement("label");
      label.className = "checkbox-item";
      label.innerHTML =
        '<input type="checkbox" data-testid="checkbox-' + criterion.key + '" />' +
        '<span class="crit-icon"><i data-lucide="' + criterion.icon + '"></i></span>' +
        '<span class="crit-label">' + criterionLabel(criterion) + "</span>";
      var input = label.querySelector("input");
      input.checked = state.criteria[criterion.key];
      input.addEventListener("change", function () {
        state.criteria[criterion.key] = input.checked;
        update();
      });
      criteriaListEl.appendChild(label);
    });
  }

  document.querySelectorAll('input[name="region"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      if (radio.checked) {
        state.region = radio.value;
        update();
      }
    });
  });

  document.getElementById("resetBtn").addEventListener("click", resetFilters);
  document.getElementById("mapEmptyReset").addEventListener("click", resetFilters);

  function resetFilters() {
    state.region = "All";
    CRITERIA.forEach(function (criterion) {
      state.criteria[criterion.key] = false;
    });
    document.querySelector('input[name="region"][value="All"]').checked = true;
    renderCriteria();
    update();
  }

  /* ---------------------------------------------------------
   * Map legend and map
   * --------------------------------------------------------- */
  var REGION_COLORS = {
    North: "#3C6FA0",
    East: "#0E7C86",
    South: "#DE6A3C",
    West: "#7C5AC0",
  };
  var legendEl = document.getElementById("mapLegend");

  function renderLegend() {
    legendEl.innerHTML = "";
    REGIONS.forEach(function (region) {
      var item = document.createElement("span");
      item.className = "legend-item";
      item.innerHTML =
        '<span class="legend-dot" style="background:' + REGION_COLORS[region] + '"></span>' +
        regionLabel(region);
      legendEl.appendChild(item);
    });
  }

  var map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/positron",
    center: [126.55, 33.38],
    zoom: 9.6,
    attributionControl: true,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
  var markers = {};

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
  }

  function buildPopupHtml(beach) {
    var display = beachText(beach);
    var keys = selectedCriteriaKeys();
    var tagKeys = keys.length
      ? keys
      : CRITERIA.filter(function (criterion) { return beach[criterion.key]; }).map(function (criterion) { return criterion.key; });
    var tags = tagKeys
      .slice(0, 6)
      .map(function (key) {
        var criterion = CRITERIA.filter(function (item) { return item.key === key; })[0];
        return '<span class="popup-tag">' + escapeHtml(criterionLabel(criterion)) + "</span>";
      })
      .join("");

    return (
      '<a class="popup-title" href="' + beach.naverUrl + '" target="_blank" rel="noopener">' +
      escapeHtml(display.name) +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg></a>' +
      '<div class="popup-kr">' + escapeHtml(beach.nameKr) + " · " + escapeHtml(coastName(beach.region)) + "</div>" +
      '<p class="popup-blurb">' + escapeHtml(display.blurb) + "</p>" +
      '<div class="popup-tags">' + tags + "</div>" +
      '<a class="popup-link" href="' + beach.naverUrl + '" target="_blank" rel="noopener">' +
      escapeHtml(message("map.viewNaver")) +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg></a>' +
      (beach.sourceUrl
        ? '<span class="popup-source">' + escapeHtml(message("map.source")) + ' <a href="' + beach.sourceUrl + '" target="_blank" rel="noopener">' + escapeHtml(message("map.reference")) + "</a></span>"
        : "")
    );
  }

  function createMarkers() {
    BEACHES.forEach(function (beach) {
      var element = document.createElement("div");
      element.className = "beach-marker";
      element.style.background = REGION_COLORS[beach.region] || "#0E7C86";
      element.setAttribute("data-testid", "marker-" + beach.id);

      var popup = new maplibregl.Popup({ offset: 14, maxWidth: "260px" }).setHTML(buildPopupHtml(beach));
      markers[beach.id] = new maplibregl.Marker({ element: element })
        .setLngLat([beach.lng, beach.lat])
        .setPopup(popup)
        .addTo(map);
    });
  }

  function updateMapMarkers(filtered) {
    var visibleIds = {};
    filtered.forEach(function (beach) {
      visibleIds[beach.id] = true;
    });

    Object.keys(markers).forEach(function (id) {
      var marker = markers[id];
      marker.getElement().style.display = visibleIds[id] ? "" : "none";
      if (visibleIds[id]) {
        var beach = BEACHES.filter(function (item) { return item.id === id; })[0];
        marker.getPopup().setHTML(buildPopupHtml(beach));
      }
    });

    var mapEmpty = document.getElementById("mapEmpty");
    if (filtered.length === 0) {
      mapEmpty.hidden = false;
      return;
    }
    mapEmpty.hidden = true;

    if (filtered.length === 1) {
      map.easeTo({ center: [filtered[0].lng, filtered[0].lat], zoom: 12, duration: 500 });
      return;
    }

    var bounds = new maplibregl.LngLatBounds();
    filtered.forEach(function (beach) {
      bounds.extend([beach.lng, beach.lat]);
    });
    map.fitBounds(bounds, { padding: 56, duration: 500, maxZoom: 12.5 });
  }

  var mapReady = false;
  map.on("load", function () {
    createMarkers();
    mapReady = true;
    updateMapMarkers(BEACHES.filter(matchesFilters));
    if (window.lucide) lucide.createIcons();
  });

  /* ---------------------------------------------------------
   * Comparison table
   * --------------------------------------------------------- */
  var headRow = document.getElementById("tableHeadRow");
  var tableBody = document.getElementById("tableBody");

  function tableColumns() {
    return [
      { key: "name", label: message("table.beach"), sortable: true },
      { key: "region", label: message("table.coast"), sortable: true },
    ].concat(
      CRITERIA.map(function (criterion) {
        return {
          key: criterion.key,
          label: shortCriterionLabel(criterion),
          sortable: true,
          bool: true,
        };
      })
    ).concat([{ key: "match", label: message("table.match"), sortable: true }]);
  }

  function renderTableHeader() {
    headRow.innerHTML = "";
    tableColumns().forEach(function (column) {
      var th = document.createElement("th");
      th.setAttribute("data-sort-key", column.key);
      th.setAttribute("data-testid", "th-" + column.key);
      th.setAttribute("tabindex", "0");
      th.setAttribute("role", "button");
      var inner = document.createElement("span");
      inner.className = "th-inner";
      var label = document.createElement("span");
      label.textContent = column.label;
      inner.appendChild(label);
      var arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      arrow.setAttribute("class", "sort-arrow");
      arrow.setAttribute("viewBox", "0 0 24 24");
      arrow.setAttribute("fill", "none");
      arrow.setAttribute("stroke", "currentColor");
      arrow.setAttribute("stroke-width", "2.5");
      arrow.innerHTML = '<path d="M6 9l6 6 6-6"/>';
      inner.appendChild(arrow);
      th.appendChild(inner);
      th.addEventListener("click", function () { setSort(column.key); });
      th.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          setSort(column.key);
        }
      });
      headRow.appendChild(th);
    });
  }

  function setSort(key) {
    if (state.sort.key === key) {
      state.sort.dir = state.sort.dir === "asc" ? "desc" : "asc";
    } else {
      state.sort.key = key;
      state.sort.dir = key === "match" ? "desc" : "asc";
    }
    update();
  }

  var CHECK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  var CROSS_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var EXTERNAL_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg>';

  function sortValue(beach, key, selectedKeys) {
    if (key === "match") {
      return matchCount(beach, selectedKeys.length ? selectedKeys : CRITERIA.map(function (criterion) { return criterion.key; }));
    }
    if (key === "name") return beachText(beach).name.toLocaleLowerCase(currentLocale);
    if (key === "region") return regionLabel(beach.region);
    return beach[key] ? 1 : 0;
  }

  function renderTable(filteredSet) {
    var selectedKeys = selectedCriteriaKeys();
    var rows = BEACHES.slice();
    var direction = state.sort.dir === "asc" ? 1 : -1;
    rows.sort(function (a, b) {
      var aValue = sortValue(a, state.sort.key, selectedKeys);
      var bValue = sortValue(b, state.sort.key, selectedKeys);
      if (aValue < bValue) return -1 * direction;
      if (aValue > bValue) return 1 * direction;
      return beachText(a).name.localeCompare(beachText(b).name, currentLocale);
    });

    tableBody.innerHTML = "";
    rows.forEach(function (beach) {
      var display = beachText(beach);
      var row = document.createElement("tr");
      row.setAttribute("data-testid", "row-beach-" + beach.id);
      if (!filteredSet[beach.id]) row.classList.add("no-match");

      var nameCell = document.createElement("td");
      nameCell.innerHTML =
        '<div class="cell-name"><a href="' + beach.naverUrl + '" target="_blank" rel="noopener" data-testid="link-beach-' + beach.id + '">' +
        escapeHtml(display.name) + EXTERNAL_SVG + "</a><small>" + escapeHtml(beach.nameKr) + "</small></div>";
      row.appendChild(nameCell);

      var regionCell = document.createElement("td");
      regionCell.innerHTML =
        '<span class="region-pill region-' + beach.region + '">' + escapeHtml(regionLabel(beach.region)) + "</span>";
      row.appendChild(regionCell);

      CRITERIA.forEach(function (criterion) {
        var cell = document.createElement("td");
        cell.innerHTML = beach[criterion.key]
          ? '<span class="bool-yes">' + CHECK_SVG + "</span>"
          : '<span class="bool-no">' + CROSS_SVG + "</span>";
        row.appendChild(cell);
      });

      var matchCell = document.createElement("td");
      var total = selectedKeys.length || CRITERIA.length;
      var count = matchCount(beach, selectedKeys.length ? selectedKeys : CRITERIA.map(function (criterion) { return criterion.key; }));
      matchCell.innerHTML = '<span class="match-score">' + count + "/" + total + "</span>";
      row.appendChild(matchCell);
      tableBody.appendChild(row);
    });

    headRow.querySelectorAll("th").forEach(function (header) {
      var key = header.getAttribute("data-sort-key");
      header.setAttribute(
        "aria-sort",
        key === state.sort.key ? (state.sort.dir === "asc" ? "ascending" : "descending") : "none"
      );
    });
    document.getElementById("tableEmpty").hidden = Object.keys(filteredSet).length > 0;
  }

  /* ---------------------------------------------------------
   * Recommendation engine
   * --------------------------------------------------------- */
  var recommendCards = document.getElementById("recommendCards");
  var recommendSub = document.getElementById("recommendSub");

  function recommendationScope() {
    return state.region !== "All"
      ? message("recommendations.scopeRegion", { region: regionLabel(state.region) })
      : message("recommendations.scopeAll");
  }

  function renderRecommendations() {
    var selectedKeys = selectedCriteriaKeys();
    var pool = BEACHES.filter(regionMatches);
    if (pool.length === 0) {
      recommendCards.innerHTML = '<p class="rec-empty">' + escapeHtml(message("recommendations.empty")) + "</p>";
      return;
    }

    var allKeys = CRITERIA.map(function (criterion) { return criterion.key; });
    var ranked = pool
      .map(function (beach) {
        return { beach: beach, score: matchCount(beach, selectedKeys.length ? selectedKeys : allKeys) };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return beachText(a.beach).name.localeCompare(beachText(b.beach).name, currentLocale);
      })
      .slice(0, 3);

    recommendSub.textContent = selectedKeys.length
      ? message("recommendations.selected", { count: selectedKeys.length, scope: recommendationScope() })
      : message("recommendations.none", { scope: recommendationScope() });

    recommendCards.innerHTML = "";
    ranked.forEach(function (item, index) {
      var beach = item.beach;
      var display = beachText(beach);
      var denominator = selectedKeys.length || CRITERIA.length;
      var comparedKeys = selectedKeys.length ? selectedKeys : allKeys;
      var tags = comparedKeys
        .map(function (key) {
          var criterion = CRITERIA.filter(function (item) { return item.key === key; })[0];
          return '<span class="rec-tag' + (beach[key] ? "" : " miss") + '">' +
            escapeHtml(criterionLabel(criterion)) + "</span>";
        })
        .join("");

      var card = document.createElement("div");
      card.className = "rec-card" + (index === 0 ? " rank-0" : "");
      card.setAttribute("data-testid", "card-recommendation-" + beach.id);
      card.innerHTML =
        '<span class="rec-rank">#' + (index + 1) + "</span>" +
        '<div class="rec-head"><a class="rec-name" href="' + beach.naverUrl + '" target="_blank" rel="noopener" data-testid="link-recommendation-' + beach.id + '">' +
        escapeHtml(display.name) + '</a><span class="rec-score">' +
        escapeHtml(message("recommendations.score", { score: item.score, total: denominator })) + "</span></div>" +
        '<span class="rec-region">' + escapeHtml(coastName(beach.region)) + "</span>" +
        '<p class="rec-blurb">' + escapeHtml(display.blurb) + "</p>" +
        '<div class="rec-tags">' + tags + "</div>";
      recommendCards.appendChild(card);
    });
  }

  /* ---------------------------------------------------------
   * Results summary and master update
   * --------------------------------------------------------- */
  var resultsSummaryEl = document.getElementById("resultsSummary");

  function renderSummary(filteredCount) {
    var count = "<strong>" + filteredCount + "</strong>";
    resultsSummaryEl.innerHTML = state.region === "All"
      ? message("summary.all", { count: count, total: BEACHES.length })
      : message("summary.region", { count: count, total: BEACHES.length, region: regionLabel(state.region) });
  }

  function update() {
    var filtered = BEACHES.filter(matchesFilters);
    var filteredSet = {};
    filtered.forEach(function (beach) {
      filteredSet[beach.id] = true;
    });

    renderSummary(filtered.length);
    renderTable(filteredSet);
    renderRecommendations();
    if (mapReady) updateMapMarkers(filtered);
    if (window.lucide) lucide.createIcons();
  }

  renderCriteria();
  renderLegend();
  renderTableHeader();
  update();
  if (window.lucide) lucide.createIcons();
})();
