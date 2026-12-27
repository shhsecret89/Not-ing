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

  // --- 1. STORAGE VAD & ADVANCED VOICE ACTIVITY BYPASSER ---
  function bypassDiscordVADStorage() {
    try {
      const key = "MediaEngineStore";
      const raw = localStorage.getItem(key);
      if (raw) {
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
          def.noiseSuppression = false;
          def.noiseCancellation = false;
          def.automaticGainControl = false;
          localStorage.setItem(key, JSON.stringify(data));
        }
      }
    } catch (e) {}
  }
  bypassDiscordVADStorage();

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
        bypassed = true;
        const forceOff = () => {
          bypassDiscordVADStorage();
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

  // --- 3. OPUS 510KBPS CBR BYPASSER ---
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

  // --- 4. TRUE EQUALIZER APO + 3MS LOOKAHEAD LIMITER AUDIOWORKLET ---
  const APO_WORKLET_CODE = `
    class TXRApoLookaheadProcessor extends AudioWorkletProcessor {
      static get parameterDescriptors() {
        return [
          { name: 'enabled', defaultValue: 0, minValue: 0, maxValue: 1 },
          { name: 'preGain', defaultValue: 1, minValue: 1, maxValue: 140 },
          { name: 'density', defaultValue: 0, minValue: 0, maxValue: 1 },
          { name: 'ceiling', defaultValue: 0.985, minValue: 0.75, maxValue: 0.996 }
        ];
      }
      constructor() {
        super();
        // 3ms Lookahead Ring Buffer at 48kHz (~144 samples)
        this.laLen = Math.max(64, Math.floor(sampleRate * 0.003));
        this.bufL = new Float32Array(this.laLen);
        this.bufR = new Float32Array(this.laLen);
        this.writeIdx = 0;
        this.rmsEnv = 0.001;
        this.limGain = 1.0;
      }
      process(inputs, outputs, parameters) {
        const input = inputs[0];
        const output = outputs[0];
        if (!input || !input.length || !output || !output.length) return true;

        const on = parameters.enabled[0] > 0.5;
        const preGain = parameters.preGain[0];
        const density = parameters.density[0];
        const ceil = parameters.ceiling[0];

        const chCount = Math.min(input.length, output.length);
        const len = input[0].length;

        if (!on) {
          for (let c = 0; c < chCount; c++) output[c].set(input[c]);
          return true;
        }

        const inL = input[0];
        const inR = chCount > 1 ? input[1] : input[0];
        const outL = output[0];
        const outR = chCount > 1 ? output[1] : null;

        const rmsAtk = 0.004;
        const rmsRel = 0.0007;
        const limAtk = 0.32;    // Fast transparent peak catch during 3ms lookahead
        const limRel = 0.0022;  // Smooth Pro-L2 style release (~10ms)

        for (let i = 0; i < len; i++) {
          const sL = inL[i];
          const sR = inR[i];
          const absIn = Math.max(Math.abs(sL), Math.abs(sR));

          // 1. Transparent Upward Leveller (Clean APO Density without noise floor boom)
          if (absIn > this.rmsEnv) this.rmsEnv += (absIn - this.rmsEnv) * rmsAtk;
          else this.rmsEnv += (absIn - this.rmsEnv) * rmsRel;

          let upGain = 1.0;
          if (density > 0.01 && this.rmsEnv > 0.003 && this.rmsEnv < 0.30) {
            upGain = Math.min(6.5, Math.pow(0.30 / this.rmsEnv, 0.48 * density));
          }

          const gL = sL * preGain * upGain;
          const gR = sR * preGain * upGain;

          // 2. Write to 3ms Lookahead Buffer & Read Delayed Sample
          const dL = this.bufL[this.writeIdx];
          const dR = this.bufR[this.writeIdx];
          this.bufL[this.writeIdx] = gL;
          this.bufR[this.writeIdx] = gR;
          this.writeIdx = (this.writeIdx + 1) % this.laLen;

          // 3. Lookahead Peak Detector (sees future peak 3ms early!)
          const futurePeak = Math.max(Math.abs(gL), Math.abs(gR));
          const neededGain = futurePeak > ceil ? (ceil / futurePeak) : 1.0;

          if (neededGain < this.limGain) {
            this.limGain += (neededGain - this.limGain) * limAtk;
          } else {
            this.limGain += (neededGain - this.limGain) * limRel;
          }

          // 4. Apply Smooth Gain + Ultra-Clean Safety Ceiling
          let yL = dL * this.limGain;
          let yR = dR * this.limGain;

          if (Math.abs(yL) > ceil) yL = Math.sign(yL) * ceil;
          if (Math.abs(yR) > ceil) yR = Math.sign(yR) * ceil;

          outL[i] = yL;
          if (outR) outR[i] = yR;
        }
        return true;
      }
    }
    registerProcessor('txr-apo-lookahead', TXRApoLookaheadProcessor);
  `;

  let audioCtx = null;
  let workletReady = false;
  let activeChain = null;
  const activeChains = [];
  let lastMicLabel = "";
  let lastRawStream = null;

  async function ensureWorklet(ctx) {
    if (workletReady || !ctx || !ctx.audioWorklet) return workletReady;
    try {
      const blob = new Blob([APO_WORKLET_CODE], { type: "application/javascript" });
      const url = URL.createObjectURL(blob);
      await ctx.audioWorklet.addModule(url);
      URL.revokeObjectURL(url);
      workletReady = true;
    } catch (e) {
      workletReady = false;
    }
    return workletReady;
  }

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
      loaded: false, loading: false, activeId: null, name: "",
      isProcessedRec: false, playing: false, loop: true, soloMode: true,
      monitor: true, volume: 1.2, currentTime: 0, duration: 0,
      recording: false, recTime: 0, clips: []
    },
    device: { name: "Phone Mic", isHeadphone: false, mode: "Speaker Safe" },
    inputLevel: -Infinity,
    outputLevel: -Infinity,
  };

  const EQ_FREQS = [60, 150, 400, 1000, 2400, 6000, 12000, 16000, 32, 80];

  function forEachChain(fn) {
    for (let i = activeChains.length - 1; i >= 0; i--) {
      const ch = activeChains[i];
      if (!ch || !ch.alive) { activeChains.splice(i, 1); continue; }
      try { fn(ch); } catch (e) {}
    }
  }

  function getCtx() {
    if (!audioCtx || audioCtx.state === "closed") {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      } catch (e) { return null; }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  ["pointerdown", "touchstart", "click"].forEach((ev) => {
    window.addEventListener(ev, () => {
      if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    }, { passive: true });
  });

  // --- 5. RECORDING & PLAYBACK ENGINE ---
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
        if (Number.isFinite(playerAudioEl.duration) && playerAudioEl.duration > 0) STATE.player.duration = playerAudioEl.duration;
        emitPlayerState();
      });
      playerAudioEl.addEventListener("play", () => { STATE.player.playing = true; syncAllMicGates(); emitPlayerState(); });
      playerAudioEl.addEventListener("pause", () => { STATE.player.playing = false; syncAllMicGates(); emitPlayerState(); });
      playerAudioEl.addEventListener("ended", () => {
        if (!playerAudioEl.loop) { STATE.player.playing = false; STATE.player.currentTime = 0; syncAllMicGates(); emitPlayerState(); }
      });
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
    const ctx = getCtx(); if (ctx) ensurePlayerBuses(ctx);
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

  // --- 6. DSP HELPERS ---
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
        if (hpDev) { hp = true; detectedName = hpDev.label; }
        else if (lastMicLabel) detectedName = lastMicLabel;
        else if (ins.length > 0) detectedName = ins[0].label;
      }
    } catch (e) {}
    const clean = detectedName.replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*/gi, "").replace(/^Default\s*-\s*/i, "").trim() || (hp ? "Headphones" : "Phone Mic");
    STATE.device = { name: clean.length > 24 ? clean.slice(0, 23) + "…" : clean, isHeadphone: hp, mode: hp ? "Headphone Raw" : "Speaker Safe" };
    window.dispatchEvent(new CustomEvent("txrcore:device", { detail: STATE.device }));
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
    const node = { input: ctx.createGain(), output: ctx.createGain() };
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
    const mod3Gain = ctx.createGain(), mod4Gain = ctx.createGain();
    mod1.connect(mod1Gain); mod2.connect(mod2Gain); mod3.connect(mod3Gain); mod4.connect(mod4Gain);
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
    mod1.start(t); mod2.start(t + delayTime); mod3.start(t); mod4.start(t + delayTime);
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
    const n = 256, curve = new Float32Array(n), step = Math.pow(0.5, bits);
    for (let i = 0; i < n; i++) { const x = (i * 2) / n - 1; curve[i] = step * Math.floor(x / step + 0.5); }
    return curve;
  }

  function makeVocalSoftClipCurve(drive) {
    const n = 1024, curve = new Float32Array(n), k = Math.max(1.0, drive), norm = Math.tanh(k);
    for (let i = 0; i < n; i++) { const x = (i * 2) / (n - 1) - 1; curve[i] = Math.tanh(x * k) / norm; }
    return curve;
  }

  function buildImpulse(ctx, durationSec, roomSize) {
    const rate = ctx.sampleRate;
    const safeDecay = Math.max(0.15, Math.min(6.0, Number(durationSec) || 2.5));
    const safeRoom  = Math.max(0.15, Math.min(4.0, Number(roomSize) || 2.0));
    const length = Math.floor(rate * Math.min(4.2, Math.max(0.25, safeDecay * 0.45 + safeRoom * 0.35)));
    const impulse = ctx.createBuffer(2, length, rate);
    const decayPower = Math.max(1.2, 4.0 - safeDecay * 0.35);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      let lpState = 0;
      const damp = Math.max(0.15, Math.min(0.65, 0.50 - safeRoom * 0.05));
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decayPower);
        lpState = lpState + damp * ((Math.random() * 2 - 1) - lpState);
        data[i] = lpState * env * 0.95;
      }
    }
    return impulse;
  }

  // --- 7. SMOOTH BG KILLER ---
  function createSmartBgVoiceRemover(ctx) {
    const input = ctx.createGain(), output = ctx.createGain(), gateGain = ctx.createGain();
    gateGain.gain.value = 1.0;
    const roomHP = ctx.createBiquadFilter(); roomHP.type = "highpass"; roomHP.frequency.value = 95;
    const scHP = ctx.createBiquadFilter(); scHP.type = "highpass"; scHP.frequency.value = 250;
    const scLP = ctx.createBiquadFilter(); scLP.type = "lowpass"; scLP.frequency.value = 2600;
    const scAnalyser = ctx.createAnalyser(); scAnalyser.fftSize = 256; scAnalyser.smoothingTimeConstant = 0.2;
    const dryBypass = ctx.createGain(), wetEnable = ctx.createGain();

    input.connect(dryBypass); dryBypass.connect(output);
    input.connect(roomHP); roomHP.connect(gateGain); gateGain.connect(wetEnable); wetEnable.connect(output);
    input.connect(scHP); scHP.connect(scLP); scLP.connect(scAnalyser);

    const scData = new Uint8Array(scAnalyser.fftSize);
    let active = !!STATE.bgClean, alive = true, gateOpen = false, lastVoiceMs = 0, noiseFloor = 0.008;

    function tick() {
      if (!alive) return;
      if (active) {
        scAnalyser.getByteTimeDomainData(scData);
        let sumSq = 0;
        for (let i = 0; i < scData.length; i++) { const v = (scData[i] - 128) / 128; sumSq += v * v; }
        const rms = Math.sqrt(sumSq / scData.length);
        const now = performance.now();
        if (!gateOpen) noiseFloor = noiseFloor * 0.96 + Math.min(rms, 0.04) * 0.04;
        const openThresh = Math.max(0.028, noiseFloor * 2.6);
        const closeThresh = Math.max(0.010, noiseFloor * 1.35);
        const t = ctx.currentTime;
        if (!gateOpen) {
          if (rms >= openThresh) { gateOpen = true; lastVoiceMs = now; gateGain.gain.setTargetAtTime(1.0, t, 0.004); }
          else gateGain.gain.setTargetAtTime(0.002, t, 0.045);
        } else {
          if (rms >= closeThresh) { lastVoiceMs = now; gateGain.gain.setTargetAtTime(1.0, t, 0.008); }
          else if (now - lastVoiceMs > 220) { gateOpen = false; gateGain.gain.setTargetAtTime(0.002, t, 0.075); }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    function setEnabled(on) {
      active = !!on;
      const t = ctx.currentTime;
      dryBypass.gain.setValueAtTime(active ? 0 : 1, t);
      wetEnable.gain.setValueAtTime(active ? 1 : 0, t);
      if (!active) { gateOpen = false; gateGain.gain.setValueAtTime(1.0, t); }
    }
    setEnabled(STATE.bgClean);
    return { input, output, setEnabled, dispose() { alive = false; } };
  }

  // --- 8. PRO 30K STUDIO MIC BOOST (CLEAN APO PRESENCE) ---
  function createProStudioMicBoost(ctx) {
    const input = ctx.createGain(), output = ctx.createGain();
    const dryBypass = ctx.createGain(), wetEnable = ctx.createGain();

    const pcPreamp = ctx.createGain(); pcPreamp.gain.value = 3.6;
    const rumbleHP = ctx.createBiquadFilter(); rumbleHP.type = "highpass"; rumbleHP.frequency.value = 85;
    const proxWarmth = ctx.createBiquadFilter(); proxWarmth.type = "lowshelf"; proxWarmth.frequency.value = 140; proxWarmth.gain.value = 3.8;
    const mudCut = ctx.createBiquadFilter(); mudCut.type = "peaking"; mudCut.frequency.value = 340; mudCut.Q.value = 1.25; mudCut.gain.value = -4.5;
    const presence = ctx.createBiquadFilter(); presence.type = "peaking"; presence.frequency.value = 3150; presence.Q.value = 0.85; presence.gain.value = 5.2;
    const crispness = ctx.createBiquadFilter(); crispness.type = "peaking"; crispness.frequency.value = 5200; crispness.Q.value = 1.15; crispness.gain.value = 3.0;
    const deEss = ctx.createBiquadFilter(); deEss.type = "peaking"; deEss.frequency.value = 7200; deEss.Q.value = 2.4; deEss.gain.value = -2.2;
    const studioAir = ctx.createBiquadFilter(); studioAir.type = "highshelf"; studioAir.frequency.value = 11000; studioAir.gain.value = 3.2;

    const optoComp = ctx.createDynamicsCompressor();
    optoComp.threshold.value = -16; optoComp.knee.value = 8; optoComp.ratio.value = 5.0; optoComp.attack.value = 0.004; optoComp.release.value = 0.085;
    const studioMakeup = ctx.createGain(); studioMakeup.gain.value = 2.6;

    input.connect(dryBypass); dryBypass.connect(output);
    input.connect(pcPreamp).connect(rumbleHP).connect(proxWarmth).connect(mudCut)
      .connect(presence).connect(crispness).connect(deEss).connect(studioAir)
      .connect(optoComp).connect(studioMakeup).connect(wetEnable).connect(output);

    function setEnabled(on) {
      const active = !!on, t = ctx.currentTime;
      dryBypass.gain.setTargetAtTime(active ? 0 : 1, t, 0.015);
      wetEnable.gain.setTargetAtTime(active ? 1 : 0, t, 0.015);
    }
    setEnabled(STATE.proMic);
    return { input, output, setEnabled, dispose() {} };
  }

  // --- 9. STEREO HAAS WIDENER ---
  function createStereoHaasWidener(ctx) {
    const input = ctx.createGain(), output = ctx.createGain();
    const dryBypass = ctx.createGain(), wetEnable = ctx.createGain();
    const merger = ctx.createChannelMerger(2);
    const delayR = ctx.createDelay(0.05); delayR.delayTime.value = 0.008;
    const gainL = ctx.createGain(), gainR = ctx.createGain();

    input.connect(dryBypass); dryBypass.connect(output);
    input.connect(gainL); input.connect(delayR); delayR.connect(gainR);
    gainL.connect(merger, 0, 0); gainR.connect(merger, 0, 1);
    merger.connect(wetEnable); wetEnable.connect(output);

    function update() {
      const t = ctx.currentTime, w = Math.max(0, Math.min(100, Number(STATE.stereoWidth) || 0)), frac = w / 100;
      if (frac <= 0.01) {
        dryBypass.gain.setTargetAtTime(1.0, t, 0.015); wetEnable.gain.setTargetAtTime(0.0, t, 0.015);
      } else {
        delayR.delayTime.setTargetAtTime(0.003 + frac * 0.008, t, 0.015);
        dryBypass.gain.setTargetAtTime(1.0 - frac * 0.65, t, 0.015);
        wetEnable.gain.setTargetAtTime(0.65 + frac * 0.45, t, 0.015);
      }
    }
    update();
    return { input, output, update, dispose() {} };
  }

  // --- 10. EQUALIZER APO + 3MS LOOKAHEAD LIMITER ENGINE (CRYSTAL CLEAR AT EVERY dB!) ---
  function createPCCrystalBoost(ctx) {
    const input = ctx.createGain();
    const output = ctx.createGain();
    const dryBypass = ctx.createGain();
    const wetEnable = ctx.createGain();

    // Surgical Equalizer APO Vocal Shaping (Removes mud, boosts clarity BEFORE limiting)
    const subCut = ctx.createBiquadFilter(); subCut.type = "highpass"; subCut.frequency.value = 88; subCut.Q.value = 0.707;
    const body = ctx.createBiquadFilter(); body.type = "lowshelf"; body.frequency.value = 145; body.gain.value = 2.4;
    const mudCut = ctx.createBiquadFilter(); mudCut.type = "peaking"; mudCut.frequency.value = 340; mudCut.Q.value = 1.25; mudCut.gain.value = -3.8;
    const clarity = ctx.createBiquadFilter(); clarity.type = "peaking"; clarity.frequency.value = 3100; clarity.Q.value = 0.85; clarity.gain.value = 4.6;
    const consonant = ctx.createBiquadFilter(); consonant.type = "peaking"; consonant.frequency.value = 5200; consonant.Q.value = 1.15; consonant.gain.value = 3.8;
    const deEss = ctx.createBiquadFilter(); deEss.type = "peaking"; deEss.frequency.value = 7400; deEss.Q.value = 2.2; deEss.gain.value = -2.0;
    const air = ctx.createBiquadFilter(); air.type = "highshelf"; air.frequency.value = 10500; air.gain.value = 2.2;

    let workletNode = null;
    if (workletReady) {
      try { workletNode = new AudioWorkletNode(ctx, "txr-apo-lookahead"); } catch (e) { workletNode = null; }
    }

    // Fallback Smooth Transparent Limiter (if Worklet is ever unavailable)
    const fbPreGain = ctx.createGain(); fbPreGain.gain.value = 1.0;
    const fbComp = ctx.createDynamicsCompressor();
    fbComp.threshold.value = -12; fbComp.knee.value = 6; fbComp.ratio.value = 18; fbComp.attack.value = 0.002; fbComp.release.value = 0.045;
    const fbMakeup = ctx.createGain(); fbMakeup.gain.value = 1.0;

    input.connect(dryBypass);
    dryBypass.connect(output);

    input.connect(subCut).connect(body).connect(mudCut).connect(clarity).connect(consonant).connect(deEss).connect(air);

    if (workletNode) {
      air.connect(workletNode).connect(wetEnable).connect(output);
    } else {
      air.connect(fbPreGain).connect(fbComp).connect(fbMakeup).connect(wetEnable).connect(output);
    }

    function update(enabled, db) {
      const t = ctx.currentTime;
      const clampedDb = Math.max(0, Math.min(200, Number(db) || 0));
      const isOn = !!enabled && clampedDb > 0;

      // Calibrated APO Smooth-Loud Curve:
      // 10dB -> 3.2x | 25dB -> 8.5x | 50dB -> 22x | 100dB -> 55x | 200dB -> 130x
      let preGain = 1.0;
      let density = 0.0;
      if (clampedDb <= 10) {
        const f = clampedDb / 10;
        preGain = 1.0 + f * 2.2;
        density = f * 0.22;
      } else if (clampedDb <= 25) {
        const f = (clampedDb - 10) / 15;
        preGain = 3.2 + f * 5.3;
        density = 0.22 + f * 0.23;
      } else if (clampedDb <= 50) {
        const f = (clampedDb - 25) / 25;
        preGain = 8.5 + f * 13.5;
        density = 0.45 + f * 0.22;
      } else if (clampedDb <= 100) {
        const f = (clampedDb - 50) / 50;
        preGain = 22.0 + f * 33.0;
        density = 0.67 + f * 0.20;
      } else {
        const f = (clampedDb - 100) / 100;
        preGain = 55.0 + f * 75.0;
        density = 0.87 + f * 0.13;
      }

      dryBypass.gain.setTargetAtTime(isOn ? 0 : 1, t, 0.015);
      wetEnable.gain.setTargetAtTime(isOn ? 1 : 0, t, 0.015);

      // Keep bass clean as loudness rises so voice stays 100% intelligible
      subCut.frequency.setTargetAtTime(88 + Math.min(42, clampedDb * 0.22), t, 0.02);
      mudCut.gain.setTargetAtTime(-3.8 - Math.min(2.4, clampedDb * 0.012), t, 0.02);
      clarity.gain.setTargetAtTime(4.6 + Math.min(2.2, clampedDb * 0.011), t, 0.02);

      if (workletNode) {
        workletNode.parameters.get("enabled").setValueAtTime(isOn ? 1 : 0, t);
        workletNode.parameters.get("preGain").setTargetAtTime(isOn ? preGain : 1.0, t, 0.015);
        workletNode.parameters.get("density").setTargetAtTime(isOn ? density : 0.0, t, 0.02);
        workletNode.parameters.get("ceiling").setValueAtTime(0.985, t);
      } else {
        fbPreGain.gain.setTargetAtTime(isOn ? Math.min(45, preGain * 0.65) : 1.0, t, 0.015);
        fbMakeup.gain.setTargetAtTime(isOn ? (1.0 + density * 2.8) : 1.0, t, 0.015);
      }
    }

    update(STATE.pcBoost.enabled, STATE.pcBoost.db);
    return { input, output, update, dispose() {} };
  }

  // --- 11. EFFECTS ---
  function buildEffectNode(ctx, effect) {
    const input = ctx.createGain(), output = ctx.createGain();
    if (!effect) { input.connect(output); return { input, output, dispose: () => {} }; }
    const disposers = [];
    switch (effect) {
      case "robot": {
        const osc = ctx.createOscillator(); osc.frequency.value = 50;
        const oscGain = ctx.createGain(); oscGain.gain.value = 0.5;
        const carrier = ctx.createGain(); carrier.gain.value = 0;
        osc.connect(oscGain); oscGain.connect(carrier.gain);
        input.connect(carrier); carrier.connect(output);
        const dry = ctx.createGain(); dry.gain.value = 0.3; input.connect(dry); dry.connect(output);
        osc.start(); disposers.push(() => { try { osc.stop(); } catch(e){} });
        break;
      }
      case "megaphone": {
        const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1500; bp.Q.value = 1.5;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(40); ws.oversample = "none";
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
      case "deep": { const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.6); input.connect(ps.input); ps.output.connect(output); break; }
      case "chipmunk": { const ps = createPitchShifter(ctx); ps.setPitchOffset(0.7); input.connect(ps.input); ps.output.connect(output); break; }
      case "echo": {
        const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.25;
        const fb = ctx.createGain(); fb.gain.value = 0.4;
        input.connect(output); input.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(output);
        break;
      }
      case "distort": {
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(80); ws.oversample = "none";
        const g = ctx.createGain(); g.gain.value = 0.45; input.connect(ws); ws.connect(g); g.connect(output);
        break;
      }
      case "distort 2.0": {
        const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.20);
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 130;
        const peak = ctx.createBiquadFilter(); peak.type = "peaking"; peak.frequency.value = 3800; peak.Q.value = 0.5; peak.gain.value = 40;
        const preGain = ctx.createGain(); preGain.gain.value = 500.0;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(2000); ws.oversample = "none";
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -100; comp.knee.value = 0; comp.ratio.value = 50; comp.attack.value = 0.001; comp.release.value = 0.02;
        const postGain = ctx.createGain(); postGain.gain.value = 150.0;
        input.connect(ps.input); ps.output.connect(hp); hp.connect(peak); peak.connect(preGain); preGain.connect(ws); ws.connect(comp); comp.connect(postGain); postGain.connect(output);
        break;
      }
      case "distort 3.0": {
        const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1);
        const noiseSrc = ctx.createBufferSource(); noiseSrc.buffer = noiseBuf; noiseSrc.loop = true;
        const noiseFilter = ctx.createBiquadFilter(); noiseFilter.type = "bandpass"; noiseFilter.frequency.value = 1500; noiseFilter.Q.value = 0.8;
        const noiseGain = ctx.createGain(); noiseGain.gain.value = 25.0;
        noiseSrc.connect(noiseFilter); noiseFilter.connect(noiseGain); noiseSrc.start();
        disposers.push(() => { try { noiseSrc.stop(); } catch(e){} });
        const ps = createPitchShifter(ctx); ps.setPitchOffset(-0.25);
        const eqBass = ctx.createBiquadFilter(); eqBass.type = "lowshelf"; eqBass.frequency.value = 150; eqBass.gain.value = 20;
        const eqHigh = ctx.createBiquadFilter(); eqHigh.type = "peaking"; eqHigh.frequency.value = 3000; eqHigh.Q.value = 0.5; eqHigh.gain.value = 35;
        const massive = ctx.createGain(); massive.gain.value = 10000000.0;
        input.connect(ps.input); ps.output.connect(eqBass); eqBass.connect(eqHigh); eqHigh.connect(massive); massive.connect(output); noiseGain.connect(output);
        break;
      }
      case "distort 4.0": { const g = ctx.createGain(); g.gain.value = 30000000.0; input.connect(g); g.connect(output); break; }
      case "alien": {
        const lfo = ctx.createOscillator(); lfo.frequency.value = 7;
        const lfoDepth = ctx.createGain(); lfoDepth.gain.value = 0.6;
        const ampMod = ctx.createGain(); ampMod.gain.value = 0.4;
        lfo.connect(lfoDepth); lfoDepth.connect(ampMod.gain); input.connect(ampMod); ampMod.connect(output);
        const ps = createPitchShifter(ctx); ps.setPitchOffset(0.3);
        const psGain = ctx.createGain(); psGain.gain.value = 0.5; input.connect(ps.input); ps.output.connect(psGain); psGain.connect(output);
        lfo.start(); disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "chorus": {
        const delay = ctx.createDelay(0.1); delay.delayTime.value = 0.025;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 1.5;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.008; lfo.connect(lfoGain); lfoGain.connect(delay.delayTime);
        const wet = ctx.createGain(); wet.gain.value = 0.5;
        input.connect(output); input.connect(delay); delay.connect(wet); wet.connect(output);
        lfo.start(); disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "flanger": {
        const delay = ctx.createDelay(0.05); delay.delayTime.value = 0.005;
        const lfo = ctx.createOscillator(); lfo.frequency.value = 0.5;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.003; lfo.connect(lfoGain); lfoGain.connect(delay.delayTime);
        const fb = ctx.createGain(); fb.gain.value = 0.5; const wet = ctx.createGain(); wet.gain.value = 0.6;
        input.connect(output); input.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(output);
        lfo.start(); disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "bitcrush": { const ws = ctx.createWaveShaper(); ws.curve = makeBitcrushCurve(4); input.connect(ws); ws.connect(output); break; }
      case "tremolo": {
        const lfo = ctx.createOscillator(); lfo.frequency.value = 6;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.4;
        const tremGain = ctx.createGain(); tremGain.gain.value = 0.6;
        lfo.connect(lfoGain); lfoGain.connect(tremGain.gain); input.connect(tremGain); tremGain.connect(output);
        lfo.start(); disposers.push(() => { try { lfo.stop(); } catch(e){} });
        break;
      }
      case "cave": {
        const conv = ctx.createConvolver(); conv.buffer = buildImpulse(ctx, 2.0, 3.0);
        const wet = ctx.createGain(); wet.gain.value = 0.6; const dry = ctx.createGain(); dry.gain.value = 0.6;
        input.connect(dry); dry.connect(output); input.connect(conv); conv.connect(wet); wet.connect(output);
        break;
      }
      case "radio": {
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 800;
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2800;
        const ws = ctx.createWaveShaper(); ws.curve = makeDistortionCurve(20);
        input.connect(hp); hp.connect(lp); lp.connect(ws); ws.connect(output);
        break;
      }
      case "vocalizer": {
        const f1 = ctx.createBiquadFilter(); f1.type = "bandpass"; f1.frequency.value = 700; f1.Q.value = 6;
        const f2 = ctx.createBiquadFilter(); f2.type = "bandpass"; f2.frequency.value = 1220; f2.Q.value = 6;
        const f3 = ctx.createBiquadFilter(); f3.type = "bandpass"; f3.frequency.value = 2600; f3.Q.value = 6;
        const sum = ctx.createGain(); sum.gain.value = 1.2;
        input.connect(f1); f1.connect(sum); input.connect(f2); f2.connect(sum); input.connect(f3); f3.connect(sum); sum.connect(output);
        break;
      }
      default: input.connect(output);
    }
    return { input, output, dispose: () => disposers.forEach(d => d()) };
  }

  function createCrystalVoice(ctx, input, master) {
    function filter(type, hz, db, q) {
      const node = ctx.createBiquadFilter();
      node.type = type; node.frequency.value = Math.min(hz, ctx.sampleRate * 0.45); node.gain.value = db; node.Q.value = q;
      return node;
    }
    const lowCut = filter("highpass", 76, 0, 0);
    const box = filter("peaking", 315, -2.3, 0.95);
    const presence = filter("peaking", 3150, 2.6, 0.85);
    const sibilance = filter("peaking", 6900, -1.5, 1.7);
    const air = filter("highshelf", 10000, 1.2, 0.7);
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20; comp.knee.value = 10; comp.ratio.value = 3.2; comp.attack.value = 0.004; comp.release.value = 0.145;
    const dry = ctx.createGain(), wet = ctx.createGain();
    const lift = Math.pow(10, 2.5 / 20);

    input.connect(dry).connect(master);
    input.connect(lowCut).connect(box).connect(presence).connect(sibilance).connect(air).connect(comp).connect(wet).connect(master);

    function sync() {
      const isLoudDominance = STATE.proMic || (STATE.pcBoost.enabled && STATE.pcBoost.db > 25) || STATE.effect === "distort 3.0" || STATE.effect === "distort 4.0";
      const on = STATE.crystalVoice && !isLoudDominance;
      dry.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.015);
      wet.gain.setTargetAtTime(on ? lift : 0, ctx.currentTime, 0.015);
    }
    sync();
    return { sync, setEnabled() { sync(); } };
  }

  // --- 12. MAIN CHAIN ---
  function buildChain(ctx, sourceStream) {
    const src = ctx.createMediaStreamSource(sourceStream);
    const dest = ctx.createMediaStreamDestination();

    const keepAliveOsc = ctx.createOscillator(); keepAliveOsc.frequency.value = 22;
    const keepAliveGain = ctx.createGain(); keepAliveGain.gain.value = 0.00004;
    keepAliveOsc.connect(keepAliveGain); keepAliveGain.connect(dest);
    try { keepAliveOsc.start(); } catch (e) {}

    const bgRemover = createSmartBgVoiceRemover(ctx);
    const liveMicGate = ctx.createGain();
    liveMicGate.gain.value = (STATE.player.playing && STATE.player.soloMode) ? 0.0 : 1.0;

    const preAmp = ctx.createGain(); preAmp.gain.value = STATE.preAmp;
    const pitchBypass = ctx.createGain();
    let pitchShifter = null;

    const eqNodes = EQ_FREQS.map((freq, i) => {
      const f = ctx.createBiquadFilter();
      if (i === 0) { f.type = "lowshelf"; f.frequency.value = 80; }
      else if (i === EQ_FREQS.length - 1) { f.type = "highshelf"; f.frequency.value = 12000; }
      else { f.type = "peaking"; f.frequency.value = freq; f.Q.value = 1.2; }
      f.gain.value = STATE.eqBands[i] || 0;
      return f;
    });

    const fxIn = ctx.createGain(), fxOut = ctx.createGain();
    const reverbPreDelay = ctx.createDelay(0.15); reverbPreDelay.delayTime.value = 0.055;
    const reverbHP = ctx.createBiquadFilter(); reverbHP.type = "highpass"; reverbHP.frequency.value = 200;
    const reverbCarve = ctx.createBiquadFilter(); reverbCarve.type = "peaking"; reverbCarve.frequency.value = 2800; reverbCarve.Q.value = 0.85; reverbCarve.gain.value = -13.0;
    const reverbLP = ctx.createBiquadFilter(); reverbLP.type = "lowpass"; reverbLP.frequency.value = 4200;
    let reverbConv = ctx.createConvolver(); reverbConv.buffer = buildImpulse(ctx, STATE.reverb.decay, STATE.reverb.roomSize);
    const reverbDrive = ctx.createGain(); reverbDrive.gain.value = 1.0;
    const reverbComp = ctx.createDynamicsCompressor(); reverbComp.threshold.value = -12; reverbComp.knee.value = 6; reverbComp.ratio.value = 4; reverbComp.attack.value = 0.002; reverbComp.release.value = 0.065;
    const reverbShaper = ctx.createWaveShaper(); reverbShaper.curve = makeVocalSoftClipCurve(1.0); reverbShaper.oversample = "none";
    const reverbDuck = ctx.createGain(); reverbDuck.gain.value = 1.0;
    const reverbWet = ctx.createGain(); reverbWet.gain.value = 0;
    const reverbDry = ctx.createGain(); reverbDry.gain.value = 1;
    const vocalAnchorBP = ctx.createBiquadFilter(); vocalAnchorBP.type = "bandpass"; vocalAnchorBP.frequency.value = 3000; vocalAnchorBP.Q.value = 0.6;
    const vocalAnchorGain = ctx.createGain(); vocalAnchorGain.gain.value = 0;
    let reverbConnected = false;

    const preWidth = ctx.createGain();
    let proMicBoost = createProStudioMicBoost(ctx);
    let pcCrystal = createPCCrystalBoost(ctx);
    const masterGain = ctx.createGain(); masterGain.gain.value = STATE.masterGain;
    const stereoHaas = createStereoHaasWidener(ctx);
    const dcBlocker = ctx.createBiquadFilter(); dcBlocker.type = "highpass"; dcBlocker.frequency.value = 25;

    const inAnalyser = ctx.createAnalyser(); inAnalyser.fftSize = 256;
    const outAnalyser = ctx.createAnalyser(); outAnalyser.fftSize = 256;

    src.connect(bgRemover.input);
    bgRemover.output.connect(liveMicGate);
    liveMicGate.connect(preAmp);
    preAmp.connect(inAnalyser);
    preAmp.connect(pitchBypass);

    let cursor = pitchBypass;
    eqNodes.forEach(f => { cursor.connect(f); cursor = f; });
    cursor.connect(fxIn);
    fxOut.connect(reverbDry); reverbDry.connect(preWidth);
    fxOut.connect(vocalAnchorBP); vocalAnchorBP.connect(vocalAnchorGain); vocalAnchorGain.connect(preWidth);

    reverbPreDelay.connect(reverbHP); reverbHP.connect(reverbCarve); reverbCarve.connect(reverbLP);
    reverbLP.connect(reverbConv); reverbConv.connect(reverbDrive); reverbDrive.connect(reverbComp);
    reverbComp.connect(reverbShaper); reverbShaper.connect(reverbDuck); reverbDuck.connect(reverbWet); reverbWet.connect(preWidth);

    function syncReverbRouting() {
      const wet = Math.max(0, Math.min(2.0, Number(STATE.reverb.wetMix) || 0));
      const isDry = STATE.reverb.dry || wet <= 0;
      const t = ctx.currentTime;
      if (isDry) {
        if (reverbConnected) { try { fxOut.disconnect(reverbPreDelay); } catch (e) {} reverbConnected = false; }
        reverbWet.gain.setValueAtTime(0, t); reverbDry.gain.setValueAtTime(1.0, t); vocalAnchorGain.gain.setValueAtTime(0, t);
      } else {
        if (!reverbConnected) { try { fxOut.connect(reverbPreDelay); } catch (e) {} reverbConnected = true; }
        if (wet <= 1.0) {
          reverbDrive.gain.setTargetAtTime(1.0 + wet * 0.8, t, 0.02);
          reverbDry.gain.setTargetAtTime(1.0 + wet * 2.0, t, 0.03);
          reverbWet.gain.setTargetAtTime(wet * 3.4, t, 0.03);
          vocalAnchorGain.gain.setTargetAtTime(wet * 3.2, t, 0.03);
        } else {
          const over = wet - 1.0;
          reverbDrive.gain.setTargetAtTime(1.8 + over * 3.7, t, 0.02);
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
    function connectEffect(fx) { fxIn.connect(fx.input); fx.output.connect(fxOut); currentFx = fx; }
    connectEffect(buildEffectNode(ctx, STATE.effect));

    function applyPitch(semitones) {
      if (semitones === 0) {
        if (pitchShifter) { try { preAmp.disconnect(pitchShifter.input); } catch(e){} pitchShifter = null; }
        try { preAmp.connect(pitchBypass); } catch(e){}
      } else {
        if (!pitchShifter) {
          try { preAmp.disconnect(pitchBypass); } catch(e){}
          pitchShifter = createPitchShifter(ctx);
          preAmp.connect(pitchShifter.input); pitchShifter.output.connect(pitchBypass);
        }
        pitchShifter.setPitchOffset(semitones / 12);
      }
    }
    applyPitch(STATE.pitch);

    const inData = new Uint8Array(inAnalyser.fftSize), outData = new Uint8Array(outAnalyser.fftSize);
    let lastLevel = 0;
    function levelLoop(ts) {
      if (!chain.alive) return;
      if (reverbConnected) {
        inAnalyser.getByteTimeDomainData(inData);
        let peak = 0;
        for (let i = 0; i < inData.length; i++) { const a = Math.abs(inData[i] - 128) / 128; if (a > peak) peak = a; }
        reverbDuck.gain.setTargetAtTime(peak > 0.035 ? 0.035 : 1.0, ctx.currentTime, peak > 0.035 ? 0.003 : 0.055);
      }
      if (activeChain === chain && ts - lastLevel >= 66) {
        lastLevel = ts;
        if (!reverbConnected) inAnalyser.getByteTimeDomainData(inData);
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
      alive: true, _playerWired: false, crystal, stereoHaas, liveMicGate,
      src, dest, bgRemover, preAmp, eqNodes, proMicBoost, pcCrystal, masterGain, dcBlocker,
      updateLiveMicGate() { liveMicGate.gain.setValueAtTime((STATE.player.playing && STATE.player.soloMode) ? 0.0 : 1.0, ctx.currentTime); },
      rebuildEffect() {
        if (currentFx) { try { fxIn.disconnect(currentFx.input); currentFx.output.disconnect(fxOut); currentFx.dispose(); } catch(e){} }
        connectEffect(buildEffectNode(ctx, STATE.effect)); crystal.sync();
      },
      rebuildReverb: syncReverbRouting,
      rebuildReverbImpulse() {
        try { reverbLP.disconnect(reverbConv); reverbConv.disconnect(reverbDrive); } catch (e) {}
        reverbConv = ctx.createConvolver(); reverbConv.buffer = buildImpulse(ctx, Math.max(0.1, STATE.reverb.decay), Math.max(0.1, STATE.reverb.roomSize));
        reverbLP.connect(reverbConv); reverbConv.connect(reverbDrive); syncReverbRouting();
      },
      updateProMic() { proMicBoost.setEnabled(STATE.proMic); crystal.sync(); },
      updatePCBoost() { pcCrystal.update(STATE.pcBoost.enabled, STATE.pcBoost.db); crystal.sync(); stereoHaas.update(); },
      updateStereoWidth() { stereoHaas.update(); },
      updateEchoKill() {
        try {
          const track = sourceStream && sourceStream.getAudioTracks && sourceStream.getAudioTracks()[0];
          if (track && track.applyConstraints) {
            track.applyConstraints({ echoCancellation: STATE.echoKill, noiseSuppression: false, autoGainControl: false }).catch(() => {});
          }
        } catch (e) {}
      },
      updateBgClean() { bgRemover.setEnabled(STATE.bgClean); },
      applyPitch,
      hardRestart() {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        const t = ctx.currentTime;
        preAmp.gain.setValueAtTime(STATE.preAmp, t);
        masterGain.gain.setValueAtTime(STATE.masterGain, t);
        eqNodes.forEach((f, i) => f.gain.setValueAtTime(STATE.eqBands[i] || 0, t));
        applyPitch(STATE.pitch);
        chain.rebuildEffect(); chain.rebuildReverbImpulse();
        chain.updateProMic(); chain.updatePCBoost(); chain.updateEchoKill(); chain.updateBgClean(); chain.updateLiveMicGate();
        crystal.sync(); stereoHaas.update();
      },
      stop() {
        chain.alive = false;
        try { keepAliveOsc.stop(); } catch(e){}
        if (currentFx) { try { currentFx.dispose(); } catch(e){} }
        if (bgRemover) { try { bgRemover.dispose(); } catch(e){} }
      }
    };

    ensurePlayerBuses(ctx);
    connectPlayerToChain(chain);
    const srcTrack = sourceStream.getAudioTracks()[0];
    if (srcTrack) srcTrack.addEventListener("ended", () => { chain.stop(); });
    return chain;
  }

  // --- 13. GETUSERMEDIA HOOK ---
  const origGetUserMedia = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
    ? navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices) : null;

  if (origGetUserMedia) {
    navigator.mediaDevices.getUserMedia = async function (constraints) {
      let patchedConstraints = constraints;
      if (constraints && constraints.audio) {
        try {
          const baseAudio = typeof constraints.audio === "object" ? Object.assign({}, constraints.audio) : {};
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
      try { stream = await origGetUserMedia(patchedConstraints); }
      catch (e) { stream = await origGetUserMedia(constraints); }
      if (!constraints || !constraints.audio) return stream;

      try {
        lastRawStream = stream;
        const track = stream.getAudioTracks()[0];
        if (track && track.label) scanAudioDevices(track.label);
        else scanAudioDevices();

        const ctx = getCtx();
        if (!ctx) return stream;
        if (ctx.state === "suspended") { try { await ctx.resume(); } catch(e){} }
        await ensureWorklet(ctx);

        const chain = buildChain(ctx, stream);
        activeChains.push(chain);
        activeChain = chain;
        window.__TXR_CORE_CHAIN__ = activeChain;
        window.__TXR_CORE_CHAINS__ = activeChains;
        window.dispatchEvent(new CustomEvent("txrcore:ready", { detail: { mode: workletReady ? "APO WORKLET" : "APO DSP" } }));

        const newStream = new MediaStream();
        chain.dest.stream.getAudioTracks().forEach(t => newStream.addTrack(t));
        stream.getVideoTracks().forEach(t => newStream.addTrack(t));
        return newStream;
      } catch (e) {
        return stream;
      }
    };
  }

  // --- 14. COMMAND BUS ---
  window.addEventListener("txrcore:cmd", (ev) => {
    const { type, payload } = ev.detail || {};
    switch (type) {
      case "crystal": STATE.crystalVoice = !!payload.enabled; forEachChain(ch => ch.crystal.setEnabled(STATE.crystalVoice)); break;
      case "playerLoad": if (payload && payload.url) addClipFromUrl(payload.url, payload.name || "Mobile Recording", !!payload.isProcessedRec); break;
      case "playerPlay": startPlayback(); break;
      case "playerPause": stopPlayback(false); break;
      case "playerToggle": if (STATE.player.loaded) { if (STATE.player.playing) stopPlayback(false); else startPlayback(); } break;
      case "playerStop": stopPlayback(true); break;
      case "playerSeek":
        if (playerAudioEl && payload && Number.isFinite(payload.time)) {
          const dur = Number.isFinite(playerAudioEl.duration) ? playerAudioEl.duration : 0;
          playerAudioEl.currentTime = Math.max(0, Math.min(dur, payload.time));
          STATE.player.currentTime = playerAudioEl.currentTime; emitPlayerState();
        }
        break;
      case "playerSelect": if (payload && payload.id) selectClip(payload.id); break;
      case "playerDelete": deleteClip(payload && payload.id); break;
      case "playerSet":
        if (payload) {
          if ("loop" in payload) { STATE.player.loop = !!payload.loop; if (playerAudioEl) playerAudioEl.loop = STATE.player.loop; }
          if ("soloMode" in payload) { STATE.player.soloMode = !!payload.soloMode; syncAllMicGates(); }
          if ("monitor" in payload) { STATE.player.monitor = !!payload.monitor; if (playerMonitorGain && audioCtx) playerMonitorGain.gain.setTargetAtTime(STATE.player.monitor ? 0.30 : 0.0, audioCtx.currentTime, 0.02); }
          if ("volume" in payload) { STATE.player.volume = Math.max(0, Math.min(4.0, Number(payload.volume) || 0)); if (playerGain && audioCtx) playerGain.gain.setTargetAtTime(STATE.player.volume, audioCtx.currentTime, 0.02); }
          emitPlayerState();
        }
        break;
      case "playerRecToggle": if (STATE.player.recording) stopLiveMicRecording(); else startLiveMicRecording(); break;
      case "set":
        Object.assign(STATE, payload);
        if (audioCtx) {
          const t = audioCtx.currentTime;
          forEachChain(ch => {
            ch.masterGain.gain.setTargetAtTime(STATE.masterGain, t, 0.02);
            ch.preAmp.gain.setTargetAtTime(STATE.preAmp, t, 0.02);
            if ("pitch" in payload) ch.applyPitch(STATE.pitch);
            if ("stereoWidth" in payload) ch.updateStereoWidth();
          });
        }
        break;
      case "setEqBand":
        STATE.eqBands[payload.index] = payload.value;
        if (audioCtx) forEachChain(ch => ch.eqNodes[payload.index].gain.setTargetAtTime(payload.value, audioCtx.currentTime, 0.02));
        break;
      case "setReverb": {
        const prevDecay = STATE.reverb.decay, prevRoom = STATE.reverb.roomSize;
        Object.assign(STATE.reverb, payload);
        forEachChain(ch => {
          ch.rebuildReverb();
          if (STATE.reverb.decay !== prevDecay || STATE.reverb.roomSize !== prevRoom) ch.rebuildReverbImpulse();
        });
        break;
      }
      case "setEffect": STATE.effect = payload.effect; forEachChain(ch => ch.rebuildEffect()); break;
      case "setPCBoost": Object.assign(STATE.pcBoost, payload); forEachChain(ch => ch.updatePCBoost()); break;
      case "setProMic": STATE.proMic = !!payload.enabled; forEachChain(ch => ch.updateProMic()); break;
      case "setEchoKill": STATE.echoKill = !!payload.enabled; forEachChain(ch => ch.updateEchoKill()); break;
      case "setBgClean": STATE.bgClean = !!payload.enabled; forEachChain(ch => ch.updateBgClean()); break;
      case "restart":
      case "reset":
        STATE.masterGain = 1.0; STATE.preAmp = 1.0; STATE.stereoWidth = 0; STATE.pitch = 0;
        STATE.eqBands = [0,0,0,0,0,0,0,0,0,0]; STATE.effect = null;
        STATE.reverb = { wetMix: 0, decay: 3.5, roomSize: 2.3, dry: true };
        STATE.pcBoost = { enabled: false, db: 0 };
        STATE.crystalVoice = true; STATE.proMic = false; STATE.echoKill = true; STATE.bgClean = false;
        stopPlayback(true); if (STATE.player.recording) stopLiveMicRecording();
        window.TXRFakeMute = false; window.TXRFakeDeafen = false;
        if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        forEachChain(ch => ch.hardRestart());
        scanAudioDevices();
        window.dispatchEvent(new CustomEvent("txrcore:restarted"));
        break;
    }
  });
})();
