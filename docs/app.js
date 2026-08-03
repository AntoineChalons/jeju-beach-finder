(function () {
  "use strict";

  /* ---------------------------------------------------------
   * Theme
   * --------------------------------------------------------- */
  var root = document.documentElement;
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
      currentTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"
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

  applyTheme();

  /* ---------------------------------------------------------
   * Mobile sidebar toggle
   * --------------------------------------------------------- */
  var sidebar = document.getElementById("sidebar");
  var sidebarToggle = document.getElementById("sidebarToggle");
  sidebarToggle.addEventListener("click", function () {
    sidebar.classList.toggle("open");
  });
  document.addEventListener("click", function (e) {
    if (
      sidebar.classList.contains("open") &&
      !sidebar.contains(e.target) &&
      !sidebarToggle.contains(e.target)
    ) {
      sidebar.classList.remove("open");
    }
  });

  /* ---------------------------------------------------------
   * Filter state
   * --------------------------------------------------------- */
  var state = {
    region: "All",
    criteria: {}, // key -> boolean (checked)
    sort: { key: "name", dir: "asc" },
  };
  CRITERIA.forEach(function (c) {
    state.criteria[c.key] = false;
  });

  function selectedCriteriaKeys() {
    return CRITERIA.filter(function (c) {
      return state.criteria[c.key];
    }).map(function (c) {
      return c.key;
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
   * Render: criteria checkboxes
   * --------------------------------------------------------- */
  var criteriaListEl = document.getElementById("criteriaList");

  CRITERIA.forEach(function (c) {
    var label = document.createElement("label");
    label.className = "checkbox-item";
    label.innerHTML =
      '<input type="checkbox" data-testid="checkbox-' + c.key + '" />' +
      '<span class="crit-icon"><i data-lucide="' + c.icon + '"></i></span>' +
      '<span class="crit-label">' + c.label + "</span>";
    var input = label.querySelector("input");
    input.addEventListener("change", function () {
      state.criteria[c.key] = input.checked;
      update();
    });
    criteriaListEl.appendChild(label);
  });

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
    CRITERIA.forEach(function (c) {
      state.criteria[c.key] = false;
    });
    document.querySelector('input[name="region"][value="All"]').checked = true;
    criteriaListEl.querySelectorAll("input").forEach(function (i) {
      i.checked = false;
    });
    update();
  }

  /* ---------------------------------------------------------
   * Map legend
   * --------------------------------------------------------- */
  var REGION_COLORS = {
    North: "#3C6FA0",
    East: "#0E7C86",
    South: "#DE6A3C",
    West: "#7C5AC0",
  };

  var legendEl = document.getElementById("mapLegend");
  REGIONS.forEach(function (r) {
    var item = document.createElement("span");
    item.className = "legend-item";
    item.innerHTML =
      '<span class="legend-dot" style="background:' + REGION_COLORS[r] + '"></span>' + r;
    legendEl.appendChild(item);
  });

  /* ---------------------------------------------------------
   * Map (MapLibre GL JS + OpenFreeMap)
   * --------------------------------------------------------- */
  var map = new maplibregl.Map({
    container: "map",
    style: "https://tiles.openfreemap.org/styles/positron",
    center: [126.55, 33.38],
    zoom: 9.6,
    attributionControl: true,
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

  var markers = {};

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function buildPopupHtml(beach) {
    var keys = selectedCriteriaKeys();
    var tagKeys = keys.length ? keys : CRITERIA.filter(function (c) { return beach[c.key]; }).map(function (c) { return c.key; });
    var tags = tagKeys
      .slice(0, 6)
      .map(function (key) {
        var c = CRITERIA.filter(function (cc) { return cc.key === key; })[0];
        return '<span class="popup-tag">' + c.label + "</span>";
      })
      .join("");
    return (
      '<a class="popup-title" href="' + beach.naverUrl + '" target="_blank" rel="noopener">' +
      escapeHtml(beach.name) +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg></a>' +
      '<div class="popup-kr">' + escapeHtml(beach.nameKr) + " · " + beach.region + " coast</div>" +
      '<p class="popup-blurb">' + escapeHtml(beach.blurb) + "</p>" +
      '<div class="popup-tags">' + tags + "</div>" +
      '<a class="popup-link" href="' + beach.naverUrl + '" target="_blank" rel="noopener">' +
      'View on Naver Map <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7M8 7h9v9"/></svg></a>' +
      (beach.sourceUrl
        ? '<span class="popup-source">Source: <a href="' + beach.sourceUrl + '" target="_blank" rel="noopener">reference</a></span>'
        : "")
    );
  }

  function createMarkers() {
    BEACHES.forEach(function (beach) {
      var el = document.createElement("div");
      el.className = "beach-marker";
      el.style.background = REGION_COLORS[beach.region] || "#0E7C86";
      el.setAttribute("data-testid", "marker-" + beach.id);

      var popup = new maplibregl.Popup({ offset: 14, maxWidth: "260px" }).setHTML(
        buildPopupHtml(beach)
      );

      var marker = new maplibregl.Marker({ element: el })
        .setLngLat([beach.lng, beach.lat])
        .setPopup(popup)
        .addTo(map);

      el.addEventListener("click", function () {
        popup.on("open", function () {
          var titleLink = document.querySelector(".maplibregl-popup .popup-title");
          // popup content already has its own click-through link; nothing extra needed
        });
      });

      markers[beach.id] = marker;
    });
  }

  function updateMapMarkers(filtered) {
    var visibleIds = {};
    filtered.forEach(function (b) {
      visibleIds[b.id] = true;
    });

    Object.keys(markers).forEach(function (id) {
      var marker = markers[id];
      var el = marker.getElement();
      if (visibleIds[id]) {
        el.style.display = "";
        // refresh popup content to reflect current filter emphasis
        var beach = BEACHES.filter(function (b) { return b.id === id; })[0];
        marker.getPopup().setHTML(buildPopupHtml(beach));
      } else {
        el.style.display = "none";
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
    filtered.forEach(function (b) {
      bounds.extend([b.lng, b.lat]);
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
   * Table
   * --------------------------------------------------------- */
  var COLUMNS = [
    { key: "name", label: "Beach", sortable: true },
    { key: "region", label: "Coast", sortable: true },
  ].concat(
    CRITERIA.map(function (c) {
      return { key: c.key, label: c.label, sortable: true, icon: c.icon, bool: true };
    })
  ).concat([{ key: "match", label: "Match", sortable: true }]);

  var headRow = document.getElementById("tableHeadRow");
  var tableBody = document.getElementById("tableBody");

  COLUMNS.forEach(function (col) {
    var th = document.createElement("th");
    th.setAttribute("data-sort-key", col.key);
    th.setAttribute("data-testid", "th-" + col.key);
    var inner = document.createElement("span");
    inner.className = "th-inner";
    var labelSpan = document.createElement("span");
    labelSpan.textContent = col.bool ? shortLabel(col.label) : col.label;
    inner.appendChild(labelSpan);
    var arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    arrow.setAttribute("class", "sort-arrow");
    arrow.setAttribute("viewBox", "0 0 24 24");
    arrow.setAttribute("fill", "none");
    arrow.setAttribute("stroke", "currentColor");
    arrow.setAttribute("stroke-width", "2.5");
    arrow.innerHTML = '<path d="M6 9l6 6 6-6"/>';
    inner.appendChild(arrow);
    th.appendChild(inner);
    th.addEventListener("click", function () {
      setSort(col.key);
    });
    headRow.appendChild(th);
  });

  function shortLabel(label) {
    var map = {
      Sand: "Sand",
      "Good for photos": "Photos",
      "Good for snorkeling": "Snorkel",
      Surfing: "Surf",
      "Cafes nearby": "Cafes",
      "Free parking nearby": "Parking",
      "Easy for young children": "Kids",
      "Free public showers": "Showers",
      "Sun beds available": "Sun beds",
      "Good for windsurfing": "Windsurf",
      "Good for kite surfing": "Kitesurf",
      "No lifeguard": "No lifeguard",
    };
    return map[label] || label;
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
    if (key === "match") return matchCount(beach, selectedKeys.length ? selectedKeys : CRITERIA.map(function (c) { return c.key; }));
    if (key === "name") return beach.name.toLowerCase();
    if (key === "region") return beach.region;
    return beach[key] ? 1 : 0;
  }

  function renderTable(filteredSet) {
    var selectedKeys = selectedCriteriaKeys();
    var rows = BEACHES.slice();
    var dir = state.sort.dir === "asc" ? 1 : -1;
    rows.sort(function (a, b) {
      var va = sortValue(a, state.sort.key, selectedKeys);
      var vb = sortValue(b, state.sort.key, selectedKeys);
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return a.name.localeCompare(b.name);
    });

    tableBody.innerHTML = "";
    rows.forEach(function (beach) {
      var tr = document.createElement("tr");
      tr.setAttribute("data-testid", "row-beach-" + beach.id);
      if (!filteredSet[beach.id]) tr.classList.add("no-match");

      var tdName = document.createElement("td");
      tdName.innerHTML =
        '<div class="cell-name"><a href="' + beach.naverUrl + '" target="_blank" rel="noopener" data-testid="link-beach-' + beach.id + '">' +
        escapeHtml(beach.name) + EXTERNAL_SVG + "</a><small>" + escapeHtml(beach.nameKr) + "</small></div>";
      tr.appendChild(tdName);

      var tdRegion = document.createElement("td");
      tdRegion.innerHTML = '<span class="region-pill region-' + beach.region + '">' + beach.region + "</span>";
      tr.appendChild(tdRegion);

      CRITERIA.forEach(function (c) {
        var td = document.createElement("td");
        td.innerHTML = beach[c.key]
          ? '<span class="bool-yes">' + CHECK_SVG + "</span>"
          : '<span class="bool-no">' + CROSS_SVG + "</span>";
        tr.appendChild(td);
      });

      var tdMatch = document.createElement("td");
      var mc = matchCount(beach, selectedKeys.length ? selectedKeys : CRITERIA.map(function (c) { return c.key; }));
      tdMatch.innerHTML = selectedKeys.length
        ? '<span class="match-score">' + mc + "/" + selectedKeys.length + "</span>"
        : '<span class="match-score">' + mc + "/" + CRITERIA.length + "</span>";
      tr.appendChild(tdMatch);

      tableBody.appendChild(tr);
    });

    headRow.querySelectorAll("th").forEach(function (th) {
      var key = th.getAttribute("data-sort-key");
      th.setAttribute(
        "aria-sort",
        key === state.sort.key ? (state.sort.dir === "asc" ? "ascending" : "descending") : "none"
      );
    });

    var visibleCount = Object.keys(filteredSet).length;
    document.getElementById("tableEmpty").hidden = visibleCount > 0;
  }

  /* ---------------------------------------------------------
   * Recommendation engine
   * --------------------------------------------------------- */
  var recommendCards = document.getElementById("recommendCards");
  var recommendSub = document.getElementById("recommendSub");

  function renderRecommendations() {
    var selectedKeys = selectedCriteriaKeys();
    var pool = BEACHES.filter(regionMatches);

    if (pool.length === 0) {
      recommendCards.innerHTML = '<p class="rec-empty">No beaches on this coast yet — try "All coasts".</p>';
      return;
    }

    var ranked = pool
      .map(function (beach) {
        var score = selectedKeys.length
          ? matchCount(beach, selectedKeys)
          : matchCount(beach, CRITERIA.map(function (c) { return c.key; }));
        return { beach: beach, score: score };
      })
      .sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.beach.name.localeCompare(b.beach.name);
      })
      .slice(0, 3);

    recommendSub.textContent = selectedKeys.length
      ? "Ranked by how many of your " + selectedKeys.length + " selected criteria each beach matches" +
        (state.region !== "All" ? " on the " + state.region + " coast." : ".")
      : "No criteria selected yet — showing the most well-rounded beaches" +
        (state.region !== "All" ? " on the " + state.region + " coast." : " island-wide.");

    recommendCards.innerHTML = "";
    ranked.forEach(function (item, idx) {
      var beach = item.beach;
      var card = document.createElement("div");
      card.className = "rec-card" + (idx === 0 ? " rank-0" : "");
      card.setAttribute("data-testid", "card-recommendation-" + beach.id);

      var denom = selectedKeys.length || CRITERIA.length;
      var tagsHtml = (selectedKeys.length ? selectedKeys : CRITERIA.map(function (c) { return c.key; }))
        .map(function (key) {
          var c = CRITERIA.filter(function (cc) { return cc.key === key; })[0];
          var matched = beach[key];
          return '<span class="rec-tag' + (matched ? "" : " miss") + '">' + c.label + "</span>";
        })
        .join("");

      card.innerHTML =
        '<span class="rec-rank">#' + (idx + 1) + '</span>' +
        '<div class="rec-head"><a class="rec-name" href="' + beach.naverUrl + '" target="_blank" rel="noopener" data-testid="link-recommendation-' + beach.id + '">' +
        escapeHtml(beach.name) + '</a><span class="rec-score">' + item.score + "/" + denom + " match</span></div>" +
        '<span class="rec-region">' + beach.region + " coast</span>" +
        '<p class="rec-blurb">' + escapeHtml(beach.blurb) + "</p>" +
        '<div class="rec-tags">' + tagsHtml + "</div>";
      recommendCards.appendChild(card);
    });
  }

  /* ---------------------------------------------------------
   * Results summary
   * --------------------------------------------------------- */
  var resultsSummaryEl = document.getElementById("resultsSummary");

  function renderSummary(filteredCount) {
    resultsSummaryEl.innerHTML =
      "<strong>" + filteredCount + "</strong> of " + BEACHES.length + " beaches match your filters" +
      (state.region !== "All" ? " on the <strong>" + state.region + "</strong> coast" : "");
  }

  /* ---------------------------------------------------------
   * Master update
   * --------------------------------------------------------- */
  function update() {
    var filtered = BEACHES.filter(matchesFilters);
    var filteredSet = {};
    filtered.forEach(function (b) {
      filteredSet[b.id] = true;
    });

    renderSummary(filtered.length);
    renderTable(filteredSet);
    renderRecommendations();
    if (mapReady) updateMapMarkers(filtered);

    if (window.lucide) lucide.createIcons();
  }

  update();
  if (window.lucide) lucide.createIcons();
})();
