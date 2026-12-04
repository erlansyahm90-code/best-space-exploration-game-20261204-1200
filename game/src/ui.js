// LASTLIGHT SURVEY — ui.js
// Every DOM panel the player reads: the HUD, the live WHY panel, the site
// list, the Ship's Log, the Nine Charters strip, the shop, the scan dial
// and the title/end overlays. It renders only what state.js holds; the
// WHY panel quotes routeMath() line by line, never its own arithmetic.

import { CHARTERS, CREW, GAME_TITLE, SHIP_NAME, SITES, STATION_AU, STATION_NAME, STAR_NAME, TOTAL_SOLS, UPGRADES, siteById } from './data.js';
import { distanceBetween, fuelCostFor, isSurveyed, routeMath, solsForLeg, surveyedCount } from './state.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

export function createUI(root, cb) {
  root.innerHTML = `
  <div id="hud-top">
    <div class="hud-title">${GAME_TITLE}<span>${SHIP_NAME} · Kapten Mara Ilves</span></div>
    <div class="hud-stats">
      <div class="stat"><label>BAHAN BAKAR</label><b id="stat-fuel">100/100</b></div>
      <div class="stat"><label>DATA</label><b id="stat-data">0</b></div>
      <div class="stat"><label>HULL</label><b id="stat-hull">100%</b></div>
      <div class="stat"><label>SOL</label><b id="stat-sol">1 / 40</b></div>
      <div class="stat"><label>PIAGAM</label><b id="stat-charters">0 / 9</b></div>
    </div>
  </div>
  <div id="mission-line"><b>MENANG</b> — 9/9 Piagam terstempel sebelum Sol 40 &nbsp;·&nbsp; <b>KALAH</b> — Sol 40 tiba atau Hull 0%</div>
  <div id="panel-left">
    <div id="why-panel"><h2>MENGAPA RUTE INI?</h2><div id="why-body"><p class="muted">Klik sebuah situs di peta atau di daftar bawah untuk melihat hitungannya.</p></div></div>
    <div id="site-list"><h2>SITUS SURVEI — 9</h2><div id="site-rows"></div></div>
  </div>
  <div id="panel-right">
    <h2>SHIP'S LOG — ${SHIP_NAME}</h2>
    <div id="log-entries"></div>
  </div>
  <div id="panel-bottom">
    <div id="charters"><h2>THE NINE CHARTERS</h2><div id="charter-chips"></div><div id="charter-summary"></div></div>
    <div id="actions">
      <button id="btn-fly" class="primary">TERBANG (F)</button>
      <button id="btn-home">PULANG (R)</button>
      <button id="btn-shop">TOKO (B)</button>
      <button id="btn-help">BANTUAN (H)</button>
      <button id="btn-sound">SUARA: ON</button>
      <button id="btn-tow" class="danger hidden">DEREK DARURAT</button>
    </div>
  </div>
  <div id="scan-overlay" class="hidden">
    <div class="scan-box">
      <h2>MEMINDAI: <span id="scan-site">—</span></h2>
      <p class="scan-hint">TAHAN <b>SPASI</b> atau tahan tombol di bawah untuk menahan jarum di zona hijau.</p>
      <div class="scan-label">JARUM SINYAL — tahan di zona hijau</div>
      <div id="scan-dial"><div id="scan-band"></div><div id="scan-needle"></div></div>
      <div class="scan-label">PROGRES PINDAI — <span id="scan-data">penemuan tercatat saat 100%</span></div>
      <div id="scan-bar"><div id="scan-fill"></div></div>
      <div id="scan-pct">0%</div>
      <button id="btn-scan-hold">TAHAN UNTUK MEMINDAI</button>
    </div>
  </div>
  <div id="shop-modal" class="hidden">
    <div class="shop-box">
      <h2>TOKO STASIUN AKAR — UPGRADE KESTREL</h2>
      <p class="muted">Dibayar dengan Data yang sudah dibank. Data di kargo kapal harus didaratkan dulu.</p>
      <div id="shop-items"></div>
      <button id="btn-shop-close" class="primary">TUTUP TOKO</button>
    </div>
  </div>
  <div id="title-overlay">
    <div class="title-box">
      <h1>${GAME_TITLE}</h1>
      <p class="tagline">Memetakan Veyra Reach sebelum bintangnya mati.</p>
      <p>Bintang <b>${STAR_NAME}</b> runtuh. Dalam <b>${TOTAL_SOLS} sol</b> cahayanya padam selamanya.
      Kamu Kapten <b>Mara Ilves</b> dari kapal survei <b>${SHIP_NAME}</b>, berangkat dari <b>${STATION_NAME}</b>
      bersama ${CREW[1].name} dan ${CREW[2].name}, untuk memetakan <b>9 situs bernama</b> di tiga wilayah —
      dan menstempel <b>The Nine Charters</b> sebelum gelap.</p>
      <p>Plot rute, terbang, pindai, catat penemuan di Ship's Log, pulang untuk membank Data dan membeli upgrade.
      Bahan bakar dihitung per AU. Waktu dihitung per sol. Situs terjauh menuntut kapal yang lebih baik.</p>
      <p class="controls">KLIK situs untuk memilih · <b>F</b> terbang · <b>R</b> pulang · <b>B</b> toko · <b>SPASI</b> tahan saat memindai · drag untuk memutar peta · roda mouse untuk zoom</p>
      <button id="btn-start" class="primary big">MULAI SURVEI</button>
    </div>
  </div>
  <div id="end-overlay" class="hidden">
    <div class="title-box">
      <h1 id="end-title">—</h1>
      <p id="end-text">—</p>
      <p id="end-score">—</p>
      <button id="btn-restart" class="primary big">SURVEI LAGI</button>
    </div>
  </div>
  <div id="help-overlay" class="hidden">
    <div class="title-box small">
      <h2>BANTUAN — CARA BERMAIN</h2>
      <p><b>1.</b> Klik situs di peta atau daftar. Panel MENGAPA menunjukkan biaya pergi-pulang, sisa bahan bakar, waktu, bahaya, dan nilai Data per Bahan Bakar.</p>
      <p><b>2.</b> Tekan TERBANG. Tiba di situs, tahan SPASI agar jarum pindai tetap di zona hijau sampai 100%.</p>
      <p><b>3.</b> Penemuan masuk Ship's Log dan Piagam terstempel. Data masuk kargo — pulang ke Stasiun Akar untuk membank dan mengisi bahan bakar.</p>
      <p><b>4.</b> Beli upgrade di toko dengan Data yang sudah dibank: tangki lebih besar dan Mesin Ion menjangkau Outer Reach.</p>
      <p><b>5.</b> Menang: stempel 9 Piagam sebelum Sol 40. Kalah: Veyra padam di Sol 40, atau Hull Kestrel habis.</p>
      <p><b>Darurat:</b> bila bahan bakar tidak cukup untuk pulang, tombol DEREK DARURAT memanggil Stasiun Akar — kargo hilang, +2 Sol.</p>
      <button id="btn-help-close" class="primary">TUTUP</button>
    </div>
  </div>`;

  const $ = (id) => root.querySelector(`#${id}`);

  $('btn-start').addEventListener('click', () => cb.onStart());
  $('btn-restart').addEventListener('click', () => cb.onRestart());
  $('btn-fly').addEventListener('click', () => cb.onFly());
  $('btn-home').addEventListener('click', () => cb.onReturnHome());
  $('btn-shop').addEventListener('click', () => cb.onShop());
  $('btn-shop-close').addEventListener('click', () => cb.onCloseShop());
  $('btn-help').addEventListener('click', () => $('help-overlay').classList.remove('hidden'));
  $('btn-help-close').addEventListener('click', () => $('help-overlay').classList.add('hidden'));
  $('btn-sound').addEventListener('click', () => {
    const on = cb.onToggleSound();
    $('btn-sound').textContent = `SUARA: ${on ? 'ON' : 'OFF'}`;
  });
  $('btn-tow').addEventListener('click', () => cb.onEmergencyTow());
  const holdBtn = $('btn-scan-hold');
  holdBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); cb.onScanHold(true); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => holdBtn.addEventListener(ev, () => cb.onScanHold(false)));

  function renderSiteRows(state) {
    $('site-rows').innerHTML = SITES.map((s) => {
      const done = isSurveyed(state, s.id);
      const sel = state.selectedSiteId === s.id;
      const oneWay = Math.ceil((s.au - STATION_AU) * state.fuelPerAu);
      return `<button class="site-row ${sel ? 'selected' : ''} ${done ? 'done' : ''}" data-site="${s.id}">
        <span class="sr-name">${esc(s.name)}</span>
        <span class="sr-meta">${s.au.toFixed(1)} AU · ${oneWay} FUEL · ${s.data + state.scanBonus} DATA</span>
        <span class="sr-state">${done ? '✓ TERPETAKAN' : 'BELUM'}</span>
      </button>`;
    }).join('');
    root.querySelectorAll('.site-row').forEach((el) => {
      el.addEventListener('click', () => cb.onSelectSite(el.dataset.site));
    });
  }

  function renderWhy(state) {
    const body = $('why-body');
    // A "route" to the site the ship already orbits is not a route: show
    // the return-home maths instead.
    const id = state.selectedSiteId === state.location ? null : state.selectedSiteId;
    if (!id && state.location !== 'station') {
      // No site selected while away from home: show the return-home maths.
      const site = siteById(state.location);
      const au = distanceBetween(state, state.location, 'station');
      const fuel = fuelCostFor(state, au);
      const sols = solsForLeg(au);
      body.innerHTML = `
      <h3>PULANG KE ${esc(STATION_NAME.toUpperCase())}</h3>
      <p class="why-clue">Kestrel sedang di <b>${esc(site.name)}</b>. Hitungan pulang sebelum memilih situs berikutnya:</p>
      <table>
        <tr><td>Pulang</td><td>${au.toFixed(1)} AU × ${state.fuelPerAu.toFixed(1)} = <b>${fuel} Bahan Bakar</b></td></tr>
        <tr><td>Sisa</td><td><b>${state.fuel - fuel}</b> (sekarang ${state.fuel})</td></tr>
        <tr><td>Waktu</td><td><b>${sols} Sol</b> (tersisa ${TOTAL_SOLS - state.sol - sols + 1} Sol sesudahnya)</td></tr>
        <tr class="why-opt"><td>Kargo</td><td><b>${state.dataCargo} Data</b> — dibank saat berlabuh</td></tr>
      </table>
      ${state.fuel < fuel ? `<p class="warn">⛽ BAHAN BAKAR TIDAK CUKUP untuk pulang — pakai DEREK DARURAT.</p>` : ''}`;
      return;
    }
    if (!id) {
      body.innerHTML = '<p class="muted">Klik sebuah situs di peta atau di daftar bawah untuk melihat hitungannya.</p>';
      return;
    }
    const m = routeMath(state, id);
    const warnOut = !m.canAffordOut
      ? `<p class="warn">⛽ BAHAN BAKAR TIDAK CUKUP untuk berangkat (${m.outFuel} dibutuhkan, ${state.fuel} tersedia).</p>` : '';
    const warnBack = m.canAffordOut && !m.canAffordRoundTrip
      ? `<p class="warn">⚠ CADANGAN PULANG TIDAK CUKUP: sesudah tiba di ${esc(m.site.name)}, sisa ${state.fuel - m.outFuel} Bahan Bakar — pulang butuh ${m.backFuel}.</p>` : '';
    const compare = m.bestOther
      ? `<p class="why-compare">Nilai terbaik lain: <b>${esc(m.bestOther.site.name)}</b> ${m.bestOther.value.toFixed(2)} — ${m.dataPerFuel >= m.bestOther.value ? 'rute ini LEBIH HEMAT.' : 'rute ini LEBIH BOROS.'}</p>` : '';
    body.innerHTML = `
      <h3>${esc(m.site.name)} — ${esc(m.site.reach)}</h3>
      <p class="why-clue">${esc(m.site.clue)}</p>
      <table>
        <tr><td>Pergi</td><td>${m.outAu.toFixed(1)} AU × ${state.fuelPerAu.toFixed(1)} = <b>${m.outFuel} Bahan Bakar</b></td></tr>
        <tr><td>Pulang</td><td>${m.backAu.toFixed(1)} AU × ${state.fuelPerAu.toFixed(1)} = <b>${m.backFuel} Bahan Bakar</b></td></tr>
        <tr><td>Total</td><td><b>${m.totalFuel}</b> — sisa sesudah pulang: <b>${m.fuelAfter}</b></td></tr>
        <tr><td>Waktu</td><td>${m.outSols} pergi + ${1} pindai + ${m.backSols} pulang = <b>${m.totalSols} Sol</b> (sisa ${m.solsLeft} Sol)</td></tr>
        <tr><td>Bahaya</td><td><b>maks ${m.site.hazard}%</b> (Hull ${state.hull}%)</td></tr>
        <tr class="why-opt"><td>Nilai</td><td><b>${m.dataValue} ÷ ${m.totalFuel} = ${m.dataPerFuel.toFixed(2)} Data/Bahan Bakar</b></td></tr>
      </table>
      <p class="muted why-note">Stasiun Akar mengorbit di 0,6 AU — jarak tempuh = AU situs − 0,6.</p>
      ${compare}${warnOut}${warnBack}`;
  }

  function renderLog(state) {
    const entries = state.log.slice(-7);
    $('log-entries').innerHTML = entries.length === 0
      ? '<p class="muted">Belum ada penemuan. Ship\'s Log menunggu entri pertama Kestrel.</p>'
      : entries.map((e) => `<p><b>Sol ${e.sol} —</b> ${esc(e.text)}</p>`).join('');
    $('log-entries').scrollTop = $('log-entries').scrollHeight;
  }

  function renderCharters(state) {
    $('charter-chips').innerHTML = CHARTERS.map((c) => {
      const done = isSurveyed(state, c.siteId);
      return `<span class="chip ${done ? 'stamped' : ''}">${esc(c.name)}<br><small>${esc(c.siteName)}</small><br><b>${done ? '✓ STEMPEL' : '○'}</b></span>`;
    }).join('');
    // One-line summary used by the compact (<=900px) layout, where the
    // nine tiles no longer fit: same facts, one line of text.
    const stamped = CHARTERS.filter((c) => isSurveyed(state, c.siteId));
    $('charter-summary').textContent = stamped.length === 0
      ? `PIAGAM 0/9 — belum ada yang terstempel`
      : `PIAGAM ${stamped.length}/9 — ${stamped.map((c) => `✓ ${c.siteName}`).join(' · ')}`;
  }

  function renderShop(state) {
    $('shop-items').innerHTML = UPGRADES.map((u) => {
      const owned = state.upgradesOwned.includes(u.id);
      const locked = u.requires && !state.upgradesOwned.includes(u.requires);
      const afford = state.dataBanked >= u.price;
      const label = owned ? 'SUDAH DIBELI' : locked ? 'TERKUNCI' : afford ? `BELI — ${u.price} DATA` : `KURANG DATA (${u.price})`;
      return `<div class="shop-item">
        <div><b>${esc(u.name)}</b> — ${esc(u.effect)}</div>
        <button data-upgrade="${u.id}" ${owned || locked || !afford ? 'disabled' : ''}>${label}</button>
      </div>`;
    }).join('');
    root.querySelectorAll('[data-upgrade]').forEach((el) => {
      el.addEventListener('click', () => cb.onBuyUpgrade(el.dataset.upgrade));
    });
  }

  function render(state, scan) {
    $('stat-fuel').textContent = `${state.fuel}/${state.fuelCapacity}`;
    $('stat-fuel').className = state.fuel < 20 ? 'low' : '';
    $('stat-data').textContent = state.dataCargo > 0
      ? `${state.dataBanked} + ${state.dataCargo} kargo`
      : `${state.dataBanked}`;
    $('stat-hull').textContent = `${state.hull}%`;
    $('stat-hull').className = state.hull < 30 ? 'low' : '';
    $('stat-sol').textContent = `${Math.min(state.sol, TOTAL_SOLS)} / ${TOTAL_SOLS}`;
    $('stat-sol').className = state.sol > 34 ? 'low' : '';
    $('stat-charters').textContent = `${surveyedCount(state)} / 9`;
    renderSiteRows(state);
    renderWhy(state);
    renderLog(state);
    renderCharters(state);
    if (!$('shop-modal').classList.contains('hidden')) renderShop(state);
    const flying = state.phase === 'flying';
    $('btn-fly').disabled = flying || !state.selectedSiteId
      || state.selectedSiteId === state.location
      || (state.selectedSiteId && !routeMath(state, state.selectedSiteId).canAffordOut);
    $('btn-fly').textContent = flying ? 'TERBANG…' : 'TERBANG (F)';
    $('btn-home').disabled = flying || state.location === 'station';
    const stranded = state.location !== 'station' && state.phase === 'map'
      && state.fuel < Math.ceil(Math.abs(siteById(state.location).au - 0.6) * state.fuelPerAu);
    $('btn-tow').classList.toggle('hidden', !stranded);
    // Scan overlay follows the minigame.
    const scanning = state.phase === 'scanning' && scan.active;
    $('scan-overlay').classList.toggle('hidden', !scanning);
    // While scanning, the left panels (WHY + site list) step aside: the
    // scan is a focused minigame and the frame stays readable.
    document.body.classList.toggle('is-scanning', scanning);
    if (scanning) {
      // Compact frames get the site name only (the discovery is named in
      // the progress label and lands in the log at 100%).
      $('scan-site').textContent = window.innerWidth < 900
        ? siteById(scan.siteId).name
        : `${siteById(scan.siteId).name} — ${siteById(scan.siteId).discovery}`;
      $('scan-data').textContent = `${siteById(scan.siteId).data + state.scanBonus} Data tercatat saat 100%`;
      $('scan-needle').style.left = `${50 + scan.needle * 44}%`;
      $('scan-fill').style.width = `${Math.round(scan.progress * 100)}%`;
      $('scan-pct').textContent = `${Math.round(scan.progress * 100)}% — ${Math.abs(scan.needle) < 0.38 ? 'SINYAL TERKUNCI' : 'SINYAL LIAR — TAHAN!'}`;
    }
    if (state.phase === 'title') $('title-overlay').classList.remove('hidden');
    else $('title-overlay').classList.add('hidden');
    if (state.phase === 'over') {
      $('end-overlay').classList.remove('hidden');
      if (state.outcome === 'win') {
        $('end-title').textContent = 'VEYRA REACH TERPETAKAN';
        $('end-text').textContent = `Sembilan Piagam terstempel sebelum cahaya Veyra padam. Kapten Mara Ilves, Dara Voss dan Ren Okafor membawa pulang peta lengkap Reach — dan nama-nama yang takkan hilang.`;
      } else if (state.outcome === 'lost-hull') {
        $('end-text').textContent = 'Lambung Kestrel hancur saat memindai. Kru selamat, tapi survei berakhir di sini — Reach tetap gelap.';
        $('end-title').textContent = 'KESTREL HILANG';
      } else {
        $('end-text').textContent = `Sol 40 tiba dan Veyra padam. ${surveyedCount(state)} dari 9 situs sempat terpetakan — sisanya hilang bersama cahaya.`;
        $('end-title').textContent = 'VEYRA PADAM';
      }
      $('end-score').textContent = `Skor: ${state.dataBanked} Data × ${surveyedCount(state)} situs = ${state.score} · Piagam ${surveyedCount(state)}/9 · Sol ${Math.min(state.sol, TOTAL_SOLS)}/40`;
    } else {
      $('end-overlay').classList.add('hidden');
    }
  }

  return {
    render,
    openShop(state) { renderShop(state); $('shop-modal').classList.remove('hidden'); },
    closeShop() { $('shop-modal').classList.add('hidden'); },
    isShopOpen() { return !$('shop-modal').classList.contains('hidden'); },
  };
}
