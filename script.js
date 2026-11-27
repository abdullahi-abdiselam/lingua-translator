const sourceLang = document.getElementById("sourceLang");
const targetLang = document.getElementById("targetLang");
const sourceText = document.getElementById("sourceText");
const resultText = document.getElementById("resultText");
const translateBtn = document.getElementById("translateBtn");
const charCount = document.getElementById("charCount");
const resultStatus = document.getElementById("resultStatus");
const notice = document.getElementById("notice");

sourceText.addEventListener("input", () => {
  charCount.textContent = `${sourceText.value.length.toLocaleString()} / 5,000`;
  notice.textContent = "";
});

function setNotice(message) { notice.textContent = message; }

document.getElementById("swapBtn").addEventListener("click", () => {
  const oldSource = sourceLang.value;
  sourceLang.value = targetLang.value;
  targetLang.value = oldSource;
  const oldText = sourceText.value;
  sourceText.value = resultText.classList.contains("placeholder") ? "" : resultText.textContent;
  if (!resultText.classList.contains("placeholder")) {
    resultText.textContent = oldText || "Your translation will appear here.";
    resultText.classList.toggle("placeholder", !oldText);
  }
  charCount.textContent = `${sourceText.value.length.toLocaleString()} / 5,000`;
});

document.getElementById("clearBtn").addEventListener("click", () => {
  sourceText.value = "";
  resultText.textContent = "Your translation will appear here.";
  resultText.classList.add("placeholder");
  charCount.textContent = "0 / 5,000";
  resultStatus.textContent = "READY";
  setNotice("");
  sourceText.focus();
});

translateBtn.addEventListener("click", translate);
sourceText.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") translate();
});

async function translate() {
  const text = sourceText.value.trim();
  if (!text) { setNotice("Please enter some text to translate."); sourceText.focus(); return; }
  if (sourceLang.value === targetLang.value) { setNotice("Choose two different languages."); return; }

  translateBtn.disabled = true;
  translateBtn.querySelector("span:first-child").textContent = "Translating...";
  resultStatus.textContent = "WORKING";
  resultText.classList.remove("placeholder");
  resultText.textContent = "Getting your translation…";
  setNotice("");

  try {
    const pair = `${sourceLang.value}|${targetLang.value}`;
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(pair)}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Translation service returned ${response.status}.`);
    const data = await response.json();
    if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
      throw new Error(data.responseDetails || "The translation service could not translate this text.");
    }
    resultText.textContent = decodeEntities(data.responseData.translatedText);
    resultStatus.textContent = "COMPLETE";
    document.getElementById("resultMeta").textContent = "Translation complete";
  } catch (error) {
    resultText.textContent = "We couldn't complete the translation. Please check your internet connection and try again.";
    resultStatus.textContent = "ERROR";
    setNotice(error.message || "Something went wrong. Please try again.");
  } finally {
    translateBtn.disabled = false;
    translateBtn.querySelector("span:first-child").textContent = "Translate now";
  }
}

function decodeEntities(value) {
  const element = document.createElement("textarea");
  element.innerHTML = value;
  return element.value;
}

document.getElementById("copyBtn").addEventListener("click", async () => {
  const value = resultText.textContent;
  if (resultText.classList.contains("placeholder") || !value || value.startsWith("Getting your")) {
    setNotice("There is no translation to copy yet."); return;
  }
  try { await navigator.clipboard.writeText(value); setNotice("Translation copied to clipboard."); }
  catch { setNotice("Clipboard access is unavailable in this browser."); }
});

document.getElementById("pasteBtn").addEventListener("click", async () => {
  try {
    sourceText.value = await navigator.clipboard.readText();
    sourceText.dispatchEvent(new Event("input"));
    sourceText.focus();
  } catch { setNotice("Allow clipboard permission or paste with Ctrl + V."); }
});

function speak(value, language) {
  if (!value) return;
  if (!("speechSynthesis" in window)) { setNotice("Text-to-speech is not supported in this browser."); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.lang = language;
  window.speechSynthesis.speak(utterance);
}
document.getElementById("speakSourceBtn").addEventListener("click", () => speak(sourceText.value, sourceLang.value));
document.getElementById("speakResultBtn").addEventListener("click", () => {
  if (!resultText.classList.contains("placeholder")) speak(resultText.textContent, targetLang.value);
});
