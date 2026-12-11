import { ROLES, CAREERS, BOARD_TEMPLATE } from "../data/config.js";
import { drawAndExecuteCard } from "./cardEffects.js";

export function createInitialGameState() {
  return {
    started: false, ended: false, roomCode: "",
    targetMonths: 12, currentMonth: 1, turnIndex: 0,
    turnPhase: "PRE_ROLL", lastDice: [0, 0], doublesCount: 0,
    noPoTurnsLeft: 0, meetingActiveCount: 0,
    pendingOverCredit: null, pendingDiceChoices: null,
    players: [], board: [], logs: [], endRankings: null
  };
}

export function createPlayerObj(id, name, roleKey) {
  return {
    id, name, role: roleKey, careerLevel: 1,
    cash: 75, kpi: 0, pendingan: 0, skillCooldown: 0,
    pos: 0, inEval: false, evalTries: 0,
    payrollHeld: false, freelanceDelaySteps: 0, pendingSalaryAmount: 0,
    baShieldActive: false, canChangeRoleThisTurn: false,
    singleDieTurns: 0, backingCards: 0, bankrupt: false,
    ious: []
  };
}

export function createEngine(gameState) {
  const roundHalf = (num) => Math.round(num * 2) / 2;
  const getPlayer = (id) => gameState.players.find(p => p.id === id);

  function addLog(msg) {
    const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    gameState.logs.unshift(`[${time}] ${msg}`);
    if (gameState.logs.length > 60) gameState.logs.pop();
  }

  function hasFullColorSet(playerId, group) {
    const groupTiles = gameState.board.filter(t => t.group === group);
    return groupTiles.length > 0 && groupTiles.every(t => t.ownerId === playerId);
  }

  function isEvenUpgradeAllowed(tile) {
    const groupTiles = gameState.board.filter(t => t.group === tile.group);
    const minPhase = Math.min(...groupTiles.map(t => t.phase));
    return tile.phase <= minPhase;
  }

  function calculateTileRent(tile, diceSum = 7) {
    if (!tile.ownerId) return 0;
    if (tile.type === "infra") {
      const count = gameState.board.filter(t => t.type === "infra" && t.ownerId === tile.ownerId).length;
      return [0, 2.5, 5, 10, 20][count] || 2.5;
    }
    if (tile.type === "util") {
      const count = gameState.board.filter(t => t.type === "util" && t.ownerId === tile.ownerId).length;
      return roundHalf((count >= 2 ? 1.0 : 0.4) * diceSum);
    }
    if (tile.type === "prop") {
      let baseRent = tile.rent[tile.phase];
      if (tile.phase === 0 && hasFullColorSet(tile.ownerId, tile.group)) baseRent *= 2;
      if (tile.bugs > 0) baseRent = roundHalf(baseRent * 0.5);
      return baseRent;
    }
    return 0;
  }

  function addKpi(player, amount) {
    player.kpi += amount;
    if (player.kpi >= 2 && player.careerLevel < 4) {
      player.kpi -= 2;
      player.careerLevel++;
      addLog(`🎉 ${player.name} mengumpulkan 2 Token KPI dan PROMOSI menjadi ${CAREERS[player.careerLevel - 1].name}!`);
    }
  }

  function sendToEvaluation(player) {
    player.pos = 10;
    player.inEval = true;
    player.evalTries = 0;
    gameState.doublesCount = 0;
    if (player.kpi > 0) {
      player.kpi--;
      addLog(`🚨 ${player.name} masuk Ruang Evaluasi / SP1! 1 Token KPI hangus.`);
    } else {
      addLog(`🚨 ${player.name} masuk Ruang Evaluasi / SP1 Pak Boss M!`);
    }
  }

  function settleDebtsFromCash(player) {
    while (player.ious.length > 0 && player.cash > 0) {
      const debt = player.ious[0];
      const creditor = getPlayer(debt.toId);
      const pay = Math.min(player.cash, debt.amount);
      player.cash = roundHalf(player.cash - pay);
      debt.amount = roundHalf(debt.amount - pay);
      if (creditor && !creditor.bankrupt) creditor.cash = roundHalf(creditor.cash + pay);
      addLog(`🧾 ${player.name} melunasi Kasbon Rp ${pay} Jt ke ${debt.toName}.`);
      if (debt.amount <= 0) player.ious.shift();
    }
  }

  function payBankOrDebt(player, amount, reason) {
    if (player.cash >= amount) {
      player.cash = roundHalf(player.cash - amount);
      addLog(`💳 ${player.name} membayar Rp ${amount} Jt (${reason}).`);
    } else {
      addLog(`⚠️ Kas ${player.name} tidak cukup untuk ${reason} (Rp ${amount} Jt), sisa kas disita!`);
      player.cash = 0;
    }
  }

  function triggerPayrollAndStartChecks(player, diceArr) {
    if (player.skillCooldown > 0) player.skillCooldown--;
    player.canChangeRoleThisTurn = true;

    const d1 = diceArr[0] || 1;
    const d2 = diceArr[1] || 0;
    const diceSum = d1 + d2;
    const lowestDie = d2 > 0 ? Math.min(d1, d2) : d1;

    const career = CAREERS[player.careerLevel - 1];
    const baseSal = ROLES[player.role].baseSalary;
    const legendAllowance = player.careerLevel === 4 ? 3 : 0;
    const grossSalary = roundHalf((baseSal * career.mult) + legendAllowance);

    if (gameState.meetingActiveCount > 0) {
      player.payrollHeld = true;
      player.pendingSalaryAmount = roundHalf(player.pendingSalaryAmount + grossSalary);
      gameState.meetingActiveCount--;
      addLog(`⏸️ Meeting Mendadak Pak Boss M! Gaji ${player.name} (Rp ${grossSalary} Jt) ditahan sampai melewati Petak 20 (WFC).`);
    } else if (player.careerLevel === 1) {
      player.freelanceDelaySteps = lowestDie;
      player.pendingSalaryAmount = roundHalf(player.pendingSalaryAmount + grossSalary);
      addLog(`⏳ Payroll Freelance (50% = Rp ${grossSalary} Jt) diproses! Cair setelah maju ${lowestDie} petak dari START.`);
    } else {
      player.cash = roundHalf(player.cash + grossSalary);
      addLog(`💵 Payroll cair! ${player.name} (${career.name}) menerima gaji Rp ${grossSalary} Jt${legendAllowance > 0 ? " (termasuk tunjangan Legend Rp 3 Jt)" : ""}.`);
    }

    settleDebtsFromCash(player);

    const creditTiles = gameState.board.filter(t => t.ownerId === player.id && t.credit);
    for (const t of creditTiles) {
      const inst = t.credit.installmentAmount;
      if (player.cash >= inst) {
        player.cash = roundHalf(player.cash - inst);
        t.credit.remaining--;
        t.credit.totalPaid = roundHalf(t.credit.totalPaid + inst);
        addLog(`🏦 ${player.name} bayar cicilan ${t.name} Rp ${inst} Jt (Sisa ${t.credit.remaining}x).`);
        if (t.credit.remaining <= 0) {
          t.credit = null;
          addLog(`✅ Kredit ${t.name} milik ${player.name} LUNAS 100%!`);
        }
      } else if (player.kpi > 0) {
        player.kpi--;
        addLog(`⚠️ ${player.name} nunggak cicilan ${t.name}, membakar 1 Token KPI untuk penangguhan 1 putaran!`);
      } else {
        const refund = roundHalf(t.credit.totalPaid - t.credit.dpPaid);
        player.cash = roundHalf(player.cash + refund);
        addLog(`💥 Gagal bayar cicilan! Aset ${t.name} disita Pak Boss M (refund cicilan Rp ${refund} Jt, DP hangus).`);
        t.ownerId = null; t.phase = 0; t.bugs = 0; t.credit = null;
      }
    }

    if (player.ious.length > 0 && !player.payrollHeld && player.freelanceDelaySteps === 0) {
      player.bankrupt = true;
      addLog(`☠️ ${player.name} dinyatakan BANGKRUT (Resign dari GTP) karena gagal melunasi Kasbon saat Payroll!`);
      gameState.board.forEach(t => {
        if (t.ownerId === player.id) { t.ownerId = null; t.phase = 0; t.bugs = 0; t.credit = null; }
      });
      checkEndGame();
      return;
    }

    if (player.pendingan > 0) {
      const auditRoll = Math.floor(Math.random() * 6) + 1;
      if (auditRoll <= player.pendingan) {
        player.pendingan--;
        const upgraded = gameState.board.filter(t => t.ownerId === player.id && t.phase > 0);
        if (upgraded.length > 0) {
          const target = upgraded[0];
          target.phase--;
          target.bugs = Math.min(2, target.bugs + 1);
          addLog(`🔥 SYSTEM CRASH! Dadu Audit (${auditRoll} ≤ ${player.pendingan + 1} Pendingan): ${target.name} turun 1 fase SDLC & kena 1 Bug!`);
        } else {
          addLog(`🔥 SYSTEM CRASH! Dadu Audit (${auditRoll}), beruntung ${player.name} belum punya aset ter-upgrade.`);
        }
      } else {
        addLog(`🛡️ Audit Teknis lolos! Dadu (${auditRoll} > ${player.pendingan} Pendingan Teknis).`);
      }
    }

    if (diceSum >= 8 && player.careerLevel < 4) {
      player.careerLevel++;
      addLog(`📈 Performance Review lolos (Dadu ${diceSum})! ${player.name} naik jabatan jadi ${CAREERS[player.careerLevel - 1].name}!`);
    }
  }

  function advancePlayer(player, steps, diceSum) {
    const oldPos = player.pos;
    const passedStart = (oldPos + steps >= 40);
    const newPos = (oldPos + steps) % 40;

    if (passedStart) {
      if (gameState.players.indexOf(player) === 0) {
        gameState.currentMonth++;
        if (gameState.noPoTurnsLeft > 0) gameState.noPoTurnsLeft--;
        if (gameState.currentMonth > gameState.targetMonths) {
          checkEndGame(true);
          return;
        }
      }
      triggerPayrollAndStartChecks(player, gameState.lastDice);
      if (player.bankrupt || gameState.ended) return;
    }

    player.pos = newPos;

    if (player.freelanceDelaySteps > 0 && newPos >= player.freelanceDelaySteps) {
      player.cash = roundHalf(player.cash + player.pendingSalaryAmount);
      addLog(`💸 Gaji Freelance tertunda sebesar Rp ${player.pendingSalaryAmount} Jt cair di Petak [${newPos}]!`);
      player.pendingSalaryAmount = 0;
      player.freelanceDelaySteps = 0;
      settleDebtsFromCash(player);
    }

    if (player.payrollHeld && ((oldPos < 20 && newPos >= 20) || (oldPos > newPos && newPos >= 20))) {
      player.cash = roundHalf(player.cash + player.pendingSalaryAmount);
      addLog(`☕ ${player.name} melewati WFC (Petak 20)! Gaji tertahan Rp ${player.pendingSalaryAmount} Jt akhirnya cair!`);
      player.pendingSalaryAmount = 0;
      player.payrollHeld = false;
      settleDebtsFromCash(player);
    }

    resolveLanding(player, diceSum);
  }

  function resolveLanding(player, diceSum) {
    const tile = gameState.board[player.pos];
    addLog(`🎲 ${player.name} mendarat di [${tile.id}] ${tile.name}.`);

    if (tile.type === "gotoeval") {
      sendToEvaluation(player);
      gameState.turnPhase = "POST_LAND";
      return;
    }
    if (tile.type === "wfc") {
      if (player.pendingan > 0) {
        player.pendingan--;
        addLog(`☕ WFC / Cuti Bersama: ${player.name} menghapus 1 Pendingan Teknis gratis!`);
      } else {
        const bugged = gameState.board.find(t => t.ownerId === player.id && t.bugs > 0);
        if (bugged) {
          bugged.bugs--;
          addLog(`☕ WFC / Cuti Bersama: 1 Bug di ${bugged.name} dibersihkan gratis!`);
        }
      }
      gameState.turnPhase = "POST_LAND";
      return;
    }
    if (tile.type === "tax") {
      payBankOrDebt(player, tile.amount, tile.name);
      gameState.turnPhase = "POST_LAND";
      return;
    }
    if (tile.type === "audit") {
      if (player.kpi > 0) {
        player.kpi--;
        addLog(`📋 Audit Efisiensi Pak Boss M: ${player.name} dipotong 1 Token KPI.`);
      } else {
        payBankOrDebt(player, 10, "Audit Efisiensi Pak Boss M");
      }
      gameState.turnPhase = "POST_LAND";
      return;
    }
    if (tile.type === "memo" || tile.type === "ticket") {
      drawAndExecuteCard(gameState, player, tile.type, engineApi);
      gameState.turnPhase = "POST_LAND";
      return;
    }

    if (tile.ownerId === player.id) {
      if (player.role === "pm") {
        player.cash = roundHalf(player.cash + 2);
        addLog(`🤝 PM Passive (Client Negotiation): ${player.name} dapat bonus Rp 2 Jt di proyek sendiri!`);
      }
      gameState.turnPhase = "POST_LAND";
    } else if (tile.ownerId && tile.ownerId !== player.id) {
      const owner = getPlayer(tile.ownerId);
      if (player.role === "qa" && tile.bugs > 0) {
        tile.bugs--;
        const bounty = Math.min(owner.cash, 3);
        owner.cash = roundHalf(owner.cash - bounty);
        player.cash = roundHalf(player.cash + bounty);
        addLog(`🐞 QA Bug Bounty! ${player.name} bebas sewa, dapat Rp ${bounty} Jt dari ${owner.name}, dan 1 Bug hilang!`);
      } else {
        let rent = calculateTileRent(tile, diceSum);
        if (player.baShieldActive) {
          rent = roundHalf(rent * 0.5);
          player.baShieldActive = false;
          addLog(`🛡️ BA Active Skill (Requirement Freeze): Sewa dipotong 50%!`);
        }
        if (rent > 0) {
          if (player.cash >= rent) {
            player.cash = roundHalf(player.cash - rent);
            owner.cash = roundHalf(owner.cash + rent);
            addLog(`💸 ${player.name} membayar sewa Rp ${rent} Jt kepada ${owner.name}.`);
          } else {
            const paid = player.cash;
            const unpaid = roundHalf(rent - paid);
            owner.cash = roundHalf(owner.cash + paid);
            player.cash = 0;
            player.ious.push({ toId: owner.id, toName: owner.name, amount: unpaid });
            addLog(`🧾 Kas kurang! ${player.name} bayar Rp ${paid} Jt dan mencatat Kasbon (IOU) Rp ${unpaid} Jt ke ${owner.name}.`);
          }
        }
      }
      gameState.turnPhase = "POST_LAND";
    } else {
      gameState.turnPhase = "POST_LAND";
    }
  }

  function executeDiceRoll(p, d1, d2) {
    const sum = d1 + d2;
    const isDouble = (d2 > 0 && d1 === d2);
    gameState.lastDice = [d1, d2];

    if (p.inEval) {
      p.evalTries++;
      if (isDouble) {
        p.inEval = false;
        addLog(`🎲 ${p.name} lempar DOUBLE (${d1}+${d2}) dan bebas dari Ruang Evaluasi!`);
        advancePlayer(p, sum, sum);
      } else if (p.evalTries >= 3) {
        p.inEval = false;
        payBankOrDebt(p, 2, "Denda Evaluasi Lemparan ke-3");
        addLog(`🔓 ${p.name} selesai menjalani 3 giliran Evaluasi, bayar Rp 2 Jt dan jalan ${sum} langkah.`);
        advancePlayer(p, sum, sum);
      } else {
        addLog(`🔒 ${p.name} gagal Double (${d1}${d2 > 0 ? "+" + d2 : ""}) di Ruang Evaluasi (Percobaan ${p.evalTries}/3).`);
        gameState.turnPhase = "POST_LAND";
      }
      return;
    }

    if (isDouble) {
      gameState.doublesCount++;
      if (gameState.doublesCount >= 3) {
        addLog(`🚨 ${p.name} melempar DOUBLE 3x berturut-turut!`);
        sendToEvaluation(p);
        gameState.turnPhase = "POST_LAND";
        return;
      }
      if (p.careerLevel < 4) {
        p.careerLevel++;
        addLog(`🎲 DOUBLE (${d1}+${d2})! ${p.name} langsung promosi menjadi ${CAREERS[p.careerLevel - 1].name}!`);
      }
    } else {
      gameState.doublesCount = 0;
    }

    advancePlayer(p, sum, sum);
  }

  function checkEndGame(timeUp = false) {
    const alive = gameState.players.filter(p => !p.bankrupt);
    let instantWinner = null;
    const colorGroups = ["brown", "lightblue", "pink", "orange", "red", "yellow", "green", "darkblue"];
    for (const p of alive) {
      const sets = colorGroups.filter(g => hasFullColorSet(p.id, g) && gameState.board.filter(t => t.group === g).every(t => t.phase >= 1 && t.bugs === 0));
      if (sets.length >= 3) instantWinner = p;
    }

    if (alive.length <= 1 || timeUp || instantWinner) {
      gameState.ended = true;
      const rankings = gameState.players.map(p => {
        if (p.bankrupt) return { name: p.name, netWorth: -999, detail: "Bangkrut / Resign" };
        let assetVal = 0, bugCount = 0;
        gameState.board.filter(t => t.ownerId === p.id).forEach(t => {
          bugCount += t.bugs;
          if (t.credit) assetVal += t.credit.totalPaid;
          else assetVal += t.price + (t.type === "prop" ? t.phase * t.upg : 0);
        });
        const iouTotal = p.ious.reduce((acc, d) => acc + d.amount, 0);
        const bugPenalty = bugCount * (p.role === "support" ? 1.5 : 3);
        const pendingPenalty = p.pendingan * 5;
        const careerBonus = p.careerLevel === 4 ? 15 : (p.careerLevel === 3 ? 5 : 0);
        const netWorth = roundHalf(p.cash + assetVal + careerBonus - iouTotal - bugPenalty - pendingPenalty);
        return { name: p.name, netWorth, detail: `Kas Rp ${p.cash}J + Aset Rp ${assetVal}J + Karier Rp ${careerBonus}J - Penalti Rp ${iouTotal + bugPenalty + pendingPenalty}J` };
      }).sort((a, b) => b.netWorth - a.netWorth);

      const winnerName = instantWinner ? `${instantWinner.name} (Monopoli 3 Set Warna!)` : rankings[0].name;
      gameState.endRankings = { winnerName, rankings };
      addLog(`🏆 PERMAINAN SELESAI! Pemenang: ${winnerName}!`);
    }
  }

  function startNewGame(targetMonths) {
    gameState.targetMonths = targetMonths;
    gameState.board = BOARD_TEMPLATE.map(t => ({ ...t, ownerId: null, phase: 0, bugs: 0, credit: null }));
    gameState.started = true;
    addLog(`Permainan dimulai! Target: ${targetMonths === 999 ? "Marathon" : targetMonths + " Bulan"}. Modal awal Rp 75 Jt.`);
  }

  const engineApi = {
    roundHalf, getPlayer, addLog, hasFullColorSet, isEvenUpgradeAllowed,
    calculateTileRent, addKpi, sendToEvaluation, settleDebtsFromCash,
    payBankOrDebt, triggerPayrollAndStartChecks, executeDiceRoll, startNewGame
  };

  return engineApi;
}