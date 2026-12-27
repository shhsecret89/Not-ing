(function () {
  if (window.__TXR_CORE_INJECTED__) return;
  window.__TXR_CORE_INJECTED__ = true;

  // --- 0. 6-LAYER FAKE MUTE / FAKE DEAFEN PROTECTION + LIVE DISCORD GATEWAY & FLUX SPOOFER ---
  let _txrFakeMute = false;
  let _txrFakeDeafen = false;
  let _txrGatewayWS = null;
  let _txrLastVoiceState = null;
  let _txrFluxDispatcher = null;

  function pushFakeVoiceState() {
    if (_txrGatewayWS && _txrGatewayWS.readyState === 1 && _txrLastVoiceState) {
      try {
        const d = Object.assign({}, _txrLastVoiceState.d);
        if (_txrFakeDeafen) {
          d.self_deaf = true;
          d.self_mute = true;
        } else if (_txrFakeMute) {
          d.self_mute = true;
          d.self_deaf = false;
        } else {
          d.self_mute = false;
          d.self_deaf = false;
        }
        _origWsSend.call(_txrGatewayWS, JSON.stringify({ op: 4, d }));
      } catch (e) {}
    }

    if (_txrFluxDispatcher) {
      try {
        _txrFluxDispatcher.dispatch({
          type: "AUDIO_SET_SELF_MUTE",
          context: "default",
          mute: _txrFakeMute || _txrFakeDeafen
        });
        _txrFluxDispatcher.dispatch({
          type: "AUDIO_SET_SELF_DEAF",
          context: "default",
          deaf: _txrFakeDeafen
        });
      } catch (e) {}
    }
  }

  Object.defineProperty(window, "TXRFakeMute", {
    get() { return _txrFakeMute; },
    set(val) {
      _txrFakeMute = !!val;
      pushFakeVoiceState();
    },
    configurable: true,
    enumerable: true
  });

  Object.defineProperty(window, "TXRFakeDeafen", {
    get() { return _txrFakeDeafen; },
    set(val) {
      _txrFakeDeafen = !!val;
      pushFakeVoiceState();
    },
    configurable: true,
    enumerable: true
  });

  // Layer 5: WebSocket op:4 VOICE_STATE_UPDATE Interceptor & Spoofer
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

  // Layers 1–4: Keep Local Mic & Speaker Tracks 100% Alive
  const _origEnabledDesc = Object.getOwnPropertyDescriptor(MediaStreamTrack.prototype, "enabled");
  if (_origEnabledDesc) {
    Object.defineProperty(MediaStreamTrack.prototype, "enabled", {
      get() { return _origEnabledDesc.get.call(this); },
      set(val) {
        if (!val && (_txrFakeMute || _txrFakeDeafen)) return;
        _origEnabledDesc.set.call(this, val);
      },
      configurable: true,
      enumerable: true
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
      set(val) {
        if (val && _txrFakeDeafen) return;
        _origMutedDesc.set.call(this, val);
      },
      configurable: true,
      enumerable: true
    });
  }

  // --- 1. STORAGE VAD BYPASSER ---
  (function bypassDiscordVADStorage() {
    try {
      const key = "MediaEngineStore";
      const raw = localStorage.getItem(key);
      if (raw) {
        const data = JSON.parse(raw);
        const def = data && data._state && data._state.settingsByContext && data._state.settingsByContext.default;
        if (def) {
          def.mode = "VOICE_ACTIVITY";
          def.modeOptions = Object.assign(def.modeOptions || {}, {
            autoThreshold: false,
            threshold: -100,
            vadUseKrisp: false,
            vadAutoThreshold: false,
            vadLeading: 5,
            vadTrailing: 25
          });
          def.noiseSuppression = false;
          def.noiseCancellation = false;
          def.automaticGainControl = false;
          localStorage.setItem(key, JSON.stringify(data));
        }
      }
    } catch (e) {}
  })();

  // --- 2. LIVE DISCORD WEBPACK FLUX DISPATCHER VAD BYPASSER ---
  (function installLiveDiscordVADBypasser() {
    let bypassed = false;
    function runWebpackBypass() {
      if (bypassed) return;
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
          const candidates = [m.default, m.Z, m.ZP, m.Ay, m];
          for (const cand of candidates) {
            if (cand && typeof cand.dispatch === "function" && typeof cand.subscribe === "function" && cand._subscriptions) {
              dispatcher = cand;
              break;
            }
          }
          if (dispatcher) break;
        }
        if (!dispatcher) return;

        _txrFluxDispatcher = dispatcher;
        bypassed = true;
        const forceOff = () => {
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
            dispatcher.dispatch({ type: "AUDIO_SET_NOISE_SUPPRESSION", enabled: false });
            dispatcher.dispatch({ type: "AUDIO_SET_NOISE_CANCELLATION", enabled: false });
            dispatcher.dispatch({ type: "AUDIO_SET_AUTOMATIC_GAIN_CONTROL", enabled: false });
          } catch (e) {}
        };

        forceOff();
        setTimeout(forceOff, 2000);
        setTimeout(forceOff, 5000);
        window.addEventListener("txrcore:ready", forceOff);
      } catch (e) {}
    }

    const timer = setInterval(() => {
      if (bypassed) { clearInterval(timer); return; }
      runWebpackBypass();
    }, 800);
  })();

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
    echoKill: true,
    bgClean: false,
    player: {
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
      clips: []
    },
    device: { name: "Phone Mic", isHeadphone: false, mode: "Speaker Safe" },
    inputLevel: -Infinity,
    outputLevel: -Infinity,
  };

  const ui_state = {
    masterGain: STATE.masterGain,
    preAmp: STATE.preAmp,
    stereoWidth: STATE.stereoWidth,
    pitch: STATE.pitch,
    eqBands: [...STATE.eqBands],
    effect: STATE.effect,
    reverb: { ...STATE.reverb },
    pcBoost: { ...STATE.pcBoost },
    proMic: STATE.proMic,
    echoKill: STATE.echoKill,
    bgClean: STATE.bgClean,
    device: { ...STATE.device },
  };

  const EQ_FREQS = [60, 150, 400, 1000, 2400, 6000, 12000, 16000, 32, 80];
  const EQ_LABELS = ["60", "150", "400", "1k", "2.4k", "6k", "12k", "16k", "Bass", "Treble"];

  function send(type, payload) {
    window.dispatchEvent(new CustomEvent("txrcore:cmd", { detail: { type, payload } }));
  }

  let audioCtx = null;
  let activeChain = null;
  const activeChains = [];
  let lastMicLabel = "";
  let lastRawStream = null;

  function forEachChain(fn) {
    for (let i = activeChains.length - 1; i >= 0; i--) {
      const ch = activeChains[i];
      if (!ch || !ch.alive) {
        activeChains.splice(i, 1);
        continue;
      }
      try { fn(ch); } catch (e) {}
    }
  }

  function getCtx() {
    if (!audioCtx || audioCtx.state === "closed") {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)({
          latencyHint: "interactive",
          sampleRate: 48000
        });
      } catch (e) {
        try {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
        } catch (e2) { return null; }
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  ["pointerdown", "touchstart", "click"].forEach((ev) => {
    window.addEventListener(ev, () => {
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }, { passive: true });
  });

  // --- BULLETPROOF STREAMING RECORDING & PLAYBACK ENGINE (CROSS-WORLD EVENT READY) ---
  const clipsMap = new Map();
  let clipCounter = 0;

  let playerAudioEl = null;
  let playerMediaSrc = null;
  let playerGain = null;
  let playerFxBus = null;
  let playerDirectBus = null;
  let playerCalGain = null;
  let playerCalHP = null;
  let playerCalClarity = null;
  let playerCalConsonant = null;
  let playerMonitorGain = null;

  let mediaRecorder = null;
  let recDestNode = null;
  let recSourceChain = null;
  let recordedChunks = [];
  let recTimer = null;
  let recStartedMs = 0;

  function emitPlayerState() {
    window.dispatchEvent(new CustomEvent("txrcore:player", {
      detail: Object.assign({}, STATE.player, {
        clips: STATE.player.clips.map(c => Object.assign({}, c))
      })
    }));
  }

  function syncAllMicGates() {
    forEachChain(ch => ch.updateLiveMicGate && ch.updateLiveMicGate());
  }

  function connectPlayerToChain(ch) {
    if (!ch || !ch.alive || !playerFxBus || !playerDirectBus) return;
    if (ch._playerWired) return;
    try {
      playerFxBus.connect(ch.preAmp);
      playerDirectBus.connect(ch.dcBlocker);
      ch._playerWired = true;
    } catch (e) {}
  }

  function ensurePlayerBuses(ctx) {
    if (!ctx) return null;

    if (!playerAudioEl) {
      playerAudioEl = document.createElement("audio");
      playerAudioEl.id = "txr-core-stream-deck";
      playerAudioEl.preload = "auto";
      playerAudioEl.playsInline = true;
      playerAudioEl.loop = !!STATE.player.loop;
      playerAudioEl.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;top:-9999px;";
      (document.body || document.documentElement).appendChild(playerAudioEl);

      playerAudioEl.addEventListener("loadedmetadata", () => {
        const dur = Number.isFinite(playerAudioEl.duration) ? playerAudioEl.duration : 0;
        STATE.player.duration = dur;
        const entry = STATE.player.activeId && clipsMap.get(STATE.player.activeId);
        if (entry && dur > 0) {
          entry.duration = dur;
          const meta = STATE.player.clips.find(c => c.id === entry.id);
          if (meta) meta.duration = dur;
        }
        emitPlayerState();
      });

      playerAudioEl.addEventListener("timeupdate", () => {
        STATE.player.currentTime = playerAudioEl.currentTime || 0;
        if (Number.isFinite(playerAudioEl.duration) && playerAudioEl.duration > 0) {
          STATE.player.duration = playerAudioEl.duration;
        }
        emitPlayerState();
      });

      playerAudioEl.addEventListener("play", () => {
        STATE.player.playing = true;
        syncAllMicGates();
        emitPlayerState();
      });

      playerAudioEl.addEventListener("pause", () => {
        STATE.player.playing = false;
        syncAllMicGates();
        emitPlayerState();
      });

      playerAudioEl.addEventListener("ended", () => {
        if (!playerAudioEl.loop) {
          STATE.player.playing = false;
          STATE.player.currentTime = 0;
          syncAllMicGates();
          emitPlayerState();
        }
      });

      playerAudioEl.addEventListener("error", () => {
        STATE.player.playing = false;
        syncAllMicGates();
        emitPlayerState();
        window.dispatchEvent(new CustomEvent("txrcore:warning", { detail: "Audio Format Error" }));
      });
    }

    if (!playerMediaSrc) {
      try {
        playerMediaSrc = ctx.createMediaElementSource(playerAudioEl);
        playerGain = ctx.createGain();
        playerGain.gain.value = STATE.player.volume;

        playerCalGain = ctx.createGain();
        playerCalGain.gain.value = 0.22;

        playerCalHP = ctx.createBiquadFilter();
        playerCalHP.type = "highpass";
        playerCalHP.frequency.value = 105;
        playerCalHP.Q.value = 0.707;

        playerCalClarity = ctx.createBiquadFilter();
        playerCalClarity.type = "peaking";
        playerCalClarity.frequency.value = 2900;
        playerCalClarity.Q.value = 0.85;
        playerCalClarity.gain.value = 4.5;

        playerCalConsonant = ctx.createBiquadFilter();
        playerCalConsonant.type = "peaking";
        playerCalConsonant.frequency.value = 4800;
        playerCalConsonant.Q.value = 1.1;
        playerCalConsonant.gain.value = 3.5;

        playerFxBus = ctx.createGain();
        playerFxBus.gain.value = 1.0;

        playerDirectBus = ctx.createGain();
        playerDirectBus.gain.value = 0.0;

        playerMonitorGain = ctx.createGain();
        playerMonitorGain.gain.value = STATE.player.monitor ? 0.30 : 0.0;

        playerMediaSrc.connect(playerGain);
        playerGain.connect(playerCalGain);
        playerCalGain.connect(playerCalHP);
        playerCalHP.connect(playerCalClarity);
        playerCalClarity.connect(playerCalConsonant);
        playerCalConsonant.connect(playerFxBus);

        playerGain.connect(playerDirectBus);

        playerGain.connect(playerMonitorGain);
        playerMonitorGain.connect(ctx.destination);

        forEachChain(connectPlayerToChain);
      } catch (e) {
        console.warn("[TXR Core] player init error", e);
      }
    }

    updatePlayerRouting();
    return { fxBus: playerFxBus, directBus: playerDirectBus };
  }

  function updatePlayerRouting() {
    if (!audioCtx || !playerFxBus || !playerDirectBus) return;
    const t = audioCtx.currentTime;
    const isDirect = !!STATE.player.isProcessedRec;
    playerFxBus.gain.cancelScheduledValues(t);
    playerDirectBus.gain.cancelScheduledValues(t);
    playerFxBus.gain.setValueAtTime(isDirect ? 0.0 : 1.0, t);
    playerDirectBus.gain.setValueAtTime(isDirect ? 1.0 : 0.0, t);
  }

  function stopPlayback(resetTime) {
    if (playerAudioEl) {
      try { playerAudioEl.pause(); } catch (e) {}
      if (resetTime) {
        try { playerAudioEl.currentTime = 0; } catch (e) {}
      }
    }
    STATE.player.playing = false;
    if (resetTime) STATE.player.currentTime = 0;
    syncAllMicGates();
    emitPlayerState();
  }

  async function startPlayback() {
    const ctx = getCtx();
    if (ctx) {
      if (ctx.state === "suspended") {
        try { await ctx.resume(); } catch (e) {}
      }
      ensurePlayerBuses(ctx);
      forEachChain(connectPlayerToChain);
    }
    if (!playerAudioEl || !STATE.player.loaded) return;
    playerAudioEl.loop = !!STATE.player.loop;
    updatePlayerRouting();
    try {
      await playerAudioEl.play();
      STATE.player.playing = true;
      syncAllMicGates();
      emitPlayerState();
    } catch (e) {
      STATE.player.playing = false;
      syncAllMicGates();
      emitPlayerState();
      window.dispatchEvent(new CustomEvent("txrcore:warning", { detail: "Tap PLAY Again" }));
    }
  }

  function selectClip(clipId) {
    const entry = clipsMap.get(clipId);
    if (!entry) return;
    const ctx = getCtx();
    if (ctx) ensurePlayerBuses(ctx);
    stopPlayback(true);

    STATE.player.loaded = true;
    STATE.player.activeId = entry.id;
    STATE.player.name = entry.name;
    STATE.player.isProcessedRec = !!entry.isProcessedRec;
    STATE.player.duration = entry.duration || 0;
    STATE.player.currentTime = 0;

    if (playerAudioEl) {
      playerAudioEl.src = entry.url;
      playerAudioEl.load();
    }
    updatePlayerRouting();
    emitPlayerState();
  }

  function addClipFromUrl(url, name, isProcessedRec) {
    if (!url) return;
    const ctx = getCtx();
    if (ctx) ensurePlayerBuses(ctx);
    const id = "clip_" + (++clipCounter);
    const cleanName = name || ("Recording_" + clipCounter);
    const entry = {
      id,
      name: cleanName,
      url,
      duration: 0,
      isProcessedRec: !!isProcessedRec
    };
    clipsMap.set(id, entry);
    STATE.player.clips.push({
      id,
      name: cleanName,
      duration: 0,
      isProcessedRec: entry.isProcessedRec
    });
    selectClip(id);
  }

  function addClipFromBlob(blob, name, isProcessedRec) {
    const url = URL.createObjectURL(blob);
    addClipFromUrl(url, name, isProcessedRec);
  }

  function deleteClip(clipId) {
    const targetId = clipId || STATE.player.activeId;
    if (!targetId) {
      clearAllPlayer();
      return;
    }
    const entry = clipsMap.get(targetId);
    if (STATE.player.activeId === targetId) {
      stopPlayback(true);
      if (playerAudioEl) {
        playerAudioEl.removeAttribute("src");
        playerAudioEl.load();
      }
    }
    if (entry && entry.url && entry.url.startsWith("blob:")) {
      try { URL.revokeObjectURL(entry.url); } catch (e) {}
    }
    clipsMap.delete(targetId);
    STATE.player.clips = STATE.player.clips.filter(c => c.id !== targetId);

    if (STATE.player.activeId === targetId) {
      if (STATE.player.clips.length > 0) {
        selectClip(STATE.player.clips[STATE.player.clips.length - 1].id);
      } else {
        STATE.player.loaded = false;
        STATE.player.activeId = null;
        STATE.player.name = "";
        STATE.player.isProcessedRec = false;
        STATE.player.duration = 0;
        STATE.player.currentTime = 0;
        syncAllMicGates();
        emitPlayerState();
      }
    } else {
      emitPlayerState();
    }
  }

  function clearAllPlayer() {
    stopPlayback(true);
    if (playerAudioEl) {
      playerAudioEl.removeAttribute("src");
      playerAudioEl.load();
    }
    clipsMap.forEach(entry => {
      if (entry && entry.url && entry.url.startsWith("blob:")) {
        try { URL.revokeObjectURL(entry.url); } catch (e) {}
      }
    });
    clipsMap.clear();
    STATE.player.clips = [];
    STATE.player.loaded = false;
    STATE.player.activeId = null;
    STATE.player.name = "";
    STATE.player.isProcessedRec = false;
    STATE.player.duration = 0;
    STATE.player.currentTime = 0;
    syncAllMicGates();
    emitPlayerState();
  }

  window.TXRLoadAudioFile = function (file) {
    if (!file) return;
    addClipFromBlob(file, file.name || "Mobile Recording", false);
  };

  function cleanupRecorderNodes() {
    if (recTimer) {
      clearInterval(recTimer);
      recTimer = null;
    }
    if (recSourceChain && recDestNode) {
      try { recSourceChain.dcBlocker.disconnect(recDestNode); } catch (e) {}
    }
    if (recDestNode && recDestNode.stream) {
      try { recDestNode.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    }
    recDestNode = null;
    recSourceChain = null;
    mediaRecorder = null;
  }

  function startLiveMicRecording() {
    if (STATE.player.recording) return;
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});

    if (STATE.player.playing) stopPlayback(false);

    let targetStream = null;
    let isProcessed = false;
    if (activeChain && activeChain.alive && activeChain.dcBlocker) {
      try {
        recDestNode = ctx.createMediaStreamDestination();
        activeChain.dcBlocker.connect(recDestNode);
        recSourceChain = activeChain;
        targetStream = recDestNode.stream;
        isProcessed = true;
      } catch (e) {}
    } else if (lastRawStream) {
      targetStream = lastRawStream;
      isProcessed = false;
    }

    if (!targetStream) {
      window.dispatchEvent(new CustomEvent("txrcore:warning", { detail: "Join VC / Mic Test First" }));
      return;
    }

    try {
      recordedChunks = [];
      const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : (MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "");
      const mr = mime
        ? new MediaRecorder(targetStream, { mimeType: mime, audioBitsPerSecond: 256000 })
        : new MediaRecorder(targetStream);

      mediaRecorder = mr;

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunks.push(e.data);
      };

      mr.onstop = () => {
        const chunks = recordedChunks.slice();
        const mimeType = mr.mimeType || "audio/webm";
        recordedChunks = [];
        cleanupRecorderNodes();
        STATE.player.recording = false;
        STATE.player.recTime = 0;

        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: mimeType });
          const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, "");
          addClipFromBlob(blob, "Live_Loud_" + stamp.slice(0, 4), isProcessed);
        } else {
          emitPlayerState();
        }
      };

      mr.onerror = () => {
        cleanupRecorderNodes();
        STATE.player.recording = false;
        STATE.player.recTime = 0;
        emitPlayerState();
      };

      mr.start(250);
      STATE.player.recording = true;
      recStartedMs = performance.now();
      STATE.player.recTime = 0;
      recTimer = setInterval(() => {
        if (!STATE.player.recording) { clearInterval(recTimer); recTimer = null; return; }
        STATE.player.recTime = (performance.now() - recStartedMs) / 1000;
        emitPlayerState();
      }, 250);
      emitPlayerState();
    } catch (e) {
      cleanupRecorderNodes();
      STATE.player.recording = false;
      STATE.player.recTime = 0;
      emitPlayerState();
      window.dispatchEvent(new CustomEvent("txrcore:warning", { detail: "Recording Failed" }));
    }
  }

  function stopLiveMicRecording() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try { mediaRecorder.stop(); } catch (e) {
        cleanupRecorderNodes();
        STATE.player.recording = false;
        STATE.player.recTime = 0;
        emitPlayerState();
      }
    } else if (STATE.player.recording) {
      cleanupRecorderNodes();
      STATE.player.recording = false;
      STATE.player.recTime = 0;
      emitPlayerState();
    }
  }

  // --- 3. DISCORD WEBRTC / OPUS 510KBPS CBR BYPASSER + LIVE VC RESUME GUARD ---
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
          minptime: "10",
          useinbandfec: "0",
          usedtx: "0",
          stereo: "1",
          "sprop-stereo": "1",
          cbr: "1",
          maxaveragebitrate: "510000",
          maxplaybackrate: "48000"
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
      } catch (e) {
        return sdp;
      }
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

  // --- LIVE HEADPHONE / MIC MONITOR ENGINE ---
  function isHeadphoneName(label) {
    if (!label) return false;
    return /headphone|headset|earphone|earbud|airpod|buds|bluetooth|bt |wired|usb|tws|neckband|hands-free|handsfree|boat|sony|jbl|oneplus|realme|boult|noise|hyperx|razer|logitech/i.test(label);
  }

  async function scanAudioDevices(activeTrackLabel) {
    if (activeTrackLabel) lastMicLabel = activeTrackLabel;
    let detectedName = lastMicLabel || "Phone Mic";
    let hp = isHeadphoneName(detectedName);

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
        const list = await navigator.mediaDevices.enumerateDevices();
        const outs = list.filter(d => d.kind === "audiooutput" && d.label);
        const ins  = list.filter(d => d.kind === "audioinput" && d.label);
        const hpDev = outs.find(d => isHeadphoneName(d.label)) || ins.find(d => isHeadphoneName(d.label));
        if (hpDev) {
          hp = true;
          detectedName = hpDev.label;
        } else if (lastMicLabel) {
          detectedName = lastMicLabel;
        } else if (ins.length > 0) {
          detectedName = ins[0].label;
        }
      }
    } catch (e) {}

    const clean = detectedName
      .replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*/gi, "")
      .replace(/^Default\s*-\s*/i, "")
      .trim() || (hp ? "Headphones" : "Phone Mic");

    STATE.device = {
      name: clean.length > 24 ? clean.slice(0, 23) + "…" : clean,
      isHeadphone: hp,
      mode: hp ? "Headphone Raw" : "Speaker Safe"
    };
    ui_state.device = { ...STATE.device };

    forEachChain(ch => { if (ch.updatePCBoost) ch.updatePCBoost(); });
    window.dispatchEvent(new CustomEvent("txrcore:device", { detail: STATE.device }));
  }

  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
    navigator.mediaDevices.addEventListener("devicechange", () => scanAudioDevices());
  }

  function createDelayBuffer(ctx, fadeTime, delayTime) {
    const len = Math.floor((fadeTime + delayTime) * ctx.sampleRate);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    const fadeLen = Math.floor(fadeTime * ctx.sampleRate);
    const delayLen = Math.floor(delayTime * ctx.sampleRate);
    for (let i = 0; i < fadeLen; i++) {
      const t = i / fadeLen;
      d[i] = Math.cos(t * 0.5 * Math.PI);
      d[fadeLen + delayLen + i] = Math.cos((1 - t) * 0.5 * Math.PI);
    }
    for (let i = 0; i < delayLen; i++) d[fadeLen + i] = 1;
    return buf;
  }

  function createPitchShifter(ctx) {
    const fadeTime = 0.05, delayTime = 0.1;
    const node = {};
    node.input = ctx.createGain();
    node.output = ctx.createGain();

    const modBuf = createDelayBuffer(ctx, fadeTime, delayTime);
    const fadeBuf = createDelayBuffer(ctx, fadeTime, delayTime);

    const mod1 = ctx.createBufferSource(); mod1.buffer = modBuf; mod1.loop = true;
    const mod2 = ctx.createBufferSource(); mod2.buffer = modBuf; mod2.loop = true;
    const mod3 = ctx.createBufferSource(); mod3.buffer = fadeBuf; mod3.loop = true;
    const mod4 = ctx.createBufferSource(); mod4.buffer = fadeBuf; mod4.loop = true;
    const loopEnd = (fadeTime + delayTime) * 2 - fadeTime;
    mod1.loopEnd = mod2.loopEnd = mod3.loopEnd = mod4.loopEnd = loopEnd;

    const mod1Gain = ctx.createGain(); mod1Gain.gain.value = 1;
    const mod2Gain = ctx.createGain(); mod2Gain.gain.value = 0;
    const mod3Gain = ctx.createGain();
    const mod4Gain = ctx.createGain();
    mod1.connect(mod1Gain); mod2.connect(mod2Gain);
    mod3.connect(mod3Gain); mod4.connect(mod4Gain);

    const modGain1 = ctx.createGain(); modGain1.gain.value = 0;
    const modGain2 = ctx.createGain(); modGain2.gain.value = 0;
    const delay1 = ctx.createDelay(delayTime + fadeTime + 0.01);
    const delay2 = ctx.createDelay(delayTime + fadeTime + 0.01);
    mod1Gain.connect(modGain1); mod2Gain.connect(modGain2);
    modGain1.connect(delay1.delayTime); modGain2.connect(delay2.delayTime);

    const fade1 = ctx.createGain(); fade1.gain.value = 0;
    const fade2 = ctx.createGain(); fade2.gain.value = 0;
    mod3Gain.connect(fade1.gain); mod4Gain.connect(fade2.gain);

    node.input.connect(delay1); node.input.connect(delay2);
    delay1.connect(fade1); delay2.connect(fade2);
    fade1.connect(node.output); fade2.connect(node.output);

    const t = ctx.currentTime + 0.05;
    mod1.start(t); mod2.start(t + delayTime);
    mod3.start(t); mod4.start(t + delayTime);

    node.setPitchOffset = function (mult) {
      if (mult > 0) { mod1Gain.gain.value = 0; mod2Gain.gain.value = 1; }
      else           { mod1Gain.gain.value = 1; mod2Gain.gain.value = 0; }
      const g = Math.min(0.5 * delayTime * Math.abs(mult), 0.5 * delayTime);
      modGain1.gain.value = g; modGain2.gain.value = g;
    };

    return node;
  }

  function makeDistortionCurve(amount) {
    const n = 256, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function makeBitcrushCurve(bits) {
    const n = 256, curve = new Float32Array(n);
    const step = Math.pow(0.5, bits);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = step * Math.floor(x / step + 0.5);
    }
    return curve;
  }

  function makeVocalSoftClipCurve(drive) {
    const n = 1024;
    const curve = new Float32Array(n);
    const k = Math.max(1.0, drive);
    const norm = Math.tanh(k);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * k) / norm;
    }
    return curve;
  }

  function makeHardKneeClipCurve(drive, ceiling) {
    const n = 2048;
    const curve = new Float32Array(n);
    const d = Math.max(1.0, drive);
    const ceil = Math.max(0.85, Math.min(0.995, ceiling || 0.98));
    const knee = ceil * 0.78;
    const range = ceil - knee;
    for (let i = 0; i < n; i++) {
      const x = ((i * 2) / (n - 1) - 1) * d;
      const a = Math.abs(x);
      if (a <= knee) {
        curve[i] = x;
      } else {
        curve[i] = Math.sign(x) * (knee + range * Math.tanh((a - knee) / range));
      }
    }
    return curve;
  }

  function buildImpulse(ctx, durationSec, roomSize) {
    const rate = ctx.sampleRate;
    const safeDecay = Math.max(0.15, Math.min(6.0, Number(durationSec) || 2.5));
    const safeRoom  = Math.max(0.15, Math.min(4.0, Number(roomSize) || 2.0));
    const totalSec = Math.min(4.2, Math.max(0.25, safeDecay * 0.45 + safeRoom * 0.35));
    const length = Math.floor(rate * totalSec);
    const impulse = ctx.createBuffer(2, length, rate);
    const decayPower = Math.max(1.2, 4.0 - safeDecay * 0.35);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lpState = 0;
      const damp = Math.max(0.15, Math.min(0.65, 0.50 - safeRoom * 0.05));
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decayPower);
        const white = Math.random() * 2 - 1;
        lpState = lpState + damp * (white - lpState);
        data[i] = lpState * env * 0.95;
      }
    }
    return impulse;
  }

  // --- SINGLE-STAGE SMOOTH BG & BREATH KILLER (NO DEAD-AIR CUTS) ---
  function createSmartBgVoiceRemover(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();

    const gateGain = ctx.createGain();
    gateGain.gain.value = 1.0;

    const roomHP = ctx.createBiquadFilter();
    roomHP.type = "highpass";
    roomHP.frequency.value = 95;
    roomHP.Q.value = 0.707;

    const scHP = ctx.createBiquadFilter();
    scHP.type = "highpass";
    scHP.frequency.value = 240;
    const scLP = ctx.createBiquadFilter();
    scLP.type = "lowpass";
    scLP.frequency.value = 2800;

    const scAnalyser = ctx.createAnalyser();
    scAnalyser.fftSize = 256;
    scAnalyser.smoothingTimeConstant = 0.25;

    const dryBypass = ctx.createGain();
    const wetEnable = ctx.createGain();

    input.connect(dryBypass);
    dryBypass.connect(output);

    input.connect(roomHP);
    roomHP.connect(gateGain);
    gateGain.connect(wetEnable);
    wetEnable.connect(output);

    input.connect(scHP);
    scHP.connect(scLP);
    scLP.connect(scAnalyser);

    const scData = new Uint8Array(scAnalyser.fftSize);
    let active = !!STATE.bgClean;
    let alive = true;
    let gateOpen = true;
    let lastVoiceMs = 0;
    let noiseFloor = 0.006;

    const HOLD_MS = 280;
    const FLOOR_GAIN = 0.03;

    function tick() {
      if (!alive) return;
      if (active) {
        scAnalyser.getByteTimeDomainData(scData);
        let sumSq = 0;
        for (let i = 0; i < scData.length; i++) {
          const v = (scData[i] - 128) / 128;
          sumSq += v * v;
        }
        const rms = Math.sqrt(sumSq / scData.length);
        const now = performance.now();

        if (!gateOpen) {
          noiseFloor = noiseFloor * 0.96 + Math.min(rms, 0.03) * 0.04;
        }

        const openThresh  = Math.max(0.018, noiseFloor * 2.2);
        const closeThresh = Math.max(0.008, noiseFloor * 1.2);
        const t = ctx.currentTime;

        if (!gateOpen) {
          if (rms >= openThresh) {
            gateOpen = true;
            lastVoiceMs = now;
            gateGain.gain.setTargetAtTime(1.0, t, 0.008);
          } else {
            gateGain.gain.setTargetAtTime(FLOOR_GAIN, t, 0.06);
          }
        } else {
          if (rms >= closeThresh) {
            lastVoiceMs = now;
            gateGain.gain.setTargetAtTime(1.0, t, 0.012);
          } else if (now - lastVoiceMs > HOLD_MS) {
            gateOpen = false;
            gateGain.gain.setTargetAtTime(FLOOR_GAIN, t, 0.09);
          }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    function setEnabled(on) {
      active = !!on;
      const t = ctx.currentTime;
      dryBypass.gain.cancelScheduledValues(t);
      wetEnable.gain.cancelScheduledValues(t);
      dryBypass.gain.setValueAtTime(active ? 0 : 1, t);
      wetEnable.gain.setValueAtTime(active ? 1 : 0, t);
      if (!active) {
        gateOpen = true;
        gateGain.gain.setTargetAtTime(1.0, t, 0.01);
      }
    }

    setEnabled(STATE.bgClean);
    return {
      input,
      output,
      setEnabled,
      dispose() {
        alive = false;
        try { input.disconnect(); } catch (e) {}
        try { output.disconnect(); } catch (e) {}
      }
    };
  }

  // --- ZERO-LOOP ANTI-ECHO / VOICE ECHO ENGINE ---
  function createAntiEchoEngine(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();

    const dry = ctx.createGain();
    dry.gain.value = 1.0;

    const echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.value = 0.22;
    const echoBP = ctx.createBiquadFilter();
    echoBP.type = "bandpass";
    echoBP.frequency.value = 1800;
    echoBP.Q.value = 0.9;
    const echoFB = ctx.createGain();
    echoFB.gain.value = 0.25;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.0;

    input.connect(dry);
    dry.connect(output);

    input.connect(echoDelay);
    echoDelay.connect(echoBP);
    echoBP.connect(echoFB);
    echoFB.connect(echoDelay);
    echoBP.connect(echoWet);
    echoWet.connect(output);

    function applyMode(echoKillOn) {
      const t = ctx.currentTime;
      echoWet.gain.cancelScheduledValues(t);
      echoWet.gain.setTargetAtTime(echoKillOn ? 0.0 : 0.35, t, 0.02);
    }

    applyMode(STATE.echoKill);
    return { input, output, applyMode };
  }

  // --- BALANCED PC +15dB STUDIO MIC BOOST (NO OPUS STARVATION) ---
  function createProStudioMicBoost(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();

    const dryBypass = ctx.createGain();
    const wetEnable = ctx.createGain();

    const pcPreamp = ctx.createGain();
    pcPreamp.gain.value = 2.6;

    const rumbleHP = ctx.createBiquadFilter();
    rumbleHP.type = "highpass";
    rumbleHP.frequency.value = 85;
    rumbleHP.Q.value = 0.707;

    const proxWarmth = ctx.createBiquadFilter();
    proxWarmth.type = "lowshelf";
    proxWarmth.frequency.value = 140;
    proxWarmth.gain.value = 3.5;

    const mudCut = ctx.createBiquadFilter();
    mudCut.type = "peaking";
    mudCut.frequency.value = 340;
    mudCut.Q.value = 1.2;
    mudCut.gain.value = -4.0;

    const presence = ctx.createBiquadFilter();
    presence.type = "peaking";
    presence.frequency.value = 3200;
    presence.Q.value = 0.85;
    presence.gain.value = 4.5;

    const crispness = ctx.createBiquadFilter();
    crispness.type = "peaking";
    crispness.frequency.value = 5200;
    crispness.Q.value = 1.1;
    crispness.gain.value = 2.5;

    const deEss = ctx.createBiquadFilter();
    deEss.type = "peaking";
    deEss.frequency.value = 7200;
    deEss.Q.value = 2.2;
    deEss.gain.value = -1.8;

    const studioAir = ctx.createBiquadFilter();
    studioAir.type = "highshelf";
    studioAir.frequency.value = 11000;
    studioAir.gain.value = 2.8;

    const optoComp = ctx.createDynamicsCompressor();
    optoComp.threshold.value = -18;
    optoComp.knee.value      = 8;
    optoComp.ratio.value     = 4.5;
    optoComp.attack.value    = 0.005;
    optoComp.release.value   = 0.09;

    const studioMakeup = ctx.createGain();
    studioMakeup.gain.value = 1.85;

    const analogWarmth = ctx.createWaveShaper();
    analogWarmth.curve = makeVocalSoftClipCurve(1.35);
    analogWarmth.oversample = "2x";

    input.connect(dryBypass);
    dryBypass.connect(output);

    input.connect(pcPreamp);
    pcPreamp.connect(rumbleHP);
    rumbleHP.connect(proxWarmth);
    proxWarmth.connect(mudCut);
    mudCut.connect(presence);
    presence.connect(crispness);
    crispness.connect(deEss);
    deEss.connect(studioAir);
    studioAir.connect(optoComp);
    optoComp.connect(studioMakeup);
    studioMakeup.connect(analogWarmth);
    analogWarmth.connect(wetEnable);
    wetEnable.connect(output);

    function setEnabled(on) {
      const active = !!on;
      const t = ctx.currentTime;
      dryBypass.gain.cancelScheduledValues(t);
      wetEnable.gain.cancelScheduledValues(t);
      dryBypass.gain.setTargetAtTime(active ? 0 : 1, t, 0.025);
      wetEnable.gain.setTargetAtTime(active ? 1 : 0, t, 0.025);
    }

    setEnabled(STATE.proMic);
    return {
      input,
      output,
      setEnabled,
      dispose() {
        try { input.disconnect(); } catch (e) {}
        try { output.disconnect(); } catch (e) {}
      }
    };
  }

  // --- PURE MONO-LOCKED STEREO HAAS WIDENER ---
  function createStereoHaasWidener(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();

    const dryBypass = ctx.createGain();
    const wetEnable = ctx.createGain();

    const merger = ctx.createChannelMerger(2);
    const delayR = ctx.createDelay(0.05);
    delayR.delayTime.value = 0.008;

    const gainL = ctx.createGain(); gainL.gain.value = 1.0;
    const gainR = ctx.createGain(); gainR.gain.value = 1.0;

    input.connect(dryBypass);
    dryBypass.connect(output);

    input.connect(gainL);
    input.connect(delayR);
    delayR.connect(gainR);
    gainL.connect(merger, 0, 0);
    gainR.connect(merger, 0, 1);
    merger.connect(wetEnable);
    wetEnable.connect(output);

    function update() {
      const t = ctx.currentTime;
      const w = Math.max(0, Math.min(100, Number(STATE.stereoWidth) || 0));
      const frac = w / 100;
      if (frac <= 0.01) {
        dryBypass.gain.setTargetAtTime(1.0, t, 0.02);
        wetEnable.gain.setTargetAtTime(0.0, t, 0.02);
      } else {
        delayR.delayTime.setTargetAtTime(0.003 + frac * 0.008, t, 0.02);
        dryBypass.gain.setTargetAtTime(1.0 - frac * 0.65, t, 0.02);
        wetEnable.gain.setTargetAtTime(0.65 + frac * 0.45, t, 0.02);
      }
    }

    update();
    return {
      input,
      output,
      update,
      dispose() {
        try { input.disconnect(); } catch (e) {}
        try { output.disconnect(); } catch (e) {}
      }
    };
  }

  // --- PC-KILLER ENGINE: OTT PARALLEL UPWARD + 3-BAND SATURN + SAFE BRICKWALL ---
  function createPCCrystalBoost(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();

    const dryBypass = ctx.createGain();
    const wetEnable = ctx.createGain();

    const pcCal = ctx.createGain();
    pcCal.gain.value = 1.5;

    const subCut = ctx.createBiquadFilter();
    subCut.type = "highpass";
    subCut.frequency.value = 90;
    subCut.Q.value = 0.707;

    const body = ctx.createBiquadFilter();
    body.type = "lowshelf";
    body.frequency.value = 155;
    body.gain.value = 2.6;

    const boxCut = ctx.createBiquadFilter();
    boxCut.type = "peaking";
    boxCut.frequency.value = 380;
    boxCut.Q.value = 1.2;
    boxCut.gain.value = -3.8;

    const hollowCut = ctx.createBiquadFilter();
    hollowCut.type = "peaking";
    hollowCut.frequency.value = 850;
    hollowCut.Q.value = 1.5;
    hollowCut.gain.value = -1.5;

    const clarity = ctx.createBiquadFilter();
    clarity.type = "peaking";
    clarity.frequency.value = 3100;
    clarity.Q.value = 0.85;
    clarity.gain.value = 4.5;

    const consonant = ctx.createBiquadFilter();
    consonant.type = "peaking";
    consonant.frequency.value = 5200;
    consonant.Q.value = 1.15;
    consonant.gain.value = 4.0;

    const air = ctx.createBiquadFilter();
    air.type = "highshelf";
    air.frequency.value = 9500;
    air.gain.value = 2.2;

    const preDrive = ctx.createGain();

    const lowLP = ctx.createBiquadFilter();
    lowLP.type = "lowpass"; lowLP.frequency.value = 260; lowLP.Q.value = 0.707;
    const compLow = ctx.createDynamicsCompressor();
    compLow.threshold.value = -12; compLow.knee.value = 6; compLow.ratio.value = 3.5;
    compLow.attack.value = 0.008; compLow.release.value = 0.05;
    const satLow = ctx.createWaveShaper();
    satLow.curve = makeVocalSoftClipCurve(1.3);
    satLow.oversample = "2x";
    const gainLow = ctx.createGain(); gainLow.gain.value = 1.0;

    const midHP = ctx.createBiquadFilter();
    midHP.type = "highpass"; midHP.frequency.value = 260; midHP.Q.value = 0.707;
    const midLP = ctx.createBiquadFilter();
    midLP.type = "lowpass"; midLP.frequency.value = 3200; midLP.Q.value = 0.707;
    const compMid = ctx.createDynamicsCompressor();
    compMid.threshold.value = -12; compMid.knee.value = 6; compMid.ratio.value = 4;
    compMid.attack.value = 0.009; compMid.release.value = 0.035;
    const satMid = ctx.createWaveShaper();
    satMid.curve = makeVocalSoftClipCurve(1.4);
    satMid.oversample = "2x";
    const gainMid = ctx.createGain(); gainMid.gain.value = 1.35;

    const highHP = ctx.createBiquadFilter();
    highHP.type = "highpass"; highHP.frequency.value = 3200; highHP.Q.value = 0.707;
    const compHigh = ctx.createDynamicsCompressor();
    compHigh.threshold.value = -14; compHigh.knee.value = 6; compHigh.ratio.value = 4;
    compHigh.attack.value = 0.007; compHigh.release.value = 0.03;
    const satHigh = ctx.createWaveShaper();
    satHigh.curve = makeVocalSoftClipCurve(1.25);
    satHigh.oversample = "2x";
    const gainHigh = ctx.createGain(); gainHigh.gain.value = 1.25;

    const ottHP = ctx.createBiquadFilter();
    ottHP.type = "highpass"; ottHP.frequency.value = 180; ottHP.Q.value = 0.707;
    const ottPreGain = ctx.createGain();
    ottPreGain.gain.value = 2.8;
    const ottComp = ctx.createDynamicsCompressor();
    ottComp.threshold.value = -36;
    ottComp.knee.value = 4;
    ottComp.ratio.value = 12;
    ottComp.attack.value = 0.004;
    ottComp.release.value = 0.045;
    const ottShaper = ctx.createWaveShaper();
    ottShaper.curve = makeVocalSoftClipCurve(1.8);
    ottShaper.oversample = "2x";
    const ottMixGain = ctx.createGain();
    ottMixGain.gain.value = 0.0;

    const mbSum = ctx.createGain();
    mbSum.gain.value = 1.0;

    const preEmph = ctx.createBiquadFilter();
    preEmph.type = "peaking";
    preEmph.frequency.value = 2700;
    preEmph.Q.value = 0.8;
    preEmph.gain.value = 0;

    const satDrive = ctx.createGain();
    satDrive.gain.value = 1.0;

    const softShaper = ctx.createWaveShaper();
    softShaper.curve = makeVocalSoftClipCurve(1.1);
    softShaper.oversample = "2x";

    const postDeMud = ctx.createBiquadFilter();
    postDeMud.type = "peaking";
    postDeMud.frequency.value = 280;
    postDeMud.Q.value = 1.0;
    postDeMud.gain.value = 0;

    const postClarity = ctx.createBiquadFilter();
    postClarity.type = "peaking";
    postClarity.frequency.value = 3400;
    postClarity.Q.value = 0.9;
    postClarity.gain.value = 0;

    const brickwallShaper = ctx.createWaveShaper();
    brickwallShaper.curve = makeHardKneeClipCurve(1.0, 0.96);
    brickwallShaper.oversample = "2x";

    const postMakeup = ctx.createGain();
    postMakeup.gain.value = 1.0;

    input.connect(dryBypass);
    dryBypass.connect(output);

    input.connect(pcCal);
    pcCal.connect(subCut);
    subCut.connect(body);
    body.connect(boxCut);
    boxCut.connect(hollowCut);
    hollowCut.connect(clarity);
    clarity.connect(consonant);
    consonant.connect(air);
    air.connect(preDrive);

    preDrive.connect(lowLP);
    lowLP.connect(compLow);
    compLow.connect(satLow);
    satLow.connect(gainLow);
    gainLow.connect(mbSum);

    preDrive.connect(midHP);
    midHP.connect(midLP);
    midLP.connect(compMid);
    compMid.connect(satMid);
    satMid.connect(gainMid);
    gainMid.connect(mbSum);

    preDrive.connect(highHP);
    highHP.connect(compHigh);
    compHigh.connect(satHigh);
    satHigh.connect(gainHigh);
    gainHigh.connect(mbSum);

    preDrive.connect(ottHP);
    ottHP.connect(ottPreGain);
    ottPreGain.connect(ottComp);
    ottComp.connect(ottShaper);
    ottShaper.connect(ottMixGain);
    ottMixGain.connect(mbSum);

    mbSum.connect(preEmph);
    preEmph.connect(satDrive);
    satDrive.connect(softShaper);
    softShaper.connect(postDeMud);
    postDeMud.connect(postClarity);
    postClarity.connect(brickwallShaper);
    brickwallShaper.connect(postMakeup);
    postMakeup.connect(wetEnable);
    wetEnable.connect(output);

    function update(enabled, db) {
      const t = ctx.currentTime;
      const clampedDb = Math.max(0, Math.min(200, Number(db) || 0));

      let preDb = 0;
      let compThresh = -10;
      let compRatio = 3.5;
      let compRelease = 0.06;
      let subHz = 90;
      let bodyDb = 2.6;
      let boxDb = -3.8;
      let lowG = 1.0;
      let midG = 1.25;
      let highG = 1.15;
      let bandSat = 1.2;
      let ottMix = 0.0;
      let emphDb = 0;
      let consDb = 3.5;
      let sDrive = 1.0;
      let shapeK = 1.1;
      let brickDrive = 1.0;
      let postMudDb = 0;
      let postClarDb = 0;
      let makeup = 1.0;

      if (clampedDb <= 10) {
        const f = clampedDb / 10;
        preDb = clampedDb * 0.7;
        ottMix = f * 0.12;
        makeup = 1.0 + f * 0.45;
      } else if (clampedDb <= 25) {
        const f = (clampedDb - 10) / 15;
        preDb = 7 + f * 8;
        compThresh = -10 - f * 5;
        compRatio = 3.5 + f * 3.5;
        bandSat = 1.2 + f * 0.35;
        ottMix = 0.12 + f * 0.25;
        sDrive = 1.0 + f * 0.25;
        shapeK = 1.1 + f * 0.35;
        brickDrive = 1.0 + f * 0.25;
        makeup = 1.45 + f * 1.1;
      } else if (clampedDb <= 50) {
        const f = (clampedDb - 25) / 25;
        preDb = 15 + f * 7;
        compThresh = -15 - f * 5;
        compRatio = 7 + f * 3;
        subHz = 95 + f * 15;
        boxDb = -3.8 - f * 0.8;
        lowG = 1.0 - f * 0.15;
        midG = 1.25 + f * 0.2;
        highG = 1.15 + f * 0.2;
        bandSat = 1.55 + f * 0.45;
        ottMix = 0.37 + f * 0.38;
        emphDb = f * 2.5;
        consDb = 3.5 + f * 1.5;
        sDrive = 1.25 + f * 0.35;
        shapeK = 1.45 + f * 0.45;
        brickDrive = 1.25 + f * 0.4;
        postMudDb = -f * 1.2;
        postClarDb = f * 1.8;
        makeup = 2.55 + f * 2.5;
      } else if (clampedDb <= 100) {
        const f = (clampedDb - 50) / 50;
        preDb = 22 + f * 6;
        compThresh = -20 - f * 4;
        compRatio = 10 + f * 3;
        compRelease = 0.045;
        subHz = 110 + f * 10;
        boxDb = -4.6 - f * 0.7;
        lowG = 0.85 - f * 0.1;
        midG = 1.45 + f * 0.2;
        highG = 1.35 + f * 0.2;
        bandSat = 2.0 + f * 0.5;
        ottMix = 0.75 + f * 0.35;
        emphDb = 2.5 + f * 2.0;
        consDb = 5.0 + f * 1.2;
        sDrive = 1.6 + f * 0.35;
        shapeK = 1.9 + f * 0.45;
        brickDrive = 1.65 + f * 0.45;
        postMudDb = -1.2 - f * 1.0;
        postClarDb = 1.8 + f * 1.2;
        makeup = 5.05 + f * 4.5;
      } else {
        const f = (clampedDb - 100) / 100;
        preDb = 28 + f * 5;
        compThresh = -24 - f * 4;
        compRatio = 13 + f * 3;
        compRelease = 0.038;
        subHz = 120 + f * 10;
        boxDb = -5.3 - f * 0.7;
        lowG = 0.75 - f * 0.05;
        midG = 1.65 + f * 0.2;
        highG = 1.55 + f * 0.2;
        bandSat = 2.5 + f * 0.5;
        ottMix = 1.1 + f * 0.3;
        emphDb = 4.5 + f * 1.8;
        consDb = 6.2 + f * 1.0;
        sDrive = 1.95 + f * 0.35;
        shapeK = 2.35 + f * 0.45;
        brickDrive = 2.1 + f * 0.45;
        postMudDb = -2.2 - f * 0.8;
        postClarDb = 3.0 + f * 1.0;
        makeup = 9.55 + f * 5.5;
      }

      const driveLinear = Math.pow(10, Math.min(33, preDb) / 20);
      satLow.curve = makeVocalSoftClipCurve(Math.max(1.1, bandSat * 0.75));
      satMid.curve = makeVocalSoftClipCurve(bandSat);
      satHigh.curve = makeVocalSoftClipCurve(Math.max(1.1, bandSat * 0.8));
      softShaper.curve = makeVocalSoftClipCurve(shapeK);
      brickwallShaper.curve = makeHardKneeClipCurve(brickDrive, 0.96);

      dryBypass.gain.cancelScheduledValues(t);
      wetEnable.gain.cancelScheduledValues(t);
      preDrive.gain.cancelScheduledValues(t);
      satDrive.gain.cancelScheduledValues(t);
      postMakeup.gain.cancelScheduledValues(t);

      dryBypass.gain.setTargetAtTime(enabled ? 0 : 1, t, 0.025);
      wetEnable.gain.setTargetAtTime(enabled ? 1 : 0, t, 0.025);
      preDrive.gain.setTargetAtTime(driveLinear, t, 0.025);
      satDrive.gain.setTargetAtTime(sDrive, t, 0.025);
      postMakeup.gain.setTargetAtTime(Math.min(16, makeup), t, 0.025);
      ottMixGain.gain.setTargetAtTime(Math.min(1.4, ottMix), t, 0.03);

      subCut.frequency.setTargetAtTime(subHz, t, 0.03);
      body.gain.setTargetAtTime(bodyDb, t, 0.03);
      boxCut.gain.setTargetAtTime(boxDb, t, 0.03);
      gainLow.gain.setTargetAtTime(lowG, t, 0.03);
      gainMid.gain.setTargetAtTime(midG, t, 0.03);
      gainHigh.gain.setTargetAtTime(highG, t, 0.03);

      [compLow, compMid, compHigh].forEach((c, idx) => {
        c.threshold.setTargetAtTime(compThresh - (idx === 2 ? 2 : 0), t, 0.025);
        c.ratio.setTargetAtTime(compRatio, t, 0.025);
        c.release.setTargetAtTime(compRelease * (idx === 0 ? 1.3 : idx === 2 ? 0.85 : 1.0), t, 0.025);
      });
      preEmph.gain.setTargetAtTime(emphDb, t, 0.025);
      consonant.gain.setTargetAtTime(consDb, t, 0.025);
      postDeMud.gain.setTargetAtTime(postMudDb, t, 0.03);
      postClarity.gain.setTargetAtTime(postClarDb, t, 0.03);
    }

    update(STATE.pcBoost.enabled, STATE.pcBoost.db);
    return {
      input,
      output,
      update,
      dispose() {
        try { input.disconnect(); } catch (e) {}
        try { output.disconnect(); } catch (e) {}
      }
    };
  }

  function buildEffectNode(ctx, effect) {
    const input = ctx.createGain();
    const output = ctx.createGain();
    if (!effect) { input.connect(output); return { input, output, dispose: () => {} }; }

    const disposers = [];

    switch (effect) {
      case "robot": {
        const osc = ctx.createOscillator(); osc.frequency.value = 50;
        const oscGain = ctx.createGain(); oscGain.gain.value = 0.5;
        const carrier = ctx.createGain(); carrier.gain.value = 0;
        osc.connect(oscGain); oscGain.connect(carrier.gain);
        input.connect(carrier); carrier.connect(output);
        const dry = ctx.createGain(); dry.gain.value = 0.3;
        input.connect(dry); dry.connect(output);
        osc.start();
        disposers.push(() => { try { osc.stop(); } catch(e){} });
        break;
      }
      case "megaphone": {
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 1.5;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(40); ws.oversample = "2x";
        const g = ctx.createGain(); g.gain.value = 0.6;
        input.connect(bp); bp.connect(ws); ws.connect(g); g.connect(output);
        break;
      }
      case "telephone": {
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 500;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 3400;
        input.connect(hp); hp.connect(lp); lp.connect(output);
        break;
      }
      case "deep": {
        const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.6);
        input.connect(ps.input); ps.output.connect(output);
        break;
      }
      case "chipmunk": {
        const ps = createPitchShifter(ctx); ps.setPitchOffset(0.7);
        input.connect(ps.input); ps.output.connect(output);
        break;
      }
      case "echo": {
        const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.25;
        const fb = ctx.createGain(); fb.gain.value = 0.4;
        input.connect(output);
        input.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(output);
        break;
      }
      case "distort": {
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(80); ws.oversample = "2x";
        const g = ctx.createGain(); g.gain.value = 0.45;
        input.connect(ws); ws.connect(g); g.connect(output);
        break;
      }
      case "distort 2.0": {
        const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.20);
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 130;
        const peak = ctx.createBiquadFilter(); peak.type = "peaking"; peak.frequency.value = 3800; peak.Q.value = 0.5; peak.gain.value = 40;
        const preGain = ctx.createGain(); preGain.gain.value = 500.0;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(2000); ws.oversample = "4x";
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -100; comp.knee.value = 0; comp.ratio.value = 50; comp.attack.value = 0.001; comp.release.value = 0.02;
        const postGain = ctx.createGain(); postGain.gain.value = 150.0;
        input.connect(ps.input); ps.output.connect(hp); hp.connect(peak); peak.connect(preGain);
        preGain.connect(ws); ws.connect(comp); comp.connect(postGain); postGain.connect(output);
        break;
      }
      case "distort 3.0": {
        const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const nd = noiseBuf.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1);
        const noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = noiseBuf; noiseSrc.loop = true;
        const noiseFilter = ctx.createBiquadFilter();
        noiseFilter.type = "bandpass"; noiseFilter.frequency.value = 1500; noiseFilter.Q.value = 0.8;
        const noiseGain = ctx.createGain(); noiseGain.gain.value = 25.0;
        noiseSrc.connect(noiseFilter); noiseFilter.connect(noiseGain); noiseSrc.start();
        disposers.push(() => { try { noiseSrc.stop(); } catch(e){} });
        const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.25);
        const eqBass = ctx.createBiquadFilter(); eqBass.type = "lowshelf"; eqBass.frequency.value = 150; eqBass.gain.value = 20;
        const eqHigh = ctx.createBiquadFilter(); eqHigh.type = "peaking"; eqHigh.frequency.value = 3000; eqHigh.Q.value = 0.5; eqHigh.gain.value = 35;
        input.connect(ps.input); ps.output.connect(eqBass); eqBass.connect(eqHigh);
        const massiveVoiceGain = ctx.createGain(); massiveVoiceGain.gain.value = 10000000.0;
        eqHigh.connect(massiveVoiceGain); massiveVoiceGain.connect(output); noiseGain.connect(output);
        break;
      }
      case "distort 4.0": {
        const bloodyGain = ctx.createGain(); bloodyGain.gain.value = 30000000.0;
        input.connect(bloodyGain); bloodyGain.connect(output);
        break;
      }
      case "alien": {
        const lfo = ctx.createOscillator(); lfo.type = "sine"; lfo.frequency.value = 7;
        const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.6;
        const ampMod = ctx.createGain(); ampMod.gain.value = 0.4;
        lfo.connect(lfoDepth); lfoDepth.connect(ampMod.gain);
        input.connect(ampMod); ampMod.connect(output);
        const ps = createPitchShifter(ctx); ps.setPitchOffset(0.3);
        const psGain = ctx.createGain(); psGain.gain.value = 0.5;
        input.connect(ps.input); ps.output.connect(psGain); psGain.connect(output);
        lfo.start();
        disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "chorus": {
        const delay = ctx.createDelay(0.1); delay.delayTime.value = 0.025;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 1.5;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.008;
        lfo.connect(lfoGain); lfoGain.connect(delay.delayTime);
        const wet = ctx.createGain(); wet.gain.value = 0.5;
        input.connect(output); input.connect(delay); delay.connect(wet); wet.connect(output);
        lfo.start();
        disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "flanger": {
        const delay = ctx.createDelay(0.05); delay.delayTime.value = 0.005;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.5;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.003;
        lfo.connect(lfoGain); lfoGain.connect(delay.delayTime);
        const fb = ctx.createGain(); fb.gain.value = 0.5;
        const wet = ctx.createGain(); wet.gain.value = 0.6;
        input.connect(output); input.connect(delay);
        delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(output);
        lfo.start();
        disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "bitcrush": {
        const ws = ctx.createWaveShaper(); ws.curve = makeBitcrushCurve(4);
        input.connect(ws); ws.connect(output);
        break;
      }
      case "tremolo": {
        const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.4;
        const tremGain = ctx.createGain(); tremGain.gain.value = 0.6;
        lfo.connect(lfoGain); lfoGain.connect(tremGain.gain);
        input.connect(tremGain); tremGain.connect(output);
        lfo.start();
        disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "cave": {
        const conv = ctx.createConvolver(); conv.buffer = buildImpulse(ctx, 2.0, 3.0);
        const wet = ctx.createGain(); wet.gain.value = 0.6;
        const dry = ctx.createGain(); dry.gain.value = 0.6;
        input.connect(dry); dry.connect(output);
        input.connect(conv); conv.connect(wet); wet.connect(output);
        break;
      }
      case "radio": {
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 800;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2800;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(20);
        input.connect(hp); hp.connect(lp); lp.connect(ws); ws.connect(output);
        const nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const nd = nbuf.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * 0.03;
        const noise = ctx.createBufferSource(); noise.buffer = nbuf; noise.loop = true;
        noise.connect(output); noise.start();
        disposers.push(() => { try { noise.stop(); } catch(e){} });
        break;
      }
      case "vocalizer": {
        const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 700; f1.Q.value = 6;
        const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1220; f2.Q.value = 6;
        const f3 = ctx.createBiquadFilter(); f3.type = "bandpass"; f3.frequency.value = 2600; f3.Q.value = 6;
        const sum = ctx.createGain(); sum.gain.value = 1.2;
        input.connect(f1); f1.connect(sum); input.connect(f2); f2.connect(sum); input.connect(f3); f3.connect(sum);
        sum.connect(output);
        break;
      }
      default:
        input.connect(output);
    }

    return { input, output, dispose: () => disposers.forEach(d => d()) };
  }

  function createCrystalVoice(ctx, input, master) {
    function filter(type, hz, db, q) {
      const node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = Math.min(hz, ctx.sampleRate * 0.45);
      node.gain.value = db;
      node.Q.value = q;
      return node;
    }
    const lowCut = filter("highpass", 76, 0, 0);
    const box = filter("peaking", 315, -2.3, 0.95);
    const presence = filter("peaking", 3150, 2.6, 0.85);
    const sibilance = filter("peaking", 6900, -1.5, 1.7);
    const air = filter("highshelf", 10000, 1.2, 0.7);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.145;

    const guard = ctx.createWaveShaper();
    const curve = new Float32Array(8193);
    for (let i = 0; i < curve.length; i++) {
      const x = i / 4096 - 1;
      const a = Math.abs(x);
      curve[i] = a <= 0.68 ? x : Math.sign(x) * (0.68 + 0.2 * Math.tanh((a - 0.68) / 0.2));
    }
    guard.curve = curve;

    const dry = ctx.createGain(), wet = ctx.createGain();
    const lift = Math.pow(10, 2.5 / 20);

    input.connect(dry).connect(master);
    input.connect(lowCut).connect(box).connect(presence).connect(sibilance)
      .connect(air).connect(comp).connect(guard).connect(wet).connect(master);

    function sync() {
      const isLoudDominance =
        (STATE.pcBoost.enabled && STATE.pcBoost.db > 50) ||
        STATE.effect === "distort 3.0" || STATE.effect === "distort 4.0";
      const on = STATE.crystalVoice && !isLoudDominance;
      dry.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.02);
      wet.gain.setTargetAtTime(on ? lift : 0, ctx.currentTime, 0.02);
    }

    sync();
    return { sync, setEnabled() { sync(); } };
  }

  function buildChain(ctx, sourceStream) {
    const src = ctx.createMediaStreamSource(sourceStream);
    const dest = ctx.createMediaStreamDestination();

    const keepAliveOsc = ctx.createOscillator();
    keepAliveOsc.frequency.value = 22;
    const keepAliveGain = ctx.createGain();
    keepAliveGain.gain.value = 0.00002;
    keepAliveOsc.connect(keepAliveGain);
    keepAliveGain.connect(dest);
    try { keepAliveOsc.start(); } catch (e) {}

    const bgRemover = createSmartBgVoiceRemover(ctx);
    const liveMicGate = ctx.createGain();
    liveMicGate.gain.value = (STATE.player.playing && STATE.player.soloMode) ? 0.0 : 1.0;

    const preAmp = ctx.createGain(); preAmp.gain.value = STATE.preAmp;
    const antiEcho = createAntiEchoEngine(ctx);
    const pitchBypass = ctx.createGain();
    let pitchShifter = null;

    const eqNodes = EQ_FREQS.map((freq, i) => {
      const f = ctx.createBiquadFilter();
      if (i === 0)                        { f.type = "lowshelf";  f.frequency.value = 80; }
      else if (i === EQ_FREQS.length - 1) { f.type = "highshelf"; f.frequency.value = 12000; }
      else                                { f.type = "peaking";   f.frequency.value = freq; f.Q.value = 1.2; }
      f.gain.value = STATE.eqBands[i] || 0;
      return f;
    });

    const fxIn  = ctx.createGain();
    const fxOut = ctx.createGain();

    const reverbPreDelay = ctx.createDelay(0.15); reverbPreDelay.delayTime.value = 0.055;
    const reverbHP = ctx.createBiquadFilter(); reverbHP.type = "highpass"; reverbHP.frequency.value = 200;
    const reverbCarve = ctx.createBiquadFilter(); reverbCarve.type = "peaking"; reverbCarve.frequency.value = 2800; reverbCarve.Q.value = 0.85; reverbCarve.gain.value = -13.0;
    const reverbLP = ctx.createBiquadFilter(); reverbLP.type = "lowpass"; reverbLP.frequency.value = 4200;

    let reverbConv = ctx.createConvolver();
    reverbConv.buffer = buildImpulse(ctx, STATE.reverb.decay, STATE.reverb.roomSize);

    const reverbDrive = ctx.createGain(); reverbDrive.gain.value = 1.0;
    const reverbComp = ctx.createDynamicsCompressor();
    reverbComp.threshold.value = -12; reverbComp.knee.value = 6; reverbComp.ratio.value = 4; reverbComp.attack.value = 0.002; reverbComp.release.value = 0.065;
    const reverbShaper = ctx.createWaveShaper(); reverbShaper.curve = makeVocalSoftClipCurve(1.0); reverbShaper.oversample = "2x";
    const reverbDuck = ctx.createGain(); reverbDuck.gain.value = 1.0;
    const reverbWet = ctx.createGain(); reverbWet.gain.value = 0;
    const reverbDry = ctx.createGain(); reverbDry.gain.value = 1;

    const vocalAnchorBP = ctx.createBiquadFilter(); vocalAnchorBP.type = "bandpass"; vocalAnchorBP.frequency.value = 3000; vocalAnchorBP.Q.value = 0.6;
    const vocalAnchorGain = ctx.createGain(); vocalAnchorGain.gain.value = 0;

    let reverbConnected = false;

    const preWidth   = ctx.createGain();
    let proMicBoost  = createProStudioMicBoost(ctx);
    let pcCrystal    = createPCCrystalBoost(ctx);
    const masterGain = ctx.createGain(); masterGain.gain.value = STATE.masterGain;
    const stereoHaas = createStereoHaasWidener(ctx);

    const dcBlocker = ctx.createBiquadFilter();
    dcBlocker.type = "highpass";
    dcBlocker.frequency.value = 25;
    dcBlocker.Q.value = 0.707;

    const inAnalyser  = ctx.createAnalyser(); inAnalyser.fftSize  = 256;
    const outAnalyser = ctx.createAnalyser(); outAnalyser.fftSize = 256;

    src.connect(bgRemover.input);
    bgRemover.output.connect(liveMicGate);
    liveMicGate.connect(preAmp);

    preAmp.connect(inAnalyser);
    preAmp.connect(antiEcho.input);
    antiEcho.output.connect(pitchBypass);

    let cursor = pitchBypass;
    eqNodes.forEach(f => { cursor.connect(f); cursor = f; });

    cursor.connect(fxIn);
    fxOut.connect(reverbDry);
    reverbDry.connect(preWidth);

    fxOut.connect(vocalAnchorBP);
    vocalAnchorBP.connect(vocalAnchorGain);
    vocalAnchorGain.connect(preWidth);

    reverbPreDelay.connect(reverbHP);
    reverbHP.connect(reverbCarve);
    reverbCarve.connect(reverbLP);
    reverbLP.connect(reverbConv);
    reverbConv.connect(reverbDrive);
    reverbDrive.connect(reverbComp);
    reverbComp.connect(reverbShaper);
    reverbShaper.connect(reverbDuck);
    reverbDuck.connect(reverbWet);
    reverbWet.connect(preWidth);

    function syncReverbRouting() {
      const wet = Math.max(0, Math.min(2.0, Number(STATE.reverb.wetMix) || 0));
      const isDry = STATE.reverb.dry || wet <= 0;
      const t = ctx.currentTime;
      reverbWet.gain.cancelScheduledValues(t);
      reverbDry.gain.cancelScheduledValues(t);
      vocalAnchorGain.gain.cancelScheduledValues(t);
      reverbDrive.gain.cancelScheduledValues(t);

      if (isDry) {
        if (reverbConnected) {
          try { fxOut.disconnect(reverbPreDelay); } catch (e) {}
          reverbConnected = false;
        }
        reverbWet.gain.setValueAtTime(0, t);
        reverbDry.gain.setValueAtTime(1.0, t);
        vocalAnchorGain.gain.setValueAtTime(0, t);
        reverbDrive.gain.setValueAtTime(1.0, t);
      } else {
        if (!reverbConnected) {
          try { fxOut.connect(reverbPreDelay); } catch (e) {}
          reverbConnected = true;
        }
        if (wet <= 1.0) {
          reverbDrive.gain.setTargetAtTime(1.0 + wet * 0.8, t, 0.02);
          reverbComp.threshold.setTargetAtTime(-14, t, 0.02);
          reverbComp.ratio.setTargetAtTime(6, t, 0.02);
          reverbShaper.curve = makeVocalSoftClipCurve(1.0 + wet * 0.6);
          reverbDry.gain.setTargetAtTime(1.0 + wet * 2.0, t, 0.03);
          reverbWet.gain.setTargetAtTime(wet * 3.4, t, 0.03);
          vocalAnchorGain.gain.setTargetAtTime(wet * 3.2, t, 0.03);
        } else {
          const over = wet - 1.0;
          reverbDrive.gain.setTargetAtTime(1.8 + over * 3.7, t, 0.02);
          reverbComp.threshold.setTargetAtTime(-14 - over * 18, t, 0.02);
          reverbComp.ratio.setTargetAtTime(6 + over * 12, t, 0.02);
          reverbShaper.curve = makeVocalSoftClipCurve(1.6 + over * 3.4);
          reverbDry.gain.setTargetAtTime(3.0 + over * 3.5, t, 0.03);
          reverbWet.gain.setTargetAtTime(3.4 + over * 10.6, t, 0.03);
          vocalAnchorGain.gain.setTargetAtTime(3.2 + over * 4.3, t, 0.03);
        }
      }
    }
    syncReverbRouting();

    preWidth.connect(proMicBoost.input);
    proMicBoost.output.connect(pcCrystal.input);
    const voiceBus = ctx.createGain();
    pcCrystal.output.connect(voiceBus);
    const crystal = createCrystalVoice(ctx, voiceBus, masterGain);
    masterGain.connect(stereoHaas.input);
    stereoHaas.output.connect(dcBlocker);
    dcBlocker.connect(outAnalyser);
    dcBlocker.connect(dest);

    let currentFx = null;
    function connectEffect(fx) {
      fxIn.connect(fx.input);
      fx.output.connect(fxOut);
      currentFx = fx;
    }
    connectEffect(buildEffectNode(ctx, STATE.effect));

    function applyPitch(semitones) {
      if (semitones === 0) {
        if (pitchShifter) {
          try { antiEcho.output.disconnect(pitchShifter.input); } catch(e){}
          pitchShifter = null;
        }
        try { antiEcho.output.connect(pitchBypass); } catch(e){}
      } else {
        if (!pitchShifter) {
          try { antiEcho.output.disconnect(pitchBypass); } catch(e){}
          pitchShifter = createPitchShifter(ctx);
          antiEcho.output.connect(pitchShifter.input);
          pitchShifter.output.connect(pitchBypass);
        }
        pitchShifter.setPitchOffset(semitones / 12);
      }
    }
    applyPitch(STATE.pitch);

    const inData  = new Uint8Array(inAnalyser.fftSize);
    const outData = new Uint8Array(outAnalyser.fftSize);
    let lastLevel = 0;
    function levelLoop(ts) {
      if (!chain.alive) return;

      if (reverbConnected) {
        inAnalyser.getByteTimeDomainData(inData);
        let peak = 0;
        for (let i = 0; i < inData.length; i++) {
          const a = Math.abs(inData[i] - 128) / 128;
          if (a > peak) peak = a;
        }
        const t = ctx.currentTime;
        if (peak > 0.035) {
          reverbDuck.gain.setTargetAtTime(0.035, t, 0.003);
        } else {
          reverbDuck.gain.setTargetAtTime(1.0, t, 0.055);
        }
      }

      if (activeChain === chain && ts - lastLevel >= 66) {
        lastLevel = ts;
        if (!reverbConnected) inAnalyser.getByteTimeDomainData(inData);
        outAnalyser.getByteTimeDomainData(outData);
        let inPeak = 0, outPeak = 0;
        for (let i = 0; i < inData.length; i++) {
          const a = Math.abs(inData[i] - 128) / 128;
          if (a > inPeak) inPeak = a;
        }
        for (let i = 0; i < outData.length; i++) {
          const a = Math.abs(outData[i] - 128) / 128;
          if (a > outPeak) outPeak = a;
        }
        STATE.inputLevel = inPeak > 0 ? 20 * Math.log10(inPeak) : -Infinity;
        STATE.outputLevel = outPeak > 0 ? 20 * Math.log10(outPeak) : -Infinity;
        window.dispatchEvent(new CustomEvent("txrcore:levels", {
          detail: { in: STATE.inputLevel, out: STATE.outputLevel }
        }));
      }
      requestAnimationFrame(levelLoop);
    }
    requestAnimationFrame(levelLoop);

    const chain = {
      alive: true, _playerWired: false, crystal, stereoHaas, liveMicGate,
      src, dest, bgRemover, preAmp, antiEcho, eqNodes, reverbConv, reverbWet, reverbDry, proMicBoost, pcCrystal, masterGain, dcBlocker,

      updateLiveMicGate() {
        const t = ctx.currentTime;
        const muteMic = STATE.player.playing && STATE.player.soloMode;
        liveMicGate.gain.cancelScheduledValues(t);
        liveMicGate.gain.setValueAtTime(muteMic ? 0.0 : 1.0, t);
      },

      rebuildEffect() {
        if (currentFx) {
          try { fxIn.disconnect(currentFx.input); } catch(e){}
          try { currentFx.output.disconnect(fxOut); } catch(e){}
          try { currentFx.dispose(); } catch(e){}
        }
        const newFx = buildEffectNode(ctx, STATE.effect);
        fxIn.connect(newFx.input);
        newFx.output.connect(fxOut);
        currentFx = newFx;
        crystal.sync();
      },

      rebuildReverb() { syncReverbRouting(); },

      rebuildReverbImpulse() {
        try { reverbLP.disconnect(reverbConv); } catch (e) {}
        try { reverbConv.disconnect(reverbDrive); } catch (e) {}
        reverbConv = ctx.createConvolver();
        reverbConv.buffer = buildImpulse(ctx, Math.max(0.1, STATE.reverb.decay), Math.max(0.1, STATE.reverb.roomSize));
        reverbLP.connect(reverbConv);
        reverbConv.connect(reverbDrive);
        chain.reverbConv = reverbConv;
        syncReverbRouting();
      },

      rebuildProMic() {
        try { preWidth.disconnect(proMicBoost.input); } catch (e) {}
        try { proMicBoost.output.disconnect(pcCrystal.input); } catch (e) {}
        try { proMicBoost.dispose(); } catch (e) {}
        proMicBoost = createProStudioMicBoost(ctx);
        preWidth.connect(proMicBoost.input);
        proMicBoost.output.connect(pcCrystal.input);
        chain.proMicBoost = proMicBoost;
        crystal.sync();
      },

      rebuildPCBoost() {
        try { proMicBoost.output.disconnect(pcCrystal.input); } catch (e) {}
        try { pcCrystal.output.disconnect(voiceBus); } catch (e) {}
        try { pcCrystal.dispose(); } catch (e) {}
        pcCrystal = createPCCrystalBoost(ctx);
        proMicBoost.output.connect(pcCrystal.input);
        pcCrystal.output.connect(voiceBus);
        chain.pcCrystal = pcCrystal;
        crystal.sync();
        stereoHaas.update();
      },

      updateProMic() {
        proMicBoost.setEnabled(STATE.proMic);
        crystal.sync();
      },

      updatePCBoost() {
        pcCrystal.update(STATE.pcBoost.enabled, STATE.pcBoost.db);
        crystal.sync();
        stereoHaas.update();
      },

      updateStereoWidth() { stereoHaas.update(); },

      updateEchoKill() {
        antiEcho.applyMode(STATE.echoKill);
        try {
          const track = sourceStream && sourceStream.getAudioTracks && sourceStream.getAudioTracks()[0];
          if (track && track.applyConstraints) {
            track.applyConstraints({
              echoCancellation: STATE.echoKill,
              noiseSuppression: false,
              autoGainControl: false
            }).catch(() => {});
          }
        } catch (e) {}
      },

      updateBgClean() { bgRemover.setEnabled(STATE.bgClean); },

      applyPitch,

      hardRestart() {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const t = ctx.currentTime;
        preAmp.gain.cancelScheduledValues(t);
        masterGain.gain.cancelScheduledValues(t);
        preAmp.gain.setValueAtTime(STATE.preAmp, t);
        masterGain.gain.setValueAtTime(STATE.masterGain, t);
        eqNodes.forEach((f, i) => {
          f.gain.cancelScheduledValues(t);
          f.gain.setValueAtTime(STATE.eqBands[i] || 0, t);
        });
        applyPitch(STATE.pitch);
        chain.rebuildEffect();
        chain.rebuildReverbImpulse();
        chain.rebuildProMic();
        chain.rebuildPCBoost();
        chain.updateEchoKill();
        chain.updateBgClean();
        chain.updateLiveMicGate();
        crystal.sync();
        stereoHaas.update();
      },

      stop() {
        chain.alive = false;
        try { keepAliveOsc.stop(); } catch(e){}
        if (playerFxBus) { try { playerFxBus.disconnect(preAmp); } catch(e){} }
        if (playerDirectBus) { try { playerDirectBus.disconnect(dcBlocker); } catch(e){} }
        if (currentFx) { try { currentFx.dispose(); } catch(e){} }
        if (proMicBoost) { try { proMicBoost.dispose(); } catch(e){} }
        if (pcCrystal) { try { pcCrystal.dispose(); } catch(e){} }
        if (stereoHaas) { try { stereoHaas.dispose(); } catch(e){} }
        if (bgRemover) { try { bgRemover.dispose(); } catch(e){} }
      }
    };

    ensurePlayerBuses(ctx);
    connectPlayerToChain(chain);

    const srcTrack = sourceStream.getAudioTracks()[0];
    if (srcTrack) {
      srcTrack.addEventListener("ended", () => {
        chain.stop();
        const idx = activeChains.indexOf(chain);
        if (idx > -1) activeChains.splice(idx, 1);
      });
    }

    return chain;
  }

  const origGetUserMedia = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    : null;

  if (origGetUserMedia) {
    navigator.mediaDevices.getUserMedia = async function (constraints) {
      let patchedConstraints = constraints;
      if (constraints && constraints.audio) {
        try {
          const baseAudio = typeof constraints.audio === "object" ? Object.assign({}, constraints.audio) : {};
          if (baseAudio.sampleRate == null) baseAudio.sampleRate = { ideal: 48000 };
          Object.assign(baseAudio, {
            echoCancellation: STATE.echoKill,
            noiseSuppression: false,
            autoGainControl: false,
            googEchoCancellation: STATE.echoKill,
            googAutoGainControl: false,
            googNoiseSuppression: false,
            googHighpassFilter: false
          });
          patchedConstraints = Object.assign({}, constraints, { audio: baseAudio });
        } catch (e) {}
      }

      let stream;
      try {
        stream = await origGetUserMedia(patchedConstraints);
      } catch (e) {
        stream = await origGetUserMedia(constraints);
      }
      if (!constraints || !constraints.audio) return stream;

      try {
        lastRawStream = stream;
        const track = stream.getAudioTracks()[0];
        if (track && track.label) scanAudioDevices(track.label);
        else scanAudioDevices();

        const ctx = getCtx();
        if (!ctx) return stream;
        if (ctx.state === "suspended") { try { await ctx.resume(); } catch(e){} }

        const chain = buildChain(ctx, stream);
        activeChains.push(chain);
        activeChain = chain;
        window.__TXR_CORE_CHAIN__ = activeChain;
        window.__TXR_CORE_CHAINS__ = activeChains;
        window.dispatchEvent(new CustomEvent("txrcore:ready"));

        const processed = chain.dest.stream;
        const newStream = new MediaStream();
        processed.getAudioTracks().forEach(t => newStream.addTrack(t));
        stream.getVideoTracks().forEach(t => newStream.addTrack(t));
        return newStream;
      } catch (e) {
        console.warn("[TXR Core] failed to wrap stream", e);
        return stream;
      }
    };
  }
})();
