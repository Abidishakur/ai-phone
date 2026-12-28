"use strict";

const $ = (selector) => document.querySelector(selector);
const feed = $("#conversation-feed");
const assistantPanel = $(".assistant-panel");
const video = $("#media-video");
const overlay = $("#media-overlay");
const recognitionSupported = "SpeechRecognition" in window || "webkitSpeechRecognition" in window;
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;
let listening = false;
let activeStream = null;
let toastTimer = null;

const strings = {
  "en-US": {
    hello: "Hello! I'm listening. How can I help?",
    goodbye: "I’m here whenever you need me.",
    noVision: "I can show you a live camera preview, but I can’t recognize objects, people, phones, or text until a vision AI service is connected. The preview stays in your browser.",
    noScreenAI: "Screen sharing is active with your permission. I can’t interpret the screen until a screen-understanding AI service is connected.",
    noContacts: "I can only prepare a call to a phone number. Contact lookup needs a native phone app, and I’ll always ask before opening the dialer.",
    noApp: "I can’t inspect or launch arbitrary installed apps from a browser. Try TikTok or YouTube, or use a native Android assistant for other apps.",
    noSpeech: "Speech recognition isn’t available in this browser. You can still type messages below.",
    noVoice: "Speech recognition is not available. Try Chrome on Android, or type your message.",
    search: "Here are YouTube results for",
    videoNote: "Video search opens YouTube. Downloading is not implemented; only download videos when the creator and platform permit it.",
    screenUnavailable: "Screen sharing isn’t available in this browser. Try a recent version of Chrome or Edge over HTTPS.",
    screenDenied: "Screen sharing was not started. Check the browser permission and try again.",
    cameraDenied: "Camera access wasn’t granted. Check the browser permission and try again.",
    cameraUnavailable: "Camera access isn’t available in this browser. Use a recent browser over HTTPS.",
    micDenied: "Microphone permission was denied. Check your browser settings, then try again.",
    micError: "Voice input stopped unexpectedly. Please try again or type your message.",
    launch: "I can open this service using its app link or website.",
    callPrompt: "I found this phone number. Please confirm before I open your phone app.",
    noNumber: "I couldn’t find a phone number in that request. For privacy, this prototype can’t look up your contacts.",
    searchPrompt: "What would you like me to search for? Try “Search for relaxing music videos.”",
    openPrompt: "Say “Open TikTok,” “Open YouTube,” or tell me a video to search for.",
    unsupported: "This action isn’t implemented in the browser prototype. Try opening TikTok or YouTube, searching videos, or using the camera preview.",
    ready: "Ready when you are",
    listening: "Listening… say “Hello”",
    speaking: "Speaking…",
    stopped: "Listening stopped",
    voiceOff: "Voice input unavailable",
    newCall: "Place this call?",
  },
  "so-SO": {
    hello: "Salaan! Waan ku dhagaysanayaa. Sideen kuu caawin karaa?",
    goodbye: "Waan kuu joogaa mar kasta oo aad ii baahato.",
    noVision: "Waxaan ku tusin karaa muuqaalka tooska ah ee kamaradda, laakiin ma aqoonsan karo walxaha, dadka ama qoraalka ilaa adeeg AI aragti ah lagu xiro. Muuqaalku browser-ka ayuu ku ekaanayaa.",
    noScreenAI: "Shaashadda waxaa lala wadaagayaa oggolaanshahaaga. Ma fasiri karo waxa ku jira ilaa adeeg AI fahma shaashadda lagu xiro.",
    noContacts: "Waxaan diyaarin karaa oo keliya wicitaan lambar telefoon. Helidda xiriirradu waxay u baahan tahay barnaamij telefoon oo Android ah, mar walbana oggolaansho ayaan ku weydiin doonaa.",
    noApp: "Browser-ku ma baari karo ama furi karo barnaamij kasta oo telefoonka ku rakiban. Isku day TikTok ama YouTube, ama isticmaal kaaliyaha Android-ka.",
    noSpeech: "Aqoonsiga codka lagama heli karo browser-kan. Fariimaha waad qori kartaa.",
    noVoice: "Aqoonsiga codku lama heli karo. Isku day Chrome-ka Android, ama fariin qor.",
    search: "Natiijooyinka YouTube ee",
    videoNote: "Raadinta muuqaalku waxay furaysaa YouTube. Soo dejintu ma shaqayso; soo dejiso oo keliya muuqaallada la oggol yahay.",
    screenUnavailable: "Wadaagista shaashaddu kama shaqayso browser-kan. Isku day Chrome ama Edge cusub adigoo isticmaalaya HTTPS.",
    screenDenied: "Shaashadda lama wadaagin. Hubi oggolaanshaha browser-ka oo mar kale isku day.",
    cameraDenied: "Oggolaanshaha kamaradda lama bixin. Hubi oggolaanshaha browser-ka oo mar kale isku day.",
    cameraUnavailable: "Kamaraddu kama shaqayso browser-kan. Isticmaal browser cusub adigoo isticmaalaya HTTPS.",
    micDenied: "Oggolaanshaha makarafoonka waa la diiday. Hubi dejimaha browser-ka oo mar kale isku day.",
    micError: "Codku si lama filaan ah ayuu u istaagay. Mar kale isku day ama fariin qor.",
    launch: "Adeeggan waxaan ku furi karaa app-kiisa ama boggiisa internetka.",
    callPrompt: "Waxaan helay lambarkan. Fadlan xaqiiji ka hor inta aanan furin app-ka telefoonka.",
    noNumber: "Codsiga kama helin lambar telefoon. Si asturnaan ah, tijaabadani ma baari karto xiriirradaada.",
    searchPrompt: "Maxaad jeclaan lahayd inaan raadiyo? Dheh “Search for relaxing music videos.”",
    openPrompt: "Dheh “Open TikTok,” “Open YouTube,” ama ii sheeg muuqaal aan raadiyo.",
    unsupported: "Ficilkani kama shaqeeyo tijaabada browser-ka. Isku day TikTok, YouTube, raadinta muuqaallada ama kamaradda.",
    ready: "Waan kuu diyaar ahay",
    listening: "Waan ku dhagaysanayaa… dheh “Hello”",
    speaking: "Waan hadlayaa…",
    stopped: "Dhagaysigu wuu joogsaday",
    voiceOff: "Cod lama heli karo",
    newCall: "Ma wacaysaa lambarkan?",
  },
};

function langStrings() {
  return strings[$("#language-select").value] || strings["en-US"];
}

function addMessage(text, role = "assistant", link = null, linkLabel = "Open") {
  const message = document.createElement("div");
  message.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;

  const avatar = document.createElement("div");
  avatar.className = "message-avatar";
  if (role !== "user") {
    avatar.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.6 6.3 6.6 2.9-6.6 2.8-2.6 6.4-2.8-6.4L2.8 12l6.4-2.9z"/></svg>';
  }

  const content = document.createElement("div");
  content.className = "message-content";
  const sender = document.createElement("span");
  sender.className = "message-sender";
  sender.textContent = role === "user" ? "You" : "AI Phone";
  const time = document.createElement("span");
  time.className = "message-time";
  time.textContent = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date());
  sender.append(time);

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  content.append(sender, paragraph);

  if (link) {
    const action = document.createElement("a");
    action.className = "message-link";
    action.href = link;
    action.target = "_blank";
    action.rel = "noopener noreferrer";
    action.textContent = linkLabel;
    action.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6m-1-5-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>');
    content.append(action);
  }
  message.append(avatar, content);
  feed.append(message);
  feed.scrollTop = feed.scrollHeight;
}

function setState(state, label) {
  assistantPanel.classList.toggle("is-listening", state === "listening");
  assistantPanel.classList.toggle("is-speaking", state === "speaking");
  $("#assistant-state").textContent = label;
}

function speak(text) {
  if (!("speechSynthesis" in window) || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = $("#language-select").value;
  utterance.rate = 0.98;
  utterance.onstart = () => setState("speaking", langStrings().speaking);
  utterance.onend = () => setState(listening ? "listening" : "ready", listening ? langStrings().listening : langStrings().ready);
  utterance.onerror = () => setState(listening ? "listening" : "ready", listening ? langStrings().listening : langStrings().ready);
  window.speechSynthesis.speak(utterance);
}

function respond(text, options = {}) {
  addMessage(text, "assistant", options.link, options.linkLabel);
  if (options.speak !== false) speak(text);
}

function showToast(text) {
  const toast = $("#toast");
  toast.textContent = text;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3200);
}

function normalize(text) {
  return text.trim().toLocaleLowerCase($("#language-select").value);
}

function safeQuery(text, prefix) {
  return text.replace(new RegExp(`^${prefix}\\s*`, "i"), "").replace(/[?.!]+$/, "").trim();
}

function handleCommand(input) {
  const text = input.trim();
  if (!text) return;
  addMessage(text, "user");
  const command = normalize(text);
  const copy = langStrings();

  if (/^(hello|hey|hi|salaam|salaan|asc)(\b|$)/i.test(command)) {
    respond(copy.hello);
    return;
  }

  const call = command.match(/^(?:please\s+)?(?:call|phone|ring|wac|soo\s+wac)\s+(.+)$/i);
  if (call) {
    const rawTarget = safeQuery(text, "(?:please\\s+)?(?:call|phone|ring|wac|soo\\s+wac)");
    const number = rawTarget.replace(/[^\d+]/g, "");
    if (!/\d{3,}/.test(number)) {
      respond(copy.noContacts);
      return;
    }
    $("#confirm-title").textContent = copy.newCall;
    $("#confirm-description").textContent = `${copy.callPrompt} ${rawTarget}`;
    $("#confirm-call").href = `tel:${number}`;
    $("#confirm-call").textContent = `Call ${rawTarget}`;
    $("#confirm-overlay").hidden = false;
    respond(copy.callPrompt, { speak: false });
    return;
  }

  if (/\b(open|launch|start|fur|fur|bilow)\b.*\b(tiktok|tik tok)\b/i.test(command)) {
    const url = /android/i.test(navigator.userAgent)
      ? "intent://www.tiktok.com/#Intent;scheme=https;package=com.zhiliaoapp.musically;S.browser_fallback_url=https%3A%2F%2Fwww.tiktok.com;end"
      : "https://www.tiktok.com/";
    respond(copy.launch, { link: url, linkLabel: "Open TikTok" });
    return;
  }
  if (/\b(open|launch|start|fur|bilow)\b.*\b(youtube|you tube)\b/i.test(command)) {
    const url = /android/i.test(navigator.userAgent)
      ? "intent://www.youtube.com/#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fwww.youtube.com;end"
      : "https://www.youtube.com/";
    respond(copy.launch, { link: url, linkLabel: "Open YouTube" });
    return;
  }

  if (/\b(search|find|look for|raadi|raadso)\b.*\b(video|videos|youtube|muuqaal|muuqaallo)\b/i.test(command)) {
    const query = safeQuery(text, "(?:please\\s+)?(?:search(?:\\s+for)?|find|look\\s+for|raadi|raadso)");
    if (!query) {
      respond(copy.searchPrompt);
      return;
    }
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    respond(`${copy.search} “${query}”. ${copy.videoNote}`, { link: url, linkLabel: "Search YouTube" });
    return;
  }

  if (/\b(what|see|describe|identify|recognize|recognise|camera|maxaa|arag)\b.*\b(see|seeing|camera|this|that|screen|shaar|kamerad)\b|\bwhat(?:'s| is) (?:in|on) (?:the )?(?:camera|screen)\b|\bwhat(?:'s| is) this\b|\bwhat am i looking at\b|\bwhat do you see\b|\bwhat can you see\b|\bdescribe (?:this|that)\b|\bidentify (?:this|that)\b/i.test(command)) {
    respond(copy.noVision);
    return;
  }
  if (/\b(share|show|understand|analyze|analyse|explain)\b.*\b(screen|display|shaashad)\b/i.test(command)) {
    respond(copy.noScreenAI);
    return;
  }
  if (/\b(download|soo dejin)\b.*\b(video|muuqaal)\b/i.test(command)) {
    respond(copy.videoNote);
    return;
  }
  if (/\b(open|launch|start|fur|bilow)\b/.test(command)) {
    respond(copy.noApp);
    return;
  }
  if (/\b(call|phone|ring|wac)\b/.test(command)) {
    respond(copy.noNumber);
    return;
  }
  if (/\b(help|what can you do|caawi)\b/.test(command)) {
    respond(copy.openPrompt);
    return;
  }
  respond(copy.unsupported);
}

function startListening() {
  if (!Recognition) {
    showToast(langStrings().noVoice);
    $("#support-status").textContent = langStrings().voiceOff;
    return;
  }
  if (listening) {
    recognition?.stop();
    return;
  }
  try {
    recognition = new Recognition();
    recognition.lang = $("#language-select").value;
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.onstart = () => {
      listening = true;
      $("#mic-button").setAttribute("aria-label", "Stop listening");
      $("#mic-hint").innerHTML = 'Tap to stop <span>·</span> say “Hello”';
      $("#support-status").textContent = "Microphone active";
      setState("listening", langStrings().listening);
    };
    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) handleCommand(event.results[i][0].transcript);
      }
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        showToast(langStrings().micDenied);
      } else if (event.error !== "no-speech" && event.error !== "aborted") {
        showToast(`${langStrings().micError} (${event.error})`);
      }
      listening = false;
      updateMicState();
    };
    recognition.onend = () => {
      listening = false;
      updateMicState();
    };
    recognition.start();
  } catch (error) {
    showToast(`${langStrings().micError} (${error.message})`);
    listening = false;
    updateMicState();
  }
}

function updateMicState() {
  $("#mic-button").setAttribute("aria-label", "Start listening");
  $("#mic-hint").innerHTML = 'Tap to talk <span>·</span> say “Hello”';
  $("#support-status").textContent = recognitionSupported ? "Voice ready" : langStrings().voiceOff;
  setState("ready", langStrings().ready);
}

async function openMedia(kind) {
  if (!navigator.mediaDevices?.getUserMedia && kind === "camera") {
    showToast(langStrings().cameraUnavailable);
    respond(langStrings().cameraUnavailable, { speak: false });
    return;
  }
  if (!navigator.mediaDevices?.getDisplayMedia && kind === "screen") {
    showToast(langStrings().screenUnavailable);
    respond(langStrings().screenUnavailable, { speak: false });
    return;
  }

  $("#media-title").textContent = kind === "camera" ? "Camera" : "Screen sharing";
  $("#media-eyebrow").textContent = kind === "camera" ? "LIVE CAMERA PREVIEW" : "PERMISSION-BASED SHARING";
  $("#media-disclaimer").textContent = kind === "camera" ? langStrings().noVision : langStrings().noScreenAI;
  $("#media-placeholder").hidden = false;
  $("#media-live").hidden = true;
  video.srcObject = null;
  overlay.hidden = false;
  try {
    activeStream = kind === "camera"
      ? await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
      : await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    video.srcObject = activeStream;
    $("#media-placeholder").hidden = true;
    $("#media-live").hidden = false;
    const stoppedByBrowser = () => closeMedia();
    activeStream.getVideoTracks()[0]?.addEventListener("ended", stoppedByBrowser, { once: true });
    respond(kind === "camera" ? langStrings().noVision : langStrings().noScreenAI, { speak: false });
  } catch (error) {
    closeMedia();
    const message = error.name === "NotAllowedError" || error.name === "PermissionDeniedError"
      ? kind === "camera" ? langStrings().cameraDenied : langStrings().screenDenied
      : kind === "camera" ? `${langStrings().cameraUnavailable} (${error.message})` : `${langStrings().screenDenied} (${error.message})`;
    showToast(message);
    respond(message, { speak: false });
  }
}

function closeMedia() {
  activeStream?.getTracks().forEach((track) => track.stop());
  activeStream = null;
  video.srcObject = null;
  overlay.hidden = true;
}

$("#mic-button").addEventListener("click", startListening);
$("#camera-button").addEventListener("click", () => openMedia("camera"));
$("#screen-button").addEventListener("click", () => openMedia("screen"));
document.querySelectorAll(".close-media").forEach((button) => button.addEventListener("click", closeMedia));
overlay.addEventListener("click", (event) => { if (event.target === overlay) closeMedia(); });

$("#confirm-overlay").addEventListener("click", (event) => {
  if (event.target === $("#confirm-overlay")) $("#confirm-overlay").hidden = true;
});
$("#cancel-call").addEventListener("click", () => { $("#confirm-overlay").hidden = true; });
$("#confirm-call").addEventListener("click", () => { $("#confirm-overlay").hidden = true; });

$("#composer-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = $("#message-input");
  handleCommand(input.value);
  input.value = "";
});

document.querySelectorAll("[data-command]").forEach((button) => {
  button.addEventListener("click", () => handleCommand(button.dataset.command));
});

$("#clear-button").addEventListener("click", () => {
  feed.replaceChildren();
  addMessage(langStrings().goodbye);
});

$("#language-select").addEventListener("change", () => {
  if (listening) {
    const currentRecognition = recognition;
    currentRecognition.onend = () => {
      listening = false;
      startListening();
    };
    currentRecognition.stop();
  }
});

$("#help-button").addEventListener("click", () => {
  respond("This web prototype supports browser speech recognition and speech output, spoken or typed commands, TikTok/YouTube links, confirmed phone-number calls, local camera preview, and permission-based screen sharing. Object recognition, screen interpretation, contacts, always-on wake words, and general Android app control need AI services or native Android development.", { speak: false });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMedia();
    $("#confirm-overlay").hidden = true;
  }
});

$("#support-status").textContent = recognitionSupported ? "Voice ready" : langStrings().voiceOff;

window.addEventListener("beforeunload", () => {
  activeStream?.getTracks().forEach((track) => track.stop());
  window.speechSynthesis?.cancel();
  recognition?.stop();
});
