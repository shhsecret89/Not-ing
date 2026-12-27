(function () {
  "use strict";
  if (window.__TXR_CORE_UI_V3__) return;
  window.__TXR_CORE_UI_V3__ = true;

  // TXR CORE — Sovereign Atelier IV
  // Integrated voice controls + Advance Recording Deck (Multi-Clip, Delete, Live REC Timer).
  const TABS = ["Mixer", "FX", "EQ", "Reverb", "Player", "Presets"];
  const STORAGE_KEY = "txr_core_sovereign_slots_v1";
  const SVG = {};
  const paths = {
    robot: "M5 9h14v10H5zM9 9V7a3 3 0 0 1 6 0v2M5 14H2m17 0h3M10 13v2m4-2v2",
    megaphone: "M3 9v6h4l6 5V4L7 9H3zM18 9a4 4 0 0 1 0 6M21 6a8 8 0 0 1 0 12",
    telephone:
      "M6.6 10.8a15 15 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.24 11.4 11.4 0 0 0 3.6.6 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.6 3.6a1 1 0 0 1-.25 1L6.6 10.8z",
    deep: "M12 3v18M6 15l6 6 6-6M7 8h10",
    chipmunk: "M12 21V3M6 9l6-6 6 6M7 16h10",
    echo: "M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4M3.5 3.5a14 14 0 0 0 0 17M20.5 3.5a14 14 0 0 1 0 17",
    distort: "M13 2 3 14h9l-1 8 10-12h-9z",
    distort2: "M2 12h3l3-8 5 16 4-12 3 7h2",
    distort3: "M2 12h2l2-6 4 16 4-12 4 8h4",
    distort4: "M13 2 3 14h9l-1 8 10-12h-9zM3 3l3 2m12 14 3 2",
    alien: "M5 11a7 9 0 1 1 14 0 7 9 0 1 1-14 0M8 9l2 2m6-2-2 2M9 16q3 2 6 0",
    chorus:
      "M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
    flanger: "M2 8Q7 4 12 8T22 8M2 16Q7 12 12 16T22 16",
    bitcrush:
      "M3 3h4v4H3zM10 3h4v4h-4zM17 3h4v4h-4zM3 10h4v4H3zM17 10h4v4h-4zM3 17h4v4H3zM10 17h4v4h-4zM17 17h4v4h-4z",
    tremolo: "M2 12Q5 6 8 12T14 12T20 12Q21.5 15 22 12",
    cave: "M3 20L8 8 12 14 16 6 21 20Z M3 20Q12 16 21 20",
    radio: "M2 9h20v13H2zM5 9l14-7M6 15a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 13h3m-3 4h3",
    mic: "M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3",
    promic:
      "M12 2a3.2 3.2 0 0 1 3.2 3.2v6.6a3.2 3.2 0 0 1-6.4 0V5.2A3.2 3.2 0 0 1 12 2zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8M4 4l2 2m14-2-2 2",
    crystal: "M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9Z",
    headphone: "M3 18v-6a9 9 0 0 1 18 0v6M3 14h5v7H3zM16 14h5v7h-5z",
    bluetooth: "M6.5 6.5 17.5 17.5 12 23 12 1 17.5 6.5 6.5 17.5",
    refresh: "M23 4v6h-6M20.49 15a9 9 0 1 1-2.12-9.36L23 10",
    crown: "M3 17 2 7l6 5 4-8 4 8 6-5-1 10zM5 20h14",
    shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM8 12l3 3 5-6",
    bgclean:
      "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM17.5 10.5a5.5 5.5 0 0 1-11 0M12 16v5M3 6l2 2m16-2-2 2M3 14l2-2m16 2-2-2",
    mute: "M1 1l22 22M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23M12 19v3",
    deaf: "M1 1l22 22M3 18v-6a9 9 0 0 1 14.73-6.95M21 12v6a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3M3 14h5v7H3z",
    power: "M18.36 6.64a9 9 0 1 1-12.73 0M12 2v10",
    expand: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
    minimize: "M5 12h14",
    play: "M6 4l14 8-14 8V4z",
    pause: "M6 4h4v16H6zM14 4h4v16h-4z",
    stop: "M5 5h14v14H5z",
    upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12",
    loop: "M17 2l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3",
    rec: "M12 12m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
    trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6",
  };
  paths.vocalizer = paths.mic + "M8 22h8";
  for (const [id, path] of Object.entries(paths))
    SVG[id] =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      path +
      '"/></svg>';
  const EFFECT_LIST = [
    ["Robot", "#e6c77c"],
    ["Megaphone", "#dfb164"],
    ["Telephone", "#d1937f"],
    ["Deep", "#cb6a6e"],
    ["Chipmunk", "#edd493"],
    ["Echo", "#d49f7d"],
    ["Distort", "#d96154"],
    ["Distort 2.0", "#df4d58"],
    ["Distort 3.0", "#e63d4d"],
    ["Distort 4.0", "#f2384b"],
    ["Alien", "#bf848d"],
    ["Chorus", "#d89b70"],
    ["Flanger", "#c78392"],
    ["Bitcrush", "#de9d70"],
    ["Tremolo", "#cf7c84"],
    ["Cave", "#ae737b"],
    ["Radio", "#e3bc6e"],
    ["Vocalizer", "#caa27d"],
  ].map(([name, color]) => {
    const id = name.toLowerCase();
    return { id, name, color, svg: SVG[id.replace(" ", "").replace(".0", "")] };
  });
  const PRESETS = [
    {
      name: "Pro 30K Studio",
      master: 1.0,
      preAmp: 1.0,
      pitch: 0,
      effect: null,
      proMic: true,
      reverb: { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true },
    },
    {
      name: "Demon Throat",
      master: 1.5,
      preAmp: 1.4,
      pitch: -7,
      effect: "deep",
      reverb: { wetMix: 0.4, decay: 3.0, roomSize: 2.5, dry: false },
    },
    {
      name: "Haunted Hall",
      master: 1.2,
      preAmp: 1.1,
      pitch: 0,
      effect: "cave",
      reverb: { wetMix: 0.6, decay: 5.0, roomSize: 4.0, dry: false },
    },
    {
      name: "Ghost Whisper",
      master: 0.9,
      preAmp: 0.8,
      pitch: 3,
      effect: "echo",
      reverb: { wetMix: 0.5, decay: 2.5, roomSize: 2.0, dry: false },
    },
    {
      name: "Possessed",
      master: 1.6,
      preAmp: 1.6,
      pitch: -3,
      effect: "distort",
      reverb: { wetMix: 0.3, decay: 2.0, roomSize: 1.8, dry: false },
    },
    {
      name: "Killer Clown",
      master: 1.3,
      preAmp: 1.2,
      pitch: 5,
      effect: "chipmunk",
      reverb: { wetMix: 0.2, decay: 1.5, roomSize: 1.5, dry: false },
    },
    {
      name: "Chainsaw",
      master: 1.8,
      preAmp: 1.7,
      pitch: -2,
      effect: "bitcrush",
      reverb: { wetMix: 0.1, decay: 1.0, roomSize: 1.0, dry: false },
    },
    {
      name: "Loud Mic",
      master: 2.0,
      preAmp: 2.0,
      pitch: 0,
      effect: null,
      reverb: { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true },
    },
    {
      name: "Clean",
      master: 1.0,
      preAmp: 1.0,
      pitch: 0,
      effect: null,
      reverb: { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true },
    },
  ];
  const EQ_LABELS = [
    "60",
    "150",
    "400",
    "1k",
    "2.4k",
    "6k",
    "12k",
    "16k",
    "Bass",
    "Treb",
  ];
  const EQ_CURVES = [
    { name: "FLAT", bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
    { name: "VOCAL", bands: [-2, 1, -3, 2, 5, 4, 2, 1, 1, 3] },
    { name: "BASS", bands: [7, 5, 1, 0, 1, 2, 1, 0, 8, 1] },
    { name: "AIR", bands: [-1, 0, -2, 1, 4, 6, 7, 6, 0, 6] },
    { name: "STUDIO", bands: [2, 3, -3, 1, 5, 4, 3, 2, 3, 4] },
  ];
  const REV_MODES = [
    { name: "DRY", wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true },
    { name: "CLUB", wetMix: 0.65, decay: 3.2, roomSize: 2.4, dry: false },
    { name: "WALL 100%", wetMix: 1.0, decay: 3.5, roomSize: 2.3, dry: false },
    { name: "MAX 200%", wetMix: 2.0, decay: 3.8, roomSize: 2.6, dry: false },
  ];
  const DB_CHIPS = [10, 25, 50, 100, 200];
  const banks = ["M1", "M2", "M3"];
  let UI = null,
    activeTab = "Mixer",
    activePreset = null,
    activeSlot = null,
    vizMode = "wave";
  let peakHoldPct = 0,
    peakHoldDecay = 0,
    wavePhase = 0,
    live = false,
    flashTimer,
    scanId = 0;

  const playerState = {
    loaded: false,
    loading: false,
    activeId: null,
    name: "",
    isProcessedRec: false,
    playing: false,
    loop: true,
    soloMode: true,
    monitor: true,
    volume: 1.2,
    currentTime: 0,
    duration: 0,
    recording: false,
    recTime: 0,
    clips: [],
  };

  function defaults() {
    return {
      crystalVoice: true,
      masterGain: 1.0,
      preAmp: 1.0,
      stereoWidth: 0,
      pitch: 0,
      eqBands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      effect: null,
      reverb: { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true },
      pcBoost: { enabled: false, db: 0 },
      proMic: false,
      echoKill: true,
      bgClean: false,
      fakeMute: false,
      fakeDeafen: false,
    };
  }
  const ui_state = {
    ...defaults(),
    fakeMute: !!window.TXRFakeMute,
    fakeDeafen: !!window.TXRFakeDeafen,
  };
  const s = ui_state;
  function haptic(ms = 8) {
    try {
      navigator.vibrate?.(ms);
    } catch {}
  }
  function send(type, payload) {
    window.dispatchEvent(
      new CustomEvent("txrcore:cmd", {
        detail: { type, payload: payload && { ...payload } },
      }),
    );
  }
  const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
  const signed = (v) => (v >= 0 ? "+" : "") + v;
  const gainToDb = (g) => (g <= 0 ? -Infinity : 20 * Math.log10(g));
  const fmtDb = (db) => (!Number.isFinite(db) ? "-∞" : signed(db.toFixed(1)) + "dB");
  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec <= 0) return "00:00";
    const m = Math.floor(sec / 60);
    const sc = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(sc).padStart(2, "0");
  }
  function getDbTierInfo(enabled, db) {
    if (!enabled || !db) return { label: "STANDBY", cls: "", pct: 0 };
    if (db <= 15) return { label: "STUDIO", cls: "studio", pct: 22 };
    if (db <= 35) return { label: "PC APO", cls: "apo", pct: 44 };
    if (db <= 75) return { label: "BROADCAST", cls: "broadcast", pct: 66 };
    if (db <= 140) return { label: "OVERDRIVE", cls: "overdrive", pct: 86 };
    return { label: "NUCLEAR", cls: "nuclear", pct: 100 };
  }
  function createEl(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = "txr-" + cls;
    if (text != null) el.textContent = text;
    return el;
  }
  const div = (cls, ...nodes) => {
    const node = createEl("div", cls);
    node.append(...nodes);
    return node;
  };
  const span = (cls, text) => createEl("span", cls, text);
  function icon(cls, name) {
    const el = span(cls);
    el.innerHTML = SVG[name];
    return el;
  }
  function button(cls, label, callback, title) {
    const el = createEl("button", cls, label);
    el.type = "button";
    if (title) {
      el.title = title;
      el.setAttribute("aria-label", title);
    }
    el.addEventListener("click", (e) => {
      if (!el.dataset.dragged) {
        haptic();
        callback(e);
      }
    });
    return el;
  }
  function pressed(node, value, cls = "active") {
    node.classList.toggle(cls, !!value);
    node.setAttribute("aria-pressed", String(!!value));
  }
  function flashStatus(msg) {
    if (!UI) return;
    clearTimeout(flashTimer);
    UI.statusEl.textContent = msg;
    UI.statusEl.classList.add("flash");
    flashTimer = setTimeout(() => {
      UI.statusEl.classList.remove("flash");
      UI.statusEl.textContent = live ? "Live" : "Ready";
    }, 1450);
  }
  function attachDoubleTap(el, callback) {
    let last = -Infinity;
    el.style.touchAction = "manipulation";
    el.title = "Double tap to reset";
    el.addEventListener("click", () => {
      const now = performance.now();
      if (now - last < 330) {
        last = -Infinity;
        haptic(10);
        callback();
      } else last = now;
    });
  }
  function readSlots() {
    try {
      const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      if (all && typeof all === "object" && !Array.isArray(all)) return all;
    } catch {}
    return {};
  }
  function writeSlot(slotId) {
    try {
      const all = readSlots();
      const { fakeMute, fakeDeafen, ...settings } = s;
      all[slotId] = settings;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      activeSlot = slotId;
      haptic(16);
      flashStatus("Saved → " + slotId);
      UI.syncSlots();
    } catch {
      flashStatus("Save failed");
    }
  }
  function loadSlot(slotId) {
    const data = readSlots()[slotId];
    if (!data || typeof data !== "object") {
      flashStatus("Hold " + slotId + " to Save");
      return;
    }
    const safe = (v, min, max, fallback) =>
      Number.isFinite(v) ? clamp(v, min, max) : fallback;
    Object.assign(s, {
      crystalVoice: data.crystalVoice !== false,
      masterGain: safe(data.masterGain, 0, 8, 1),
      preAmp: safe(data.preAmp, 0, 5, 1),
      stereoWidth: safe(data.stereoWidth, 0, 100, 0),
      pitch: safe(data.pitch, -12, 12, 0),
      eqBands: EQ_LABELS.map((_, i) => safe(data.eqBands?.[i], -12, 12, 0)),
      effect: EFFECT_LIST.some((f) => f.id === data.effect) ? data.effect : null,
      reverb: {
        wetMix: safe(data.reverb?.wetMix, 0, 2, 0),
        decay: safe(data.reverb?.decay, 0.1, 8, 3.5),
        roomSize: safe(data.reverb?.roomSize, 0.1, 6, 2.3),
        dry: data.reverb?.dry !== false,
      },
      pcBoost: {
        enabled: data.pcBoost?.enabled === true,
        db: safe(data.pcBoost?.db, 0, 200, 0),
      },
      proMic: !!data.proMic,
      echoKill: data.echoKill !== false,
      bgClean: !!data.bgClean,
    });
    activeSlot = slotId;
    activePreset = null;
    const { masterGain, preAmp, stereoWidth, pitch } = s;
    send("crystal", { enabled: s.crystalVoice });
    send("set", { masterGain, preAmp, stereoWidth, pitch });
    s.eqBands.forEach((value, index) => send("setEqBand", { index, value }));
    send("setEffect", { effect: s.effect });
    send("setReverb", s.reverb);
    send("setProMic", { enabled: s.proMic });
    send("setPCBoost", s.pcBoost);
    send("setEchoKill", { enabled: s.echoKill });
    send("setBgClean", { enabled: s.bgClean });
    renderActiveTab();
    UI.syncDocks();
    flashStatus("Loaded " + slotId);
  }
  function slotButton(id) {
    let timer,
      held = false;
    const btn = button(
      "slot",
      id,
      (e) => {
        if (e.shiftKey) writeSlot(id);
        else if (!held || e.detail === 0) loadSlot(id);
        held = false;
      },
      id + " • Tap to load • Hold or Shift-click to save",
    );
    function stop() {
      clearTimeout(timer);
    }
    function save() {
      stop();
      if (!held) {
        held = true;
        writeSlot(id);
      }
    }
    btn.onpointerdown = (e) => {
      held = false;
      stop();
      if (e.button === 0) timer = setTimeout(save, 450);
    };
    for (const type of ["pointerup", "pointerleave", "pointercancel", "blur"])
      btn.addEventListener(type, stop);
    btn.oncontextmenu = (e) => {
      e.preventDefault();
      save();
    };
    return btn;
  }
  const RE_PHONE_BUILTIN =
    /headset\s*earpiece|\bearpiece\b|speakerphone|phone\s*mic|built-?in|internal\s*mic|bottom\s*mic|top\s*mic|main\s*mic|communications|system\s*default/i;
  const RE_BLUETOOTH =
    /\bbluetooth\b|\bbt\b|\ba2dp\b|\bhfp\b|\bsco\b|\btws\b|airpod|buds|earbud|neckband|hands-?free|boat|oneplus|realme|boult|noise|sony|jbl|bose|sennheiser|marshall|nothing|cmf|oppo|enco|redmi|galaxy\s*buds|beats|iqoo\s*tws/i;
  const RE_WIRED_USB =
    /wired\s*headset|wired\s*headphone|wired\s*earphone|usb\s*audio|usb\s*headset|usb-?c|type-?c|external\s*mic|\bheadphone|\bearphone|\baux\b|line-?in|hyperx|razer|logitech|steelseries|corsair|fifine|maono|boya/i;
  function cleanDeviceLabel(label, fallback) {
    const clean = (label || "")
      .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*/gi, "")
      .replace(/^(default|communications)\s*-\s*/i, "")
      .trim();
    return !clean || /^(default|headset\s*earpiece|speakerphone)$/i.test(clean)
      ? fallback
      : clean;
  }
  function classifyLabel(label) {
    if (!label) return null;
    if (RE_BLUETOOTH.test(label))
      return {
        kind: "bt",
        mode: "BT AUDIO",
        name: cleanDeviceLabel(label, "Bluetooth Headset"),
      };
    if (RE_WIRED_USB.test(label))
      return {
        kind: "wired",
        mode: "WIRED RAW",
        name: cleanDeviceLabel(label, "Wired Headphones"),
      };
    if (RE_PHONE_BUILTIN.test(label))
      return {
        kind: "phone",
        mode: "PHONE MIC",
        name: cleanDeviceLabel(label, "Phone Internal Mic"),
      };
    return null;
  }
  async function scanRealAudioHardware() {
    const id = ++scanId;
    let result;
    try {
      const track = window.__TXR_CORE_CHAIN__?.src?.mediaStream?.getAudioTracks()[0];
      if (track?.label && track.readyState !== "ended")
        result = classifyLabel(track.label) || {
          kind: "mic",
          mode: "INPUT",
          name: cleanDeviceLabel(track.label, "Default Mic"),
        };
      if (!result) {
        const list = (await navigator.mediaDevices?.enumerateDevices()) || [];
        const inputs = list.filter((d) => d.kind === "audioinput" && d.label);
        const outputs = list.filter((d) => d.kind === "audiooutput" && d.label);
        result =
          [...inputs, ...outputs]
            .map((d) => classifyLabel(d.label))
            .find((d) => d && d.kind !== "phone") || classifyLabel(inputs[0]?.label);
        if (!result && inputs.length)
          result = {
            kind: "mic",
            mode: "INPUT",
            name: cleanDeviceLabel(inputs[0].label, "Default Mic"),
          };
      }
    } catch {}
    if (id !== scanId || !UI) return;
    const dev = result || { kind: "phone", mode: "PHONE MIC", name: "Phone Internal Mic" };
    UI.deviceIcon.innerHTML =
      SVG[
        dev.kind === "bt" ? "bluetooth" : dev.kind === "wired" ? "headphone" : "mic"
      ];
    UI.deviceName.textContent = dev.name;
    UI.deviceName.title = dev.name;
    UI.deviceBadge.textContent = dev.mode;
    UI.deviceBadge.className = "txr-device-badge " + dev.kind;
    return result;
  }
  function changed() {
    if (activeSlot) {
      activeSlot = null;
      UI.syncSlots();
    }
    activePreset = null;
    for (const el of UI.body.querySelectorAll(".txr-preset.active"))
      pressed(el, false);
    UI.syncSignalChain();
    UI.syncMini();
    updateTabDots();
  }
  function updateTabDots() {
    const dots = UI.tabDots;
    dots.FX.classList.toggle("show", !!s.effect);
    dots.EQ.classList.toggle(
      "show",
      s.eqBands.some((v) => v !== 0),
    );
    dots.Reverb.classList.toggle("show", !s.reverb.dry && s.reverb.wetMix > 0);
    dots.Player.classList.toggle("show", playerState.playing || playerState.recording);
  }
  function syncLocalReset() {
    Object.assign(s, defaults());
    window.TXRFakeMute = false;
    window.TXRFakeDeafen = false;
    activePreset = activeSlot = null;
    if (UI) {
      renderActiveTab();
      UI.syncDocks();
    }
  }
  function performHardRestart() {
    haptic(18);
    syncLocalReset();
    flashStatus("Engine Restarted");
    send("restart");
    scanRealAudioHardware();
  }
  function paintRangeFill(slider, color) {
    const min = Number(slider.min) || 0;
    const max = Number(slider.max) || 100;
    const pct = max > min ? clamp(((slider.valueAsNumber - min) / (max - min)) * 100, 0, 100) : 0;
    slider.style.background =
      "linear-gradient(90deg," + color + " " + pct + "%,#ffffff1c " + pct + "%)";
  }
  function buildSlider({
    label,
    min,
    max,
    step,
    value,
    defaultVal,
    format,
    onInput,
    color = "#ebd094",
  }) {
    const lab = span("slider-label", label);
    const slider = createEl("input", "range");
    Object.assign(slider, { type: "range", min, max, step });
    slider.setAttribute("aria-label", label);
    const valEl = span("slider-val");
    const row = div("slider", lab, slider, valEl);
    function set(v) {
      slider.value = v;
      valEl.textContent = format(slider.valueAsNumber);
      slider.setAttribute("aria-valuetext", valEl.textContent);
      paintRangeFill(slider, color);
    }
    slider.oninput = () => {
      set(slider.valueAsNumber);
      onInput(slider.valueAsNumber);
    };
    for (const node of [lab, valEl])
      attachDoubleTap(node, () => {
        set(defaultVal);
        onInput(defaultVal);
        flashStatus(label + " Reset");
      });
    set(value);
    return { el: row, set };
  }
  function buildMixerTab() {
    const root = div("mixer");

    const cvStatus = span("cv-state", s.crystalVoice ? "ON" : "OFF");
    const cvBtn = button(
      "crystal-bar",
      null,
      () => {
        s.crystalVoice = !s.crystalVoice;
        send("crystal", { enabled: s.crystalVoice });
        pressed(cvBtn, s.crystalVoice);
        cvStatus.textContent = s.crystalVoice ? "ON" : "OFF";
        changed();
        flashStatus(s.crystalVoice ? "Crystal Voice ON" : "Crystal Voice OFF");
      },
      "Toggle Crystal Voice Clarity Stage",
    );
    cvBtn.append(
      div("cv-left", icon("cv-ico", "crystal"), span("cv-title", "Crystal Voice")),
      cvStatus,
    );
    pressed(cvBtn, s.crystalVoice);
    root.append(cvBtn);

    const db = (v) => fmtDb(gainToDb(v));
    const specs = [
      ["masterGain", "Master Gain", 0, 8, 0.05, 1, db, "#ebd094"],
      ["preAmp", "Pre-Amp", 0, 5, 0.05, 1, db, "#d99e66"],
      ["stereoWidth", "Stereo Width", 0, 100, 1, 0, (v) => v + "%", "#c98474"],
      [
        "pitch",
        "Pitch",
        -12,
        12,
        0.1,
        0,
        (v) => signed(v.toFixed(1)) + "st",
        "#e06c75",
      ],
    ];
    for (const [key, label, min, max, step, defaultVal, format, color] of specs) {
      const slider = buildSlider({
        label,
        min,
        max,
        step,
        defaultVal,
        format,
        color,
        value: s[key],
        onInput: (v) => {
          s[key] = v;
          send("set", { [key]: v });
          changed();
        },
      });
      root.append(slider.el);
    }
    root.append(
      div(
        "row-end",
        span("hint", "Hold M1–M3 to save • Tap to load"),
        button("btn-ghost", "Reset", performHardRestart),
      ),
    );
    return root;
  }
  function buildEffectsTab() {
    const grid = div("fx-grid");
    function choose(fx) {
      s.effect = fx && s.effect !== fx.id ? fx.id : null;
      send("setEffect", { effect: s.effect });
      changed();
      Array.from(grid.children).forEach((node, i) =>
        pressed(node, EFFECT_LIST[i].id === s.effect),
      );
      flashStatus(s.effect ? "FX: " + fx.name : "FX Cleared");
    }
    for (const fx of EFFECT_LIST) {
      const cell = button("fx-cell", null, () => choose(fx));
      cell.style.setProperty("--fx-color", fx.color);
      const ic = span("fx-icon");
      ic.innerHTML = fx.svg;
      cell.append(ic, span("fx-name", fx.name));
      pressed(cell, s.effect === fx.id);
      grid.append(cell);
    }
    return div(
      "effects",
      grid,
      button("clear-fx", "✕  Clear Active Effect", () => choose(null)),
    );
  }
  function buildEqTab() {
    const curves = div("eq-curves"),
      root = div("eq-wrap", div("eq-zero"));
    const sliders = [];
    function syncCurves() {
      EQ_CURVES.forEach((curve, i) =>
        pressed(
          curves.children[i],
          curve.bands.every((v, j) => v === s.eqBands[j]),
        ),
      );
    }
    for (const curve of EQ_CURVES) {
      curves.append(
        button("eq-curve", curve.name, () => {
          curve.bands.forEach((v, i) => sliders[i](v));
          syncCurves();
          changed();
          flashStatus("EQ: " + curve.name);
        }),
      );
    }
    EQ_LABELS.forEach((label, i) => {
      const slider = createEl("input", "eq-slider");
      Object.assign(slider, { type: "range", min: -12, max: 12, step: 0.5 });
      slider.setAttribute("aria-label", label);
      const val = span("eq-val"),
        lbl = span("eq-label", label);
      const draw = (v) => {
        slider.value = v;
        val.textContent = signed(v);
        slider.setAttribute("aria-valuetext", val.textContent + " dB");
        paintRangeFill(slider, "#ccaa68");
      };
      const setBand = (v) => {
        s.eqBands[i] = v;
        draw(v);
        send("setEqBand", { index: i, value: v });
      };
      sliders.push(setBand);
      const apply = (v) => {
        setBand(v);
        syncCurves();
        changed();
      };
      slider.oninput = () => apply(slider.valueAsNumber);
      for (const node of [val, lbl]) attachDoubleTap(node, () => apply(0));
      draw(s.eqBands[i]);
      root.append(div("eq-col", val, div("eq-track", slider), lbl));
    });
    syncCurves();
    return div("eq-shell", curves, root);
  }
  function buildReverbTab() {
    const bars = Array.from({ length: 28 }, () => div("rev-bar"));
    const viz = div("rev-viz", ...bars),
      modes = div("rev-modes");
    const sliders = {};
    function paintReverbViz() {
      const { dry, wetMix, decay, roomSize } = s.reverb;
      const isOver = !dry && wetMix > 1.0;
      viz.classList.toggle("overdrive", isOver);
      const spread = Math.max(0.4, decay * 0.35 + roomSize * 0.25);
      const normWet = clamp(wetMix / 1.35, 0, 1);
      bars.forEach((b, i) => {
        const env = Math.exp(-i / (bars.length * (spread / (isOver ? 4.8 : 3.2))));
        const amp = dry ? 0 : clamp(normWet * env * (isOver ? 1.25 : 1), 0, 1);
        b.style.transform = "scaleY(" + (0.08 + amp * 0.92) + ")";
        b.style.opacity = 0.2 + amp * 0.8;
      });
      REV_MODES.forEach((m, i) =>
        pressed(
          modes.children[i],
          m.dry
            ? dry || wetMix === 0
            : !dry &&
                Math.abs(m.wetMix - wetMix) < 0.04 &&
                Math.abs(m.decay - decay) < 0.15 &&
                Math.abs(m.roomSize - roomSize) < 0.15,
        ),
      );
    }
    function apply(patch) {
      Object.assign(s.reverb, patch);
      send("setReverb", patch);
      for (const [key, field] of Object.entries(sliders)) field.set(s.reverb[key]);
      paintReverbViz();
      changed();
    }
    for (const { name, ...mode } of REV_MODES)
      modes.append(
        button("rev-mode", name, () => {
          apply(mode);
          flashStatus("Reverb: " + name);
        }),
      );
    const seconds = (v) => v.toFixed(1) + "s";
    for (const [key, label, min, max, step, defaultVal, format, color] of [
      [
        "wetMix",
        "Wet Mix",
        0,
        2,
        0.01,
        0,
        (v) => Math.round(v * 100) + "%",
        "#ebd094",
      ],
      ["decay", "Decay", 0.1, 8, 0.1, 3.5, seconds, "#d99e66"],
      ["roomSize", "Room Size", 0.1, 6, 0.1, 2.3, seconds, "#c98474"],
    ])
      sliders[key] = buildSlider({
        label,
        min,
        max,
        step,
        defaultVal,
        format,
        color,
        value: s.reverb[key],
        onInput: (v) =>
          apply(key === "wetMix" ? { wetMix: v, dry: v <= 0 } : { [key]: v }),
      });
    paintReverbViz();
    return div(
      "reverb",
      viz,
      modes,
      ...Object.values(sliders).map((x) => x.el),
      div(
        "row-end",
        span("hint", "3ms Deep-Ducking 200% Reverb • 55ms Pre-Delay"),
        button("btn-ghost", "Dry Off", () => {
          apply({ wetMix: 0, dry: true });
          flashStatus("Reverb Dry");
        }),
      ),
    );
  }

  // --- ADVANCE SOVEREIGN RECORDING PLAYER & LIVE ANIMATED DECK (MULTI-CLIP + DELETE + REC TIMER) ---
  function buildPlayerTab() {
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "audio/*,.mp3,.wav,.m4a,.ogg,.webm,.aac";
    fileInput.hidden = true;
    fileInput.onchange = () => {
      const f = fileInput.files && fileInput.files[0];
      if (f) {
        try {
          const url = URL.createObjectURL(f);
          send("playerLoad", { url, name: f.name || "Mobile Recording" });
          flashStatus("Loaded: " + (f.name || "Audio").slice(0, 16));
        } catch (e) {
          flashStatus("Load Failed");
        }
      }
      fileInput.value = "";
    };

    const discRing1 = div("pl-shock s1");
    const discRing2 = div("pl-shock s2");
    const discCore = div(
      "pl-disc",
      div("pl-grooves"),
      div("pl-disc-shine"),
      div("pl-disc-hub", icon("pl-hub-ico", "crown")),
    );
    const turntable = div("pl-turntable", discRing1, discRing2, discCore);

    const badge = span("pl-badge", "STANDBY");
    const trackName = span("pl-name", "Tap LOAD to pick recording");
    const vizBars = Array.from({ length: 24 }, (_, i) => {
      const b = div("pl-vbar");
      b.style.setProperty("--i", String(i));
      b.style.setProperty("--d", (0.38 + ((i * 7) % 11) * 0.045).toFixed(3) + "s");
      return b;
    });
    const vizWrap = div("pl-viz", ...vizBars);
    const meta = div("pl-meta", div("pl-title-row", badge, trackName), vizWrap);

    const stage = div("pl-stage", turntable, meta);

    const timeCur = span("pl-time", "00:00");
    const seek = createEl("input", "range");
    Object.assign(seek, { type: "range", min: 0, max: 100, step: 0.1, value: 0 });
    seek.classList.add("txr-pl-seek");
    let seeking = false;
    seek.onpointerdown = () => { seeking = true; };
    seek.onpointerup = () => { seeking = false; };
    seek.oninput = () => {
      timeCur.textContent = fmtTime(seek.valueAsNumber);
      paintRangeFill(seek, "#f3ca76");
      send("playerSeek", { time: seek.valueAsNumber });
    };
    const timeDur = span("pl-time", "00:00");
    const seekRow = div("pl-seek-row", timeCur, seek, timeDur);

    const uploadBtn = button(
      "pl-act",
      null,
      () => fileInput.click(),
      "Upload Mobile Recording",
    );
    uploadBtn.append(icon("pl-ico", "upload"), span("", "LOAD"));

    const playBtn = button(
      "pl-play",
      null,
      () => {
        if (!playerState.loaded) {
          fileInput.click();
          return;
        }
        send("playerToggle");
      },
      "Play / Pause in VC",
    );
    const playIco = icon("pl-play-ico", "play");
    const playTxt = span("", "PLAY");
    playBtn.append(playIco, playTxt);

    const stopBtn = button(
      "pl-act",
      null,
      () => send("playerStop"),
      "Stop Recording",
    );
    stopBtn.append(icon("pl-ico", "stop"), span("", "STOP"));

    const recBtn = button(
      "pl-act pl-rec",
      null,
      () => {
        send("playerRecToggle");
      },
      "Start / Stop Live Loud Recording",
    );
    const recTxt = span("", "REC");
    recBtn.append(icon("pl-ico", "rec"), recTxt);

    const delBtn = button(
      "pl-act pl-del",
      null,
      () => {
        if (!playerState.loaded && playerState.clips.length === 0) {
          flashStatus("Nothing to Delete");
          return;
        }
        send("playerDelete", { id: playerState.activeId });
        flashStatus("Recording Deleted");
      },
      "Delete Active Recording",
    );
    delBtn.append(icon("pl-ico", "trash"), span("", "DEL"));

    const transport = div("pl-transport", uploadBtn, playBtn, stopBtn, recBtn, delBtn);

    const loopBtn = button("pl-chip", "LOOP", () => {
      send("playerSet", { loop: !playerState.loop });
      flashStatus(!playerState.loop ? "Loop ON" : "Loop OFF");
    });
    const soloBtn = button("pl-chip", "SOLO: MIC OFF", () => {
      send("playerSet", { soloMode: !playerState.soloMode });
      flashStatus(!playerState.soloMode ? "Mic 100% Locked" : "Mic + Audio Mix");
    });
    const monBtn = button("pl-chip", "MONITOR", () => {
      send("playerSet", { monitor: !playerState.monitor });
      flashStatus(!playerState.monitor ? "Monitor ON" : "Monitor OFF");
    });
    const toggles = div("pl-toggles", loopBtn, soloBtn, monBtn);

    const volSlider = buildSlider({
      label: "Deck Drive",
      min: 0,
      max: 4,
      step: 0.05,
      value: playerState.volume,
      defaultVal: 1.2,
      format: (v) => Math.round(v * 100) + "%",
      color: "#ebd094",
      onInput: (v) => {
        playerState.volume = v;
        send("playerSet", { volume: v });
      },
    });

    const clipStrip = div("pl-clips");
    let lastClipsSig = "";

    const root = div(
      "player-shell",
      fileInput,
      stage,
      seekRow,
      transport,
      toggles,
      volSlider.el,
      clipStrip,
    );

    function syncPlayerUI() {
      const p = playerState;
      root.classList.toggle("is-playing", p.playing);
      root.classList.toggle("is-recording", p.recording);
      root.classList.toggle("is-loaded", p.loaded);

      if (p.recording) {
        badge.textContent = "REC " + fmtTime(p.recTime);
        badge.className = "txr-pl-badge rec";
      } else if (p.loading) {
        badge.textContent = "LOADING";
        badge.className = "txr-pl-badge ready";
      } else if (p.playing) {
        badge.textContent = p.isProcessedRec ? "AIR LOUD" : "ON AIR";
        badge.className = "txr-pl-badge live";
      } else if (p.loaded) {
        badge.textContent = p.isProcessedRec ? "LOUD REC" : "READY";
        badge.className = "txr-pl-badge ready";
      } else {
        badge.textContent = "STANDBY";
        badge.className = "txr-pl-badge";
      }

      if (p.recording) {
        trackName.textContent = "Recording Live Loud Mic (" + fmtTime(p.recTime) + ")";
      } else if (p.loaded) {
        trackName.textContent = p.name;
      } else {
        trackName.textContent = "Tap LOAD or REC to start";
      }
      trackName.title = p.name || "";

      playIco.innerHTML = SVG[p.playing ? "pause" : "play"];
      playTxt.textContent = p.playing ? "PAUSE" : "PLAY";
      pressed(playBtn, p.playing);

      recTxt.textContent = p.recording ? "STOP" : "REC";
      pressed(recBtn, p.recording);

      delBtn.classList.toggle("has-file", p.loaded || p.clips.length > 0);

      pressed(loopBtn, p.loop);
      pressed(soloBtn, p.soloMode);
      soloBtn.textContent = p.soloMode ? "SOLO: MIC OFF" : "MIX: MIC+REC";
      pressed(monBtn, p.monitor);

      const dur = p.duration > 0 ? p.duration : 100;
      if (!seeking) {
        seek.max = dur;
        seek.value = Math.min(dur, p.currentTime || 0);
        paintRangeFill(seek, p.playing ? "#f5d890" : "#b89652");
      }
      timeCur.textContent = p.recording ? fmtTime(p.recTime) : fmtTime(p.currentTime);
      timeDur.textContent = p.recording ? "LIVE" : fmtTime(p.duration);

      const sig =
        (p.activeId || "") +
        "|" +
        p.clips.map((c) => c.id + ":" + c.name).join(",");
      if (sig !== lastClipsSig) {
        lastClipsSig = sig;
        clipStrip.replaceChildren();
        clipStrip.hidden = p.clips.length === 0;
        for (const c of p.clips) {
          const isAct = c.id === p.activeId;
          const item = div("pl-clip-pill");
          if (isAct) item.classList.add("active");
          const selBtn = button("pl-clip-sel", c.name, () => {
            send("playerSelect", { id: c.id });
            flashStatus("Selected: " + c.name.slice(0, 14));
          });
          const xBtn = button(
            "pl-clip-x",
            "✕",
            (e) => {
              e.stopPropagation();
              send("playerDelete", { id: c.id });
              flashStatus("Clip Removed");
            },
            "Delete " + c.name,
          );
          item.append(selBtn, xBtn);
          clipStrip.append(item);
        }
      }
    }

    syncPlayerUI();
    UI._syncPlayerTab = syncPlayerUI;
    return root;
  }

  function buildPresetsTab() {
    const list = div("preset-list");
    for (const p of PRESETS) {
      const card = button("preset", null, () => {
        activePreset = p.name;
        activeSlot = null;
        if (p.name === "Pro 30K Studio") {
          Object.assign(s, defaults(), {
            proMic: true,
            eqBands: [1, 2, -2, 0, 3, 2, 1, 1, 1, 2],
            pcBoost: { enabled: false, db: 0 },
          });
          send("crystal", { enabled: s.crystalVoice });
          send("setProMic", { enabled: true });
          send("set", { stereoWidth: 0 });
          send("setPCBoost", s.pcBoost);
          send("setEchoKill", { enabled: true });
          send("setBgClean", { enabled: false });
          s.eqBands.forEach((value, index) => send("setEqBand", { index, value }));
        } else if (p.name === "Clean") {
          Object.assign(s, defaults());
          send("crystal", { enabled: s.crystalVoice });
          send("setProMic", { enabled: false });
          send("set", { stereoWidth: 0 });
          send("setPCBoost", s.pcBoost);
          send("setEchoKill", { enabled: true });
          send("setBgClean", { enabled: false });
          s.eqBands.forEach((value, index) => send("setEqBand", { index, value }));
        }
        const patch = { masterGain: p.master, preAmp: p.preAmp, pitch: p.pitch };
        Object.assign(s, patch, { effect: p.effect, reverb: { ...p.reverb } });
        send("set", patch);
        send("setEffect", { effect: p.effect });
        send("setReverb", p.reverb);
        for (const el of list.children) pressed(el, el === card);
        UI.syncDocks();
        updateTabDots();
        flashStatus("Loaded: " + p.name);
      });
      card.append(
        span("", p.name),
        span("preset-tag", p.proMic ? "30K MIC" : p.effect || "studio"),
      );
      pressed(card, p.name === activePreset);
      list.append(card);
    }
    return list;
  }
  function renderActiveTab() {
    if (!UI) return;
    UI._syncPlayerTab = null;
    const idx = TABS.indexOf(activeTab);
    const content = [
      buildMixerTab,
      buildEffectsTab,
      buildEqTab,
      buildReverbTab,
      buildPlayerTab,
      buildPresetsTab,
    ][idx]();
    content.classList.add("txr-tab-anim");
    UI.body.replaceChildren(content);
    UI.body.scrollTop = 0;
    UI.tabPill.style.transform = "translateX(" + idx * 100 + "%)";
    UI.tabButtons.forEach((el, i) => pressed(el, i === idx));
    updateTabDots();
  }
  function toggleRack(key) {
    s[key] = !s[key];
    const enabled = s[key];
    if (key === "fakeMute") {
      window.TXRFakeMute = enabled;
    } else if (key === "fakeDeafen") {
      window.TXRFakeDeafen = enabled;
    } else if (key === "proMic") {
      send("setProMic", { enabled });
      changed();
    } else if (key === "echoKill") {
      send("setEchoKill", { enabled });
      changed();
    } else if (key === "bgClean") {
      send("setBgClean", { enabled });
      changed();
    }
    const names = {
      echoKill: "HW Echo Kill",
      bgClean: "BG Voice Kill",
      proMic: "Pro 30K Mic",
      fakeMute: "Fake Mute",
      fakeDeafen: "Fake Deafen",
    };
    flashStatus(names[key] + (enabled ? " ON" : " OFF"));
    UI.syncDocks();
  }
  function buildEngineRackDock() {
    const wrap = div("rack-dock");
    const updates = [];
    for (const [key, ic, label, cls, title] of [
      ["echoKill", "shield", "ECHO", "echo-on", "Hardware Echo Cancellation"],
      ["bgClean", "bgclean", "BG KILL", "bg-on", "Background Voice Killer"],
      ["proMic", "promic", "PRO 30K", "promic-on", "PC +15dB Studio Mic Boost"],
      ["fakeMute", "mute", "F-MUTE", "stealth-on", "6-Layer Fake Mute"],
      ["fakeDeafen", "deaf", "F-DEAF", "stealth-on", "6-Layer Fake Deafen"],
      ["restart", "power", "RESET", "restart-btn", "Hard Restart Engine"],
    ]) {
      const btn = button(
        "rack-btn",
        null,
        key === "restart" ? performHardRestart : () => toggleRack(key),
        title,
      );
      const name = span("rack-label", label);
      btn.append(span("rack-led"), icon("rack-icon", ic), name);
      if (key === "restart") btn.classList.add(cls);
      else
        updates.push(() => {
          pressed(btn, s[key], cls);
          if (key === "echoKill") {
            btn.classList.toggle("echo-off", !s[key]);
            name.textContent = s[key] ? "ECHO" : "RAW";
          }
        });
      wrap.append(btn);
    }
    return { el: wrap, sync: () => updates.forEach((fn) => fn()) };
  }
  function setBoost(enabled, db, notify = true) {
    s.pcBoost = { enabled, db };
    send("setPCBoost", s.pcBoost);
    changed();
    UI.syncDocks();
    if (notify) flashStatus(enabled ? "Preamp +" + db + "dB" : "Preamp OFF");
  }
  function buildPCBoostDock() {
    const tierPill = span("tier-pill");
    const titleRow = div(
      "pc-title-row",
      span("pc-title", "PC Crystal EQ Preamp"),
      tierPill,
    );
    const meta = div(
      "pc-meta",
      titleRow,
      span("pc-sub", "OTT + 3-Band Saturn • Pure Mono Brickwall"),
    );
    const toggle = button(
      "switch",
      null,
      () => setBoost(!s.pcBoost.enabled, s.pcBoost.db || 25),
      "Toggle PC Crystal EQ Preamp",
    );
    toggle.append(span("switch-knob"));
    const powerFill = div("power-fill");
    const dbSlider = buildSlider({
      label: "Crystal dB",
      min: 0,
      max: 200,
      step: 1,
      value: s.pcBoost.db,
      defaultVal: 0,
      format: (v) => "+" + Math.round(v) + "dB",
      onInput: (v) => setBoost(v > 0, v, false),
    });
    const chips = DB_CHIPS.map((v) =>
      button("db-chip", "+" + v, () => setBoost(true, v)),
    );
    const el = div(
      "pc-dock",
      div("pc-head", meta, toggle),
      div("power-rail", powerFill),
      dbSlider.el,
      div("db-chips", ...chips),
    );
    function sync() {
      const { enabled, db } = s.pcBoost;
      const tier = getDbTierInfo(enabled, db);
      el.classList.toggle("live-on", enabled && db > 0);
      tierPill.textContent = tier.label;
      tierPill.className = "txr-tier-pill " + tier.cls;
      powerFill.style.width =
        (enabled ? Math.max(tier.pct, (db / 200) * 100) : 0) + "%";
      dbSlider.set(db);
      pressed(toggle, enabled, "on");
      chips.forEach((b, i) => pressed(b, enabled && Math.round(db) === DB_CHIPS[i]));
    }
    return { el, sync };
  }
  function place(el, x, y) {
    el.style.left = clamp(x, 0, Math.max(0, innerWidth - el.offsetWidth)) + "px";
    el.style.top = clamp(y, 0, Math.max(0, innerHeight - el.offsetHeight)) + "px";
    el.style.bottom = el.style.right = "auto";
    el.style.transform = "none";
  }
  function enableDrag(el, handle, snapEdges) {
    let drag = null;
    handle.style.touchAction = "none";
    handle.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || drag) return;
      if (
        e.target.closest("button,[role=button]") &&
        el !== handle.closest("button")
      )
        return;
      const rect = el.getBoundingClientRect();
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: rect.left,
        top: rect.top,
        moved: false,
      };
      handle.setPointerCapture(e.pointerId);
    };
    handle.onpointermove = (e) => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      el.classList.add("dragging");
      place(el, drag.left + dx, drag.top + dy);
    };
    handle.onlostpointercapture =
      handle.onpointerup =
      handle.onpointercancel =
        (e) => {
          if (drag?.id !== e.pointerId) return;
          if (drag.moved) {
            el.classList.remove("dragging");
            if (snapEdges) {
              const rect = el.getBoundingClientRect();
              place(
                el,
                rect.left + rect.width / 2 < innerWidth / 2
                  ? 12
                  : innerWidth - rect.width - 12,
                rect.top,
              );
            }
            el.dataset.dragged = "true";
            setTimeout(() => delete el.dataset.dragged, 140);
          }
          drag = null;
        };
  }
  function buildMeter(miniFill) {
    const canvas = createEl("canvas", "wave-canvas");
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = 58 * dpr;
    canvas.height = 18 * dpr;
    const ctx = canvas.getContext("2d");
    const specBars = Array.from({ length: 16 }, () => span("spec-bar"));
    const spec = div("spec", ...specBars);
    const meterFill = div("meter-fill"),
      peak = div("meter-peak");
    const meter = div("meter", meterFill, div("meter-grid"), peak);
    const scale = div(
      "meter-scale",
      ...[-60, -45, -30, -15, 0].map((v) => {
        const n = span("tick", v === 0 ? "0dB" : v);
        n.style.left = ((v + 60) / 60) * 100 + "%";
        return n;
      }),
    );
    const lim = span("lim-led", "PEAK"),
      val = span("meter-val", "-∞");
    const row = div(
      "meter-row",
      div("viz-box", canvas, spec),
      div("meter-col", meter, scale),
      lim,
      val,
    );
    const [opus, aec, bg, pro, cv, rev, apo, deck] = [
      "510K",
      "AEC",
      "BG",
      "30K",
      "CV",
      "REV",
      "APO",
      "DECK",
    ].map((t) => span("sig-pill", t));
    const chain = div("sig-chain", opus, aec, bg, pro, cv, rev, apo, deck);
    const el = div("meter-block", row, chain);
    el.title = "Tap to toggle Waveform / Spectrum";
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        el.click();
      }
    };
    let level = -Infinity,
      frame = {};
    el.onclick = () => {
      vizMode = vizMode === "wave" ? "spec" : "wave";
      haptic(6);
      updateMeter(level);
      flashStatus(vizMode === "wave" ? "Oscilloscope" : "Spectrum");
    };
    function syncSignalChain() {
      opus.classList.toggle("on-gold", live);
      aec.classList.toggle("on-green", s.echoKill);
      bg.classList.toggle("on-green", s.bgClean);
      pro.classList.toggle("on-gold", s.proMic);
      cv.classList.toggle("on-green", s.crystalVoice);
      const revOn = !s.reverb.dry && s.reverb.wetMix > 0;
      rev.textContent = revOn ? Math.round(s.reverb.wetMix * 100) + "%" : "REV";
      rev.className =
        "txr-sig-pill" +
        (revOn ? (s.reverb.wetMix > 1.0 ? " on-hot" : " on-gold") : "");
      const { enabled, db } = s.pcBoost;
      const on = enabled && db > 0;
      apo.textContent = on ? "+" + Math.round(db) : "APO";
      apo.className =
        "txr-sig-pill" + (on ? (db >= 100 ? " on-hot" : " on-gold") : "");
      deck.textContent = playerState.recording
        ? "REC"
        : playerState.playing
          ? "AIR"
          : "DECK";
      deck.className =
        "txr-sig-pill" +
        (playerState.recording
          ? " on-hot"
          : playerState.playing
            ? " on-gold"
            : "");
    }
    function drawWave(norm) {
      if (!ctx) return;
      const w = canvas.width,
        h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      wavePhase += 0.34;
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, "#d8b47040");
      grad.addColorStop(0.5, "#f7e6bb");
      grad.addColorStop(1, "#d8b47040");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      const hasSamples = frame.samples && frame.samples.length > 0;
      const amp = norm < 0.03 ? 1.2 * dpr : Math.max(1.8 * dpr, norm * (h * 0.44));
      for (let x = 0; x <= w; x += 2) {
        const r = x / w;
        const y = hasSamples
          ? h / 2 -
            clamp((frame.samples[Math.floor(r * frame.samples.length)] || 0) * 1.8, -1, 1) *
              h *
              0.45
          : h / 2 + Math.sin(r * 12 + wavePhase) * amp * Math.sin(r * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    function updateMeter(db, data = frame) {
      frame = data || {};
      if (!Number.isFinite(db) && db !== -Infinity) return;
      level = db;
      const norm = clamp((db + 60) / 60, 0, 1),
        pct = norm * 100;
      meterFill.style.width = miniFill.style.width = pct + "%";
      val.textContent = fmtDb(db);
      lim.textContent = frame.limiting ? "LIMIT" : "PEAK";
      lim.classList.toggle("hot", frame.limiting || db > -3);
      canvas.hidden = vizMode !== "wave";
      spec.hidden = !canvas.hidden;
      const now = performance.now();
      if (!canvas.hidden) drawWave(norm);
      else {
        const hasSpec = frame.spectrum && frame.spectrum.length > 0;
        const t = now * 0.013;
        specBars.forEach((bar, i) => {
          const sy = hasSpec
            ? Math.max(0.06, frame.spectrum[i] || 0)
            : norm < 0.03
              ? 0.12
              : clamp(
                  norm * (1 - Math.abs(i - 7.5) / 9) * (0.72 + 0.28 * Math.sin(t + i * 1.08)) * 1.18,
                  0.14,
                  1,
                );
          bar.style.transform = "scaleY(" + sy.toFixed(2) + ")";
        });
      }
      if (pct >= peakHoldPct) {
        peakHoldPct = pct;
        peakHoldDecay = now + 720;
      } else if (now > peakHoldDecay) peakHoldPct = Math.max(pct, peakHoldPct - 2.4);
      peak.style.left = Math.min(98.5, peakHoldPct) + "%";
      peak.style.opacity = peakHoldPct > 2 ? "1" : "0";
    }
    updateMeter(-Infinity);
    return { el, updateMeter, syncSignalChain };
  }
  function buildShell() {
    document.querySelectorAll(".bc-root, #txr-root-v2, #txr-core-host").forEach((n) => n.remove());
    const host = document.createElement("div");
    host.id = "txr-core-host";
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = SHADOW_CSS;
    const launcherDot = span("launcher-dot");
    const launcher = button("launcher", null, () => openFullPanel());
    launcher.append(
      launcherDot,
      span("launcher-text", "TXR CORE"),
      span("launcher-ver", "SOVEREIGN"),
    );
    const miniDot = span("launcher-dot"),
      miniFill = div("mini-fill");
    const miniPlayBtn = button(
      "mini-btn",
      "PLAY",
      () => {
        if (!playerState.loaded) {
          activeTab = "Player";
          openFullPanel();
          renderActiveTab();
        } else {
          send("playerToggle");
        }
      },
      "Play / Pause Recording",
    );
    const miniProBtn = button("mini-btn", "30K", () => toggleRack("proMic"), "Pro 30K Studio Mic");
    const miniApoBtn = button("mini-btn", "APO", () =>
      setBoost(!s.pcBoost.enabled, s.pcBoost.db || 25),
    );
    const miniRevBtn = button("mini-btn", "REV", () => {
      const on = !s.reverb.dry && s.reverb.wetMix > 0;
      if (!on) {
        Object.assign(s.reverb, { dry: false, wetMix: 1.0 });
      } else if (s.reverb.wetMix < 1.95) {
        Object.assign(s.reverb, { dry: false, wetMix: 2.0 });
      } else {
        Object.assign(s.reverb, { dry: true, wetMix: 0 });
      }
      send("setReverb", s.reverb);
      changed();
      if (activeTab === "Reverb") renderActiveTab();
    });
    const miniMuteBtn = button(
      "mini-btn",
      "MUTE",
      () => toggleRack("fakeMute"),
      "6-Layer Fake Mute",
    );
    const miniExpandBtn = button(
      "mini-btn",
      null,
      () => openFullPanel(),
      "Expand console",
    );
    miniExpandBtn.innerHTML = SVG.expand;
    const miniHud = div(
      "minihud",
      miniDot,
      div("mini-meter", miniFill),
      miniPlayBtn,
      miniProBtn,
      miniApoBtn,
      miniRevBtn,
      miniMuteBtn,
      miniExpandBtn,
    );
    function syncMini() {
      pressed(miniPlayBtn, playerState.playing, "rev-max");
      miniPlayBtn.textContent = playerState.playing ? "AIR" : "PLAY";
      pressed(miniProBtn, s.proMic, "on");
      pressed(miniApoBtn, s.pcBoost.enabled, "on");
      miniApoBtn.textContent = s.pcBoost.enabled ? "+" + Math.round(s.pcBoost.db) : "APO";
      const revOn = !s.reverb.dry && s.reverb.wetMix > 0;
      pressed(miniRevBtn, revOn, "rev-on");
      miniRevBtn.classList.toggle("rev-max", revOn && s.reverb.wetMix > 1.0);
      miniRevBtn.textContent = revOn ? Math.round(s.reverb.wetMix * 100) + "%" : "REV";
      pressed(miniMuteBtn, s.fakeMute, "on");
    }
    function show(el) {
      for (const item of [launcher, panel, miniHud]) item.hidden = item !== el;
      if (el.style.left) place(el, el.offsetLeft, el.offsetTop);
    }
    function openFullPanel() {
      show(panel);
      place(
        panel,
        (innerWidth - panel.offsetWidth) / 2,
        (innerHeight - panel.offsetHeight) / 2,
      );
      scanRealAudioHardware();
    }
    const closeBtn = button("hdr-btn", "✕", () => show(launcher), "Close console");
    closeBtn.classList.add("close");
    const miniBtn = button("hdr-btn", null, () => show(miniHud), "Mini-HUD Mode");
    miniBtn.classList.add("mini");
    miniBtn.innerHTML = SVG.minimize;
    const titleRow = div(
      "title-row",
      span("title", "TXR CORE"),
      span("mk-tag", "ATELIER"),
    );
    const brand = div(
      "brand",
      icon("brand-ico", "crown"),
      div("title-wrap", titleRow, span("edition", "SOVEREIGN AUDIO CONSOLE")),
    );
    const statusDot = span("status-dot"),
      statusEl = span("status-text", "Ready");
    statusEl.setAttribute("aria-live", "polite");
    const header = div(
      "header",
      div("header-left", closeBtn, miniBtn, brand),
      div("status", statusDot, statusEl),
    );
    const deviceIcon = icon("device-icon", "mic"),
      deviceName = span("device-name", "Phone Internal Mic");
    const deviceBadge = button(
      "device-badge",
      "PHONE MIC",
      async () => {
        flashStatus(
          (await scanRealAudioHardware()) ? "Hardware Verified" : "Phone Mic",
        );
      },
      "Tap to verify hardware",
    );
    const slots = banks.map(slotButton);
    function syncSlots() {
      const all = readSlots();
      slots.forEach((btn, i) => {
        btn.classList.toggle("saved", !!all[banks[i]]);
        pressed(btn, activeSlot === banks[i]);
      });
    }
    const deviceBar = div(
      "device-bar",
      div("device-left", deviceIcon, deviceName),
      div("device-right", deviceBadge, div("slots", ...slots)),
    );
    const tabPill = div("tab-pill"),
      tabDots = {};
    const tabButtons = TABS.map((t) => {
      const btn = button("tab", null, () => {
        if (activeTab !== t) {
          activeTab = t;
          renderActiveTab();
        }
      });
      btn.dataset.tab = t;
      tabDots[t] = span("tab-dot");
      btn.append(span("tab-name", t), tabDots[t]);
      return btn;
    });
    const tabBar = div("tabbar", tabPill, ...tabButtons);
    const meter = buildMeter(miniFill),
      body = div("body");
    const rackDock = buildEngineRackDock(),
      pcDock = buildPCBoostDock();
    const footer = div(
      "footer",
      div(
        "footer-left",
        span("credit", "CRAFTED BY"),
        span("footer-sig", "TXR HUB"),
      ),
      div(
        "vad-pill",
        icon("vad-icon", "shield"),
        span("vad-text", "OTT • SATURN • APK"),
      ),
    );
    const panel = div(
      "panel",
      header,
      deviceBar,
      div("tabbar-wrap", tabBar),
      meter.el,
      body,
      rackDock.el,
      pcDock.el,
      footer,
    );
    show(launcher);
    shadow.append(style, panel, miniHud, launcher);
    enableDrag(panel, header, false);
    enableDrag(miniHud, miniHud, false);
    enableDrag(launcher, launcher, true);
    UI = {
      host,
      shadow,
      panel,
      miniHud,
      launcher,
      launcherDot,
      miniDot,
      header,
      tabBar,
      tabPill,
      tabButtons,
      tabDots,
      body,
      statusEl,
      statusDot,
      deviceIcon,
      deviceName,
      deviceBadge,
      syncMini,
      syncSlots,
      syncSignalChain: meter.syncSignalChain,
      updateMeter: meter.updateMeter,
      _syncPlayerTab: null,
      syncDocks() {
        rackDock.sync();
        pcDock.sync();
        syncSlots();
        syncMini();
        meter.syncSignalChain();
      },
      syncLive() {
        statusDot.classList.toggle("ready", live);
        launcherDot.classList.toggle("live", live);
        miniDot.classList.toggle("live", live);
        launcher.classList.toggle("live-ring", live);
        statusEl.textContent = live ? "Live" : "Ready";
        meter.syncSignalChain();
      },
    };
    renderActiveTab();
    UI.syncDocks();
    UI.syncLive();
    document.documentElement.append(host);
    scanRealAudioHardware();
  }
  window.addEventListener("txrcore:levels", (ev) =>
    UI?.updateMeter(ev.detail?.out ?? ev.detail?.in, ev.detail),
  );
  window.addEventListener("txrcore:player", (ev) => {
    if (ev.detail) {
      Object.assign(playerState, ev.detail);
      if (Array.isArray(ev.detail.clips)) playerState.clips = ev.detail.clips;
    }
    if (!UI) return;
    if (UI._syncPlayerTab) UI._syncPlayerTab();
    UI.syncMini();
    UI.syncSignalChain();
    updateTabDots();
  });
  window.addEventListener("txrcore:device", scanRealAudioHardware);
  window.addEventListener("txrcore:restarted", () => {
    syncLocalReset();
    flashStatus("Engine Restarted");
  });
  window.addEventListener("txrcore:ready", (ev) => {
    live = true;
    UI?.syncLive();
    flashStatus("Mic • " + (ev.detail?.mode || "Live"));
    scanRealAudioHardware();
  });
  window.addEventListener("txrcore:idle", () => {
    live = false;
    UI?.syncLive();
    flashStatus("Mic stopped");
  });
  window.addEventListener("txrcore:warning", (e) => flashStatus(e.detail));
  window.addEventListener("storage", (ev) => {
    if (ev.key === STORAGE_KEY || ev.key === null) UI?.syncSlots();
  });
  window.addEventListener("resize", () => {
    if (!UI) return;
    for (const el of [UI.panel, UI.launcher, UI.miniHud])
      if (!el.hidden && el.style.left) place(el, el.offsetLeft, el.offsetTop);
  });
  navigator.mediaDevices?.addEventListener?.("devicechange", scanRealAudioHardware);
  function boot() {
    if (!document.getElementById("txr-core-host")) buildShell();
  }
  function waitForDiscordAndBoot() {
    if (
      document.getElementById("app-mount") ||
      document.querySelector('[class*="app-"]')
    )
      boot();
    else setTimeout(boot, 3000);
  }
  const SHADOW_CSS = /* css */ `
    :host {
      all: initial;
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2147483647;
      font:
        12px/1.2 Inter,
        -apple-system,
        BlinkMacSystemFont,
        "Segoe UI",
        Roboto,
        sans-serif;
      -webkit-font-smoothing: antialiased;
      color: #eee7da;
      color-scheme: dark;
    }
    *,
    *::before,
    *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }
    [hidden] {
      display: none !important;
    }
    button,
    input {
      font: inherit;
      color: inherit;
      border: 0;
      background: none;
      cursor: pointer;
      min-width: 0;
    }
    button {
      transition:
        background 0.16s,
        border-color 0.16s,
        transform 0.15s,
        color 0.15s;
    }
    button:active {
      transform: scale(0.96);
    }
    button:hover {
      filter: brightness(1.2);
    }
    svg {
      width: 14px;
      height: 14px;
      display: block;
    }
    @keyframes txrOpen {
      from {
        opacity: 0;
        transform: translateY(6px) scale(0.975);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    @keyframes txrTabIn {
      from {
        opacity: 0;
        transform: translateY(4px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    @keyframes txrPulse {
      50% {
        opacity: 0.65;
        transform: scale(1.15);
      }
    }
    @keyframes txrRingGlow {
      50% {
        box-shadow:
          0 8px 32px #000c,
          0 0 24px #d6a45154;
      }
    }
    @keyframes txrDiscSpin {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes txrShockwave {
      0% {
        transform: scale(0.85);
        opacity: 0.78;
      }
      100% {
        transform: scale(1.48);
        opacity: 0;
      }
    }
    @keyframes txrBarDance {
      0%,
      100% {
        transform: scaleY(0.18);
      }
      45% {
        transform: scaleY(1);
      }
      72% {
        transform: scaleY(0.42);
      }
    }
    @keyframes txrStageAura {
      0%,
      100% {
        box-shadow:
          inset 0 0 18px #e8bd691a,
          0 0 14px #e8bd6922;
      }
      50% {
        box-shadow:
          inset 0 0 28px #f5d18238,
          0 0 22px #f5d18244;
      }
    }
    @keyframes txrRecPulse {
      0%,
      100% {
        box-shadow:
          inset 0 0 16px #ff334d28,
          0 0 12px #ff334d33;
      }
      50% {
        box-shadow:
          inset 0 0 28px #ff334d55,
          0 0 20px #ff334d66;
      }
    }
    .txr-panel,
    .txr-launcher,
    .txr-minihud {
      position: fixed;
      pointer-events: auto;
      user-select: none;
      isolation: isolate;
      cursor: default;
    }
    .txr-launcher,
    .txr-minihud,
    .txr-header,
    .txr-header-left,
    .txr-brand,
    .txr-title-row,
    .txr-status,
    .txr-device-bar,
    .txr-device-left,
    .txr-device-right,
    .txr-slots,
    .txr-tab,
    .txr-meter-row,
    .txr-sig-chain,
    .txr-slider,
    .txr-preset,
    .txr-row-end,
    .txr-pc-head,
    .txr-pc-title-row,
    .txr-footer,
    .txr-footer-left,
    .txr-vad-pill,
    .txr-crystal-bar,
    .txr-cv-left,
    .txr-pl-stage,
    .txr-pl-title-row,
    .txr-pl-seek-row,
    .txr-pl-act,
    .txr-pl-play,
    .txr-pl-clips,
    .txr-pl-clip-pill {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .txr-header,
    .txr-device-bar,
    .txr-preset,
    .txr-row-end,
    .txr-pc-head,
    .txr-footer,
    .txr-crystal-bar {
      justify-content: space-between;
    }
    .txr-hdr-btn,
    .txr-brand-ico,
    .txr-viz-box,
    .txr-mini-btn,
    .txr-slot,
    .txr-eq-track,
    .txr-pl-turntable,
    .txr-pl-disc,
    .txr-pl-disc-hub {
      display: grid;
      place-items: center;
    }
    .txr-launcher,
    .txr-minihud {
      border-radius: 999px;
      cursor: grab;
    }
    .txr-launcher {
      bottom: 24px;
      right: 14px;
      gap: 10px;
      padding: 0 14px;
    }
    .txr-launcher.live-ring {
      animation: txrRingGlow 3s infinite;
    }
    .txr-launcher-ver,
    .txr-mk-tag,
    .txr-device-badge,
    .txr-tier-pill,
    .txr-lim-led {
      font-size: 7px;
      font-weight: 800;
      letter-spacing: 0.65px;
      border: 1px solid #eec77d4a;
      padding: 3px 6px;
      color: #f4dca2;
      background: #dfb56218;
      border-radius: 5px;
      white-space: nowrap;
    }
    .txr-launcher-ver,
    .txr-device-badge,
    .txr-tier-pill {
      border-radius: 999px;
    }
    .txr-launcher-dot,
    .txr-status-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #b19355;
      flex: none;
    }
    .txr-launcher-dot.live,
    .txr-status-dot.ready {
      background: #46f3a3;
      box-shadow: 0 0 9px #36ed9e;
      animation: txrPulse 2s infinite;
    }
    .txr-minihud {
      top: 16px;
      left: 50%;
      transform: translateX(-50%);
      height: 44px;
    }
    .txr-mini-meter,
    .txr-meter,
    .txr-power-rail {
      position: relative;
      background: #ffffff13;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: inset 0 1px 3px #000b;
    }
    .txr-mini-meter {
      width: 40px;
      height: 6px;
    }
    .txr-mini-fill,
    .txr-meter-fill,
    .txr-power-fill {
      width: 0;
      height: 100%;
      background: linear-gradient(90deg, #43dda0, #f3ca76 70%, #fa6471);
      transition: width 0.06s linear;
    }
    .txr-mini-btn {
      font-weight: 800;
      padding: 0 7px;
      background: #ffffff09;
      border: 1px solid #ffffff19;
      border-radius: 16px;
    }
    .txr-mini-btn.on,
    .txr-mini-btn.rev-on {
      color: #ffe4a8;
      background: #eac47530;
      border-color: #eac47588;
    }
    .txr-mini-btn.rev-max {
      color: #ffb0b9;
      background: #e8485834;
      border-color: #ff6b7a99;
    }
    .txr-panel {
      width: min(366px, calc(100vw - 14px));
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: txrOpen 0.2s ease-out;
    }
    .txr-panel > * {
      flex: none;
    }
    .txr-header {
      padding: 0 12px;
      cursor: grab;
      border-bottom: 1px solid var(--iv-line);
    }
    .dragging,
    .txr-header:active {
      cursor: grabbing;
      animation: none;
      transition: none;
    }
    .txr-hdr-btn {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      font-size: 11px;
      color: #bcb8ad;
      background: #ffffff08;
      border: 1px solid #dbbd813b;
    }
    .txr-hdr-btn.close:hover {
      color: #ff8592;
      border-color: #ff8592;
    }
    .txr-brand {
      margin-left: 4px;
    }
    .txr-brand-ico {
      border-radius: 50%;
      color: #f4d08a;
      border: 1px solid;
    }
    .txr-title-wrap,
    .txr-pc-meta,
    .txr-meter-col,
    .txr-mixer,
    .txr-reverb,
    .txr-eq-shell,
    .txr-eq-col,
    .txr-preset-list,
    .txr-rack-btn,
    .txr-fx-cell,
    .txr-player-shell,
    .txr-pl-meta {
      display: flex;
      flex-direction: column;
    }
    .txr-title-wrap,
    .txr-pc-meta {
      gap: 3px;
    }
    .txr-mk-tag {
      font-size: 6px;
      padding: 2px 4px;
    }
    .txr-edition {
      font-weight: 650;
    }
    .txr-status {
      background: #070809;
      border: 1px solid #e6c58747;
      font-size: 8px;
      font-weight: 700;
      text-transform: uppercase;
      border-radius: 20px;
      white-space: nowrap;
    }
    .txr-status-text,
    .txr-device-name,
    .txr-pl-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .txr-device-bar {
      height: 37px;
      padding: 0 12px;
      border-bottom: 1px solid #ffffff0b;
    }
    .txr-device-left {
      min-width: 0;
    }
    .txr-device-icon {
      color: #d5b77c;
    }
    .txr-device-name {
      font-size: 10px;
      font-weight: 600;
    }
    .txr-device-badge {
      color: #bfbaae;
      border-color: #ffffff22;
      background: #ffffff07;
    }
    .txr-device-badge.bt {
      color: #aaceff;
      background: #29548233;
    }
    .txr-device-badge.wired {
      color: #ebcc90;
      background: #93642129;
    }
    .txr-slots {
      gap: 4px;
      border-left: 1px solid #ffffff19;
      padding-left: 6px;
    }
    .txr-slot {
      font: 700 9px monospace;
      background: #ffffff08;
      border: 1px solid #ffffff18;
      border-radius: 6px;
    }
    .txr-slot.saved {
      color: #edcd90;
      border-color: #dec48a66;
    }
    .txr-slot.active,
    .txr-eq-curve.active {
      color: #fff4cf;
      border-color: #f6dba5;
      background: #e5bb6a33;
      box-shadow: 0 0 9px #d5ac622d;
    }
    .txr-tabbar {
      position: relative;
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      padding: 2px;
      border: 1px solid var(--iv-line);
      border-radius: 10px;
      background: #050608;
    }
    .txr-tab-pill {
      position: absolute;
      inset: 2px auto 2px 2px;
      width: calc((100% - 4px) / 6);
      border-radius: 7px;
      transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .txr-tab {
      position: relative;
      justify-content: center;
      font-weight: 700;
      gap: 3px;
    }
    .txr-tab-dot {
      display: none;
      width: 4px;
      height: 4px;
      background: #ebd094;
      border-radius: 50%;
      box-shadow: 0 0 6px #ebd094;
    }
    .txr-tab-dot.show {
      display: block;
    }
    .txr-meter-block {
      display: grid;
      cursor: pointer;
      border-bottom: 1px solid var(--iv-line);
    }
    .txr-viz-box {
      width: 64px;
      height: 22px;
      background: #0e0e0d;
      border: 1px solid var(--iv-line);
      border-radius: 6px;
    }
    .txr-wave-canvas {
      width: 58px;
      height: 18px;
    }
    .txr-spec {
      display: flex;
      align-items: flex-end;
      gap: 1.5px;
      height: 15px;
    }
    .txr-spec-bar,
    .txr-rev-bar {
      width: 2px;
      height: 100%;
      background: linear-gradient(#f7e6bb, #c89c49 70%, #72562c);
      transform-origin: bottom;
      transition: transform 0.09s;
      border-radius: 2px;
    }
    .txr-meter-col {
      flex: 1;
      gap: 4px;
    }
    .txr-meter {
      height: 7px;
    }
    .txr-meter-grid {
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(
        90deg,
        transparent 0 4.5px,
        #07080bbd 4.5px 6.5px
      );
    }
    .txr-meter-peak {
      position: absolute;
      inset: 0 auto 0 0;
      width: 2px;
      background: #fff9d2;
      box-shadow: 0 0 6px #f6e3bc;
    }
    .txr-meter-scale {
      position: relative;
      height: 8px;
      font-family: monospace;
    }
    .txr-tick {
      position: absolute;
      transform: translateX(-50%);
    }
    .txr-tick:first-child {
      transform: none;
    }
    .txr-tick:last-child {
      transform: translateX(-100%);
    }
    .txr-lim-led {
      padding: 2px 4px;
      background: #ffffff08;
      border-color: #ffffff22;
    }
    .txr-meter-val,
    .txr-slider-val,
    .txr-eq-val,
    .txr-db-chip,
    .txr-sig-pill,
    .txr-pl-time {
      font:
        600 10px ui-monospace,
        monospace;
      font-variant-numeric: tabular-nums;
    }
    .txr-meter-val {
      text-align: right;
    }
    .txr-sig-chain {
      gap: 3px;
    }
    .txr-sig-pill {
      text-align: center;
      flex: 1;
      background: #ffffff06;
      border: 1px solid #ffffff12;
      border-radius: 4px;
    }
    .txr-sig-pill.on-gold,
    .txr-tier-pill.apo {
      background: #d8b47024;
      border-color: #ebc88272;
      color: #f3dba0;
    }
    .txr-sig-pill.on-green,
    .txr-mini-btn.bg-on,
    .txr-tier-pill.studio {
      background: #2be68b1f;
      border-color: #2be68b73;
      color: #74f8b8;
    }
    .txr-sig-pill.on-hot,
    .txr-lim-led.hot,
    .txr-tier-pill.nuclear {
      background: #e848582a;
      border-color: #e8485888;
      color: #ffa2ac;
    }
    .txr-body {
      height: 228px;
      overflow: auto;
      overscroll-behavior: contain;
    }
    .txr-tab-anim {
      animation: txrTabIn 0.16s ease-out;
    }
    .txr-mixer,
    .txr-reverb,
    .txr-eq-shell,
    .txr-player-shell {
      min-height: 100%;
    }
    .txr-player-shell {
      gap: 6px;
      justify-content: flex-start;
    }
    .txr-pl-stage {
      position: relative;
      padding: 7px 9px;
      border-radius: 12px;
      background: linear-gradient(145deg, #121216, #08090c);
      border: 1px solid #edce8c2e;
      gap: 10px;
      overflow: hidden;
      transition: border-color 0.25s, box-shadow 0.25s;
      flex: none;
    }
    .txr-player-shell.is-playing .txr-pl-stage {
      border-color: #f5d388aa;
      animation: txrStageAura 2.2s ease-in-out infinite;
    }
    .txr-player-shell.is-recording .txr-pl-stage {
      border-color: #ff475e99;
      animation: txrRecPulse 1.1s ease-in-out infinite;
    }
    .txr-pl-turntable {
      position: relative;
      width: 46px;
      height: 46px;
      flex: none;
    }
    .txr-pl-shock {
      position: absolute;
      inset: 0;
      border-radius: 50%;
      border: 1.5px solid #f5d388;
      opacity: 0;
      pointer-events: none;
    }
    .txr-player-shell.is-playing .txr-pl-shock.s1 {
      animation: txrShockwave 1.8s cubic-bezier(0.16, 0.84, 0.44, 1) infinite;
    }
    .txr-player-shell.is-playing .txr-pl-shock.s2 {
      animation: txrShockwave 1.8s 0.9s cubic-bezier(0.16, 0.84, 0.44, 1) infinite;
    }
    .txr-pl-disc {
      position: relative;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: radial-gradient(circle, #2a2113 0%, #0d0e11 45%, #1d1914 78%, #09090b 100%);
      border: 1.5px solid #d4ab6088;
      box-shadow: 0 3px 10px #000c, inset 0 0 8px #000a;
      animation: txrDiscSpin 3.2s linear infinite;
      animation-play-state: paused;
    }
    .txr-player-shell.is-playing .txr-pl-disc {
      border-color: #ffe39e;
      box-shadow: 0 0 14px #e8bd6966, inset 0 0 10px #000a;
      animation-play-state: running;
    }
    .txr-pl-grooves {
      position: absolute;
      inset: 4px;
      border-radius: 50%;
      background: repeating-radial-gradient(
        circle,
        transparent 0 2.5px,
        #f2d5921c 2.5px 3.2px
      );
    }
    .txr-pl-disc-shine {
      position: absolute;
      inset: 1px;
      border-radius: 50%;
      background: conic-gradient(
        transparent 0deg,
        #ffe9b355 35deg,
        transparent 80deg,
        transparent 180deg,
        #ffe9b344 220deg,
        transparent 270deg
      );
    }
    .txr-pl-disc-hub {
      position: relative;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: radial-gradient(circle, #ffe7a8, #b88836);
      border: 1px solid #16110a;
      color: #1c1306;
      z-index: 2;
    }
    .txr-pl-hub-ico svg {
      width: 9px;
      height: 9px;
    }
    .txr-pl-meta {
      flex: 1;
      min-width: 0;
      gap: 5px;
    }
    .txr-pl-badge {
      font: 800 7px ui-monospace, monospace;
      letter-spacing: 0.5px;
      padding: 2px 5px;
      border-radius: 4px;
      background: #ffffff0e;
      border: 1px solid #ffffff1c;
      color: #a9a192;
      flex: none;
    }
    .txr-pl-badge.ready {
      background: #d8b47022;
      border-color: #d8b47066;
      color: #f3dba0;
    }
    .txr-pl-badge.live {
      background: linear-gradient(90deg, #ffe39e, #d4a44c);
      border-color: #fff3c9;
      color: #1f1609;
      box-shadow: 0 0 8px #f5d38888;
    }
    .txr-pl-badge.rec {
      background: #ff334d33;
      border-color: #ff4d63;
      color: #ff99a6;
      animation: txrPulse 1s infinite;
    }
    .txr-pl-name {
      font-size: 10px;
      font-weight: 700;
      color: #f4ebd8;
    }
    .txr-pl-viz {
      height: 22px;
      display: flex;
      align-items: flex-end;
      gap: 2.5px;
      padding: 2px 4px;
      border-radius: 6px;
      background: #060709;
      border: 1px solid #ffffff10;
    }
    .txr-pl-vbar {
      flex: 1;
      height: 100%;
      border-radius: 2px;
      background: linear-gradient(180deg, #fff1c2, #e5b75e 52%, #9a4538);
      transform-origin: bottom;
      transform: scaleY(0.14);
      opacity: 0.35;
      transition: opacity 0.2s, transform 0.2s;
    }
    .txr-player-shell.is-playing .txr-pl-vbar {
      opacity: 0.96;
      animation: txrBarDance var(--d, 0.55s) ease-in-out infinite;
      animation-delay: calc(var(--i, 0) * -0.07s);
    }
    .txr-player-shell.is-recording .txr-pl-vbar {
      background: linear-gradient(180deg, #ff99a6, #ff334d 60%, #7a1222);
      opacity: 0.9;
      animation: txrBarDance var(--d, 0.45s) ease-in-out infinite;
      animation-delay: calc(var(--i, 0) * -0.05s);
    }
    .txr-pl-seek-row {
      gap: 7px;
      flex: none;
    }
    .txr-pl-time {
      font-size: 9px;
      color: #cbbba0;
      width: 32px;
      text-align: center;
      flex: none;
    }
    .txr-pl-seek {
      height: 5px;
    }
    .txr-pl-transport {
      display: grid;
      grid-template-columns: 0.95fr 1.25fr 0.9fr 0.95fr 0.85fr;
      gap: 4px;
      flex: none;
    }
    .txr-pl-act,
    .txr-pl-play {
      justify-content: center;
      height: 29px;
      border-radius: 8px;
      font-size: 8.2px;
      font-weight: 800;
      letter-spacing: 0.35px;
      border: 1px solid #efe1bb24;
      background: linear-gradient(160deg, #222428, #111215);
      color: #e2dac9;
      gap: 3px;
      padding: 0 3px;
    }
    .txr-pl-play {
      background: linear-gradient(165deg, #2e2516, #16120c);
      border-color: #d8b47066;
      color: #f7df9f;
    }
    .txr-pl-play.active {
      background: linear-gradient(165deg, #fff0c6, #d9b36d 62%, #b5853b);
      border-color: #fff5d6;
      color: #1f1508;
      box-shadow: 0 0 14px #e8bd6966;
    }
    .txr-pl-rec.active {
      background: linear-gradient(165deg, #ff334d44, #2b0a10);
      border-color: #ff4d63;
      color: #ffb3be;
      box-shadow: 0 0 12px #ff334d44;
    }
    .txr-pl-del.has-file {
      border-color: #ff5c6c55;
      color: #ff9ea8;
    }
    .txr-pl-del.has-file:hover {
      background: #ff334d2e;
      border-color: #ff5c6caa;
      color: #ffd0d5;
    }
    .txr-pl-ico svg,
    .txr-pl-play-ico svg {
      width: 10px;
      height: 10px;
    }
    .txr-pl-toggles {
      display: grid;
      grid-template-columns: 0.8fr 1.35fr 0.95fr;
      gap: 5px;
      flex: none;
    }
    .txr-pl-chip {
      height: 23px;
      border-radius: 7px;
      font-size: 7.8px;
      font-weight: 800;
      letter-spacing: 0.4px;
      border: 1px solid #ffffff1c;
      background: #ffffff07;
      color: #a8a090;
    }
    .txr-pl-chip.active {
      background: #2be68b1f;
      border-color: #2be68b78;
      color: #74f8b8;
    }
    .txr-player-shell .txr-slider {
      margin-bottom: 0;
      min-height: 22px;
      flex: none;
    }
    .txr-pl-clips {
      gap: 4px;
      overflow-x: auto;
      padding: 2px 0;
      scrollbar-width: none;
      flex: none;
    }
    .txr-pl-clips::-webkit-scrollbar {
      display: none;
    }
    .txr-pl-clip-pill {
      gap: 2px;
      padding: 2px 5px;
      border-radius: 6px;
      background: #ffffff08;
      border: 1px solid #ffffff1a;
      flex: none;
      max-width: 135px;
    }
    .txr-pl-clip-pill.active {
      background: #d8b47028;
      border-color: #f3ca7688;
      color: #fff2cc;
    }
    .txr-pl-clip-sel {
      font-size: 8.5px;
      font-weight: 700;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 98px;
      text-align: left;
    }
    .txr-pl-clip-x {
      font-size: 8px;
      color: #ff8e99;
      padding: 1px 3px;
      border-radius: 4px;
      flex: none;
    }
    .txr-pl-clip-x:hover {
      background: #ff334d38;
      color: #fff;
    }
    .txr-crystal-bar {
      width: 100%;
      padding: 6px 10px;
      margin-bottom: 6px;
      border-radius: 9px;
      background: linear-gradient(160deg, #1d1f23, #111214);
      border: 1px solid #ffffff1a;
      color: #a9a295;
      font-size: 9.5px;
      font-weight: 750;
      letter-spacing: 0.65px;
      text-transform: uppercase;
      flex: none;
    }
    .txr-crystal-bar .txr-cv-ico svg {
      width: 12px;
      height: 12px;
    }
    .txr-crystal-bar .txr-cv-state {
      font: 800 8.5px ui-monospace, monospace;
      padding: 2px 7px;
      border-radius: 999px;
      background: #ffffff0c;
      border: 1px solid #ffffff1c;
    }
    .txr-crystal-bar.active {
      background: linear-gradient(135deg, #2be68b1f, #12261c99);
      border-color: #2be68b88;
      color: #c8ffe4;
      box-shadow: 0 0 12px #2be68b1c, inset 0 1px #ffffff16;
    }
    .txr-crystal-bar.active .txr-cv-ico {
      color: #46f3a3;
    }
    .txr-crystal-bar.active .txr-cv-state {
      background: #2be68b2e;
      border-color: #46f3a399;
      color: #74f8b8;
    }
    .txr-mixer > .txr-slider {
      flex: 1;
    }
    .txr-slider-label {
      flex: none;
      font-weight: 600;
    }
    .txr-slider-val {
      border: 1px solid #d8b47038;
      border-radius: 7px;
      background: #06070a;
      box-shadow: inset 0 1px 3px #0009;
    }
    .txr-slider:focus-within .txr-slider-val {
      border-color: #f5d198;
    }
    .txr-range,
    .txr-eq-slider {
      appearance: none;
      -webkit-appearance: none;
      border-radius: 10px;
      touch-action: none;
      accent-color: #e8c17c;
    }
    .txr-range {
      flex: 1;
    }
    .txr-range::-webkit-slider-thumb,
    .txr-eq-slider::-webkit-slider-thumb {
      appearance: none;
      -webkit-appearance: none;
    }
    .txr-range::-moz-range-thumb,
    .txr-eq-slider::-moz-range-thumb {
      background: linear-gradient(90deg, #906c36, #ffe2a3, #bb924c);
      border: 1px solid #111;
      border-radius: 3px;
    }
    .txr-row-end {
      margin-top: auto;
      padding-top: 4px;
    }
    .txr-hint {
      font-size: 9px;
      line-height: 1.3;
    }
    .txr-btn-ghost,
    .txr-clear-fx,
    .txr-eq-curve,
    .txr-rev-mode,
    .txr-db-chip {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.4px;
      border: 1px solid #d8b47038;
      background: #ffffff07;
      border-radius: 7px;
    }
    .txr-btn-ghost {
      padding: 6px 12px;
      white-space: nowrap;
      text-transform: uppercase;
      color: #ead2a2;
    }
    .txr-fx-grid,
    .txr-eq-curves,
    .txr-eq-wrap,
    .txr-rev-modes,
    .txr-db-chips {
      display: grid;
      gap: 5px;
      grid-template-columns: repeat(5, minmax(0, 1fr));
    }
    .txr-rack-dock {
      display: grid;
      gap: 4px;
      grid-template-columns: repeat(6, minmax(0, 1fr));
    }
    .txr-fx-cell,
    .txr-rack-btn {
      position: relative;
      justify-content: center;
      align-items: center;
      gap: 5px;
      border: 1px solid;
      border-radius: 10px;
    }
    .txr-fx-cell.active {
      background: linear-gradient(155deg, #d8b47038, #14100cf5);
      border-color: var(--fx-color);
      color: #fff7e2;
    }
    .txr-fx-cell.active::after {
      content: "";
      position: absolute;
      top: 6px;
      right: 6px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--fx-color);
      box-shadow: 0 0 6px var(--fx-color);
    }
    .txr-fx-name {
      font-size: 9px;
      font-weight: 600;
    }
    .txr-clear-fx {
      margin-top: 9px;
      width: 100%;
      padding: 9px;
      border-style: dashed;
      color: #dbcaab;
    }
    .txr-clear-fx:hover {
      color: #ff92a5;
    }
    .txr-eq-wrap {
      grid-template-columns: repeat(10, minmax(0, 1fr));
      position: relative;
      align-items: center;
      flex: 1;
      gap: 2px;
    }
    .txr-eq-zero {
      position: absolute;
      top: 50%;
      height: 1px;
      width: 100%;
      background: var(--iv-line);
    }
    .txr-eq-col {
      align-items: center;
      gap: 5px;
    }
    .txr-eq-val {
      color: #ebd094;
    }
    .txr-eq-track {
      display: flex;
      justify-content: center;
      width: 22px;
      height: 114px;
    }
    .txr-eq-slider {
      width: 108px;
      height: 4px;
      transform: rotate(-90deg);
    }
    .txr-eq-curve,
    .txr-rev-mode {
      font-size: 8px;
    }
    .txr-rev-viz {
      height: 33px;
      display: flex;
      align-items: flex-end;
      gap: 3px;
      padding: 4px 8px;
      background: #060709;
      border: 1px solid var(--iv-line);
      border-radius: 8px;
      transition: border-color 0.2s, box-shadow 0.2s;
    }
    .txr-rev-viz.overdrive {
      border-color: #e8485899;
      box-shadow: 0 0 14px #e8485830, inset 0 0 10px #e848581f;
    }
    .txr-rev-viz.overdrive .txr-rev-bar {
      background: linear-gradient(#ffe3a8, #f07b55 55%, #b8293d);
    }
    .txr-rev-bar {
      flex: 1;
    }
    .txr-rev-modes {
      grid-template-columns: repeat(4, 1fr);
      margin: 6px 0;
    }
    .txr-reverb .txr-slider {
      margin-bottom: 3px;
    }
    .txr-preset-list {
      gap: 6px;
    }
    .txr-preset {
      padding: 11px 13px;
      border-radius: 10px;
      border: 1px solid;
      font-size: 11px;
      font-weight: 650;
    }
    .txr-preset-tag {
      font-size: 8px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .txr-preset.active {
      background: linear-gradient(90deg, #d8b47038, #d8b4700a);
      border-color: #e4c482a3;
      color: #fff5d9;
    }
    .txr-rack-dock {
      border-top: 1px solid var(--iv-line);
      background: #0c0c0e;
      padding: 8px 10px;
    }
    .txr-rack-btn {
      font-weight: 800;
      height: 42px;
      gap: 3px;
      padding-top: 4px;
    }
    .txr-rack-icon svg {
      height: 13px;
    }
    .txr-rack-led {
      position: absolute;
      top: 4px;
      height: 2px;
      width: 14px;
      border-radius: 2px;
      background: #ffffff26;
    }
    .txr-rack-btn.echo-on,
    .txr-rack-btn.bg-on {
      background: linear-gradient(#2be68b20, #0e221874);
      border-color: #2be68b85;
      color: #74f8b8;
    }
    .txr-rack-btn.echo-off {
      background: #e848581a;
      border-color: #e8485880;
      color: #ff98a2;
    }
    .txr-rack-btn.promic-on {
      background: linear-gradient(155deg, #f3ca763b, #3a291088);
      border-color: #f7dc9b;
      color: #fff6dc;
      box-shadow: 0 0 12px #e8bd692b;
    }
    .txr-rack-btn.stealth-on,
    .txr-rack-btn.restart-btn {
      background: linear-gradient(#d8b47022, #120f0a);
      border-color: #d8b47066;
      color: #ebd094;
    }
    .txr-rack-btn[aria-pressed="true"] .txr-rack-led,
    .txr-rack-btn.echo-off .txr-rack-led {
      background: currentColor;
      box-shadow: 0 0 7px currentColor;
    }
    .txr-pc-dock {
      border-top: 1px solid #dbbd766b;
    }
    .txr-pc-dock.live-on {
      box-shadow: inset 0 0 35px #eec6821f;
    }
    .txr-pc-head {
      margin-bottom: 7px;
    }
    .txr-pc-title {
      font-size: 10.4px;
      font-weight: 800;
      color: #f7e5bb;
      text-transform: uppercase;
    }
    .txr-pc-sub {
      font-size: 8.5px;
    }
    .txr-tier-pill {
      font-size: 6.5px;
    }
    .txr-tier-pill.broadcast,
    .txr-tier-pill.overdrive {
      color: #ffbc83;
      border-color: #ffaa5577;
    }
    .txr-power-rail {
      height: 3px;
      margin-bottom: 6px;
    }
    .txr-switch {
      width: 44px;
      height: 22px;
      border: 1px solid #ffffff33;
      position: relative;
      border-radius: 20px;
      background: #060709;
      flex: none;
    }
    .txr-switch-knob {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 32%, #d8d4ca, #7a766d);
      transition: transform 0.22s;
    }
    .txr-switch.on {
      background: #e5c07544;
      border-color: #eccd89;
    }
    .txr-switch.on .txr-switch-knob {
      transform: translateX(22px);
      background: radial-gradient(circle at 35% 32%, #fffaf0, #ebd094 65%, #94712d);
    }
    .txr-footer {
      height: 28px;
      padding: 0 13px;
      font-size: 8px;
      letter-spacing: 0.65px;
      background: #060709;
    }
    .txr-footer-sig,
    .txr-vad-pill {
      font-weight: 800;
      color: #e3c88e;
      letter-spacing: 1px;
    }
    .txr-vad-pill svg {
      width: 10px;
    }
    @media (max-height: 625px) {
      .txr-header {
        position: sticky;
        top: 0;
        z-index: 5;
        background-color: #171615 !important;
      }
    }
    @media (max-width: 350px) {
      .txr-status {
        font-size: 7px;
      }
      .txr-header-left {
        min-width: 0;
      }
      .txr-meter-row {
        gap: 4px;
      }
      .txr-eq-val {
        font-size: 8px;
      }
      .txr-device-right {
        gap: 2px;
      }
      .txr-device-badge {
        font-size: 6px;
      }
      .txr-mini-btn {
        padding: 0 5px;
      }
      .txr-edition {
        letter-spacing: 0.4px !important;
      }
    }
  `;
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", waitForDiscordAndBoot, {
      once: true,
    });
  else waitForDiscordAndBoot();
  setInterval(boot, 3000);
})();
(() => {
  "use strict";
  // TXR CORE | Sovereign Atelier • Edition IV
  // Integrated visual layer and intro.
  const key = Symbol.for("txr.atelier.iv");
  if (window[key]) return;
  window[key] = true;
  const css = /* css */ `
    :host {
      --iv-gold: #edca86;
      --iv-ink: #090b0e;
      --iv-line: #edce8c30;
      --iv-type: Georgia, "Times New Roman", serif;
    }
    button {
      font-family: inherit;
      touch-action: manipulation;
    }
    button:focus-visible,
    input:focus-visible,
    [tabindex]:focus-visible {
      outline: 2px solid #ffdf98;
      outline-offset: 2px;
    }
    .txr-intro {
      display: none;
    }
    @keyframes ivFade {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    @keyframes ivRise {
      from {
        opacity: 0;
        transform: translateY(10px);
      }
      to {
        opacity: 1;
        transform: none;
      }
    }
    @keyframes ivSpin {
      to {
        transform: rotate(360deg);
      }
    }
    @keyframes ivTrace {
      to {
        stroke-dashoffset: 0;
      }
    }
    @keyframes ivGlint {
      from {
        background-position: 130% center;
      }
      to {
        background-position: -30% center;
      }
    }
    @keyframes ivLoad {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    .iv-screen {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      pointer-events: auto;
      display: grid;
      place-items: center;
      isolation: isolate;
      overflow: hidden;
      background: radial-gradient(
        ellipse at 50% 40%,
        #2c2316 0,
        #131311 26%,
        #090b0d 55%,
        #040507 95%
      );
      color: var(--iv-gold);
      cursor: pointer;
      animation: ivFade 0.22s backwards;
      transition:
        opacity 0.38s,
        transform 0.45s;
      user-select: none;
    }
    .iv-screen.iv-exit {
      opacity: 0;
      transform: scale(1.045);
      pointer-events: none;
    }
    .iv-screen:before,
    .iv-screen:after {
      content: "";
      position: absolute;
      inset: clamp(10px, 3vw, 34px);
      border: 1px solid #efcd892b;
      pointer-events: none;
    }
    .iv-screen:after {
      inset: calc(clamp(10px, 3vw, 34px) + 5px);
      border: 0;
      background:
        linear-gradient(#e5bd74, #e5bd74) top left,
        linear-gradient(#e5bd74, #e5bd74) top right,
        linear-gradient(#e5bd74, #e5bd74) bottom left,
        linear-gradient(#e5bd74, #e5bd74) bottom right;
      background-size: 24px 1px;
      background-repeat: no-repeat;
    }
    .iv-signature {
      display: grid;
      justify-items: center;
      text-align: center;
      position: relative;
    }
    .iv-dial {
      width: min(54vw, 36dvh, 228px);
      aspect-ratio: 1;
      position: relative;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: radial-gradient(
        circle,
        #2d2417 0,
        #0c0d0e 49%,
        #a58248 49.6%,
        #15120e 50%,
        transparent 52%
      );
      box-shadow: 0 0 80px #d7a14c15;
      animation: ivRise 0.65s both;
    }
    .iv-dial:before,
    .iv-dial:after {
      content: "";
      position: absolute;
      inset: 4%;
      border-radius: 50%;
      background: repeating-conic-gradient(
        #f2d592b0 0deg 0.6deg,
        transparent 0.6deg 3deg
      );
      mask: radial-gradient(closest-side, transparent 89%, #000 90%);
      animation: ivSpin 42s linear infinite;
    }
    .iv-dial:after {
      inset: 0;
      background: conic-gradient(
        transparent 8%,
        #f9d58a 30%,
        #fff6d6 31%,
        transparent 31.2% 58%,
        #d1a357 81%,
        transparent 81.2%
      );
      mask: radial-gradient(closest-side, transparent 98%, #000 99%);
      animation-duration: 3.6s;
    }
    .iv-dial svg {
      width: 80%;
      height: 80%;
      overflow: visible;
      filter: drop-shadow(0 0 9px #ffcb5c55);
    }
    .iv-crown {
      stroke-dasharray: 1;
      stroke-dashoffset: 1;
      animation: ivTrace 1.25s 0.15s cubic-bezier(0.35, 0, 0.2, 1) forwards;
    }
    .iv-word,
    .txr-title,
    .txr-launcher-text {
      color: #f1d59b;
      background: linear-gradient(
        110deg,
        #a47b3b,
        #f3dca4 35%,
        #fffbe6 48%,
        #d2a85c 58%,
        #f3d89a 80%,
        #ad8343
      );
      background-size: 240% 100%;
      background-clip: text;
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
    .iv-word {
      margin-top: clamp(10px, 3vh, 28px);
      font: 500 clamp(24px, 7vw, 42px) / 1.18 var(--iv-type);
      letter-spacing: 0.19em;
      text-indent: 0.19em;
      animation:
        ivRise 0.8s 0.32s both,
        ivGlint 2s 0.4s both;
    }
    .iv-sub {
      font: 600 9px/1.6 system-ui;
      letter-spacing: 0.34em;
      text-indent: 0.34em;
      color: #cfb986;
      margin-top: 10px;
      text-transform: uppercase;
      animation: ivRise 0.7s 0.55s both;
    }
    .iv-progress {
      margin-top: clamp(12px, 4vh, 34px);
      width: 62%;
      height: 1px;
      background: #ffdc9226;
    }
    .iv-progress:after {
      content: "";
      display: block;
      height: 100%;
      background: linear-gradient(90deg, #986c29, #fff6cd, #986c29);
      box-shadow: 0 0 8px #eac47d;
      animation: ivLoad 2.45s cubic-bezier(0.26, 0.4, 0.4, 1) both;
    }
    .iv-skip {
      position: absolute;
      bottom: clamp(28px, 8vh, 80px);
      background: none;
      border: 0;
      color: #c5b99e;
      padding: 10px;
      letter-spacing: 2px;
      text-transform: uppercase;
      font-size: 9px;
      cursor: pointer;
    }
    @media (max-height: 410px) {
      .iv-skip {
        bottom: 12px;
      }
      .iv-dial {
        width: 29vh;
      }
      .iv-sub {
        margin-top: 4px;
      }
    }
    .txr-panel,
    .txr-minihud,
    .txr-launcher {
      border: 1px solid transparent;
      background:
        linear-gradient(160deg, #1d1e20, #0f1114 32%, #090a0d 82%, #181713)
          padding-box,
        linear-gradient(
            126deg,
            #fff0bc,
            #946d34 18%,
            #433626 43%,
            #cfad6c 75%,
            #5d4522 92%,
            #f7d990
          )
          border-box;
      box-shadow:
        0 24px 65px #000b,
        0 5px 12px #0009,
        inset 0 0 0 2px #060708;
    }
    .txr-panel {
      border-radius: 21px;
      max-height: calc(100vh - 20px);
      max-height: calc(100dvh - 20px);
      overflow-y: auto;
      overscroll-behavior: contain;
      scrollbar-width: none;
    }
    .txr-panel::-webkit-scrollbar {
      display: none;
    }
    .txr-header {
      height: 58px;
      flex-basis: 58px;
      background:
        radial-gradient(ellipse at 52% 0, #ab82402e, transparent 76%),
        linear-gradient(#ffffff05, #0002);
    }
    .txr-brand-ico {
      width: 29px;
      height: 29px;
      cursor: pointer;
      background: radial-gradient(circle, #372b18, #090907);
      border-color: #d4ab60;
      box-shadow:
        0 0 0 2px #13100d,
        0 0 0 3px #d5ab5f30;
    }
    .txr-brand-ico svg {
      width: 18px;
      height: 18px;
    }
    .txr-brand {
      gap: 10px;
    }
    .txr-title {
      font: 600 13px/1.2 var(--iv-type);
      letter-spacing: 1.7px;
      animation: ivGlint 7s infinite alternate;
    }
    .txr-edition {
      font-size: 6.8px;
      letter-spacing: 1.25px;
      color: #c3b392;
    }
    .txr-status {
      max-width: 98px;
      padding: 5px 7px;
      letter-spacing: 0.35px;
      color: #eee1c4;
    }
    .txr-status:has(.flash) {
      position: absolute;
      right: 10px;
      max-width: calc(100% - 85px);
      background: #11100d;
      z-index: 3;
    }
    .txr-device-bar,
    .txr-meter-block,
    .txr-tabbar-wrap {
      background: #080a0cca;
    }
    .txr-slot {
      width: 25px;
      height: 23px;
      font-size: 9px;
      color: #a6a293;
    }
    .txr-tabbar-wrap {
      padding: 6px 10px;
      height: 46px;
      flex-basis: 46px;
    }
    .txr-tabbar {
      height: 34px;
    }
    .txr-tab {
      font-size: 9.8px;
      color: #aba9a3;
    }
    .txr-tab-pill,
    .txr-db-chip.active,
    .txr-rev-mode.active {
      background: linear-gradient(170deg, #fff0c6, #d9b36d 64%, #bf9149);
      box-shadow:
        inset 0 1px #fff6d6,
        0 2px 9px #0009;
      border-color: #f7d899;
    }
    .txr-tab.active,
    .txr-db-chip.active,
    .txr-rev-mode.active {
      color: #21180c;
    }
    .txr-tab.active .txr-tab-dot {
      background: #604315;
      box-shadow: none;
    }
    .txr-meter-block {
      gap: 7px;
      padding: 9px 12px;
    }
    .txr-meter-scale {
      color: #a6a08f;
      font-size: 7px;
    }
    .txr-sig-pill {
      color: #a29b8e;
      font-size: 6.4px;
      letter-spacing: 0.1px;
      padding: 3px 1px;
    }
    .txr-meter-val {
      width: 51px;
      color: #f3d599;
    }
    .txr-lim-led {
      color: #a39c90;
    }
    .txr-body {
      background:
        radial-gradient(ellipse at 45% -30%, #d6b17212, transparent 70%),
        linear-gradient(115deg, #16181c, #0e1013);
      padding: 12px;
      scrollbar-color: #a88651 #090a0c;
      scrollbar-width: thin;
    }
    .txr-slider {
      gap: 8px;
      min-height: 28px;
      margin-bottom: 5px;
    }
    .txr-slider-label {
      font-size: 10.8px;
      color: #e4dfd4;
      width: 84px;
    }
    .txr-slider-val {
      width: 62px;
      color: #f4d79c;
      font-size: 10px;
      text-align: center;
      padding: 5px 2px;
    }
    .txr-range {
      min-width: 0;
      height: 6px;
      box-shadow:
        0 1px #ffffff17,
        0 -1px #000;
      position: relative;
    }
    .txr-range::-webkit-slider-thumb,
    .txr-eq-slider::-webkit-slider-thumb {
      background: linear-gradient(
        90deg,
        #755629,
        #fff0bb 15%,
        #d6ae62 39%,
        #583810 46% 54%,
        #e6be74 61%,
        #fff3c6 78%,
        #8f672b
      );
      width: 15px;
      height: 21px;
      border: 1px solid #120f0b;
      border-radius: 4px;
      box-shadow:
        0 2px 4px #000c,
        inset 0 1px #fff8de,
        0 0 0 1px #edc57e4a;
    }
    .txr-eq-slider {
      flex: none;
    }
    .txr-eq-slider::-webkit-slider-thumb {
      width: 11px;
      height: 16px;
    }
    .txr-eq-label,
    .txr-eq-val {
      font-size: 9px;
    }
    .txr-eq-label,
    .txr-hint,
    .txr-preset-tag,
    .txr-footer {
      color: #b5ad9b;
    }
    .txr-eq-curve,
    .txr-rev-mode,
    .txr-db-chip {
      color: #d8c8a8;
      min-height: 23px;
    }
    .txr-fx-cell,
    .txr-rack-btn,
    .txr-preset {
      color: #e0dbcf;
      background: linear-gradient(160deg, #242629, #121315);
      border-color: #efe1bb20;
      box-shadow:
        inset 0 1px #ffffff0e,
        0 2px 3px #0006;
    }
    .txr-fx-icon {
      color: var(--fx-color);
    }
    .txr-fx-icon svg {
      width: 20px;
      height: 20px;
    }
    .txr-fx-grid {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 6px;
    }
    .txr-fx-cell {
      min-width: 0;
      padding: 10px 1px;
    }
    .txr-fx-name {
      overflow-wrap: anywhere;
    }
    .txr-preset-list {
      flex: none;
    }
    .txr-rack-btn {
      font-size: 6.8px;
      letter-spacing: 0.15px;
    }
    .txr-rack-dock {
      padding-inline: 8px;
    }
    .txr-pc-dock {
      padding: 10px 12px;
      background:
        radial-gradient(ellipse at 10% 0, #d8ab5726, transparent 74%),
        linear-gradient(155deg, #171512, #090a0c);
    }
    .txr-pc-sub {
      color: #c7b999;
    }
    .txr-pc-title {
      letter-spacing: 0.85px;
    }
    .txr-tier-pill {
      color: #bfb6a5;
    }
    .txr-launcher {
      height: 44px;
      max-height: 44px;
    }
    .txr-launcher-text {
      font: 600 13px var(--iv-type);
    }
    .txr-minihud {
      max-width: 98vw;
      padding-inline: 8px;
      gap: 4px;
      animation: ivFade 0.2s;
    }
    .txr-mini-btn {
      height: 29px;
      font-size: 8px;
      color: #e0d2b6;
    }
    @media (max-width: 350px) {
      .txr-mk-tag,
      .txr-mini-meter {
        display: none;
      }
      .txr-header,
      .txr-rack-dock,
      .txr-body,
      .txr-pc-dock {
        padding-inline: 7px;
      }
      .txr-header-left {
        gap: 4px;
      }
      .txr-slider {
        gap: 5px;
      }
      .txr-slider-label {
        width: 74px;
        font-size: 10px;
      }
      .txr-brand-ico {
        width: 23px;
        height: 23px;
      }
      .txr-rack-btn {
        font-size: 6.1px;
      }
      .txr-pc-title {
        font-size: 9px;
      }
      .txr-fx-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    }
    @media (prefers-reduced-motion: reduce) {
      *,
      *::before,
      *::after {
        animation: none !important;
        transition: none !important;
      }
      .iv-crown {
        stroke-dashoffset: 0;
      }
    }
  `;

  let shown = false;
  function mount() {
    const root = document.getElementById("txr-core-host")?.shadowRoot;
    if (
      !root ||
      root.querySelector("#iv-style") ||
      !root.querySelector(".txr-panel")
    )
      return;
    const style = document.createElement("style");
    style.id = "iv-style";
    style.textContent = css;
    root.append(style);
    const brand = root.querySelector(".txr-brand-ico");
    const emblem = `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">
      <circle cx="50" cy="50" r="47" stroke-opacity=".4" stroke-width=".5"/>
      <path d="M50 15l2 4-2 4-2-4zM50 77l2 4-2 4-2-4z" fill="currentColor"/>
      <path class="iv-crown" pathLength="1" d="M30 60L22 36l17 11 11-19 11 19 17-11-8 24Z M31 65h38 M38 70h24"/>
      <path d="M50 43l4 7-4 6-4-6Z" fill="currentColor"/>
    </svg>`;
    function intro() {
      if (root.querySelector(".iv-screen")) return;
      const oldFocus = root.activeElement;
      const screen = document.createElement("div");
      screen.className = "iv-screen";
      screen.setAttribute("role", "dialog");
      screen.setAttribute("aria-label", "TXR Core Sovereign Atelier");
      screen.innerHTML = `<div class="iv-signature"><div class="iv-dial">${emblem}</div>
        <div class="iv-word">TXR CORE</div><div class="iv-sub">Sovereign Atelier</div>
        <div class="iv-progress"></div></div><button class="iv-skip">Tap to skip</button>`;
      root.append(screen);
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      let done = false;
      const timer = setTimeout(close, reduced ? 850 : 2520);
      function close() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        window.removeEventListener("keydown", escape, true);
        screen.classList.add("iv-exit");
        if (screen.contains(root.activeElement)) oldFocus?.focus();
        setTimeout(() => screen.remove(), reduced ? 0 : 410);
      }
      function escape(e) {
        if (e.key === "Escape") close();
      }
      window.addEventListener("keydown", escape, true);
      screen.addEventListener("click", close);
      if (oldFocus) screen.querySelector("button").focus();
    }
    if (brand) {
      brand.title = "Replay intro";
      brand.tabIndex = 0;
      brand.setAttribute("role", "button");
      brand.setAttribute("aria-label", brand.title);
      brand.addEventListener("click", intro);
      brand.addEventListener("keydown", (e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          intro();
        }
      });
      for (const type of ["mousedown", "touchstart"])
        brand.addEventListener(type, (e) => e.stopPropagation());
    }
    root
      .querySelector(".txr-mini-btn:last-child")
      ?.setAttribute("aria-label", "Expand console");
    root
      .querySelector(".txr-hdr-btn.close")
      ?.setAttribute("aria-label", "Close console");
    const body = root.querySelector(".txr-body");
    function labelControls() {
      for (const field of root.querySelectorAll("input[type=range]")) {
        const label = field
          .closest(".txr-slider,.txr-eq-col")
          ?.querySelector(".txr-slider-label,.txr-eq-label");
        if (label) field.setAttribute("aria-label", label.textContent);
      }
    }
    labelControls();
    if (body) new MutationObserver(labelControls).observe(body, { childList: true });
    if (!shown) {
      shown = true;
      intro();
    }
  }
  mount();
  new MutationObserver(mount).observe(document.documentElement, { childList: true });
})();
