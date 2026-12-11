import { ROLES, CAREERS } from "../data/config.js";

export function handlePlayerAction(gameState, playerId, action, payload, engine) {
  if (gameState.ended) return;
  const p = gameState.players[gameState.turnIndex];

  // 1. Approval Over Kredit oleh pemilik aset (bukan pemain aktif)
  if (action === "RESPOND_OVER_CREDIT" && gameState.pendingOverCredit) {
    const req = gameState.pendingOverCredit;
    if (playerId !== req.sellerId) return;
    const buyer = engine.getPlayer(req.buyerId);
    const seller = engine.getPlayer(req.sellerId);
    const tile = gameState.board[req.tileId];
    if (payload.approve && buyer.cash >= req.offerAmount) {
      buyer.cash = engine.roundHalf(buyer.cash - req.offerAmount);
      seller.cash = engine.roundHalf(seller.cash + req.offerAmount);
      tile.ownerId = buyer.id;
      engine.addLog(`✅ ${seller.name} MENYETUJUI Over Kredit ${tile.name} ke ${buyer.name} seharga Rp ${req.offerAmount} Jt!`);
    } else {
      engine.addLog(`❌ ${seller.name} MENOLAK pengajuan Over Kredit ${tile.name}.`);
    }
    gameState.pendingOverCredit = null;
    gameState.turnPhase = "POST_LAND";
    return;
  }

  if (p.id !== playerId) return;

  // 2. Lempar Dadu
  if (action === "ROLL_DICE" && gameState.turnPhase === "PRE_ROLL") {
    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = p.singleDieTurns > 0 ? 0 : (Math.floor(Math.random() * 6) + 1);
    if (p.singleDieTurns > 0) {
      p.singleDieTurns--;
      engine.addLog(`📚 Efek Kerjaan Nambah Mulu (${p.singleDieTurns} giliran tersisa): ${p.name} hanya melempar 1 dadu.`);
    }
    engine.executeDiceRoll(p, d1, d2);
  }

  // 3. Pilih Dadu (Active Skill Full Stack Dev)
  else if (action === "CHOOSE_DICE" && gameState.turnPhase === "CHOOSE_DICE" && gameState.pendingDiceChoices) {
    const choice = gameState.pendingDiceChoices[payload.index];
    if (p.singleDieTurns > 0) p.singleDieTurns--;
    if (payload.index === 1) {
      p.pendingan = Math.min(3, p.pendingan + 1);
      engine.addLog(`⚠️ ${p.name} memilih lemparan dadu ke-2 dan mengambil +1 Pendingan Teknis!`);
    }
    gameState.pendingDiceChoices = null;
    gameState.turnPhase = "PRE_ROLL";
    engine.executeDiceRoll(p, choice[0], choice[1]);
  }

  // 4. Keluar Ruang Evaluasi / SP1
  else if (action === "PAY_EVAL_BAIL" && p.inEval && p.cash >= 5) {
    p.cash = engine.roundHalf(p.cash - 5);
    p.inEval = false;
    engine.addLog(`💸 ${p.name} menebus keluar cepat dari Ruang Evaluasi sebesar Rp 5 Jt.`);
  }
  else if (action === "USE_BACKING_CARD" && p.inEval && p.backingCards > 0) {
    p.backingCards--;
    p.inEval = false;
    engine.addLog(`🃏 ${p.name} menggunakan kartu Backing Orang Dalam dan langsung bebas dari SP1!`);
  }

  // 5. Ganti Profesi di START (Rp 8 Jt)
  else if (action === "CHANGE_ROLE" && p.canChangeRoleThisTurn && p.cash >= 8) {
    if (!ROLES[payload.newRole] || gameState.players.some(pl => pl.role === payload.newRole)) return;
    p.cash = engine.roundHalf(p.cash - 8);
    p.role = payload.newRole;
    p.canChangeRoleThisTurn = false;
    engine.addLog(`🔄 ${p.name} membayar Rp 8 Jt di START dan berganti profesi menjadi ${ROLES[payload.newRole].name}!`);
  }

  // 6. Beli Langsung (Tunai)
  else if (action === "BUY_CASH" && gameState.turnPhase === "POST_LAND") {
    const tile = gameState.board[p.pos];
    if (!tile.ownerId && tile.price && p.ious.length === 0) {
      const finalPrice = p.role === "ba" ? engine.roundHalf(tile.price * 0.85) : tile.price;
      if (p.cash >= finalPrice) {
        p.cash = engine.roundHalf(p.cash - finalPrice);
        tile.ownerId = p.id;
        engine.addLog(`🏢 ${p.name} membeli tunai ${tile.name} seharga Rp ${finalPrice} Jt${p.role === "ba" ? " (Cashback BA 15%)" : ""}!`);
      }
    }
  }

  // 7. Beli Kredit (DP 30% + 6x Cicilan)
  else if (action === "BUY_CREDIT" && gameState.turnPhase === "POST_LAND") {
    const tile = gameState.board[p.pos];
    if (!tile.ownerId && tile.price && p.ious.length === 0) {
      const dp = engine.roundHalf(tile.price * 0.30);
      const inst = engine.roundHalf(tile.price * 0.15);
      if (p.cash >= dp) {
        p.cash = engine.roundHalf(p.cash - dp);
        tile.ownerId = p.id;
        tile.credit = { remaining: 6, installmentAmount: inst, dpPaid: dp, totalPaid: dp };
        engine.addLog(`🏦 ${p.name} mengambil Kredit ${tile.name} (DP Rp ${dp} Jt + 6x Rp ${inst} Jt/bulan).`);
      }
    }
  }

  // 8. Beli Paksa (Hostile Takeover 150%)
  else if (action === "HOSTILE_TAKEOVER" && gameState.turnPhase === "POST_LAND") {
    const tile = gameState.board[p.pos];
    if (tile.ownerId && tile.ownerId !== p.id && tile.phase < 3 && tile.bugs === 0 && p.ious.length === 0) {
      const takeoverCost = engine.roundHalf(tile.price * 1.5);
      if (p.cash >= takeoverCost) {
        const oldOwner = engine.getPlayer(tile.ownerId);
        p.cash = engine.roundHalf(p.cash - takeoverCost);
        if (tile.credit) {
          const remainingBank = engine.roundHalf(tile.credit.remaining * tile.credit.installmentAmount);
          const sellerCut = Math.max(0, engine.roundHalf(takeoverCost - remainingBank));
          if (oldOwner) oldOwner.cash = engine.roundHalf(oldOwner.cash + sellerCut);
          tile.credit = null;
        } else if (oldOwner) {
          oldOwner.cash = engine.roundHalf(oldOwner.cash + takeoverCost);
        }
        tile.ownerId = p.id;
        engine.addLog(`⚔️ HOSTILE TAKEOVER! ${p.name} membeli paksa ${tile.name} seharga Rp ${takeoverCost} Jt!`);
      }
    }
  }

  // 9. Ajukan Over Kredit
  else if (action === "REQUEST_OVER_CREDIT" && gameState.turnPhase === "POST_LAND") {
    const tile = gameState.board[p.pos];
    if (tile.ownerId && tile.ownerId !== p.id && tile.credit && p.ious.length === 0) {
      const offer = tile.credit.totalPaid;
      if (p.cash >= offer) {
        gameState.pendingOverCredit = { buyerId: p.id, sellerId: tile.ownerId, tileId: tile.id, offerAmount: offer };
        gameState.turnPhase = "AWAIT_APPROVAL";
        engine.addLog(`📩 ${p.name} mengajukan Over Kredit ${tile.name} (Rp ${offer} Jt) — menunggu approval ${engine.getPlayer(tile.ownerId).name}.`);
      }
    }
  }

  // 10. Likuidasi / Jual Aset ke Pak Boss M
  else if (action === "LIQUIDATE_TILE") {
    const tile = gameState.board[payload.tileId];
    if (!tile || tile.ownerId !== p.id) return;
    let refund = 0;
    if (tile.credit) {
      refund = engine.roundHalf(tile.credit.totalPaid - tile.credit.dpPaid);
    } else {
      const upgSpent = tile.type === "prop" ? tile.phase * tile.upg : 0;
      refund = engine.roundHalf((tile.price + upgSpent) * 0.5);
    }
    p.cash = engine.roundHalf(p.cash + refund);
    tile.ownerId = null; tile.phase = 0; tile.bugs = 0; tile.credit = null;
    engine.addLog(`📉 Likuidasi Aset: ${p.name} menjual ${tile.name} ke Pak Boss M dan menerima Rp ${refund} Jt.`);
    engine.settleDebtsFromCash(p);
  }

  // 11. Upgrade Fase SDLC (SIT -> UAT -> Production)
  else if (action === "UPGRADE_TILE") {
    const tile = gameState.board[payload.tileId];
    if (!tile || tile.ownerId !== p.id || tile.type !== "prop" || tile.bugs > 0 || p.ious.length > 0) return;
    if (tile.phase >= 3 || (tile.credit && tile.phase >= 1)) return;
    if (gameState.noPoTurnsLeft > 0 && tile.phase >= 1) return;

    const canUpgradeWithoutSet = (p.role === "fullstack" && tile.phase < 2);
    if (!canUpgradeWithoutSet) {
      if (!engine.hasFullColorSet(p.id, tile.group) || !engine.isEvenUpgradeAllowed(tile)) return;
    }

    let cost = p.role === "techlead" ? engine.roundHalf(tile.upg * 0.8) : tile.upg;
    if (payload.useShortcut && p.pendingan < 3) {
      cost = Math.max(1, engine.roundHalf(cost - 3));
      p.pendingan++;
    }
    if (p.cash >= cost) {
      p.cash = engine.roundHalf(p.cash - cost);
      tile.phase++;
      const phaseNames = ["Dev", "SIT", "UAT", "Production"];
      engine.addLog(`🚀 ${p.name} upgrade ${tile.name} ke fase ${phaseNames[tile.phase]} (Biaya Rp ${cost} Jt).`);
    }
  }

  // 12. Remote Hotfix & Refactoring Mandiri
  else if (action === "HOTFIX_TILE") {
    const tile = gameState.board[payload.tileId];
    if (!tile || tile.ownerId !== p.id || tile.bugs <= 0) return;
    const cost = p.role === "support" ? 1.5 : 3;
    if (p.cash >= cost) {
      p.cash = engine.roundHalf(p.cash - cost);
      tile.bugs--;
      engine.addLog(`🔧 Remote Hotfix: ${p.name} membersihkan 1 Bug di ${tile.name} (Rp ${cost} Jt).`);
    }
  }
  else if (action === "REFACTOR_SELF") {
    if (p.pendingan > 0 && p.cash >= 5) {
      p.cash = engine.roundHalf(p.cash - 5);
      p.pendingan--;
      engine.addLog(`🧹 Refactoring: ${p.name} menghapus 1 Pendingan Teknis (Rp 5 Jt).`);
    }
  }

  // 13. Active Skill Profesi
  else if (action === "USE_SKILL") {
    if (p.careerLevel === 1 || p.skillCooldown > 0) return;
    p.skillCooldown = 2;

    if (p.role === "fullstack") {
      const makeRoll = () => p.singleDieTurns > 0
        ? [Math.floor(Math.random() * 6) + 1, 0]
        : [Math.floor(Math.random() * 6) + 1, Math.floor(Math.random() * 6) + 1];
      gameState.pendingDiceChoices = [makeRoll(), makeRoll()];
      gameState.turnPhase = "CHOOSE_DICE";
      engine.addLog(`⚡ Full Stack Skill (Overtime Crunch): ${p.name} melempar dadu 2x!`);
    } else if (p.role === "pm") {
      p.cash = engine.roundHalf(p.cash + 5);
      engine.addLog(`⚡ PM Skill (Budget Reallocation): ${p.name} menarik tunjangan Rp 5 Jt dari Pak Boss M!`);
    } else if (p.role === "ba") {
      p.baShieldActive = true;
      engine.addLog(`⚡ BA Skill (Requirement Freeze): Diskon sewa 50% aktif untuk kunjungan berikutnya!`);
    } else if (p.role === "techlead") {
      if (payload.targetType === "pendingan" && p.pendingan > 0) {
        p.pendingan--;
        engine.addLog(`⚡ Tech Lead Skill (Tech Refactor): Menghapus 1 Pendingan Teknis gratis!`);
      } else if (payload.targetTileId !== undefined) {
        const t = gameState.board[payload.targetTileId];
        if (t && t.ownerId === p.id && t.bugs > 0) {
          t.bugs--;
          engine.addLog(`⚡ Tech Lead Skill (Tech Refactor): Menghapus 1 Bug di ${t.name} gratis!`);
        }
      }
    } else if (p.role === "qa" || p.role === "support") {
      const target = gameState.board[payload.targetTileId];
      if (target && target.ownerId && target.ownerId !== p.id && target.type === "prop" && target.bugs < 2) {
        if (p.role === "support" && payload.fromTileId !== undefined) {
          const src = gameState.board[payload.fromTileId];
          if (src && src.ownerId === p.id && src.bugs > 0) src.bugs--;
        }
        target.bugs++;
        engine.addLog(`⚡ ${ROLES[p.role].name} Skill: Menempelkan 1 Bug ke ${target.name} milik ${engine.getPlayer(target.ownerId).name}!`);
      }
    }
  }

  // 14. Akhiri Giliran
  else if (action === "END_TURN" && gameState.turnPhase === "POST_LAND") {
    p.canChangeRoleThisTurn = false;
    if (gameState.doublesCount > 0 && !p.inEval) {
      gameState.turnPhase = "PRE_ROLL";
      engine.addLog(`🎲 ${p.name} mendapat giliran lempar ulang karena dadu Double!`);
    } else {
      gameState.doublesCount = 0;
      gameState.turnPhase = "PRE_ROLL";
      let nextIdx = (gameState.turnIndex + 1) % gameState.players.length;
      while (gameState.players[nextIdx].bankrupt) {
        nextIdx = (nextIdx + 1) % gameState.players.length;
      }
      gameState.turnIndex = nextIdx;
    }
  }
}