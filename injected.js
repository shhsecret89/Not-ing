(function () {
  if (window.__TXR_CORE_INJECTED__) return;
  window.__TXR_CORE_INJECTED__ = true;

  // --- 0. 6-LAYER FAKE MUTE / FAKE DEAFEN + GATEWAY SPOOFER ---
  let _txrFakeMute = false;
  let _txrFakeDeafen = false;
  let _txrGatewayWS = null;
  let _txrLastVoiceState = null;
  let _txrFluxDispatcher = null;

  const _origWsSend = WebSocket.prototype.send;
  WebSocket.prototype.send = function (data) {
    try {
      if (typeof data === "string" && data.includes('"op":4')) {
        const parsed = JSON.parse(data);
        if (parsed && parsed.op === 4 && parsed.d) {
          _txrGatewayWS = this;
          _txrLastVoiceState = { op: 4, d: Object.assign({}, parsed.d) };
          if (_txrFakeDeafen) {
            parsed.d.self_deaf = true;
            parsed.d.self_mute = true;
            return _origWsSend.call(this, JSON.stringify(parsed));
          } else if (_txrFakeMute) {
            parsed.d.self_mute = true;
            return _origWsSend.call(this, JSON.stringify(parsed));
          }
        }
      }
    } catch (e) {}
    return _origWsSend.call(this, data);
  };

  function pushFakeVoiceState() {
    if (_txrGatewayWS && _txrGatewayWS.readyState === 1 && _txrLastVoiceState) {
      try {
        const d = Object.assign({}, _txrLastVoiceState.d);
        if (_txrFakeDeafen) { d.self_deaf = true; d.self_mute = true; }
        else if (_txrFakeMute) { d.self_mute = true; d.self_deaf = false; }
        else { d.self_mute = false; d.self_deaf = false; }
        _origWsSend.call(_txrGatewayWS, JSON.stringify({ op: 4, d }));
      } catch (e) {}
    }
    if (_txrFluxDispatcher) {
      try {
        _txrFluxDispatcher.dispatch({ type: "AUDIO_SET_SELF_MUTE", context: "default", mute: _txrFakeMute || _txrFakeDeafen });
        _txrFluxDispatcher.dispatch({ type: "AUDIO_SET_SELF_DEAF", context: "default", deaf: _txrFakeDeafen });
      } catch (e) {}
    }
  }

  Object.defineProperty(window, "TXRFakeMute", {
    get() { return _txrFakeMute; },
    set(val) { _txrFakeMute = !!val; pushFakeVoiceState(); },
    configurable: true, enumerable: true
  });
  Object.defineProperty(window, "TXRFakeDeafen", {
    get() { return _txrFakeDeafen; },
    set(val) { _txrFakeDeafen = !!val; pushFakeVoiceState(); },
    configurable: true, enumerable: true
  });

  const _origEnabledDesc = Object.getOwnPropertyDescriptor(MediaStreamTrack.prototype, "enabled");
  if (_origEnabledDesc) {
    Object.defineProperty(MediaStreamTrack.prototype, "enabled", {
      get() { return _origEnabledDesc.get.call(this); },
      set(val) { if (!val && (_txrFakeMute || _txrFakeDeafen)) return; _origEnabledDesc.set.call(this, val); },
      configurable: true, enumerable: true
    });
  }
  if (window.RTCRtpSender && RTCRtpSender.prototype.replaceTrack) {
    const _origReplace = RTCRtpSender.prototype.replaceTrack;
    RTCRtpSender.prototype.replaceTrack = function (track) {
      if (track === null && (_txrFakeMute || _txrFakeDeafen)) return Promise.resolve();
      return _origReplace.call(this, track);
    };
  }
  if (window.MediaStream && MediaStream.prototype.removeTrack) {
    const _origRemove = MediaStream.prototype.removeTrack;
    MediaStream.prototype.removeTrack = function (track) {
      if (_txrFakeDeafen || _txrFakeMute) return;
      return _origRemove.call(this, track);
    };
  }
  const _origMutedDesc = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "muted");
  if (_origMutedDesc) {
    Object.defineProperty(HTMLMediaElement.prototype, "muted", {
      get() { return _origMutedDesc.get.call(this); },
      set(val) { if (val && _txrFakeDeafen) return; _origMutedDesc.set.call(this, val); },
      configurable: true, enumerable: true
    });
  }

  // --- 1. FORCE-LOCK DISCORD VOICE SETTINGS (ADVANCED VOICE ACTIVITY OFF + CUSTOM PROFILE) ---
  function lockDiscordStorageSettings() {
    try {
      const key = "MediaEngineStore";
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const data = JSON.parse(raw);
      const def = data && data._state && data._state.settingsByContext && data._state.settingsByContext.default;
      if (def) {
        def.mode = "VOICE_ACTIVITY";
        def.inputProfile = "custom";
        def.modeOptions = Object.assign(def.modeOptions || {}, {
          autoThreshold: false,
          threshold: -100,
          vadUseKrisp: false,
          vadAutoThreshold: false,
          vadLeading: 5,
          vadTrailing: 25
        });
        def.echoCancellation = false;
        def.noiseSuppression = false;
        def.noiseCancellation = false;
        def.automaticGainControl = false;
        def.qos = false;
        localStorage.setItem(key, JSON.stringify(data));
      }
    } catch (e) {}
  }
  lockDiscordStorageSettings();

  (function installLiveDiscordSettingsLocker() {
    let hooked = false;
    function hookDispatcher() {
      if (hooked) return;
      try {
        const chunk = window.webpackChunkdiscord_app;
        if (!chunk) return;
        let wpRequire = null;
        chunk.push([[Symbol()], {}, (r) => { wpRequire = r; }]);
        chunk.pop();
        if (!wpRequire || !wpRequire.c) return;

        let dispatcher = null;
        for (const k in wpRequire.c) {
          const m = wpRequire.c[k] && wpRequire.c[k].exports;
          if (!m) continue;
          for (const cand of [m.default, m.Z, m.ZP, m.Ay, m]) {
            if (cand && typeof cand.dispatch === "function" && typeof cand.subscribe === "function" && cand._subscriptions) {
              dispatcher = cand;
              break;
            }
          }
          if (dispatcher) break;
        }
        if (!dispatcher) return;

        _txrFluxDispatcher = dispatcher;
        hooked = true;

        const forceLock = () => {
          lockDiscordStorageSettings();
          try {
            dispatcher.dispatch({
              type: "AUDIO_SET_MODE",
              context: "default",
              mode: "VOICE_ACTIVITY",
              options: {
                autoThreshold: false,
                threshold: -100,
                vadUseKrisp: false,
                vadAutoThreshold: false,
                vadLeading: 5,
                vadTrailing: 25
              }
            });
            dispatcher.dispatch({ type: "AUDIO_SET_ECHO_CANCELLATION", enabled: false });
            dispatcher.dispatch({ type: "AUDIO_SET_NOISE_SUPPRESSION", enabled: false });
            dispatcher.dispatch({ type: "AUDIO_SET_NOISE_CANCELLATION", enabled: false });
            dispatcher.dispatch({ type: "AUDIO_SET_AUTOMATIC_GAIN_CONTROL", enabled: false });
          } catch (e) {}
        };

        forceLock();
        setTimeout(forceLock, 1500);
        setTimeout(forceLock, 4000);
        window.addEventListener("txrcore:ready", forceLock);
      } catch (e) {}
    }

    const timer = setInterval(() => {
      if (hooked) { clearInterval(timer); return; }
      hookDispatcher();
    }, 700);
  })();

  // --- 2. OPUS 510KBPS CBR BYPASSER ---
  (function installDiscordOpusBypasser() {
    if (!window.RTCPeerConnection || window.__TXR_OPUS_BYPASS__) return;
    window.__TXR_OPUS_BYPASS__ = true;

    function patchSDP(sdp) {
      if (!sdp || typeof sdp !== "string") return sdp;
      try {
        const lines = sdp.split("\r\n");
        let opusPt = null;
        for (let i = 0; i < lines.length; i++) {
          const m = lines[i].match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
          if (m) { opusPt = m[1]; break; }
        }
        if (!opusPt) return sdp;
        const prefix = `a=fmtp:${opusPt} `;
        const params = {
          minptime: "10", useinbandfec: "0", usedtx: "0",
          stereo: "1", "sprop-stereo": "1", cbr: "1",
          maxaveragebitrate: "510000", maxplaybackrate: "48000"
        };
        let patched = false;
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].startsWith(prefix)) {
            patched = true;
            const map = {};
            lines[i].slice(prefix.length).split(";").forEach((kv) => {
              const idx = kv.indexOf("=");
              if (idx > -1) map[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
            });
            Object.assign(map, params);
            lines[i] = prefix + Object.keys(map).map((k) => `${k}=${map[k]}`).join(";");
            break;
          }
        }
        if (!patched) {
          const built = Object.keys(params).map((k) => `${k}=${params[k]}`).join(";");
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].startsWith(`a=rtpmap:${opusPt} `)) {
              lines.splice(i + 1, 0, prefix + built);
              break;
            }
          }
        }
        return lines.join("\r\n");
      } catch (e) { return sdp; }
    }

    const origLocal = RTCPeerConnection.prototype.setLocalDescription;
    RTCPeerConnection.prototype.setLocalDescription = function (desc, ...rest) {
      try {
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        if (desc && desc.sdp) desc = new RTCSessionDescription({ type: desc.type, sdp: patchSDP(desc.sdp) });
      } catch (e) {}
      return origLocal.call(this, desc, ...rest);
    };

    const origRemote = RTCPeerConnection.prototype.setRemoteDescription;
    RTCPeerConnection.prototype.setRemoteDescription = function (desc, ...rest) {
      try {
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        if (desc && desc.sdp) desc = new RTCSessionDescription({ type: desc.type, sdp: patchSDP(desc.sdp) });
      } catch (e) {}
      return origRemote.call(this, desc, ...rest);
    };
  })();

  // --- 3. STATE ---
  const STATE = {
    enabled: true,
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
    echoKill: false,
    bgClean: false,
    player: {
      loaded: false, loading: false, activeId: null, name: "",
      isProcessedRec: false, playing: false, loop: true, soloMode: true,
      monitor: true, volume: 1.2, currentTime: 0, duration: 0,
      recording: false, recTime: 0, clips: []
    },
    device: { name: "Phone Mic", isHeadphone: false, mode: "Speaker Safe" },
    inputLevel: -Infinity,
    outputLevel: -Infinity
  };

  const EQ_FREQS = [60, 150, 400, 1000, 2400, 6000, 12000, 16000, 32, 80];
  let audioCtx = null;
  let workletReady = false;
  let activeChain = null;
  const activeChains = [];
  let lastRawStream = null;
  let lastMicLabel = "";

  function forEachChain(fn) {
    for (let i = activeChains.length - 1; i >= 0; i--) {
      const ch = activeChains[i];
      if (!ch || !ch.alive) { activeChains.splice(i, 1); continue; }
      try { fn(ch); } catch (e) {}
    }
  }

  // --- 4. TRUE AUDIOWORKLET PROCESSOR (OTT UPWARD + BRICKWALL CLIPPER) ---
  const WORKLET_CODE = `
    class TXROttBrickwallProcessor extends AudioWorkletProcessor {
      static get parameterDescriptors() {
        return [
          { name: 'enabled', defaultValue: 0, minValue: 0, maxValue: 1 },
          { name: 'drive', defaultValue: 1, minValue: 1, maxValue: 120 },
          { name: 'ottAmount', defaultValue: 0, minValue: 0, maxValue: 1 },
          { name: 'ceiling', defaultValue: 0.985, minValue: 0.7, maxValue: 0.999 }
        ];
      }
      constructor() {
        super();
        this.env = 0.001;
      }
      process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];
        if (!input || !input.length || !output || !output.length) return true;

        const on = parameters.enabled[0] > 0.5;
        const drive = parameters.drive[0];
        const ott = parameters.ottAmount[0];
        const ceil = parameters.ceiling[0];

        const chCount = Math.min(input.length, output.length);
        const len = input[0].length;

        if (!on) {
          for (let c = 0; c < chCount; c++) {
            output[c].set(input[c]);
          }
          return true;
        }

        const atk = 0.004;
        const rel = 0.0008;

        for (let i = 0; i < len; i++) {
          let peak = 0;
          for (let c = 0; c < chCount; c++) {
            const a = Math.abs(input[c][i]);
            if (a > peak) peak = a;
          }
          if (peak > this.env) this.env += (peak - this.env) * atk;
          else this.env += (peak - this.env) * rel;

          // True OTT Upward Compression (boosts quiet/mid speech cleanly without noise-floor explosion)
          let upGain = 1.0;
          if (ott > 0.01 && this.env > 0.0025 && this.env < 0.35) {
            const target = Math.pow(0.35 / this.env, 0.55 * ott);
            upGain = Math.min(10.0, target);
          }

          const totalGain = drive * upGain;

          for (let c = 0; c < chCount; c++) {
            let x = input[c][i] * totalGain;
            // Stage 1: Warm soft saturation
            x = Math.tanh(x * 0.85) * 1.18;
            // Stage 2: Hard-Knee Brickwall Clipper at 0 dBFS ceiling
            const ax = Math.abs(x);
            const knee = ceil * 0.82;
            if (ax > knee) {
              const range = ceil - knee;
              x = Math.sign(x) * (knee + range * Math.tanh((ax - knee) / range));
            }
            output[c][i] = x;
          }
        }
        return true;
      }
    }
    registerProcessor('txr-ott-brickwall', TXROttBrickwallProcessor);
  `;

  async function ensureWorklet(ctx) {
    if (workletReady || !ctx || !ctx.audioWorklet) return workletReady;
    try {
      const blob = new Blob([WORKLET_CODE], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      workletReady = true;
    } catch (e) {
      workletReady = false;
    }
    return workletReady;
  }

  function getCtx() {
    if (!audioCtx || audioCtx.state === "closed") {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive", sampleRate: 48000 });
      } catch (e) {
        try { audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" }); }
        catch (e2) { return null; }
      }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  ["pointerdown", "touchstart", "click"].forEach((ev) => {
    window.addEventListener(ev, () => {
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }, { passive: true });
  });

  // --- 5. RECORDING & PLAYBACK DECK ---
  const clipsMap = new Map();
  let clipCounter = 0;
  let playerAudioEl = null, playerMediaSrc = null, playerGain = null, playerFxBus = null, playerDirectBus = null, playerMonitorGain = null;
  let mediaRecorder = null, recDestNode = null, recSourceChain = null, recordedChunks = [], recTimer = null, recStartedMs = 0;

  function emitPlayerState() {
    window.dispatchEvent(new CustomEvent("txrcore:player", {
      detail: Object.assign({}, STATE.player, { clips: STATE.player.clips.map(c => Object.assign({}, c)) })
    }));
  }
  function syncAllMicGates() { forEachChain(ch => ch.updateLiveMicGate && ch.updateLiveMicGate()); }

  function connectPlayerToChain(ch) {
    if (!ch || !ch.alive || !playerFxBus || !playerDirectBus || ch._playerWired) return;
    try {
      playerFxBus.connect(ch.preAmp);
      playerDirectBus.connect(ch.dcBlocker);
      ch._playerWired = true;
    } catch (e) {}
  }

  function ensurePlayerBuses(ctx) {
    if (!ctx) return;
    if (!playerAudioEl) {
      playerAudioEl = document.createElement("audio");
      playerAudioEl.id = "txr-core-stream-deck";
      playerAudioEl.preload = "auto";
      playerAudioEl.playsInline = true;
      playerAudioEl.loop = !!STATE.player.loop;
      playerAudioEl.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;";
      (document.body || document.documentElement).appendChild(playerAudioEl);

      playerAudioEl.addEventListener("loadedmetadata", () => {
        const dur = Number.isFinite(playerAudioEl.duration) ? playerAudioEl.duration : 0;
        STATE.player.duration = dur;
        emitPlayerState();
      });
      playerAudioEl.addEventListener("timeupdate", () => {
        STATE.player.currentTime = playerAudioEl.currentTime || 0;
        emitPlayerState();
      });
      playerAudioEl.addEventListener("play", () => { STATE.player.playing = true; syncAllMicGates(); emitPlayerState(); });
      playerAudioEl.addEventListener("pause", () => { STATE.player.playing = false; syncAllMicGates(); emitPlayerState(); });
      playerAudioEl.addEventListener("ended", () => { if (!playerAudioEl.loop) { STATE.player.playing = false; STATE.player.currentTime = 0; syncAllMicGates(); emitPlayerState(); } });
    }
    if (!playerMediaSrc) {
      try {
        playerMediaSrc = ctx.createMediaElementSource(playerAudioEl);
        playerGain = ctx.createGain(); playerGain.gain.value = STATE.player.volume;
        playerFxBus = ctx.createGain(); playerFxBus.gain.value = 1.0;
        playerDirectBus = ctx.createGain(); playerDirectBus.gain.value = 0.0;
        playerMonitorGain = ctx.createGain(); playerMonitorGain.gain.value = STATE.player.monitor ? 0.30 : 0.0;
        playerMediaSrc.connect(playerGain);
        playerGain.connect(playerFxBus);
        playerGain.connect(playerDirectBus);
        playerGain.connect(playerMonitorGain);
        playerMonitorGain.connect(ctx.destination);
        forEachChain(connectPlayerToChain);
      } catch (e) {}
    }
    updatePlayerRouting();
  }

  function updatePlayerRouting() {
    if (!audioCtx || !playerFxBus || !playerDirectBus) return;
    const t = audioCtx.currentTime;
    const isDirect = !!STATE.player.isProcessedRec;
    playerFxBus.gain.setValueAtTime(isDirect ? 0.0 : 1.0, t);
    playerDirectBus.gain.setValueAtTime(isDirect ? 1.0 : 0.0, t);
  }

  function stopPlayback(resetTime) {
    if (playerAudioEl) { try { playerAudioEl.pause(); if (resetTime) playerAudioEl.currentTime = 0; } catch (e) {} }
    STATE.player.playing = false;
    if (resetTime) STATE.player.currentTime = 0;
    syncAllMicGates(); emitPlayerState();
  }

  async function startPlayback() {
    const ctx = getCtx();
    if (ctx) { if (ctx.state === "suspended") await ctx.resume().catch(() => {}); ensurePlayerBuses(ctx); forEachChain(connectPlayerToChain); }
    if (!playerAudioEl || !STATE.player.loaded) return;
    playerAudioEl.loop = !!STATE.player.loop;
    updatePlayerRouting();
    try { await playerAudioEl.play(); STATE.player.playing = true; syncAllMicGates(); emitPlayerState(); }
    catch (e) { STATE.player.playing = false; syncAllMicGates(); emitPlayerState(); }
  }

  function selectClip(clipId) {
    const entry = clipsMap.get(clipId);
    if (!entry) return;
    const ctx = getCtx(); if (ctx) ensurePlayerBuses(ctx);
    stopPlayback(true);
    STATE.player.loaded = true; STATE.player.activeId = entry.id; STATE.player.name = entry.name;
    STATE.player.isProcessedRec = !!entry.isProcessedRec; STATE.player.duration = entry.duration || 0; STATE.player.currentTime = 0;
    if (playerAudioEl) { playerAudioEl.src = entry.url; playerAudioEl.load(); }
    updatePlayerRouting(); emitPlayerState();
  }

  function addClipFromUrl(url, name, isProcessedRec) {
    if (!url) return;
    const id = "clip_" + (++clipCounter);
    const cleanName = name || ("Recording_" + clipCounter);
    clipsMap.set(id, { id, name: cleanName, url, duration: 0, isProcessedRec: !!isProcessedRec });
    STATE.player.clips.push({ id, name: cleanName, duration: 0, isProcessedRec: !!isProcessedRec });
    selectClip(id);
  }

  function deleteClip(clipId) {
    const targetId = clipId || STATE.player.activeId;
    if (!targetId) return;
    const entry = clipsMap.get(targetId);
    if (STATE.player.activeId === targetId) { stopPlayback(true); if (playerAudioEl) { playerAudioEl.removeAttribute("src"); playerAudioEl.load(); } }
    if (entry && entry.url && entry.url.startsWith("blob:")) { try { URL.revokeObjectURL(entry.url); } catch (e) {} }
    clipsMap.delete(targetId);
    STATE.player.clips = STATE.player.clips.filter(c => c.id !== targetId);
    if (STATE.player.activeId === targetId) {
      if (STATE.player.clips.length > 0) selectClip(STATE.player.clips[STATE.player.clips.length - 1].id);
      else { STATE.player.loaded = false; STATE.player.activeId = null; STATE.player.name = ""; syncAllMicGates(); emitPlayerState(); }
    } else emitPlayerState();
  }

  function startLiveMicRecording() {
    if (STATE.player.recording) return;
    const ctx = getCtx(); if (!ctx) return;
    let targetStream = null, isProcessed = false;
    if (activeChain && activeChain.alive && activeChain.dcBlocker) {
      recDestNode = ctx.createMediaStreamDestination();
      activeChain.dcBlocker.connect(recDestNode);
      recSourceChain = activeChain; targetStream = recDestNode.stream; isProcessed = true;
    } else if (lastRawStream) { targetStream = lastRawStream; }
    if (!targetStream) { window.dispatchEvent(new CustomEvent("txrcore:warning", { detail: "Join VC First" })); return; }
    try {
      recordedChunks = [];
      mediaRecorder = new MediaRecorder(targetStream);
      mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) recordedChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: mediaRecorder.mimeType || "audio/webm" });
        recordedChunks = [];
        if (recTimer) { clearInterval(recTimer); recTimer = null; }
        if (recSourceChain && recDestNode) { try { recSourceChain.dcBlocker.disconnect(recDestNode); } catch (e) {} }
        STATE.player.recording = false; STATE.player.recTime = 0;
        if (blob.size > 0) addClipFromUrl(URL.createObjectURL(blob), "Live_Loud_" + Date.now().toString().slice(-4), isProcessed);
        else emitPlayerState();
      };
      mediaRecorder.start(250);
      STATE.player.recording = true; recStartedMs = performance.now();
      recTimer = setInterval(() => { STATE.player.recTime = (performance.now() - recStartedMs) / 1000; emitPlayerState(); }, 250);
      emitPlayerState();
    } catch (e) { STATE.player.recording = false; emitPlayerState(); }
  }

  function stopLiveMicRecording() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") { try { mediaRecorder.stop(); } catch (e) {} }
  }

  // --- 6. AUDIO DSP HELPERS ---
  function makeSoftClipCurve(k) {
    const n = 1024, c = new Float32Array(n), norm = Math.tanh(Math.max(1, k));
    for (let i = 0; i < n; i++) { const x = (i * 2) / (n - 1) - 1; c[i] = Math.tanh(x * k) / norm; }
    return c;
  }
  function makeDistortionCurve(amount) {
    const n = 256, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; c[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x)); }
    return c;
  }
  function buildImpulse(ctx, decay, room) {
    const rate = ctx.sampleRate, len = Math.floor(rate * Math.min(4.0, Math.max(0.25, decay * 0.45 + room * 0.35)));
    const buf = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, Math.max(1.2, 4.0 - decay * 0.35)) * 0.85;
    }
    return buf;
  }

  // --- 7. REDESIGNED CLEAN + HIGH-LOUDNESS ENGINE CHAIN ---
  function buildChain(ctx, sourceStream) {
    const src = ctx.createMediaStreamSource(sourceStream);
    const dest = ctx.createMediaStreamDestination();

    const liveMicGate = ctx.createGain();
    liveMicGate.gain.value = (STATE.player.playing && STATE.player.soloMode) ? 0.0 : 1.0;

    const preAmp = ctx.createGain();
    preAmp.gain.value = STATE.preAmp;

    // Clean 10-Band EQ
    const eqNodes = EQ_FREQS.map((freq, i) => {
      const f = ctx.createBiquadFilter();
      if (i === 0) { f.type = "lowshelf"; f.frequency.value = 80; }
      else if (i === EQ_FREQS.length - 1) { f.type = "highshelf"; f.frequency.value = 12000; }
      else { f.type = "peaking"; f.frequency.value = freq; f.Q.value = 1.2; }
      f.gain.value = STATE.eqBands[i] || 0;
      return f;
    });

    // Pro 30K Studio Boost (Clean +14dB presence & warmth)
    const proDry = ctx.createGain();
    const proWet = ctx.createGain();
    const proPre = ctx.createGain(); proPre.gain.value = 3.2;
    const proHP = ctx.createBiquadFilter(); proHP.type = "highpass"; proHP.frequency.value = 85;
    const proPres = ctx.createBiquadFilter(); proPres.type = "peaking"; proPres.frequency.value = 3100; proPres.Q.value = 0.85; proPres.gain.value = 5.0;
    const proComp = ctx.createDynamicsCompressor();
    proComp.threshold.value = -16; proComp.knee.value = 6; proComp.ratio.value = 5; proComp.attack.value = 0.004; proComp.release.value = 0.08;
    const proOut = ctx.createGain();

    // PC Crystal OTT + Brickwall Stage (AudioWorklet if available, else WaveShaper Fallback)
    let workletNode = null;
    const fallbackPre = ctx.createGain(); fallbackPre.gain.value = 1.0;
    const fallbackShaper = ctx.createWaveShaper(); fallbackShaper.curve = makeSoftClipCurve(1.0); fallbackShaper.oversample = "2x";
    if (workletReady) {
      try { workletNode = new AudioWorkletNode(ctx, "txr-ott-brickwall"); } catch (e) { workletNode = null; }
    }

    // Reverb
    const revDry = ctx.createGain(); revDry.gain.value = 1.0;
    const revWet = ctx.createGain(); revWet.gain.value = 0.0;
    let revConv = ctx.createConvolver(); revConv.buffer = buildImpulse(ctx, STATE.reverb.decay, STATE.reverb.roomSize);
    const revSum = ctx.createGain();

    // Master & DC Blocker
    const masterGain = ctx.createGain(); masterGain.gain.value = STATE.masterGain;
    const dcBlocker = ctx.createBiquadFilter(); dcBlocker.type = "highpass"; dcBlocker.frequency.value = 25;

    const inAnalyser = ctx.createAnalyser(); inAnalyser.fftSize = 256;
    const outAnalyser = ctx.createAnalyser(); outAnalyser.fftSize = 256;

    // Wire Main Graph
    src.connect(liveMicGate);
    liveMicGate.connect(preAmp);
    preAmp.connect(inAnalyser);

    let cursor = preAmp;
    eqNodes.forEach(f => { cursor.connect(f); cursor = f; });

    // Pro 30K Parallel Switch
    cursor.connect(proDry); proDry.connect(proOut);
    cursor.connect(proPre); proPre.connect(proHP); proHP.connect(proPres); proPres.connect(proComp); proComp.connect(proWet); proWet.connect(proOut);

    // Reverb
    proOut.connect(revDry); revDry.connect(revSum);
    proOut.connect(revConv); revConv.connect(revWet); revWet.connect(revSum);

    // OTT + Brickwall Stage
    if (workletNode) {
      revSum.connect(workletNode);
      workletNode.connect(masterGain);
    } else {
      revSum.connect(fallbackPre);
      fallbackPre.connect(fallbackShaper);
      fallbackShaper.connect(masterGain);
    }

    masterGain.connect(dcBlocker);
    dcBlocker.connect(outAnalyser);
    dcBlocker.connect(dest);

    function syncProMic() {
      const t = ctx.currentTime;
      proDry.gain.setTargetAtTime(STATE.proMic ? 0 : 1, t, 0.02);
      proWet.gain.setTargetAtTime(STATE.proMic ? 1.6 : 0, t, 0.02);
    }

    function syncPCBoost() {
      const t = ctx.currentTime;
      const on = STATE.pcBoost.enabled && STATE.pcBoost.db > 0;
      const db = Math.max(0, Math.min(200, Number(STATE.pcBoost.db) || 0));
      // Smooth exponential loudness curve: 10dB -> 2.5x, 50dB -> 12x, 100dB -> 35x, 200dB -> 95x
      const drive = on ? (1.0 + Math.pow(db / 200, 1.35) * 95.0) : 1.0;
      const ott = on ? Math.min(1.0, db / 120) : 0.0;

      if (workletNode) {
        workletNode.parameters.get("enabled").setValueAtTime(on ? 1 : 0, t);
        workletNode.parameters.get("drive").setTargetAtTime(drive, t, 0.02);
        workletNode.parameters.get("ottAmount").setTargetAtTime(ott, t, 0.02);
      } else {
        fallbackPre.gain.setTargetAtTime(drive, t, 0.02);
        fallbackShaper.curve = makeSoftClipCurve(on ? Math.min(8.0, 1.2 + db / 35) : 1.0);
      }
    }

    function syncReverb() {
      const t = ctx.currentTime;
      const wet = Math.max(0, Math.min(2.0, Number(STATE.reverb.wetMix) || 0));
      const isDry = STATE.reverb.dry || wet <= 0;
      revWet.gain.setTargetAtTime(isDry ? 0 : wet * 1.8, t, 0.02);
      revDry.gain.setTargetAtTime(isDry ? 1 : 1.2, t, 0.02);
    }

    syncProMic();
    syncPCBoost();
    syncReverb();

    const inData = new Uint8Array(inAnalyser.fftSize);
    const outData = new Uint8Array(outAnalyser.fftSize);
    let lastLevel = 0;
    function levelLoop(ts) {
      if (!chain.alive) return;
      if (activeChain === chain && ts - lastLevel >= 66) {
        lastLevel = ts;
        inAnalyser.getByteTimeDomainData(inData);
        outAnalyser.getByteTimeDomainData(outData);
        let inPeak = 0, outPeak = 0;
        for (let i = 0; i < inData.length; i++) { const a = Math.abs(inData[i] - 128) / 128; if (a > inPeak) inPeak = a; }
        for (let i = 0; i < outData.length; i++) { const a = Math.abs(outData[i] - 128) / 128; if (a > outPeak) outPeak = a; }
        STATE.inputLevel = inPeak > 0 ? 20 * Math.log10(inPeak) : -Infinity;
        STATE.outputLevel = outPeak > 0 ? 20 * Math.log10(outPeak) : -Infinity;
        window.dispatchEvent(new CustomEvent("txrcore:levels", { detail: { in: STATE.inputLevel, out: STATE.outputLevel } }));
      }
      requestAnimationFrame(levelLoop);
    }
    requestAnimationFrame(levelLoop);

    const chain = {
      alive: true, _playerWired: false, src, dest, preAmp, eqNodes, masterGain, dcBlocker,
      updateLiveMicGate() { liveMicGate.gain.setValueAtTime((STATE.player.playing && STATE.player.soloMode) ? 0.0 : 1.0, ctx.currentTime); },
      updateProMic: syncProMic,
      updatePCBoost: syncPCBoost,
      rebuildReverb: syncReverb,
      rebuildReverbImpulse() {
        try { proOut.disconnect(revConv); revConv.disconnect(revWet); } catch (e) {}
        revConv = ctx.createConvolver(); revConv.buffer = buildImpulse(ctx, STATE.reverb.decay, STATE.reverb.roomSize);
        proOut.connect(revConv); revConv.connect(revWet);
        syncReverb();
      },
      hardRestart() {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        preAmp.gain.setValueAtTime(STATE.preAmp, ctx.currentTime);
        masterGain.gain.setValueAtTime(STATE.masterGain, ctx.currentTime);
        eqNodes.forEach((f, i) => f.gain.setValueAtTime(STATE.eqBands[i] || 0, ctx.currentTime));
        syncProMic(); syncPCBoost(); syncReverb();
      },
      stop() { chain.alive = false; }
    };

    ensurePlayerBuses(ctx);
    connectPlayerToChain(chain);
    const srcTrack = sourceStream.getAudioTracks()[0];
    if (srcTrack) srcTrack.addEventListener("ended", () => { chain.stop(); });
    return chain;
  }

  // --- 8. GETUSERMEDIA HOOK (CLEAN RAW MIC CAPTURE) ---
  const origGetUserMedia = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices) : null;

  if (origGetUserMedia) {
    navigator.mediaDevices.getUserMedia = async function (constraints) {
      let patched = constraints;
      if (constraints && constraints.audio) {
        const base = typeof constraints.audio === "object" ? Object.assign({}, constraints.audio) : {};
        Object.assign(base, {
          echoCancellation: STATE.echoKill,
          noiseSuppression: false,
          autoGainControl: false,
          googEchoCancellation: STATE.echoKill,
          googAutoGainControl: false,
          googNoiseSuppression: false,
          googHighpassFilter: false
        });
        patched = Object.assign({}, constraints, { audio: base });
      }
      let stream;
      try { stream = await origGetUserMedia(patched); }
      catch (e) { stream = await origGetUserMedia(constraints); }
      if (!constraints || !constraints.audio) return stream;

      try {
        lastRawStream = stream;
        const ctx = getCtx();
        if (!ctx) return stream;
        if (ctx.state === "suspended") await ctx.resume().catch(() => {});
        await ensureWorklet(ctx);

        const chain = buildChain(ctx, stream);
        activeChains.push(chain);
        activeChain = chain;
        window.__TXR_CORE_CHAIN__ = activeChain;
        window.dispatchEvent(new CustomEvent("txrcore:ready", { detail: { mode: workletReady ? "WORKLET" : "DSP" } }));

        const newStream = new MediaStream();
        chain.dest.stream.getAudioTracks().forEach(t => newStream.addTrack(t));
        stream.getVideoTracks().forEach(t => newStream.addTrack(t));
        return newStream;
      } catch (e) {
        return stream;
      }
    };
  }

  // --- 9. COMMAND BUS ---
  window.addEventListener("txrcore:cmd", (ev) => {
    const { type, payload } = ev.detail || {};
    switch (type) {
      case "set":
        Object.assign(STATE, payload);
        if (audioCtx) forEachChain(ch => {
          ch.masterGain.gain.setTargetAtTime(STATE.masterGain, audioCtx.currentTime, 0.02);
          ch.preAmp.gain.setTargetAtTime(STATE.preAmp, audioCtx.currentTime, 0.02);
        });
        break;
      case "setEqBand":
        STATE.eqBands[payload.index] = payload.value;
        if (audioCtx) forEachChain(ch => ch.eqNodes[payload.index].gain.setTargetAtTime(payload.value, audioCtx.currentTime, 0.02));
        break;
      case "setProMic":
        STATE.proMic = !!payload.enabled;
        forEachChain(ch => ch.updateProMic());
        break;
      case "setPCBoost":
        Object.assign(STATE.pcBoost, payload);
        forEachChain(ch => ch.updatePCBoost());
        break;
      case "setReverb":
        Object.assign(STATE.reverb, payload);
        forEachChain(ch => { ch.rebuildReverb(); if ("decay" in payload || "roomSize" in payload) ch.rebuildReverbImpulse(); });
        break;
      case "setEchoKill":
        STATE.echoKill = !!payload.enabled;
        break;
      case "playerLoad": if (payload && payload.url) addClipFromUrl(payload.url, payload.name, !!payload.isProcessedRec); break;
      case "playerToggle": if (STATE.player.loaded) { if (STATE.player.playing) stopPlayback(false); else startPlayback(); } break;
      case "playerStop": stopPlayback(true); break;
      case "playerSelect": if (payload && payload.id) selectClip(payload.id); break;
      case "playerDelete": deleteClip(payload && payload.id); break;
      case "playerRecToggle": if (STATE.player.recording) stopLiveMicRecording(); else startLiveMicRecording(); break;
      case "playerSet":
        if (payload) {
          Object.assign(STATE.player, payload);
          if (playerAudioEl && "loop" in payload) playerAudioEl.loop = !!STATE.player.loop;
          if (playerGain && audioCtx && "volume" in payload) playerGain.gain.setTargetAtTime(STATE.player.volume, audioCtx.currentTime, 0.02);
          if (playerMonitorGain && audioCtx && "monitor" in payload) playerMonitorGain.gain.setTargetAtTime(STATE.player.monitor ? 0.30 : 0.0, audioCtx.currentTime, 0.02);
          syncAllMicGates(); emitPlayerState();
        }
        break;
      case "restart":
        STATE.masterGain = 1.0; STATE.preAmp = 1.0; STATE.eqBands = [0,0,0,0,0,0,0,0,0,0];
        STATE.reverb = { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true };
        STATE.pcBoost = { enabled: false, db: 0 }; STATE.proMic = false;
        window.TXRFakeMute = false; window.TXRFakeDeafen = false;
        forEachChain(ch => ch.hardRestart());
        window.dispatchEvent(new CustomEvent("txrcore:restarted"));
        break;
    }
  });
})();
