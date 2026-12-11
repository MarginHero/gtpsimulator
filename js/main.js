import { ROLES, CAREERS, GROUP_COLORS } from "../data/config.js";
import { createInitialGameState, createEngine } from "./engine.js";
import { handlePlayerAction } from "./actions.js";
import { P2PNetwork } from "./network.js";

let gameState = createInitialGameState();
let engine = createEngine(gameState);

const net = new P2PNetwork({
  onStateUpdate: (state) => {
    if (state.started) renderGame();
    else renderLobby();
  },
  onActionReceived: (playerId, action, payload) => {
    handlePlayerAction(gameState, playerId, action, payload, engine);
    net.broadcast(gameState);
  },
  onConnectedStatus: (statusText, roomCode, isHost) => {
    document.getElementById("topStatus").textContent = statusText;
    document.getElementById("roomInfoBox").style.display = "block";
    document.getElementById("displayRoomCode").textContent = roomCode;
    if (isHost) {
      document.getElementById("hostSettings").style.display = "block";
      document.getElementById("btnStartGame").style.display = "block";
    }
  }
});

// Setup Role Dropdown
const roleSelect = document.getElementById("roleSelect");
Object.entries(ROLES).forEach(([k, v]) => {
  const opt = document.createElement("option");
  opt.value = k;
  opt.textContent = `${v.name} (Gaji Dasar: Rp ${v.baseSalary} Jt)`;
  roleSelect.appendChild(opt);
});
roleSelect.addEventListener("change", () => {
  document.getElementById("roleDesc").textContent = ROLES[roleSelect.value].desc;
});
document.getElementById("roleDesc").textContent = ROLES[roleSelect.value].desc;

// Lobby Event Listeners
document.getElementById("btnCreateRoom").onclick = () => {
  const name = document.getElementById("playerNameInput").value.trim() || "Host";
  net.createRoom(name, roleSelect.value, gameState);
};

document.getElementById("btnJoinRoom").onclick = () => {
  const name = document.getElementById("playerNameInput").value.trim() || "Pemain";
  const code = document.getElementById("roomCodeInput").value.trim().toUpperCase();
  if (!code) return alert("Masukkan Room Code!");
  net.joinRoom(name, roleSelect.value, code, (remoteState) => {
    gameState = remoteState;
    engine = createEngine(gameState);
    if (gameState.started) renderGame();
    else renderLobby();
  });
};

document.getElementById("btnCopyCode").onclick = () => {
  navigator.clipboard.writeText(gameState.roomCode);
  alert("Room Code disalin: " + gameState.roomCode);
};

document.getElementById("btnStartGame").onclick = () => {
  if (gameState.players.length < 2) return alert("Minimal 2 pemain untuk mulai!");
  const months = parseInt(document.getElementById("targetMonthsSelect").value);
  engine.startNewGame(months);
  net.broadcast(gameState);
};

// Static Action Buttons
document.getElementById("btnApproveOverCredit").onclick = () => net.sendAction("RESPOND_OVER_CREDIT", { approve: true });
document.getElementById("btnRejectOverCredit").onclick = () => net.sendAction("RESPOND_OVER_CREDIT", { approve: false });
document.getElementById("btnRefactor").onclick = () => net.sendAction("REFACTOR_SELF");
document.getElementById("btnUseBacking").onclick = () => net.sendAction("USE_BACKING_CARD");
document.getElementById("btnUseSkill").onclick = openSkillModal;
document.getElementById("btnChangeRole").onclick = openChangeRoleModal;

function renderLobby() {
  const list = document.getElementById("lobbyPlayersList");
  list.innerHTML = gameState.players.map((p, i) => `
    <div class="player-pill">
      <div><strong>${i + 1}. ${p.name}</strong> — <span style="color:${ROLES[p.role].color}">${ROLES[p.role].name}</span></div>
      <span class="badge">${p.id === gameState.roomCode ? "HOST" : "READY"}</span>
    </div>
  `).join("");
}

function getBoardCoords(index) {
  if (index <= 10) return { row: 11, col: 11 - index };
  if (index <= 20) return { row: 11 - (index - 10), col: 1 };
  if (index <= 30) return { row: 1, col: 1 + (index - 20) };
  return { row: 1 + (index - 30), col: 11 };
}

function renderGame() {
  document.getElementById("lobbyView").style.display = "none";
  document.getElementById("gameView").style.display = "block";

  document.getElementById("monthBadge").textContent = `Bulan ${gameState.currentMonth} / ${gameState.targetMonths === 999 ? "∞" : gameState.targetMonths}`;
  const globalBadge = document.getElementById("globalEffectBadge");
  if (gameState.noPoTurnsLeft > 0) {
    globalBadge.style.display = "inline-block";
    globalBadge.textContent = `🚫 Belum Nerima PO (${gameState.noPoTurnsLeft} putaran)`;
  } else if (gameState.meetingActiveCount > 0) {
    globalBadge.style.display = "inline-block";
    globalBadge.textContent = `⏸️ Meeting Boss M (Payroll ditahan s/d Petak 20)`;
  } else {
    globalBadge.style.display = "none";
  }

  document.getElementById("gameLogs").innerHTML = gameState.logs.map(l => `<div>${l}</div>`).join("");

  // Render 40 Petak
  const boardEl = document.getElementById("boardGrid");
  boardEl.querySelectorAll(".tile").forEach(el => el.remove());
  const phaseShort = ["DEV", "SIT", "UAT", "PROD"];

  gameState.board.forEach(tile => {
    const { row, col } = getBoardCoords(tile.id);
    const el = document.createElement("div");
    el.className = "tile";
    el.style.gridRow = row;
    el.style.gridColumn = col;
    if (tile.image) el.style.backgroundImage = `linear-gradient(rgba(15,23,42,0.72), rgba(15,23,42,0.85)), url('${tile.image}')`;
    el.onclick = () => inspectTile(tile.id);

    const owner = tile.ownerId ? engine.getPlayer(tile.ownerId) : null;
    if (owner) el.style.borderColor = ROLES[owner.role].color;

    const colorBar = tile.group ? `<div class="tile-color" style="background:${GROUP_COLORS[tile.group]}"></div>` : "";
    const statusStr = owner
      ? `<span style="color:${ROLES[owner.role].color}">${tile.type === "prop" ? phaseShort[tile.phase] : "OWN"}</span>`
      : (tile.price ? `Rp ${tile.price}J` : "");
    const bugStr = tile.bugs > 0 ? `🐞${tile.bugs}` : (tile.credit ? `💳${tile.credit.remaining}` : "");

    const pawnsHere = gameState.players.filter(p => !p.bankrupt && p.pos === tile.id)
      .map(p => `<div class="pawn" style="background:${ROLES[p.role].color}" title="${p.name}"></div>`).join("");

    el.innerHTML = `
      <div>${colorBar}<div class="tile-name">${tile.id}. ${tile.name}</div></div>
      <div>
        <div class="tile-meta"><span>${statusStr}</span><span>${bugStr}</span></div>
        <div class="pawns">${pawnsHere}</div>
      </div>
    `;
    boardEl.appendChild(el);
  });

  // Render Kontrol Giliran
  const curr = gameState.players[gameState.turnIndex];
  const isMyTurn = curr.id === net.myPeerId && !gameState.ended;
  document.getElementById("turnTitle").textContent = `Giliran: ${curr.name}`;
  document.getElementById("diceResultBadge").textContent = gameState.lastDice[1] > 0
    ? `🎲 ${gameState.lastDice[0]} + ${gameState.lastDice[1]}`
    : `🎲 ${gameState.lastDice[0]} (1 Dadu)`;

  const approvalBanner = document.getElementById("approvalBanner");
  if (gameState.pendingOverCredit && gameState.pendingOverCredit.sellerId === net.myPeerId) {
    const req = gameState.pendingOverCredit;
    approvalBanner.style.display = "block";
    document.getElementById("approvalText").textContent = `${engine.getPlayer(req.buyerId).name} mengajukan Over Kredit untuk ${gameState.board[req.tileId].name} sebesar Rp ${req.offerAmount} Jt. Setujui?`;
  } else {
    approvalBanner.style.display = "none";
  }

  const diceChoiceBanner = document.getElementById("diceChoiceBanner");
  if (isMyTurn && gameState.turnPhase === "CHOOSE_DICE" && gameState.pendingDiceChoices) {
    diceChoiceBanner.style.display = "block";
    const [c1, c2] = gameState.pendingDiceChoices;
    const fmt = (c) => c[1] > 0 ? `${c[0]}+${c[1]} (${c[0] + c[1]})` : `${c[0]} (1 Dadu)`;
    document.getElementById("diceChoiceBtns").innerHTML = `
      <button id="btnDice1" class="btn-success btn-sm">Pilihan 1: 🎲 ${fmt(c1)}</button>
      <button id="btnDice2" class="btn-warning btn-sm">Pilihan 2: 🎲 ${fmt(c2)} (+1 Pendingan)</button>
    `;
    document.getElementById("btnDice1").onclick = () => net.sendAction("CHOOSE_DICE", { index: 0 });
    document.getElementById("btnDice2").onclick = () => net.sendAction("CHOOSE_DICE", { index: 1 });
  } else {
    diceChoiceBanner.style.display = "none";
  }

  const actionsEl = document.getElementById("actionButtons");
  actionsEl.innerHTML = "";
  if (isMyTurn) {
    document.getElementById("turnHint").textContent = "Giliranmu! Lakukan aksi atau lempar dadu.";
    const tile = gameState.board[curr.pos];

    const addBtn = (label, cls, fn) => {
      const b = document.createElement("button");
      b.className = cls; b.textContent = label; b.onclick = fn;
      actionsEl.appendChild(b);
    };

    if (gameState.turnPhase === "PRE_ROLL") {
      addBtn(curr.singleDieTurns > 0 ? "🎲 Lempar 1 Dadu (Overload)" : "🎲 Lempar Dadu", "btn-success", () => net.sendAction("ROLL_DICE"));
      if (curr.inEval && curr.cash >= 5) {
        addBtn("Tebus SP1 (Rp 5 Jt)", "btn-warning", () => net.sendAction("PAY_EVAL_BAIL"));
      }
    } else if (gameState.turnPhase === "POST_LAND") {
      if (!tile.ownerId && tile.price && curr.ious.length === 0) {
        const cashPrice = curr.role === "ba" ? engine.roundHalf(tile.price * 0.85) : tile.price;
        const dpPrice = engine.roundHalf(tile.price * 0.30);
        if (curr.cash >= cashPrice) addBtn(`Beli Tunai (Rp ${cashPrice} Jt)`, "btn-success", () => net.sendAction("BUY_CASH"));
        if (curr.cash >= dpPrice) addBtn(`Kredit (DP Rp ${dpPrice} Jt)`, "btn-warning", () => net.sendAction("BUY_CREDIT"));
      } else if (tile.ownerId && tile.ownerId !== curr.id && curr.ious.length === 0) {
        const takeover = engine.roundHalf(tile.price * 1.5);
        if (tile.phase < 3 && tile.bugs === 0 && curr.cash >= takeover) {
          addBtn(`Beli Paksa (Rp ${takeover} Jt)`, "btn-danger", () => net.sendAction("HOSTILE_TAKEOVER"));
        }
        if (tile.credit && curr.cash >= tile.credit.totalPaid) {
          addBtn(`Ajukan Over Kredit (Rp ${tile.credit.totalPaid} Jt)`, "btn-warning", () => net.sendAction("REQUEST_OVER_CREDIT"));
        }
      }
      addBtn("Selesai Giliran ➔", "btn-secondary", () => net.sendAction("END_TURN"));
    }
  } else {
    document.getElementById("turnHint").textContent = `Menunggu ${curr.name} mengambil keputusan...`;
  }

  // Render Status Lokal
  const me = engine.getPlayer(net.myPeerId);
  if (me) {
    const roleCfg = ROLES[me.role];
    const avatarEl = document.getElementById("myRoleAvatar");
    if (roleCfg.image) { avatarEl.src = roleCfg.image; avatarEl.style.display = "block"; }
    else { avatarEl.style.display = "none"; }

    document.getElementById("myNameRole").textContent = `${me.name} (${roleCfg.name})`;
    document.getElementById("myCareerBadge").textContent = CAREERS[me.careerLevel - 1].name;
    document.getElementById("myCash").textContent = `Rp ${me.cash} Jt`;
    document.getElementById("myKpi").textContent = `${me.kpi} / 2`;
    document.getElementById("myPendingan").textContent = `${me.pendingan} / 3`;
    document.getElementById("myCooldown").textContent = me.careerLevel === 1 ? "Terkunci (Freelance)" : (me.skillCooldown === 0 ? "READY" : `${me.skillCooldown}x START`);
    document.getElementById("btnUseSkill").disabled = !isMyTurn || me.careerLevel === 1 || me.skillCooldown > 0;
    document.getElementById("btnRefactor").disabled = !isMyTurn || me.pendingan === 0 || me.cash < 5;
    document.getElementById("btnUseBacking").style.display = (isMyTurn && me.inEval && me.backingCards > 0) ? "inline-block" : "none";
    document.getElementById("btnChangeRole").style.display = (isMyTurn && me.canChangeRoleThisTurn && me.cash >= 8) ? "inline-block" : "none";

    const statusNotes = [];
    if (me.pendingSalaryAmount > 0) {
      statusNotes.push(`⏳ Gaji Tertahan: Rp ${me.pendingSalaryAmount} Jt (${me.payrollHeld ? "cair setelah Petak 20" : `cair di Petak ${me.freelanceDelaySteps}`})`);
    }
    if (me.singleDieTurns > 0) {
      statusNotes.push(`📚 Kerjaan Nambah Mulu: Hanya lempar 1 dadu (${me.singleDieTurns} giliran lagi)`);
    }
    document.getElementById("myPendingPayrollBox").textContent = statusNotes.join(" • ");

    document.getElementById("myDebtsBox").textContent = me.ious.length > 0
      ? "⚠️ Kasbon Aktif: " + me.ious.map(d => `Rp ${d.amount} Jt ke ${d.toName}`).join(", ")
      : "";
  }

  // Klasemen Pemain
  document.getElementById("playersList").innerHTML = gameState.players.map((p, idx) => `
    <div class="player-pill ${idx === gameState.turnIndex ? "active" : ""}" style="border-left-color:${ROLES[p.role].color}">
      <div>
        <strong>${p.name}</strong> ${p.bankrupt ? "(BANGKRUT)" : ""}
        <div style="font-size:0.75rem;color:var(--muted);">${ROLES[p.role].name} • ${CAREERS[p.careerLevel - 1].name}</div>
      </div>
      <div style="text-align:right;font-size:0.8rem;">
        <strong style="color:var(--success);">Rp ${p.cash} Jt</strong><br/>
        <span style="color:var(--muted);">KPI: ${p.kpi} | Pend: ${p.pendingan}</span>
      </div>
    </div>
  `).join("");

  // Cek Tampilan Akhir Permainan
  if (gameState.ended && gameState.endRankings) {
    const { winnerName, rankings } = gameState.endRankings;
    openModal("🏆 Hasil Audit Akhir Tahun Fiskal GTP", `
      <p style="margin-bottom:10px;"><strong>Pemenang Utama: ${winnerName}</strong></p>
      ${rankings.map((r, idx) => `<div style="padding:6px;background:#0f172a;border-radius:6px;margin-bottom:6px;">
        <strong>#${idx + 1} ${r.name} — Kekayaan Bersih: Rp ${r.netWorth} Jt</strong><br/>
        <span style="font-size:0.75rem;color:#94a3b8;">${r.detail}</span>
      </div>`).join("")}
    `, [], "");
  }
}

function inspectTile(tileId) {
  const tile = gameState.board[tileId];
  const me = engine.getPlayer(net.myPeerId);
  const owner = tile.ownerId ? engine.getPlayer(tile.ownerId) : null;
  const phaseNames = ["Development", "SIT (Lv 1)", "UAT (Lv 2)", "Production (Maks)"];

  let body = `<p><strong>Pemilik:</strong> ${owner ? owner.name : "Tersedia (Milik Pak Boss M)"}</p>`;
  if (tile.price) {
    const dp = engine.roundHalf(tile.price * 0.30);
    const inst = engine.roundHalf(tile.price * 0.15);
    body += `<p><strong>Harga Tunai:</strong> Rp ${tile.price} Jt | <strong>Skema Kredit:</strong> DP Rp ${dp} Jt + 6x Rp ${inst} Jt</p>`;
  }
  if (tile.type === "prop") {
    body += `<p><strong>Fase SDLC:</strong> ${phaseNames[tile.phase]} | <strong>Bug Aktif:</strong> ${tile.bugs}</p>`;
    body += `<p><strong>Tarif Sewa:</strong> Dev Rp ${tile.rent[0]}J | SIT Rp ${tile.rent[1]}J | UAT Rp ${tile.rent[2]}J | Prod Rp ${tile.rent[3]}J</p>`;
  }
  if (tile.credit) {
    body += `<p style="color:#fbbf24;"><strong>Status Kredit:</strong> Sisa ${tile.credit.remaining}x cicilan @ Rp ${tile.credit.installmentAmount} Jt (Terbayar: Rp ${tile.credit.totalPaid} Jt)</p>`;
  }

  const btns = [];
  if (me && owner && owner.id === me.id && gameState.players[gameState.turnIndex].id === me.id) {
    if (tile.bugs > 0) {
      const hfCost = me.role === "support" ? 1.5 : 3;
      btns.push({ label: `Remote Hotfix (Rp ${hfCost} Jt)`, cls: "btn-success", onClick: () => net.sendAction("HOTFIX_TILE", { tileId: tile.id }) });
    }
    if (tile.type === "prop" && tile.phase < 3 && tile.bugs === 0) {
      const upgCost = me.role === "techlead" ? engine.roundHalf(tile.upg * 0.8) : tile.upg;
      const shortcutCost = Math.max(1, engine.roundHalf(upgCost - 3));
      btns.push({ label: `Upgrade Normal (Rp ${upgCost} Jt)`, cls: "btn-warning", onClick: () => net.sendAction("UPGRADE_TILE", { tileId: tile.id, useShortcut: false }) });
      if (me.pendingan < 3) {
        btns.push({ label: `Shortcut Upgrade (Rp ${shortcutCost} Jt + 1 Pendingan)`, cls: "btn-danger", onClick: () => net.sendAction("UPGRADE_TILE", { tileId: tile.id, useShortcut: true }) });
      }
    }
    const liqVal = tile.credit
      ? engine.roundHalf(tile.credit.totalPaid - tile.credit.dpPaid)
      : engine.roundHalf((tile.price + (tile.type === "prop" ? tile.phase * tile.upg : 0)) * 0.5);
    btns.push({ label: `Jual / Likuidasi ke Boss M (Terima Rp ${liqVal} Jt)`, cls: "btn-secondary", onClick: () => net.sendAction("LIQUIDATE_TILE", { tileId: tile.id }) });
  }
  openModal(`[${tile.id}] ${tile.name}`, body, btns, tile.image);
}

function openSkillModal() {
  const me = engine.getPlayer(net.myPeerId);
  if (!me) return;

  if (["fullstack", "pm", "ba"].includes(me.role)) {
    net.sendAction("USE_SKILL");
    return;
  }

  if (me.role === "techlead") {
    const btns = [];
    if (me.pendingan > 0) {
      btns.push({ label: "Hapus 1 Pendingan Teknis", cls: "btn-warning", onClick: () => net.sendAction("USE_SKILL", { targetType: "pendingan" }) });
    }
    gameState.board.filter(t => t.ownerId === me.id && t.bugs > 0).forEach(t => {
      btns.push({ label: `Hapus Bug di ${t.name}`, cls: "btn-success", onClick: () => net.sendAction("USE_SKILL", { targetType: "bug", targetTileId: t.id }) });
    });
    openModal("⚡ Tech Lead: Tech Refactor", "<p>Pilih 1 masalah teknis yang ingin dihapus gratis:</p>", btns, "");
  } else if (me.role === "qa" || me.role === "support") {
    const enemyProps = gameState.board.filter(t => t.ownerId && t.ownerId !== me.id && t.type === "prop" && t.bugs < 2);
    const myBugged = gameState.board.find(t => t.ownerId === me.id && t.bugs > 0);
    const btns = enemyProps.map(t => ({
      label: `Pasang Bug di ${t.name} (${engine.getPlayer(t.ownerId).name})`,
      cls: "btn-danger",
      onClick: () => net.sendAction("USE_SKILL", { targetTileId: t.id, fromTileId: myBugged ? myBugged.id : undefined })
    }));
    openModal(`⚡ ${ROLES[me.role].name}: Target Proyek Lawan`, "<p>Pilih aset proyek lawan untuk dipasangi Bug:</p>", btns, "");
  }
}

function openChangeRoleModal() {
  const usedRoles = gameState.players.map(p => p.role);
  const available = Object.entries(ROLES).filter(([k]) => !usedRoles.includes(k));
  const btns = available.map(([k, v]) => ({
    label: v.name,
    cls: "btn-warning",
    onClick: () => net.sendAction("CHANGE_ROLE", { newRole: k })
  }));
  openModal("🔄 Ganti Profesi di START (Biaya Rp 8 Jt)", "<p>Pilih profesi yang masih tersedia:</p>", btns, "");
}

function openModal(title, htmlBody, buttons, imageUrl = "") {
  document.getElementById("modalTitle").textContent = title;
  const imgEl = document.getElementById("modalImage");
  if (imageUrl) { imgEl.src = imageUrl; imgEl.style.display = "block"; }
  else { imgEl.style.display = "none"; }

  document.getElementById("modalBody").innerHTML = htmlBody;
  const actionsContainer = document.getElementById("modalActions");
  actionsContainer.innerHTML = "";

  buttons.forEach(btn => {
    const b = document.createElement("button");
    b.className = btn.cls; b.textContent = btn.label;
    b.onclick = () => { btn.onClick(); closeModal(); };
    actionsContainer.appendChild(b);
  });

  const closeBtn = document.createElement("button");
  closeBtn.className = "btn-secondary"; closeBtn.textContent = "Tutup";
  closeBtn.onclick = closeModal;
  actionsContainer.appendChild(closeBtn);

  document.getElementById("modalBackdrop").classList.add("open");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.remove("open");
}