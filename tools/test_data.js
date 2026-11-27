#!/usr/bin/env node
'use strict';
const assert = require('assert');
const path = require('path');
const DATA = require('../data.json');
const MERGE = require('../merge.js');
const SRS = require('../srs.js');
const QUIZ = require('../quiz.js');

const ids = w => w.lesson+'|'+w.jp;
const ks = DATA.kanji;
assert.equal(DATA.v, 3);
assert.ok(Array.isArray(ks) && ks.length===17, 'expected 17 kanji, got '+(ks&&ks.length));
const chars = ks.map(k=>k.jp).join('');
assert.equal(chars, '一二三四五六七八九十百千万円時目口');
for (const k of ks){
  assert.ok(k.ru && Array.isArray(k.on) && Array.isArray(k.kun) && Array.isArray(k.examples), k.jp+' incomplete');
  assert.ok(k.on.length || k.kun.length, k.jp+' has no readings');
}
const kWords = DATA.words.filter(w=>w.kind==='kanji');
assert.equal(kWords.length, 17);
for (const w of kWords){
  assert.equal(ids(w), 'Кандзи|'+w.jp);
  assert.ok(w.on && w.kun && w.examples);
}

// прогресс старых карточек (id = Кандзи|一) не должен потеряться при слиянии
const a = MERGE.empty();
a.prog['Кандзи|一'] = {box:4, seen:6, last:1_700_000_000_000, due:1_800_000_000_000};
a.prog['Урок 1|だいがく'] = {box:2, seen:3, last:1_700_000_000_100, due:1_700_100_000_000};
const b = MERGE.normalize({prog:{'Кандзи|二':{box:1,seen:1,last:1_700_000_000_200,due:1_700_050_000_000}}});
const m = MERGE.merge(a,b);
assert.ok(m.prog['Кандзи|一'] && m.prog['Кандзи|一'].box===4, 'lost 一 progress');
assert.ok(m.prog['Урок 1|だいがく'], 'lost だいがく progress');
assert.ok(m.prog['Кандзи|二'], 'lost incoming 二 progress');

const spelled = DATA.words.filter(w=>w.kanji);
assert.ok(spelled.length>=100, 'too few kanji spellings: '+spelled.length);
const dai = DATA.words.find(w=>w.jp==='だいがく');
assert.equal(dai.kanji, '大学');
const ike = DATA.words.find(w=>w.jp==='とけい');
assert.equal(ike.kanji, '時計');
assert.ok(SRS.checkAnswer(dai, 'だいがく'));
assert.ok(SRS.checkAnswer(dai, 'daigaku'));
assert.ok(SRS.checkAnswer(dai, '大学'), 'should accept kanji spelling');

const qs = new Set();
for (let i=0;i<80;i++){
  const list = QUIZ.make(DATA,{cats:['kanji'],lessons:DATA.lessons,count:20,typed:true});
  assert.ok(list.length>=8, 'kanji quiz too short: '+list.length);
  list.forEach(q=>{assert.equal(q.cat,'kanji'); qs.add(q.label);});
}
for (const need of ['Что значит кандзи?','Какой иероглиф?','Сколько это?','Запиши кандзи']){
  assert.ok([...qs].some(l=>l===need), 'missing question type: '+need+' in '+[...qs].join(' | '));
}
assert.ok([...qs].some(l=>/он-ёми|Он-ёми/i.test(l)), 'missing on-yomi questions: '+[...qs].join(' | '));
assert.ok([...qs].some(l=>/кун-ёми|Кун-ёми/i.test(l)), 'missing kun-yomi questions');

// слово с кандзи-подписью в HTML
const html = QUIZ.wordHTML(dai);
assert.ok(html.includes('だいがく') && html.includes('大学'), html);

console.log('ok —', ks.length, 'kanji,', spelled.length, 'spellings, quiz labels:', [...qs].join(' · '));
