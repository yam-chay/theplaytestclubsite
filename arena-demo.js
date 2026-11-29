// Demo mode for arena-live.html (?demo=1): no server, no LiveKit.
// A fake room with simulated participants and a control panel that makes them act,
// so the arena's design and logic can be reviewed by one person in one window.
(function () {
  const SRC = { mic: 'microphone', screen: 'screen_share', screenAudio: 'screen_share_audio' };
  const enc = (o) => new TextEncoder().encode(JSON.stringify(o));

  function canvasTrack(label, hue) {
    const c = document.createElement('canvas'); c.width = 640; c.height = 360;
    const g = c.getContext('2d'); let t = 0;
    (function draw() {
      t++;
      g.fillStyle = 'hsl(' + hue + ',40%,14%)'; g.fillRect(0, 0, 640, 360);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = 'hsl(' + hue + ',55%,' + (28 + i * 7) + '%)';
        const x = ((t * 2 + i * 120) % 780) - 70;
        g.fillRect(x, 230 - i * 22, 46, 46);
      }
      g.fillStyle = '#efe6d4'; g.textAlign = 'center';
      g.font = 'bold 32px sans-serif'; g.fillText(label, 320, 100);
      g.font = '16px monospace'; g.fillText('DEMO BUILD · ' + String(t).padStart(5, '0'), 320, 335);
      requestAnimationFrame(draw);
    })();
    return c.captureStream(24).getVideoTracks()[0];
  }

  class Track {
    constructor(mst) { this.mediaStreamTrack = mst; }
    attach(el) {
      el = el || document.createElement('video');
      el.srcObject = new MediaStream([this.mediaStreamTrack]);
      if (el.play) el.play().catch(() => {});
      return el;
    }
    detach(el) { if (el) el.srcObject = null; }
  }

  class P {
    constructor(room, id, name, md, hue) { Object.assign(this, { room, identity: id, name, md, hue }); this.tracks = {}; this.isSpeaking = false; }
    get metadata() { return JSON.stringify(this.md); }
    getTrackPublication(src) { const t = this.tracks[src]; return t ? { track: t, isMuted: false } : undefined; }
    get isScreenShareEnabled() { return !!this.tracks[SRC.screen]; }
    async setMetadata(s) { this.md = JSON.parse(s); this.room.emit(); }
    async setMicrophoneEnabled(v) { this.micOn = v; }
    async setScreenShareEnabled(v) { this.share(v); }
    share(v) { if (v) this.tracks[SRC.screen] = new Track(canvasTrack('המשחק של ' + this.name, this.hue)); else delete this.tracks[SRC.screen]; this.room.emit(); }
    async publishData(bytes) { this.room.fromLocal(JSON.parse(new TextDecoder().decode(bytes))); }
  }

  window.makeDemoRoom = function (name, role, onAir) {
    const room = { handlers: {}, remoteParticipants: new Map() };
    room.on = (ev, cb) => { (room.handlers[ev] = room.handlers[ev] || []).push(cb); };
    let ready = false;
    room.emit = () => { if (!ready) return; if (window.render) window.render(); renderSim(); };
    room.connect = async () => {}; room.disconnect = async () => {}; room.startAudio = async () => {};
    const local = new P(room, 'me-' + role, name, { role, onAir, hand: false, gameAir: false }, 30);
    room.localParticipant = local;
    const add = (p) => room.remoteParticipants.set(p.identity, p);
    if (role !== 'host') add(new P(room, 'host-demo', 'מנחה (דמו)', { role: 'host', gameAir: false, stage: null, cut: [], liveDevs: [], jabs: {} }, 0));
    if (role !== 'dev') add(new P(room, 'dev-demo', 'מפתח (דמו)', { role: 'dev', focus: null, wantAir: false }, 0));
    const t1 = new P(room, 't1', 'בודק 1', { role: 'tester', onAir: true, hand: false }, 150);
    const t2 = new P(room, 't2', 'בודק 2', { role: 'tester', onAir: false, hand: false }, 280);
    const t3 = new P(room, 't3', 'בודק 3', { role: 'tester', onAir: true, hand: false }, 40);
    [t1, t2, t3].forEach((t, i) => { t.joinedAt = new Date(Date.now() - (10 - i) * 60000); add(t); });
    local.joinedAt = new Date();
    t1.share(true); t2.share(true);

    const fakeHost = () => room.remoteParticipants.get('host-demo');
    const fakeDev = () => room.remoteParticipants.get('dev-demo');
    // a fake participant "sends" data to the page
    room.fake = (from, obj) => (room.handlers['dataReceived'] || []).forEach((f) => f(enc(obj), from));
    // the page (you) sends data; fakes react
    room.fromLocal = (d) => {
      const target = room.remoteParticipants.get(d.to);
      if (d.type === 'cmd' && target) {
        if (d.action === 'lower') target.md.hand = false;
        if (d.action === 'mute') target.micOn = false;
        if (d.action === 'invite' && target.md.role === 'dev') setTimeout(() => { target.md.wantAir = true; room.emit(); window.toast && toast('(דמו) המפתח קיבל את ההזמנה ועלה לשידור.'); }, 1500);
      }
      if (d.type === 'verdict') {
        const h = fakeHost(); if (h && d.v === 'jab') h.md.jabs = { ...h.md.jabs, [d.to]: (h.md.jabs[d.to] || 0) + 1 };
        if (target) target.md.hand = false;
      }
      if (d.type === 'airRequest') {
        const h = fakeHost();
        if (h) setTimeout(() => { h.md.liveDevs = [...new Set([...(h.md.liveDevs || []), local.identity])]; room.emit(); window.toast && toast('(דמו) המנחה אישר אותך לשידור.'); }, 1500);
      }
      room.emit();
    };

    // ---------- control panel ----------
    const panel = document.createElement('div');
    panel.id = 'sim';
    panel.innerHTML = '';
    document.querySelector('#arena').appendChild(panel);
    const testers = () => [local, t1, t2, t3].filter((p) => p.md.role === 'tester');
    const b = (label, act, on) => '<button class="mini' + (on ? ' on' : '') + '" data-sim="' + act + '">' + label + '</button>';

    function renderSim() {
      const h = fakeHost(), dv = fakeDev();
      let html = '<div class="mono" style="margin-bottom:8px">מצב הדגמה · כאן מפעילים את המשתתפים המדומים. אתה: ' + name + '</div>';
      [t1, t2, t3].forEach((t) => {
        html += '<div class="simrow"><b>' + t.name + '</b>' +
          b('✋ יד', 'hand:' + t.identity, t.md.hand) + b('מסכים לשידור', 'air:' + t.identity, t.md.onAir) +
          b('משתף מסך', 'share:' + t.identity, t.isScreenShareEnabled) + b('🗣 מדבר', 'talk:' + t.identity, t.isSpeaking) + '</div>';
      });
      if (dv) {
        html += '<div class="simrow"><b>' + dv.name + '</b>' + testers().map((t) => b('רינג עם: ' + (t === local ? 'אתה' : t.name), 'dfocus:' + t.identity, dv.md.focus === t.identity)).join('') +
          b('סוגר את הרינג', 'dfocus:', false) + b('✔ ג׳אב', 'djab', false) + b('חלק מהמשחק', 'ddesign', false) +
          b('מבקש לעלות לשידור', 'dair', dv.md.wantAir) + b('🗣 מדבר', 'talk:dev-demo', dv.isSpeaking) + '</div>';
      }
      if (h) {
        html += '<div class="simrow"><b>' + h.name + '</b>' + b('המשחק מאושר לשידור', 'hgame', h.md.gameAir) +
          testers().map((t) => b('לזירה: ' + (t === local ? 'אתה' : t.name), 'hstage:' + t.identity, h.md.stage === t.identity)).join('') + b('זירה: כל הפינות', 'hstage:', false) +
          testers().filter((t) => t !== local).map((t) => b('סוגר שידור: ' + t.name, 'hcut:' + t.identity, (h.md.cut || []).includes(t.identity))).join('') +
          (role === 'dev' ? b('מזמין אותך לשידור', 'hinvite', (h.md.liveDevs || []).includes(local.identity)) : '') +
          (dv ? b('מעלה את המפתח לשידור', 'hdev', (h.md.liveDevs || []).includes('dev-demo')) : '') +
          (role === 'tester' ? b('משתיק אותך', 'hmute', false) + b('מוריד לך יד', 'hlower', false) : '') +
          b('🗣 מדבר', 'talk:host-demo', h.isSpeaking) + '</div>';
      }
      panel.innerHTML = html;
    }

    panel.onclick = (e) => {
      const btn = e.target.closest('[data-sim]'); if (!btn) return;
      const [act, arg] = btn.dataset.sim.split(':');
      const h = fakeHost(), dv = fakeDev(), p = room.remoteParticipants.get(arg);
      if (act === 'hand' && p) { p.md.hand = !p.md.hand; if (p.md.hand) room.fake(p, { type: 'hand', name: p.name }); }
      if (act === 'air' && p) p.md.onAir = !p.md.onAir;
      if (act === 'share' && p) p.share(!p.isScreenShareEnabled);
      if (act === 'talk') { const q = arg ? room.remoteParticipants.get(arg) : null; if (q) q.isSpeaking = !q.isSpeaking; }
      if (act === 'dfocus' && dv) dv.md.focus = arg || null;
      if ((act === 'djab' || act === 'ddesign') && dv) {
        if (!dv.md.focus) { window.toast && toast('(דמו) המפתח צריך קודם להכניס בודק לרינג.'); return; }
        const v = act === 'djab' ? 'jab' : 'design';
        if (h && v === 'jab') h.md.jabs = { ...h.md.jabs, [dv.md.focus]: (h.md.jabs[dv.md.focus] || 0) + 1 };
        const tp = room.remoteParticipants.get(dv.md.focus); if (tp) tp.md.hand = false;
        room.fake(dv, { type: 'verdict', to: dv.md.focus, v, by: dv.name });
      }
      if (act === 'dair' && dv) { dv.md.wantAir = !dv.md.wantAir; if (dv.md.wantAir) room.fake(dv, { type: 'airRequest', name: dv.name }); }
      if (act === 'hgame' && h) h.md.gameAir = !h.md.gameAir;
      if (act === 'hstage' && h) h.md.stage = arg || null;
      if (act === 'hcut' && h) h.md.cut = (h.md.cut || []).includes(arg) ? h.md.cut.filter((x) => x !== arg) : [...(h.md.cut || []), arg];
      if (act === 'hinvite' && h) {
        const has = (h.md.liveDevs || []).includes(local.identity);
        h.md.liveDevs = has ? h.md.liveDevs.filter((x) => x !== local.identity) : [...(h.md.liveDevs || []), local.identity];
        if (!has) room.fake(h, { type: 'cmd', to: local.identity, action: 'invite', from: 'host' });
      }
      if (act === 'hdev' && h) { const has = (h.md.liveDevs || []).includes('dev-demo'); h.md.liveDevs = has ? h.md.liveDevs.filter((x) => x !== 'dev-demo') : [...(h.md.liveDevs || []), 'dev-demo']; if (!has && dv) dv.md.wantAir = true; }
      if (act === 'hmute' && h) room.fake(h, { type: 'cmd', to: local.identity, action: 'mute', from: 'host' });
      if (act === 'hlower' && h) room.fake(h, { type: 'cmd', to: local.identity, action: 'lower', from: 'host' });
      room.emit();
    };
    ready = true;
    setTimeout(renderSim, 0);
    return room;
  };
})();
