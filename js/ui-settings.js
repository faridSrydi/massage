// Tab Settings & Header Baterai: indikator baterai + petir charge, kalibrasi, buzzer, cut-off, tema
(function () {
  const BP = window.BP;
  const THEMES = ['auto', 'light', 'dark'];
  let savedTheme = 'auto';

  function bumpCfgHold() {
    BP.state.hold.cfg = performance.now() + 600;
  }

  function applyTheme(t) {
    if (t === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('bp_theme', t); } catch (e) {}
  }

  function pctToBars(pct) {
    if (pct >= 65) return 3;
    if (pct >= 25) return 2;
    if (pct >= 1)  return 1;
    return 0;
  }

  function renderSettings() {
    const isConn = document.body.dataset.conn === 'on';
    const batt   = BP.state.batt;
    const cfg    = BP.state.cfg;
    const valid  = isConn && batt.pct <= 100 && batt.mv >= 2500;
    const bars   = valid ? pctToBars(batt.pct) : 0;
    const pill   = BP.$('#battPill');

    pill.classList.toggle('na',  !valid);
    pill.classList.toggle('chg', valid && batt.chg);
    pill.classList.toggle('low', valid && !batt.chg && bars <= 1);
    pill.classList.toggle('med', valid && !batt.chg && bars === 2);

    const pillBars = [BP.$('#bpBar1'), BP.$('#bpBar2'), BP.$('#bpBar3')];
    const cardBars = [BP.$('#bb1'), BP.$('#bb2'), BP.$('#bb3')];

    if (valid) {
      const vStr = (batt.mv / 1000).toFixed(2).replace('.', ',') + ' V';
      const activeColor = batt.chg
        ? 'var(--chg)'
        : bars <= 1 ? 'var(--danger)' : bars === 2 ? 'var(--warn)' : 'var(--accent)';
      const levelNames = ['Kosong', 'Rendah', 'Sedang', 'Penuh'];

      pillBars.forEach((el, i) => el.classList.toggle('on', i < bars));
      cardBars.forEach((el, i) => {
        el.style.background = i < bars ? activeColor : 'var(--track)';
      });

      BP.$('#battLevelTxt').textContent = levelNames[bars];
      BP.$('#battVoltTxt').textContent  = vStr + (batt.chg ? ' · Mengisi daya' : ' · Li-ion 2S');
      BP.$('#chgBadge').classList.toggle('on', batt.chg);
      BP.$('#chgTxt').textContent = batt.chg ? 'Mengisi' : 'Baterai';
    } else {
      pillBars.forEach(el => el.classList.remove('on'));
      cardBars.forEach(el => { el.style.background = 'var(--track)'; });
      BP.$('#battLevelTxt').textContent = isConn ? 'USB' : '--';
      BP.$('#battVoltTxt').textContent  = isConn ? 'Sensor baterai tidak terdeteksi (USB)' : 'Hubungkan Bluetooth dulu';
      BP.$('#chgBadge').classList.remove('on');
      BP.$('#chgTxt').textContent = isConn ? 'USB / N/A' : 'Offline';
    }

    const sign = cfg.offsetMv > 0 ? '+' : '';
    BP.$('#calVal').textContent = sign + (cfg.offsetMv / 1000).toFixed(2).replace('.', ',') + ' V';
    BP.$('#setBuz').setAttribute('aria-pressed', cfg.buz);
    BP.$('#setCut').setAttribute('aria-pressed', cfg.cut);
  }

  function initSettings() {
    try { savedTheme = localStorage.getItem('bp_theme') || 'auto'; } catch (e) {}
    if (!THEMES.includes(savedTheme)) savedTheme = 'auto';
    applyTheme(savedTheme);

    const setThemeUI = BP.createSeg(BP.$('#themeSeg'), i => {
      savedTheme = THEMES[i];
      applyTheme(savedTheme);
      setThemeUI(i);
    });
    setThemeUI(THEMES.indexOf(savedTheme));

    BP.$('#setBuz').onclick = () => {
      BP.state.cfg.buz = !BP.state.cfg.buz;
      bumpCfgHold();
      BP.ble.send(0x20, BP.state.cfg.buz ? 1 : 0);
      renderSettings();
    };

    BP.$('#setCut').onclick = () => {
      BP.state.cfg.cut = !BP.state.cfg.cut;
      bumpCfgHold();
      BP.ble.send(0x22, BP.state.cfg.cut ? 1 : 0);
      renderSettings();
    };

    BP.$('#calMinus').onclick = () => {
      BP.state.cfg.offsetMv = Math.max(-500, BP.state.cfg.offsetMv - 50);
      bumpCfgHold();
      BP.ble.sendBattOffset(BP.state.cfg.offsetMv);
      renderSettings();
    };

    BP.$('#calPlus').onclick = () => {
      BP.state.cfg.offsetMv = Math.min(500, BP.state.cfg.offsetMv + 50);
      bumpCfgHold();
      BP.ble.sendBattOffset(BP.state.cfg.offsetMv);
      renderSettings();
    };
  }

  BP.initSettings   = initSettings;
  BP.renderSettings = renderSettings;
})();
