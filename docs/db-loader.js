(function () {
  "use strict";

  var DEFAULT_DATABASE_URL =
    "https://antoinechalons.github.io/public-data/beaches.db";
  var SQL_WASM_URL = "vendor/sql.js/sql-wasm.wasm";
  var BOOLEAN_FIELDS = [
    "sand", "photos", "snorkel", "freedive", "surf", "cafes", "parking", "kids",
    "showers", "sunbeds", "windsurf", "kitesurf", "no_lifeguard",
  ];

  function databaseUrl() {
    var override = new URLSearchParams(window.location.search).get("database");
    return override || window.JEJU_BEACH_DATABASE_URL || DEFAULT_DATABASE_URL;
  }

  function rows(database, sql) {
    var result = database.exec(sql);
    if (!result.length) return [];
    return result[0].values.map(function (values) {
      var row = {};
      result[0].columns.forEach(function (column, index) {
        row[column] = values[index];
      });
      return row;
    });
  }

  function toBeach(row) {
    var beach = {
      id: row.id,
      name: row.name,
      nameKr: row.name_kr,
      region: row.region,
      lat: row.lat,
      lng: row.lng,
      blurb: row.blurb,
      naverUrl: row.naver_url,
      sourceUrl: row.source_url,
    };
    BOOLEAN_FIELDS.forEach(function (field) {
      var appField = field === "no_lifeguard" ? "noLifeguard" : field;
      beach[appField] = row[field] === 1;
    });
    return beach;
  }

  async function loadBeachDatabase(url) {
    if (typeof window.initSqlJs !== "function") {
      throw new Error("The sql.js runtime did not load.");
    }

    var SQL = await window.initSqlJs({
      locateFile: function () { return SQL_WASM_URL; },
    });
    var response = await fetch(url || databaseUrl(), { cache: "no-store" });
    if (!response.ok) {
      throw new Error("Cannot load the beach database: HTTP " + response.status);
    }

    var bytes = new Uint8Array(await response.arrayBuffer());
    var database = new SQL.Database(bytes);
    try {
      var availableColumns = {};
      rows(database, "PRAGMA table_info(beaches)").forEach(function (column) {
        availableColumns[column.name] = true;
      });
      // "freedive" was added after launch; an older published beaches.db may
      // not have the column yet, so fall back to a constant until the new
      // database is published. This keeps the app working in any merge order.
      var selectColumns = [
        "id", "name", "name_kr", "region", "lat", "lng",
        "sand", "photos", "snorkel", "surf", "cafes", "parking", "kids",
        "showers", "sunbeds", "windsurf", "kitesurf", "no_lifeguard",
        "blurb", "naver_url", "source_url",
      ];
      selectColumns.splice(
        selectColumns.indexOf("snorkel") + 1, 0,
        availableColumns.freedive ? "freedive" : "0 AS freedive"
      );
      var beaches = rows(
        database,
        "SELECT " + selectColumns.join(", ") + " FROM beaches ORDER BY rowid"
      ).map(toBeach);
      var translations = {};
      rows(
        database,
        "SELECT beach_id, locale, name, blurb FROM beach_translations"
      ).forEach(function (row) {
        if (!translations[row.beach_id]) translations[row.beach_id] = {};
        translations[row.beach_id][row.locale] = {
          name: row.name,
          blurb: row.blurb,
        };
      });
      return { beaches: beaches, translations: translations };
    } finally {
      database.close();
    }
  }

  window.loadBeachDatabase = loadBeachDatabase;
  window.getBeachDatabaseUrl = databaseUrl;
})();
