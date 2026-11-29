/**
 * ローテーション自動探索の、候補の生成と CT 違反の除去の検査（gcsim は使わない）。
 *   - 候補ごとに、アタッカーが 1 人以上いる・出場のキャラが編成の中にいる・アクション ID がそのキャラのもの
 *   - 同じ入力は、同じ候補（乱数を使わない）
 *   - 評価（evaluateCandidates）を通った候補は、CT 違反などの警告が 0 件
 *   - 役割の割り当て: 複数の役割を持つキャラは、割り当てが増える。アタッカーのない組み合わせは出ない
 *
 *   npm run check:rotation-search
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
import { useNodeGcsim } from './gcsim-node.ts';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const cand = await server.ssrLoadModule('/src/utils/rotationSearch/candidates.ts');
const ev = await server.ssrLoadModule('/src/utils/rotationSearch/evaluate.ts');
const search = await server.ssrLoadModule('/src/utils/rotationSearch/search.ts');
const calc = await server.ssrLoadModule('/src/utils/rotationCalculator.ts');
const bgc = await server.ssrLoadModule('/src/utils/gcsim/buildGcsimConfig.ts');
const cs = await server.ssrLoadModule('/src/utils/customStats.ts');

const master: any[] = JSON.parse(fs.readFileSync('src/data/characters_master_data.json', 'utf8'));
const weapons: any[] = JSON.parse(fs.readFileSync('src/data/weapons_master_data.json', 'utf8'));
const artifacts: any[] = JSON.parse(fs.readFileSync('src/data/artifacts_master_data.json', 'utf8'));
const party = ['胡桃', '香菱', 'ベネット', '行秋'].map(n => {
  const m = master.find(c => c.name === n);
  assert.ok(m, `${n} がマスターにない`);
  return { ...structuredClone(m), ...cs.defaultEquipmentFor(m.id, { weapons, artifacts }), customStats: cs.defaultCustomStatsFor(m.id) };
});
const roles: Record<string, string[]> = Object.fromEntries(party.map(c => [c.id, c.roles ?? []]));

// 割り当て
const assignments = cand.roleAssignments(party, roles);
assert.ok(assignments.length >= 1, '割り当てがある');
for (const a of assignments) assert.ok(Object.values(a).includes('attacker'), 'アタッカーが 1 人以上');
const multi = cand.roleAssignments(party, { ...roles, [party[1].id]: ['attacker', 'subAttacker'] });
const single = cand.roleAssignments(party, { ...roles, [party[1].id]: ['attacker'] });
assert.ok(multi.length > single.length, '複数の役割を持つキャラがいると、割り当てが増える');
// サブアタッカーだけのキャラは、単独のアタッカーにした割り当てもできる（ほかの人はアタッカーではなくなる）
const subOnly = cand.roleAssignments(party, { [party[0].id]: ['attacker'], [party[1].id]: ['subAttacker'], [party[2].id]: ['supporter'], [party[3].id]: ['supporter'] });
assert.ok(subOnly.some(x => x[party[1].id] === 'attacker' && x[party[0].id] !== 'attacker'), 'サブアタッカーを単独のアタッカーにした割り当てがある');
assert.ok(subOnly.every(x => Object.values(x).includes('attacker')), 'どの割り当てにも、アタッカーがいる');
for (const a of cand.roleAssignments(party, { [party[0].id]: ['supporter'] })) assert.ok(Object.values(a).includes('attacker'), 'アタッカーの役割を持つキャラがいなくても、誰かをアタッカーにする');

// 候補
const a = cand.generateCandidates(party, roles);
const b = cand.generateCandidates(party, roles);
assert.ok(a.length > 100, `候補が十分ある（${a.length}）`);
assert.deepEqual(a.map((c: any) => c.label), b.map((c: any) => c.label), '同じ入力は同じ候補');
assert.equal(new Set(a.map((c: any) => c.label)).size, a.length, '同じ並びの候補はない');
const ids = new Set(party.map(c => c.id));
for (const c of a) {
  assert.ok(c.stints.length >= 1);
  for (const s of c.stints) {
    assert.ok(ids.has(s.characterId), '出場のキャラは編成の中');
    for (const x of s.actions) assert.ok(x.actionTypeId.startsWith(`${s.characterId}_`), 'アクションはそのキャラのもの');
  }
  assert.ok(c.stints.some((s: any) => c.assignment[s.characterId] === 'attacker'), '出場にアタッカーがいる');
}
const thinned = cand.generateCandidates(party, roles, { maxCandidates: 50 });
assert.equal(thinned.length, 50, '上限で間引く');

// 評価: 通った候補に CT 違反などがない
const r = ev.evaluateCandidates(party, a, {});
assert.ok(r.scored.length > 0, '残る候補がある');
assert.equal(r.scored.length + r.rejected, a.length);
for (let i = 1; i < r.scored.length; i++) assert.ok(r.scored[i - 1].score >= r.scored[i].score, 'スコアの高い順');
const again = ev.evaluateCandidates(party, r.scored.map((s: any) => s.candidate), {});
assert.equal(again.rejected, 0, '通った候補を、もう一度評価しても、捨てられない');

// プリセットの計算量順
const { quick, standard, thorough } = search.SEARCH_PRESETS;
assert.ok(quick.keep1 < standard.keep1 && standard.keep1 < thorough.keep1, 'keep1 は quick < standard < thorough');
assert.ok(quick.keep2 < standard.keep2 && standard.keep2 < thorough.keep2, 'keep2 は quick < standard < thorough');
assert.ok((quick.refineBudget ?? 0) < (standard.refineBudget ?? 0) && (standard.refineBudget ?? 0) < (thorough.refineBudget ?? 0), 'refineBudget は quick < standard < thorough');
assert.deepEqual(search.DEFAULT_SEARCH_SETTINGS, standard, '既定設定は standard プリセット');

// 途中採用（shouldStopEarly）＆ 暫定1位・経過時間の進捗通知
await useNodeGcsim(server);
const kidx = JSON.parse(fs.readFileSync('public/knowledge/index.json', 'utf8')).chars;
const knowledge: Record<string, any> = Object.fromEntries(
  party.filter(c => kidx[c.id] && fs.existsSync(`public/knowledge/${kidx[c.id]}`))
    .map(c => [c.id, JSON.parse(fs.readFileSync(`public/knowledge/${kidx[c.id]}`, 'utf8'))])
);
let stopEarly = false;
let sawBestDps = false;
let sawElapsedMs = false;
const stopOutcome = await search.searchRotation({
  characters: party,
  roles,
  weapons,
  artifacts,
  settings: { ...quick, keep1: 4, runs1: 1, refineBudget: 0, keep2: 4, runs2: 2 },
  switchDelay: 0.5,
  defHalt: true,
  cores: 2,
  knowledge,
  seedsOnly: true,
  shouldStopEarly: () => stopEarly,
  onProgress: (p: any) => {
    if (typeof p.bestDps === 'number' && p.bestDps > 0) {
      sawBestDps = true;
      stopEarly = true;
    }
    if (typeof p.elapsedMs === 'number' && p.elapsedMs >= 0) {
      sawElapsedMs = true;
    }
  },
});
if (stopOutcome.status !== 'ok') console.error('stopOutcome:', stopOutcome);
assert.equal(stopOutcome.status, 'ok', 'shouldStopEarly でも ok で返る');
assert.equal(stopOutcome.stoppedEarly, true, 'stoppedEarly: true が設定される');
assert.ok(stopOutcome.results.length >= 1, '暫定結果が 1 件以上返る');
assert.ok(sawBestDps, 'onProgress で bestDps が通知される');
assert.ok(sawElapsedMs, 'onProgress で elapsedMs が通知される');

// 多様性枠（orderKeyOf / noCancelKeyOf / selectWithDiversity）
const makeCand = (id: string, stints: Array<[string, string[]]>, loopStartIndex = 0) => ({
  id,
  stints: stints.map(([cid, acts], si) => ({
    id: `${id}_s${si}`,
    characterId: cid,
    actions: acts.map((a, ai) => ({ id: `${id}_a${si}_${ai}`, actionTypeId: `${cid}_${a}`, type: a === 'dash' ? 'dash' : a === 'jump' ? 'jump' : 'skill', name: a, shortName: a, duration: 1 })),
  })),
  loopStartIndex,
});
const cA1 = makeCand('a1', [['A', ['e', 'dash']], ['B', ['e', 'q']]]);
const cA1Clone = makeCand('a1d', [['A', ['e']], ['B', ['e', 'q', 'jump']]]); // cA1 と同一 noCancelKey
const cA2 = makeCand('a2', [['A', ['e', 'q']], ['B', ['e', 'q']]]); // cA1 と同一 orderKey、別 noCancelKey
const cA3 = makeCand('a3', [['A', ['e', 'n']], ['B', ['e', 'q']]]); // cA1 と同一 orderKey（3件目）
const cB1 = makeCand('b1', [['B', ['e', 'q']], ['A', ['e']]]); // 別 orderKey
assert.equal(search.orderKeyOf(cA1), search.orderKeyOf(cA2), '同じ出場順は同一 orderKey');
assert.notEqual(search.orderKeyOf(cA1), search.orderKeyOf(cB1), '異なる出場順は別 orderKey');
assert.equal(search.noCancelKeyOf(cA1), search.noCancelKeyOf(cA1Clone), 'dash/jump 差のみは同一 noCancelKey');
assert.notEqual(search.noCancelKeyOf(cA1), search.noCancelKeyOf(cA2), '別行動は別 noCancelKey');

const picked = search.selectWithDiversity([cA1, cA1Clone, cA2, cA3, cB1], {
  limit: 3, maxPerOrder: 2, maxPerNoCancel: 1,
  orderKeyOf: search.orderKeyOf, noCancelKeyOf: search.noCancelKeyOf, dedupKeyOf: (c: any) => c.id,
});
assert.deepEqual(picked.map((c: any) => c.id), ['a1', 'a2', 'b1'], '1位を保ちつつ noCancelKey クローン除去・同一 orderKey 上限で別 orderKey を選出');

// Pass 2 フォールバック補充: 別 orderKey が少ないときは limit まで補充される
const fallbackPicked = search.selectWithDiversity([cA1, cA1Clone, cA2, cA3], {
  limit: 4, maxPerOrder: 2, maxPerNoCancel: 1,
  orderKeyOf: search.orderKeyOf, noCancelKeyOf: search.noCancelKeyOf, dedupKeyOf: (c: any) => c.id,
});
assert.equal(fallbackPicked.length, 4, '別出場順が足りない場合は Pass 2 で limit 件まで補充される');
assert.equal(fallbackPicked[0].id, 'a1', 'フォールバック時も 1 位は変わらない');

// useOptions 祭礼サポーター: 祭礼装備時は E×2+Q が生成され、非祭礼時は抑止される
const cit = master.find(c => c.name === 'シトラリ');
assert.ok(cit, 'シトラリがマスターにある');
const sacCit = { ...structuredClone(cit), ...cs.defaultEquipmentFor(cit.id, { weapons, artifacts }), weaponId: '14403', customStats: cs.defaultCustomStatsFor(cit.id) };
const nonSacCit = { ...structuredClone(cit), ...cs.defaultEquipmentFor(cit.id, { weapons, artifacts }), weaponId: '14302', customStats: cs.defaultCustomStatsFor(cit.id) };
const sacCands = cand.generateCandidates([party[0], sacCit], { [party[0].id]: ['attacker'], [cit.id]: ['supporter'] }, { maxCandidates: 5000, switchDelay: 0.5 });
const nonSacCands = cand.generateCandidates([party[0], nonSacCit], { [party[0].id]: ['attacker'], [cit.id]: ['supporter'] }, { maxCandidates: 5000, switchDelay: 0.5 });
const hasE2Q = (list: any[]) => list.some(c => c.stints.some((s: any) => s.characterId === cit.id && s.actions.filter((a: any) => a.actionTypeId === `${cit.id}_e`).length === 2 && s.actions.some((a: any) => a.actionTypeId === `${cit.id}_q`)));
assert.equal(hasE2Q(sacCands), true, '祭礼サポーターは E×2+Q 候補を生成できる');
assert.equal(hasE2Q(nonSacCands), false, '非祭礼サポーターは E×2+Q 候補を生成しない');

// holdTune 近傍生成: 保持時間ステップ(@sec)がある時のみ生成され、無い時は 0 件
const sayuM = master.find(c => c.name === '早柚');
assert.ok(sayuM, '早柚がマスターにある');
const sayuC = { ...structuredClone(sayuM), ...cs.defaultEquipmentFor(sayuM.id, { weapons, artifacts }), customStats: cs.defaultCustomStatsFor(sayuM.id) };
const sayuHoldStint = cand.stintOf(sayuC, ['q', 'e_hold@7.0'], 'sayu_h');
assert.ok(sayuHoldStint, '早柚 e_hold@7.0 が作れる');
const sayuCand = { id: 'sh', label: 'sayu', assignment: { [sayuC.id]: 'supporter' }, targetSeconds: 0, stints: [sayuHoldStint], loopStartIndex: 0 };
const holdNeighbors = cand.neighborsOf([sayuC], sayuCand).filter((x: any) => x.op === 'holdTune');
assert.ok(holdNeighbors.length >= 4, '保持時間ステップがあれば holdTune 近傍が生成される');
assert.ok(holdNeighbors.some((x: any) => x.stints[0].actions.some((a: any) => a.duration === 7.5)), '+0.5s の holdTune が生成される');
const noHoldNeighbors = cand.neighborsOf(party, r.scored[0].candidate).filter((x: any) => x.op === 'holdTune');
assert.equal(noHoldNeighbors.length, 0, '保持時間ステップが無ければ holdTune 近傍は 0 件');

// loopOrderKeyOf / maxPerLoopOrder: lead 1 手違いのループ重複を圧縮
const lLeadX = makeCand('lx', [['X', ['e']], ['A', ['e']], ['B', ['q']]], 1);
const lLeadY = makeCand('ly', [['Y', ['e']], ['A', ['e']], ['B', ['q']]], 1);
const lNoLead = makeCand('ln', [['A', ['e', 'dash']], ['B', ['q']]], 0);
const lDiffLoop = makeCand('ld', [['B', ['q']], ['A', ['e']]], 0);
assert.equal(search.loopOrderKeyOf(lLeadX), search.loopOrderKeyOf(lLeadY), 'lead 違いでも loop 順が同じなら同一 loopOrderKey');
assert.equal(search.loopOrderKeyOf(lLeadX), search.loopOrderKeyOf(lNoLead), 'lead 有無でも loop 順が同じなら同一 loopOrderKey');
assert.notEqual(search.loopOrderKeyOf(lLeadX), search.loopOrderKeyOf(lDiffLoop), 'loop 順が違えば別 loopOrderKey');
const loopPicked = search.selectWithDiversity([lLeadX, lLeadY, lNoLead, lDiffLoop], {
  limit: 3, maxPerOrder: 2, maxPerLoopOrder: 2, maxPerNoCancel: 1,
  orderKeyOf: search.orderKeyOf, loopOrderKeyOf: search.loopOrderKeyOf, noCancelKeyOf: search.noCancelKeyOf, dedupKeyOf: (c: any) => c.id,
});
assert.deepEqual(loopPicked.map((c: any) => c.id), ['lx', 'ly', 'ld'], 'maxPerLoopOrder により lead 違いループ重複が抑えられ別ループが選出される');

// Part A: 特殊 CT リセット（嘉明 Q 中落下・エウルア/アルレッキーノ/万葉C1 Q）
const mkU = (n: string, cons?: number) => {
  const m = master.find(c => c.name === n)!;
  return { ...structuredClone(m), ...cs.defaultEquipmentFor(m.id, { weapons, artifacts }), ...(cons !== undefined ? { constellation: cons } : {}), customStats: cs.defaultCustomStatsFor(m.id) };
};
const gamingU = mkU('嘉明'); const xianyunU = mkU('閑雲'); const citU = mkU('シトラリ'); const benU = mkU('ベネット');
const gamingResU = calc.calculateRotation([gamingU, xianyunU, citU, benU], [
  cand.stintOf(benU, ['e', 'q'], 'ub0')!,
  cand.stintOf(xianyunU, ['e', 'hp', 'q'], 'ux0')!,
  cand.stintOf(citU, ['e', 'q'], 'uc0')!,
  cand.stintOf(gamingU, ['e', 'hp', 'q', 'e', 'hp', 'e', 'hp', 'e', 'hp', 'e', 'hp', 'e', 'hp'], 'ug0')!,
], { switchDelay: 0.5, loopStartIndex: 0, defHalt: true });
assert.equal(gamingResU.validationIssues.filter((v: any) => v.severity === 'error').length, 0, '嘉明 E hP Q (E hP)×5 の CT 違反が 0 件');

const eulaU = mkU('エウルア'); const raidenU = mkU('雷電将軍'); const fischlU = mkU('フィッシュル');
const eulaResU = calc.calculateRotation([eulaU, raidenU, fischlU, benU], [
  cand.stintOf(benU, ['e', 'q'], 'eb0')!,
  cand.stintOf(fischlU, ['q'], 'ef0')!,
  cand.stintOf(eulaU, ['e', 'q', 'n', 'n', 'n', 'n', 'e_hold', 'n', 'n', 'n', 'n'], 'ee0')!,
  cand.stintOf(raidenU, ['e', 'q', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca'], 'er0')!,
], { switchDelay: 0.5, loopStartIndex: 0, defHalt: true });
assert.equal(eulaResU.validationIssues.filter((v: any) => v.severity === 'error').length, 0, 'エウルア E Q N×4 hE の CT 違反が 0 件');

const arleU = mkU('アルレッキーノ');
const arleResU = calc.calculateRotation([arleU, benU, xianyunU, citU], [
  cand.stintOf(arleU, ['e', 'q', 'e'], 'ua0')!,
  cand.stintOf(benU, ['e', 'q'], 'ub1')!,
  cand.stintOf(citU, ['e', 'q'], 'uc1')!,
  cand.stintOf(xianyunU, ['e', 'hp', 'q'], 'ux1')!,
], { switchDelay: 0.5, loopStartIndex: 0, defHalt: true });
assert.equal(arleResU.validationIssues.filter((v: any) => v.severity === 'error' && v.characterId === arleU.id && !v.message.includes('ループ2周目')).length, 0, 'アルレッキーノ E Q E（1周目）の CT 違反が 0 件');

const kazC1U = mkU('楓原万葉', 1); const kazC0U = mkU('楓原万葉', 0);
const kazC1ResU = calc.calculateRotation([kazC1U, raidenU, fischlU, benU], [
  cand.stintOf(benU, ['e', 'q'], 'kb0')!,
  cand.stintOf(fischlU, ['q'], 'kf0')!,
  cand.stintOf(kazC1U, ['e', 'hp', 'q', 'e', 'hp'], 'kk1')!,
  cand.stintOf(raidenU, ['e', 'q', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca'], 'kr0')!,
], { switchDelay: 0.5, loopStartIndex: 0, defHalt: true });
const kazC0ResU = calc.calculateRotation([kazC0U, raidenU, fischlU, benU], [
  cand.stintOf(benU, ['e', 'q'], 'kb0')!,
  cand.stintOf(fischlU, ['q'], 'kf0')!,
  cand.stintOf(kazC0U, ['e', 'hp', 'q', 'e', 'hp'], 'kk0')!,
  cand.stintOf(raidenU, ['e', 'q', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca', 'n', 'n', 'n', 'ca'], 'kr0')!,
], { switchDelay: 0.5, loopStartIndex: 0, defHalt: true });
assert.equal(kazC1ResU.validationIssues.filter((v: any) => v.severity === 'error').length, 0, '万葉 C1 tE hP Q tE hP の CT 違反が 0 件');
assert.ok(kazC0ResU.validationIssues.filter((v: any) => v.severity === 'error').length >= 1, '万葉 C0 tE hP Q tE hP は CT 違反あり');

// Part B: 複数敵 (targetCount = 2, 3) の設定生成とキャッシュキー分離
const t1 = bgc.targetStatements([bgc.DEFAULT_ENEMY]);
const t2 = bgc.targetStatements([bgc.DEFAULT_ENEMY, bgc.DEFAULT_ENEMY]);
const t3 = bgc.targetStatements([bgc.DEFAULT_ENEMY, bgc.DEFAULT_ENEMY, bgc.DEFAULT_ENEMY]);
assert.equal(t1.length, 1); assert.equal(t2.length, 2); assert.equal(t3.length, 3);
const cfg1 = bgc.buildGcsimConfig({ characters: party, stints: r.scored[0].candidate.stints, loopStartIndex: 0, switchDelay: 0.5, defHalt: true, weapons, artifacts, loopIterations: 2, enemies: [bgc.DEFAULT_ENEMY] });
const cfg2 = bgc.buildGcsimConfig({ characters: party, stints: r.scored[0].candidate.stints, loopStartIndex: 0, switchDelay: 0.5, defHalt: true, weapons, artifacts, loopIterations: 2, enemies: [bgc.DEFAULT_ENEMY, bgc.DEFAULT_ENEMY] });
assert.notEqual(cfg1.config, cfg2.config, '敵 1 体と 2 体で gcsim 設定文が異なり sampleCache キーが分離される');

// Part C: 隔周 2 サイクル候補生成（交互 E/Q 対象ありで生成・非対象で 0 件）
const fischlCand = {
  id: 'fc', label: 'fc', assignment: { [fischlU.id]: 'subAttacker', [raidenU.id]: 'attacker' }, targetSeconds: 0, loopStartIndex: 0,
  stints: [cand.stintOf(fischlU, ['e'], 'f0')!, cand.stintOf(raidenU, ['e', 'q', 'n', 'n', 'n', 'ca'], 'r0')!],
};
const twoC = cand.twoCycleCandidates([fischlU, raidenU], fischlCand);
assert.equal(twoC.length, 1, 'フィッシュル入りでは交互 E/Q 2サイクル候補が生成される');
assert.equal(twoC[0].op, 'twoCycle');
assert.equal(twoC[0].stints.filter((s: any) => s.characterId === fischlU.id).length, 2, '2サイクルでフィッシュルが 2 回出る');
assert.equal(cand.twoCycleCandidates(party, r.scored[0].candidate).length, 0, '非対象編成では 2サイクル候補が 0 件');

// 暫定1位の計測回数(bestRuns)と verifyPool による多数回平均の反映
const progressLog: Array<{ phase: string; bestDps?: number; bestRuns?: number }> = [];
const verifyOutcome = await search.searchRotation({
  characters: party,
  roles,
  weapons,
  artifacts,
  settings: { ...quick, keep1: 2, runs1: 1, refineBudget: 0, keep2: 2, runs2: 4 },
  switchDelay: 0.5,
  defHalt: true,
  cores: 2,
  knowledge,
  seedsOnly: true,
  onProgress: (p: any) => {
    if (p.bestDps !== undefined) progressLog.push({ phase: p.phase, bestDps: p.bestDps, bestRuns: p.bestRuns });
  },
});
assert.equal(verifyOutcome.status, 'ok', 'verifyPool テストの探索が成功する');
assert.ok(progressLog.some(p => p.phase === 'quick' && p.bestRuns === 1), 'quick 中は bestRuns === 1 が通知される');
const lastVerifyP = [...progressLog].reverse().find(p => p.phase === 'verify' && p.bestRuns === 4);
assert.ok(lastVerifyP, 'verify 中は bestRuns === runs2(4) が通知される');
assert.ok(Math.abs((lastVerifyP!.bestDps ?? 0) - verifyOutcome.results[0].dps) < 1, 'verify 通知の bestDps が最終 1 位の多数回平均 DPS と一致する');

console.log(`OK: 割り当て ${assignments.length} 通り・候補 ${a.length} 個・評価を通った ${r.scored.length}/${a.length} 個・プリセット/途中採用/多様性枠OK`);
await server.close();
process.exit(0);
