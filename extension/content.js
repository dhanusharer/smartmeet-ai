// SmartMeet AI v3 — Google Meet Live Caption Extractor
(function () {
  if (window.__smartmeetLoaded) return;
  window.__smartmeetLoaded = true;

  var seenTexts = new Set();
  var captionBuffer = [];
  var lineCount = 0;
  var scanning = true;
  var backendUrl = "http://127.0.0.1:8000";

  try {
    chrome.storage.local.get(["backendUrl"], function (res) {
      if (res && res.backendUrl) backendUrl = res.backendUrl.replace(/\/$/, "");
    });
  } catch (e) {}

  try {
    chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
      if (message.action === "START_CAPTION_SCRAPE") {
        scanning = true;
        captionBuffer = [];
        seenTexts = new Set();
        lineCount = 0;
        sendResponse({ status: "started" });
      } else if (message.action === "STOP_CAPTION_SCRAPE") {
        scanning = false;
        sendResponse({ status: "stopped", lines: captionBuffer.slice() });
      } else if (message.action === "GET_CAPTIONS") {
        var lines = captionBuffer.slice();
        captionBuffer = [];
        sendResponse({ lines: lines });
      }
      return true;
    });
  } catch (e) {}

  setInterval(function () {
    if (!scanning) return;
    try {
      scanCaptions();
    } catch (e) {}
  }, 1000);

  function scanCaptions() {
    // 1. Modern + legacy Google Meet caption container selectors
    var blocks = document.querySelectorAll(
      '.a4cQT .nMcdL, .T4LgNc, .aGsWq, [jsname="YSZttd"], [jscontroller="yQffFe"]'
    );
    if (blocks && blocks.length > 0) {
      blocks.forEach(function (block) {
        var spkElem = block.querySelector('.NWpY1d, .zsT3Me, [data-sender-name], .sub-title');
        var txtElem = block.querySelector('.ygicle, .VbkSUe, .iT2bBf, [jsname="tgaKEf"]');
        var speaker = spkElem ? (spkElem.innerText || spkElem.textContent || "").trim() : "Participant";
        var text = txtElem ? (txtElem.innerText || txtElem.textContent || "").trim() : "";

        if (text && text.length > 2) {
          var lineKey = speaker + ": " + text;
          if (!seenTexts.has(lineKey)) {
            seenTexts.add(lineKey);
            captionBuffer.push(lineKey);
            lineCount++;
            sendToBackend(speaker, text);
            notifyBackground(lineKey);
          }
        }
      });
    }
  }

  function notifyBackground(line) {
    try {
      chrome.runtime.sendMessage({ action: "CAPTION_LINE", line: line });
    } catch (e) {}
  }

  function sendToBackend(speaker, text) {
    try {
      fetch(backendUrl + "/api/live-captions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          speaker: speaker,
          text: text,
          timestamp: new Date().toISOString(),
        }),
      }).catch(function () {});
    } catch (e) {}
  }
})();
