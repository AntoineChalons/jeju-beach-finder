(function () {
  "use strict";

  function showLoadError(error) {
    var alert = document.createElement("div");
    alert.className = "data-load-error";
    alert.setAttribute("role", "alert");
    alert.textContent =
      "Beach data is not available. Refresh the page or try again later.";
    document.body.prepend(alert);
    console.error(error);
  }

  function loadApplicationScript() {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "app.js";
      script.onload = resolve;
      script.onerror = function () {
        reject(new Error("Cannot load app.js."));
      };
      document.body.appendChild(script);
    });
  }

  window.loadBeachDatabase()
    .then(function (data) {
      window.BEACHES = data.beaches;
      window.BEACH_TRANSLATIONS = data.translations;
      return loadApplicationScript();
    })
    .catch(showLoadError);
})();

