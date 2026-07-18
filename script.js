// script.js
// State-driven: `state` holds all style values, every control writes to it,
// then render() updates the live preview + the generated CSS output.

const FIELD_IDS = [
  // typography
  "fontFamily", "fontSize", "fontWeight", "textColor", "usernameColor", "usernameBold",
  // message box
  "bgColor", "bgOpacity", "borderRadius", "padding", "messageGap", "showShadow", "glow",
  // motion
  "animation", "animSpeed", "maxMessages",
  // avatar
  "avatarEnabled", "avatarShape", "avatarSize", "avatarBorderWidth", "avatarBorderColor", "avatarGlow",
  // mod
  "modNameColor", "modBadgeColor", "modBold",
  // superchat
  "superchatBg", "superchatTextColor", "superchatAmountColor", "superchatScale", "superchatGlow",
  // decoration
  "decorationEnabled", "decorationContent", "decorationPosition", "decorationSize",
];

const NUMERIC_FIELDS = [
  "fontSize", "bgOpacity", "borderRadius", "padding", "messageGap", "animSpeed",
  "maxMessages", "avatarSize", "avatarBorderWidth", "superchatScale", "decorationSize",
];

let state = { ...DEFAULT_VALUES };
let activePresetId = null;
let activeCategory = "all";

const SAMPLE_MESSAGES = [
  { user: "pixelfox", text: "hey chat, good stream today", avatar: "🦊" },
  { user: "nova_bee", text: "that clip was insane lol", avatar: "🐝" },
  { user: "quiet_owl", text: "chat moving fast tonight", avatar: "🦉", mod: true },
  { user: "ryu_dev", text: "can you check the overlay size?", avatar: "🐉" },
  { user: "lumen", text: "glhf!", avatar: "✨" },
  { user: "mochi_tea", text: "waiting for the next round", avatar: "🍡" },
  { user: "gridwalker", text: "W stream", avatar: "🕹️" },
  { user: "sable", text: "poggers", avatar: "🐾", superchat: "$5.00" },
];

let messageCounter = 0;

// ---------- DOM refs ----------

const els = {};
FIELD_IDS.forEach((id) => { els[id] = document.getElementById(id); });
const chatPreview = document.getElementById("chatPreview");
const cssOutput = document.getElementById("cssOutput");
const presetGrid = document.getElementById("presetGrid");
const presetTabs = document.getElementById("presetTabs");
const copyBtn = document.getElementById("copyBtn");
const downloadBtn = document.getElementById("downloadBtn");
const simulateBtn = document.getElementById("simulateBtn");
const emojiPicker = document.getElementById("emojiPicker");

// ---------- Init ----------

function init() {
  buildPresetTabs();
  buildPresetGrid();
  wireControls();
  wireEmojiPicker();
  applyPreset(PRESETS[0], { silent: true });
  render();

  copyBtn.addEventListener("click", copyCSS);
  downloadBtn.addEventListener("click", downloadCSS);
  simulateBtn.addEventListener("click", () => addMessage());
}

function wireEmojiPicker() {
  if (!emojiPicker) return;
  emojiPicker.querySelectorAll(".emoji-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      els.decorationContent.value = btn.dataset.emoji;
      state.decorationContent = btn.dataset.emoji;
      state.decorationEnabled = true;
      els.decorationEnabled.checked = true;
      activePresetId = null;
      highlightActivePreset();
      render();
    });
  });
}

// ---------- Presets: categories + grid ----------

function buildPresetTabs() {
  const categories = ["all", ...new Set(PRESETS.map((p) => p.category))];
  presetTabs.innerHTML = "";
  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-tab";
    btn.dataset.category = cat;
    btn.textContent = cat === "all" ? "All" : (CATEGORY_LABELS[cat] || cat);
    btn.classList.toggle("is-active", cat === activeCategory);
    btn.addEventListener("click", () => {
      activeCategory = cat;
      [...presetTabs.children].forEach((t) => t.classList.toggle("is-active", t.dataset.category === cat));
      buildPresetGrid();
    });
    presetTabs.appendChild(btn);
  });
}

function buildPresetGrid() {
  presetGrid.innerHTML = "";
  const visible = activeCategory === "all"
    ? PRESETS
    : PRESETS.filter((p) => p.category === activeCategory);

  visible.forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-card";
    btn.dataset.presetId = preset.id;
    btn.innerHTML = `
      <span class="preset-card__category">${CATEGORY_LABELS[preset.category] || preset.category}</span>
      <span class="preset-card__name">${preset.name}</span>
      <span class="preset-card__blurb">${preset.blurb}</span>
    `;
    btn.addEventListener("click", () => applyPreset(preset));
    presetGrid.appendChild(btn);
  });
  highlightActivePreset();
}

function applyPreset(preset, opts = {}) {
  state = { ...DEFAULT_VALUES, ...preset.values };
  activePresetId = preset.id;
  syncControlsFromState();
  highlightActivePreset();
  if (!opts.silent) render();
}

function highlightActivePreset() {
  [...presetGrid.children].forEach((card) => {
    card.classList.toggle("is-active", card.dataset.presetId === activePresetId);
  });
}

function syncControlsFromState() {
  FIELD_IDS.forEach((id) => {
    const el = els[id];
    if (!el) return;
    if (el.type === "checkbox") {
      el.checked = !!state[id];
    } else {
      el.value = state[id];
    }
  });
  updateRangeOutputs();
}

function updateRangeOutputs() {
  const map = {
    fontSize: (v) => `${v}px`,
    bgOpacity: (v) => `${v}%`,
    borderRadius: (v) => `${v}px`,
    padding: (v) => `${v}px`,
    messageGap: (v) => `${v}px`,
    animSpeed: (v) => `${v}ms`,
    maxMessages: (v) => `${v}`,
    avatarSize: (v) => `${v}px`,
    avatarBorderWidth: (v) => `${v}px`,
    superchatScale: (v) => `${v}%`,
    decorationSize: (v) => `${v}px`,
  };
  Object.entries(map).forEach(([id, fmt]) => {
    const out = document.getElementById(id + "Out");
    if (out) out.textContent = fmt(state[id]);
  });
}

// ---------- Controls -> state ----------

function wireControls() {
  FIELD_IDS.forEach((id) => {
    const el = els[id];
    if (!el) return;
    el.addEventListener("input", () => {
      if (el.type === "checkbox") {
        state[id] = el.checked;
      } else if (NUMERIC_FIELDS.includes(id)) {
        state[id] = Number(el.value);
      } else {
        state[id] = el.value;
      }
      activePresetId = null;
      highlightActivePreset();
      updateRangeOutputs();
      render();
    });
  });
}

// ---------- Rendering ----------

function render() {
  injectPreviewStyles();
  renderInitialMessages();
  cssOutput.textContent = generateCSS();
}

function hexToRgba(hex, opacityPct) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${(opacityPct / 100).toFixed(2)})`;
}

function avatarRadius() {
  if (state.avatarShape === "circle") return "50%";
  if (state.avatarShape === "rounded") return "8px";
  return "0px"; // square
}

function buildRuleset() {
  const bg = hexToRgba(state.bgColor, state.bgOpacity);
  const shadow = state.showShadow ? "text-shadow: 0 1px 3px rgba(0,0,0,0.8);" : "";
  const glow = state.glow ? `text-shadow: 0 0 6px ${state.usernameColor}, 0 0 14px ${state.usernameColor};` : "";

  const avatarBorder = state.avatarBorderWidth > 0
    ? `border: ${state.avatarBorderWidth}px solid ${state.avatarBorderColor};`
    : "border: none;";
  const avatarGlowCss = state.avatarGlow
    ? `box-shadow: 0 0 8px ${state.avatarBorderColor}, 0 0 16px ${state.avatarBorderColor};`
    : "";

  const superchatGlowCss = state.superchatGlow
    ? `box-shadow: 0 0 10px ${state.superchatAmountColor}; border: 1px solid ${state.superchatAmountColor};`
    : "";

  const decorationCss = buildDecorationCSS();

  return `
body {
  background: transparent;
  margin: 0;
  font-family: ${state.fontFamily};
}

.chat-container {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  gap: ${state.messageGap}px;
  padding: 12px;
}

.chat-message {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: ${bg};
  border-radius: ${state.borderRadius}px;
  padding: ${state.padding}px;
  font-size: ${state.fontSize}px;
  font-weight: ${state.fontWeight};
  color: ${state.textColor};
  ${shadow}
  animation: chat-in ${state.animSpeed}ms ease-out;
}

.chat-username {
  color: ${state.usernameColor};
  font-weight: ${state.usernameBold ? 700 : 400};
  margin-right: 6px;
  ${glow}
}

.chat-text {
  color: ${state.textColor};
}

/* ---- Profile picture ---- */
.chat-avatar {
  display: ${state.avatarEnabled ? "block" : "none"};
  width: ${state.avatarSize}px;
  height: ${state.avatarSize}px;
  min-width: ${state.avatarSize}px;
  border-radius: ${avatarRadius()};
  object-fit: cover;
  ${avatarBorder}
  ${avatarGlowCss}
  flex-shrink: 0;
}

/* ---- Mod styling ---- */
/* Apply "chat-message--mod" to a message, "mod-badge" to a badge element */
.chat-message--mod .chat-username {
  color: ${state.modNameColor};
  font-weight: ${state.modBold ? 700 : 400};
}

.mod-badge {
  display: inline-block;
  background: ${state.modBadgeColor};
  color: #06120a;
  font-size: 0.7em;
  font-weight: 700;
  border-radius: 4px;
  padding: 1px 6px;
  margin-right: 6px;
  vertical-align: middle;
}

/* ---- Superchat / donation styling ---- */
/* Apply "chat-message--superchat" to a message, "superchat-amount" to the amount */
.chat-message--superchat {
  background: ${state.superchatBg};
  color: ${state.superchatTextColor};
  transform: scale(${(state.superchatScale / 100).toFixed(2)});
  transform-origin: left center;
  ${superchatGlowCss}
}

.chat-message--superchat .chat-text,
.chat-message--superchat .chat-username {
  color: ${state.superchatTextColor};
}

.superchat-amount {
  color: ${state.superchatAmountColor};
  font-weight: 700;
  margin-left: 6px;
}

${decorationCss}
`.trim();
}

function decorationPositionCSS(position) {
  switch (position) {
    case "top-left": return "top: -8px; left: -8px;";
    case "bottom-right": return "bottom: -8px; right: -8px;";
    case "bottom-left": return "bottom: -8px; left: -8px;";
    case "top-right":
    default: return "top: -8px; right: -8px;";
  }
}

function isImageUrl(value) {
  return /^(https?:)?\/\//i.test((value || "").trim()) || (value || "").trim().startsWith("data:");
}

function buildDecorationCSS() {
  if (!state.decorationEnabled || !state.decorationContent) {
    return `/* ---- Decoration ---- */\n.chat-message::after {\n  content: none;\n}`;
  }
  const pos = decorationPositionCSS(state.decorationPosition);
  const content = state.decorationContent.trim();

  if (isImageUrl(content)) {
    return `/* ---- Decoration (image sticker) ---- */
.chat-message::after {
  content: "";
  position: absolute;
  ${pos}
  width: ${state.decorationSize}px;
  height: ${state.decorationSize}px;
  background-image: url("${content}");
  background-size: contain;
  background-repeat: no-repeat;
  background-position: center;
  pointer-events: none;
}`;
  }

  return `/* ---- Decoration (emoji sticker) ---- */
.chat-message::after {
  content: "${content}";
  position: absolute;
  ${pos}
  font-size: ${state.decorationSize}px;
  line-height: 1;
  pointer-events: none;
}`;
}

function buildAnimationCSS() {
  switch (state.animation) {
    case "none":
      return `@keyframes chat-in {\n  from { opacity: 1; }\n  to { opacity: 1; }\n}`;
    case "slide":
      return `@keyframes chat-in {\n  from { opacity: 0; transform: translateY(16px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
    case "slideRight":
      return `@keyframes chat-in {\n  from { opacity: 0; transform: translateX(24px); }\n  to { opacity: 1; transform: translateX(0); }\n}`;
    case "pop":
      return `@keyframes chat-in {\n  0% { opacity: 0; transform: scale(0.7); }\n  70% { opacity: 1; transform: scale(1.06); }\n  100% { opacity: 1; transform: scale(1); }\n}`;
    case "bounce":
      return `@keyframes chat-in {\n  0% { opacity: 0; transform: translateY(-14px); }\n  50% { opacity: 1; transform: translateY(4px); }\n  75% { transform: translateY(-2px); }\n  100% { transform: translateY(0); }\n}`;
    case "fade":
    default:
      return `@keyframes chat-in {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}`;
  }
}

function generateCSS() {
  const header = `/* Generated with OBS Chat CSS Generator */\n/* Adjust selectors below (.chat-container / .chat-message / .chat-username / .chat-text / */\n/* .chat-avatar / .chat-message--mod / .mod-badge / .chat-message--superchat / .superchat-amount) */\n/* to match the class names used by your chat widget's HTML. The decoration sticker uses */\n/* .chat-message::after so it needs no extra HTML.                          */\n\n`;
  return header + buildRuleset() + "\n\n" + buildAnimationCSS() + "\n";
}

function injectPreviewStyles() {
  let styleTag = document.getElementById("dynamicPreviewStyle");
  if (!styleTag) {
    styleTag = document.createElement("style");
    styleTag.id = "dynamicPreviewStyle";
    document.head.appendChild(styleTag);
  }
  // Scope every rule to .chat-preview so it doesn't leak into the tool's own UI.
  const scoped = buildRuleset()
    .split("\n\n")
    .map((block) => {
      const trimmedBlock = block.trim();
      if (!trimmedBlock) return "";
      // Pull out any leading comment lines (e.g. "/* ---- Profile picture ---- */")
      // so they don't get treated as part of the selector.
      const lines = block.split("\n");
      const commentLines = [];
      let i = 0;
      while (i < lines.length && lines[i].trim().startsWith("/*")) {
        commentLines.push(lines[i]);
        i++;
      }
      const rest = lines.slice(i).join("\n");
      if (!rest.trim()) return commentLines.join("\n");

      const [selector, ...body] = rest.split("{");
      const trimmedSelector = selector.trim();
      const scopedSelector = trimmedSelector
        .split(",")
        .map((s) => s.trim())
        .map((s) => (s === "body" ? ".chat-preview" : `.chat-preview ${s}`))
        .join(",\n");
      return `${commentLines.join("\n")}\n${scopedSelector} {\n${body.join("{")}`.trim();
    })
    .join("\n\n");
  styleTag.textContent = scoped + "\n\n" + buildAnimationCSS();
}

// ---------- Chat preview content ----------

function renderInitialMessages() {
  chatPreview.innerHTML = `<div class="chat-container" id="chatContainer"></div>`;
  const container = document.getElementById("chatContainer");
  const initialCount = Math.min(5, state.maxMessages);
  for (let i = 0; i < initialCount; i++) {
    container.appendChild(makeMessageEl(SAMPLE_MESSAGES[i % SAMPLE_MESSAGES.length]));
  }
}

function makeMessageEl(msg) {
  const div = document.createElement("div");
  const classes = ["chat-message"];
  if (msg.mod) classes.push("chat-message--mod");
  if (msg.superchat) classes.push("chat-message--superchat");
  div.className = classes.join(" ");

  const avatar = `<div class="chat-avatar" aria-hidden="true" style="display:${state.avatarEnabled ? "flex" : "none"};align-items:center;justify-content:center;font-size:${Math.round(state.avatarSize * 0.6)}px;background:#333;">${msg.avatar || ""}</div>`;
  const badge = msg.mod ? `<span class="mod-badge">MOD</span>` : "";
  const amount = msg.superchat ? `<span class="superchat-amount">${msg.superchat}</span>` : "";

  div.innerHTML = `${avatar}<span class="chat-message__body">${badge}<span class="chat-username">${msg.user}:</span><span class="chat-text">${msg.text}</span>${amount}</span>`;
  return div;
}

function addMessage() {
  const container = document.getElementById("chatContainer");
  if (!container) return;
  const msg = SAMPLE_MESSAGES[messageCounter % SAMPLE_MESSAGES.length];
  messageCounter++;
  const el = makeMessageEl(msg);
  container.appendChild(el);
  while (container.children.length > state.maxMessages) {
    container.removeChild(container.firstChild);
  }
}

// ---------- Export ----------

function copyCSS() {
  navigator.clipboard.writeText(cssOutput.textContent).then(() => {
    flashButton(copyBtn, "Copied!");
  }).catch(() => {
    flashButton(copyBtn, "Copy failed");
  });
}

function downloadCSS() {
  const blob = new Blob([cssOutput.textContent], { type: "text/css" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "chat-overlay.css";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  flashButton(downloadBtn, "Downloaded!");
}

function flashButton(btn, label) {
  const original = btn.textContent;
  btn.textContent = label;
  setTimeout(() => { btn.textContent = original; }, 1200);
}

init();
