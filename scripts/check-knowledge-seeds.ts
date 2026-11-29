/**
 * 辞書の運用型から出発点を組む処理（knowledgeSeeds）の検査（gcsim は使わない）。
 *   - 続きの出場（then）: 同じキャラが、間に別のキャラを挟んで 2 回出る形が組める
 *   - 同じ slot の続きは、use に結合する
 *   - 続きのない運用型は、これまでと同じ形
 *
 *   npm run check:knowledge-seeds
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const ks = await server.ssrLoadModule('/src/utils/rotationSearch/knowledgeSeeds.ts');
const cs = await server.ssrLoadModule('/src/utils/customStats.ts');

const master: any[] = JSON.parse(fs.readFileSync('src/data/characters_master_data.json', 'utf8'));
const weapons: any[] = JSON.parse(fs.readFileSync('src/data/weapons_master_data.json', 'utf8'));
const artifacts: any[] = JSON.parse(fs.readFileSync('src/data/artifacts_master_data.json', 'utf8'));
const mk = (n: string) => { const m = master.find(c => c.name === n); assert.ok(m, n); return { ...structuredClone(m), ...cs.defaultEquipmentFor(m.id, { weapons, artifacts }), customStats: cs.defaultCustomStatsFor(m.id) }; };
const [hutao, bennett, xiangling] = ['胡桃', 'ベネット', '香菱'].map(mk);
const party = [hutao, bennett, xiangling];
const arche = (role: string, slot: number, use: string[], extra: object = {}) => ({ name: 't', role, slot, use, evidence: 't', ...extra });
const shape = (s: any) => s.stints.map((x: any) => `${x.characterId}:${x.actions.map((a: any) => a.actionTypeId).join(',')}`).join(' | ') + `@${s.loopStartIndex}`;
const name = (id: string) => party.find(c => c.id === id)!.name;
const view = (seeds: any[]) => seeds.map(s => s.stints.map((x: any) => `${name(x.characterId)}[${x.actions.map((a: any) => String(a.actionTypeId).replace(/^\d+-[a-z]+_/, '')).join(',')}]`).join('→'));

// 続きなし: 従来どおり（ベネット E → 香菱 E → 胡桃 E,n×2）
const base = ks.knowledgeSeeds(party, {
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'], { fill: ['n'], fillRepeat: [2] })] },
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e'])] },
  [xiangling.id]: { archetypes: [arche('supporter', 20, ['e'])] },
});
assert.deepEqual(view(base), ['ベネット[e]→香菱[e]→胡桃[e]→胡桃[n,n]'], '続きなしは、従来の形');

// 続きあり: ベネット（slot 10 に E、slot 30 に Q）。香菱は slot 20。→ ベネット E → 香菱 E → ベネット Q → 胡桃
const two = ks.knowledgeSeeds(party, {
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'], { fill: ['n'], fillRepeat: [1] })] },
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e'], { then: [{ slot: 30, use: ['q'] }] })] },
  [xiangling.id]: { archetypes: [arche('supporter', 20, ['e'])] },
});
assert.deepEqual(view(two), ['ベネット[e]→香菱[e]→ベネット[q]→胡桃[e]→胡桃[n]'], '続きの出場は、間に別のキャラを挟んで組める');
// 出場は 4 つ（ベネットが 2 回）
assert.equal(two[0].stints.filter((s: any) => s.characterId === bennett.id).length, 2, 'ベネットは 2 回出る');

// 同じ slot の続きは、use に結合する
const merged = ks.knowledgeSeeds(party, {
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'])] },
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e'], { then: [{ slot: 10, use: ['q'] }] })] },
});
assert.deepEqual(view(merged), ['ベネット[e,q]→胡桃[e]'], '同じ slot の続きは、1 つの出場に結合');

// 同じ slot に別のキャラの出場があるときは、並べ替えを全部試す
const perm = ks.knowledgeSeeds(party, {
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'])] },
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e'], { then: [{ slot: 30, use: ['q'] }] })] },
  [xiangling.id]: { archetypes: [arche('supporter', 30, ['e'])] },
});
assert.deepEqual(new Set(view(perm)), new Set(['ベネット[e]→ベネット[q]→香菱[e]→胡桃[e]', 'ベネット[e]→香菱[e]→ベネット[q]→胡桃[e]']), '同じ slot の出場は、両方の順番を試す');
// 凸数の条件: 範囲の外の形は、出発点に使わない（凸数の未指定は、星 5 = 0 凸・星 4 = 6 凸）
const consBundle = {
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'], { constellation: { min: 2 } }), arche('attacker', 40, ['q'], { constellation: { max: 1 } })] },
};
const withCons = (n: number | undefined) => view(ks.knowledgeSeeds([{ ...hutao, constellation: n }], consBundle));
assert.deepEqual(withCons(0), ['胡桃[q]'], '0 凸は、max: 1 の形だけ');
assert.deepEqual(withCons(2), ['胡桃[e]'], '2 凸は、min: 2 の形だけ');
assert.deepEqual(withCons(undefined), ['胡桃[q]'], '凸数の未指定は、星 5 = 0 凸として扱う（胡桃は星 5）');
// 西風武器・元素付与の条件: requiresFavonius の形は、西風武器を装備しているか、元素付与（法器・完凸付与など）があるときだけ使う
const favBundle = {
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e', 'n'], { requiresFavonius: true }), arche('supporter', 10, ['e'])] },
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'])] },
};
assert.deepEqual(view(ks.knowledgeSeeds([{ ...bennett, constellation: 5, weaponId: '11405' }, hutao], favBundle)), ['ベネット[e]→胡桃[e]'], '西風以外の武器・元素付与なし（ベネット 5 凸）では requiresFavonius の形を除外');
assert.deepEqual(view(ks.knowledgeSeeds([{ ...bennett, constellation: 5, weaponId: '11401' }, hutao], favBundle)), ['ベネット[e,n]→胡桃[e]', 'ベネット[e]→胡桃[e]'], '西風武器を装備していれば requiresFavonius の形も使う');
assert.deepEqual(view(ks.knowledgeSeeds([{ ...bennett, constellation: 6, weaponId: '11405' }, hutao], favBundle)), ['ベネット[e,n]→胡桃[e]', 'ベネット[e]→胡桃[e]'], '元素付与状態（ベネット 6 凸）なら西風以外の武器でも N の形を捨てない');
assert.equal(new Set(base.map(shape)).size, base.length, '重複なし');

// 1. 祭礼武器あり／なしで requiresSacrificial 運用型が出し分けられること
const xingqiu = mk('行秋');
const sacBundle = {
  [xingqiu.id]: { archetypes: [arche('supporter', 10, ['q', 'e', 'e'], { requiresSacrificial: true }), arche('supporter', 10, ['e', 'q'])] },
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'])] },
};
const viewOf = (p: any[], seeds: any[]) => seeds.map(s => s.stints.map((x: any) => `${p.find(c => c.id === x.characterId)!.name}[${x.actions.map((a: any) => String(a.actionTypeId).replace(/^\d+-[a-z]+_/, '')).join(',')}]`).join('→'));
assert.deepEqual(viewOf([xingqiu, hutao], ks.knowledgeSeeds([{ ...xingqiu, weaponId: '11401' }, hutao], sacBundle)), ['行秋[e,q]→胡桃[e]'], '非祭礼時は requiresSacrificial を除外');
assert.deepEqual(viewOf([xingqiu, hutao], ks.knowledgeSeeds([{ ...xingqiu, weaponId: '11403' }, hutao], sacBundle)), ['行秋[q,e,e]→胡桃[e]', '行秋[e,q]→胡桃[e]'], '祭礼の剣装備時は requiresSacrificial を採用');

// 2. 龍殺し（TTDS 14302）装備の非アタッカーがアタッカー直前へ配置されること
const sucrose = mk('スクロース');
const ttdsParty = [{ ...sucrose, weaponId: '14302' }, bennett, hutao];
const ttdsBundle = {
  [sucrose.id]: { archetypes: [arche('supporter', 10, ['e'])] },
  [bennett.id]: { archetypes: [arche('supporter', 20, ['e', 'q'])] },
  [hutao.id]: { archetypes: [arche('attacker', 40, ['e'], { fill: ['n'], fillRepeat: [1] })] },
};
assert.deepEqual(viewOf(ttdsParty, ks.knowledgeSeeds(ttdsParty, ttdsBundle)), ['ベネット[e,q]→スクロース[e]→胡桃[e]→胡桃[n]'], '龍殺し持ちスクロースがベネットより後ろ・胡桃直前へ配置される');

// 3. 実知識辞書の凸数切替（胡桃 0/1凸、リオセスリ 0/1凸、ファルザン 0/6凸、申鶴 0/1凸）
const { KNOWLEDGE } = await server.ssrLoadModule('/src/masterdata/knowledge/characters.ts');
const fullBundle = Object.fromEntries(KNOWLEDGE.map((k: any) => [k.characterId, k]));
const hasArch = (c: any, p: any[], substr: string) => ks.applicableArchetypes(c, fullBundle, new Set(p.map(x => x.id)), p).some((a: any) => a.name.includes(substr));
assert.equal(hasArch({ ...hutao, constellation: 0 }, [hutao], '1凸定番'), false, '胡桃0凸では1凸定番(N2CD)が出ない');
assert.equal(hasArch({ ...hutao, constellation: 1 }, [hutao], '1凸定番'), true, '胡桃1凸では1凸定番(N2CD)が出る');
const wrio = mk('リオセスリ');
assert.equal(hasArch({ ...wrio, constellation: 0 }, [wrio], '1 凸'), false, 'リオセスリ0凸では1凸強化重撃が出ない');
assert.equal(hasArch({ ...wrio, constellation: 1 }, [wrio], '1 凸'), true, 'リオセスリ1凸では1凸強化重撃が出る');
const faruzan = mk('ファルザン');
const hasExactArch = (c: any, p: any[], exact: string) => ks.applicableArchetypes(c, fullBundle, new Set(p.map(x => x.id)), p).some((a: any) => a.name === exact);
assert.equal(hasExactArch({ ...faruzan, constellation: 0 }, [faruzan], 'Q（KQM）'), false, 'ファルザン0凸では6凸単体Qが出ない');
assert.equal(hasExactArch({ ...faruzan, constellation: 6 }, [faruzan], 'Q（KQM）'), true, 'ファルザン6凸では6凸単体Qが出る');
const shenhe = mk('申鶴');
assert.equal(hasArch({ ...shenhe, constellation: 0 }, [shenhe], '1凸2チャージ'), false, '申鶴0凸では1凸2チャージが出ない');
assert.equal(hasArch({ ...shenhe, constellation: 1 }, [shenhe], '1凸2チャージ'), true, '申鶴1凸では1凸2チャージが出る');

// 4. when 条件（maxSameElement / onlyElements / noOtherAttacker）と 0 件安全弁フォールバック
const mualani = mk('ムアラニ');
const yelan = mk('夜蘭');
const whenBundle = {
  [mualani.id]: { archetypes: [arche('attacker', 40, ['e', 'q']), arche('attacker', 40, ['e'], { when: { maxSameElement: 1 } })] },
  [bennett.id]: { archetypes: [arche('supporter', 10, ['e'], { when: { onlyElements: ['pyro', 'electro'] } })] },
  [xiangling.id]: { archetypes: [arche('attacker', 40, ['q'], { when: { noOtherAttacker: true } }), arche('subAttacker', 20, ['e', 'q'])] },
};
assert.equal(ks.applicableArchetypes(mualani, whenBundle, new Set([mualani.id, bennett.id]), [mualani, bennett]).length, 2, '単水では maxSameElement: 1 が有効');
assert.equal(ks.applicableArchetypes(mualani, whenBundle, new Set([mualani.id, yelan.id]), [mualani, yelan]).length, 1, '2水では maxSameElement: 1 が除外');
assert.equal(ks.applicableArchetypes(bennett, whenBundle, new Set([bennett.id, mualani.id]), [bennett, mualani]).length, 1, 'onlyElements 全除外時は安全弁でフォールバックする');
assert.equal(ks.applicableArchetypes(xiangling, whenBundle, new Set([xiangling.id, hutao.id]), [xiangling, hutao]).some((a: any) => a.role === 'attacker'), false, '専任アタッカー(胡桃)ありでは noOtherAttacker が除外される');
assert.equal(ks.applicableArchetypes(xiangling, whenBundle, new Set([xiangling.id, bennett.id]), [xiangling, bennett]).some((a: any) => a.role === 'attacker'), true, '専任アタッカーなしでは noOtherAttacker が維持される');

// 5. 祭礼武器（明示辞書・sacBase・汎用自動派生・低精錬R1抑制・ヒットフレーム無し除外）
const citlali = mk('シトラリ');
const kazuha = mk('楓原万葉');
const xingqiuSac = mk('行秋');
const kokomi = mk('珊瑚宮心海');
const sara = mk('九条裟羅');
assert.equal(ks.applicableArchetypes({ ...citlali, weaponId: '14302' }, fullBundle, new Set([citlali.id]), [citlali]).some((a: any) => a.requiresSacrificial), false, 'シトラリ龍殺しでは祭礼2Eが出ない');
assert.equal(ks.applicableArchetypes({ ...citlali, weaponId: '14403' }, fullBundle, new Set([citlali.id]), [citlali]).some((a: any) => a.requiresSacrificial), true, 'シトラリ祭礼では祭礼2Eが出る');
assert.equal(ks.applicableArchetypes({ ...kazuha, weaponId: '11407' }, fullBundle, new Set([kazuha.id]), [kazuha]).some((a: any) => a.requiresSacrificial), false, '万葉鉄蜂では祭礼2連落下が出ない');
assert.equal(ks.applicableArchetypes({ ...kazuha, weaponId: '11403' }, fullBundle, new Set([kazuha.id]), [kazuha]).some((a: any) => a.requiresSacrificial), true, '万葉祭礼では祭礼2連落下が出る');
assert.equal(ks.applicableArchetypes({ ...xingqiuSac, weaponId: '11401' }, fullBundle, new Set([xingqiuSac.id]), [xingqiuSac]).some((a: any) => a.requiresSacrificial), false, '行秋西風では祭礼2Eが出ない');
assert.equal(ks.applicableArchetypes({ ...xingqiuSac, weaponId: '11403' }, fullBundle, new Set([xingqiuSac.id]), [xingqiuSac]).some((a: any) => a.requiresSacrificial), true, '行秋祭礼では祭礼2Eが出る');

// 汎用自動派生（明示 requiresSacrificial なしでも祭礼装備で E→Q→E 等を合成、九条裟羅は hf=[] のため除外）
const yelanSacArch = ks.applicableArchetypes({ ...yelan, weaponId: '15403' }, fullBundle, new Set([yelan.id]), [yelan]);
assert.equal(yelanSacArch.some((a: any) => a.requiresSacrificial && a.use.filter((u: string) => u === 'e').length === 2), true, '夜蘭祭礼で汎用祭礼2Eが自動派生する');
const kokomiSacArch = ks.applicableArchetypes({ ...kokomi, weaponId: '14403' }, fullBundle, new Set([kokomi.id]), [kokomi]);
assert.equal(kokomiSacArch.some((a: any) => a.requiresSacrificial && a.use.filter((u: string) => u === 'e').length === 2), true, '心海祭礼で汎用祭礼2Eが自動派生する');
const saraSacArch = ks.applicableArchetypes({ ...sara, weaponId: '15403' }, fullBundle, new Set([sara.id]), [sara]);
assert.equal(saraSacArch.some((a: any) => a.requiresSacrificial), false, '九条裟羅は E ヒットフレーム無しの為、祭礼2Eを派生しない');

// sacBase: R5 では先頭3件以内に祭礼2Eシードが入り、R1 では先頭昇格しない
const sacPartyR5 = [hutao, { ...citlali, weaponId: '14403', weaponRefinementRank: 5 }];
const seedsR5 = ks.knowledgeSeeds(sacPartyR5, fullBundle, 30);
assert.ok(seedsR5.slice(0, 3).some((s: any) => s.stints.some((st: any) => st.characterId === citlali.id && st.actions.filter((a: any) => a.actionTypeId === `${citlali.id}_e`).length === 2)), 'R5祭礼は sacBase により先頭シードへ入る');
const sacPartyR1 = [hutao, { ...citlali, weaponId: '14403', weaponRefinementRank: 1 }];
const seedsR1 = ks.knowledgeSeeds(sacPartyR1, fullBundle, 30);
assert.equal(seedsR1[1]?.stints.some((st: any) => st.characterId === citlali.id && st.actions.filter((a: any) => a.actionTypeId === `${citlali.id}_e`).length === 2), false, 'R1祭礼は sacBase 最優先昇格を行わない');

console.log('OK: 続きの出場を含む出発点の組み立て');
await server.close();
