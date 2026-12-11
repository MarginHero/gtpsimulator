import { MEMO_DECK_CONFIG, TICKET_DECK_CONFIG, buildDeck } from "../data/cards.js";

const MEMO_CARDS = buildDeck(MEMO_DECK_CONFIG);
const TICKET_CARDS = buildDeck(TICKET_DECK_CONFIG);

export const CARD_HANDLERS = {
  // === EFEK MEMO PAK BOSS M ===
  kpi_up: ({ player, helpers }) => helpers.addKpi(player, 1),
  reimburse: ({ player, helpers }) => { player.cash = helpers.roundHalf(player.cash + 5); },
  sp1: ({ player, helpers }) => helpers.sendToEvaluation(player),
  req_change: ({ player, helpers }) => {
    if (player.role !== "ba") player.pendingan = Math.min(3, player.pendingan + 1);
    else helpers.addLog("🛡️ BA Passive (Scope Control): Kebal Request Perubahan Mendadak!");
  },
  overload: ({ player, helpers }) => {
    player.singleDieTurns = 2;
    helpers.addLog(`📚 Kerjaan Nambah Mulu! ${player.name} hanya bisa lempar 1 dadu selama 2 giliran ke depan.`);
  },
  no_po: ({ gameState }) => { gameState.noPoTurnsLeft = 2; },
  backing: ({ player }) => { player.backingCards++; },
  goto_start: ({ player, helpers }) => {
    player.pos = 0;
    helpers.triggerPayrollAndStartChecks(player, [4, 4]);
  },
  meeting: ({ gameState }) => {
    gameState.meetingActiveCount = gameState.players.filter(p => !p.bankrupt).length;
  },
  promo: ({ player, helpers }) => {
    if (player.careerLevel < 4) player.careerLevel++;
    else player.cash = helpers.roundHalf(player.cash + 8);
  },
  demo: ({ player }) => {
    if (player.careerLevel > 1 && player.careerLevel < 4) player.careerLevel--;
  },
  thr: ({ player, helpers }) => { player.cash = helpers.roundHalf(player.cash + 10); },
  grant: ({ gameState, player }) => {
    const upgTile = gameState.board.find(t => t.ownerId === player.id && t.type === "prop" && t.phase < 3);
    if (upgTile) upgTile.phase++;
  },

  // === EFEK TICKET OPERASIONAL ===
  bug_high: ({ gameState, player }) => {
    const myProps = gameState.board.filter(t => t.ownerId === player.id && t.type === "prop").sort((a, b) => b.price - a.price);
    if (myProps[0]) myProps[0].bugs = Math.min(2, myProps[0].bugs + 1);
  },
  hotfix: ({ gameState, player }) => {
    const bugged = gameState.board.find(t => t.ownerId === player.id && t.bugs > 0);
    if (bugged) bugged.bugs--;
    else if (player.pendingan > 0) player.pendingan--;
  },
  urgent: ({ player, helpers }) => {
    if (player.role !== "support") helpers.payBankOrDebt(player, 4, "Komplain Klien VIP");
    else helpers.addLog("🛡️ Support Engineer kebal denda Komplain Klien VIP!");
  },
  deadline: ({ player, helpers }) => {
    player.pendingan = Math.min(3, player.pendingan + 1);
    player.cash = helpers.roundHalf(player.cash + 4);
  },
  escalate: ({ gameState, player }) => {
    const enemyProp = gameState.board.find(t => t.ownerId && t.ownerId !== player.id && t.type === "prop");
    if (enemyProp) enemyProp.bugs = Math.min(2, enemyProp.bugs + 1);
  },
  ddos: ({ gameState, player, helpers }) => {
    const count = gameState.board.filter(t => t.ownerId === player.id).length;
    if (count > 0) helpers.payBankOrDebt(player, helpers.roundHalf(count * 1.5), "Cloud Auto-Scaling DDoS");
  },
  pentest: ({ gameState, player, helpers }) => {
    if (player.cash >= 3) helpers.payBankOrDebt(player, 3, "Patching Pentest");
    else {
      const p = gameState.board.find(t => t.ownerId === player.id && t.type === "prop");
      if (p) p.bugs = Math.min(2, p.bugs + 1);
    }
  },
  zerobug: ({ player, helpers }) => {
    player.cash = helpers.roundHalf(player.cash + 5);
    helpers.addKpi(player, 1);
  },
  refactor_all: ({ player }) => {
    player.pendingan = Math.max(0, player.pendingan - 2);
  },
  warroom: ({ gameState, player, helpers }) => {
    gameState.players.forEach(other => {
      if (other.id !== player.id && !other.bankrupt && other.cash >= 2) {
        other.cash = helpers.roundHalf(other.cash - 2);
        player.cash = helpers.roundHalf(player.cash + 2);
      }
    });
  },
  rollback: ({ gameState, player }) => {
    const upg = gameState.board.find(t => t.ownerId === player.id && t.phase > 0);
    if (upg) upg.phase--;
  }
};

export function drawAndExecuteCard(gameState, player, deckType, helpers) {
  const deck = deckType === "memo" ? MEMO_CARDS : TICKET_CARDS;
  const card = deck[Math.floor(Math.random() * deck.length)];
  helpers.addLog(`🃏 [${deckType === "memo" ? "MEMO BOSS M" : "TICKET"}] ${card.title}: ${card.text}`);

  const handler = CARD_HANDLERS[card.id];
  if (handler) {
    handler({ gameState, player, card, helpers });
  }
}