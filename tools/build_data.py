import json,re,random,sys,os
sys.path.insert(0,os.path.dirname(__file__))
from words_new import *
from verbs import VERBS
from kanji import KANJI, WORD_KANJI
import grammar
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
old=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'words_v1.json')))  # уроки 1–3 + часы (как было)
KJ=re.compile(r'[\u4e00-\u9fff々]')
def kana_of(w):
    k=w['reading'] if KJ.search(w['jp']) else w['jp']
    return re.sub(r'[～〜（）()＋]|neg|～を','',k).strip()
words=[];seen={}
def add(jp,reading,ru,lesson,**kw):
    w=dict(jp=jp,reading=reading,ru=ru,lesson=lesson,**kw)
    key=(kana_of(w))
    if key in seen:
        o=seen[key]
        # тот же kana, но другое значение (いる быть / いる нуждаться, ～と) — оставляем отдельно
        if o['ru'].split(',')[0].split(';')[0].strip()!=ru.split(',')[0].split(';')[0].strip() and not ru.startswith(o['ru'][:6]):
            if lesson in ('Презентации',) or key in ('いる','きる','とき'):
                pass
            else:
                o.setdefault('also',[]); 
                if lesson not in o['also'] and lesson!=o['lesson']: o['also'].append(lesson)
                return
        else:
            o.setdefault('also',[])
            if lesson not in o['also'] and lesson!=o['lesson']: o['also'].append(lesson)
            return
    words.append(w);seen.setdefault(key,w)
for w in old['words']:
    w=dict(w); words.append(w); seen.setdefault(kana_of(w),w)
def rows(s): return [l.split('|') for l in s.strip().splitlines()]
for k,j,r in rows(L4): add(j or k, k if j else '', r, 'Урок 4')
for k,j,r in rows(WEEK): add(j,k,r,'Дни и месяцы')
for i,k in enumerate(DAYS,1): add(f'{i}日',k,f'{i}-е число','Дни и месяцы',kind='day')
for i,k in enumerate(MONTHS): add(f'{KNUM[i]}月',k,MRU[i],'Дни и месяцы',kind='month')
for k,j,r in rows(TIMEW): add(j or k, k if j else '', r, 'Дни и месяцы')
kanji=[]
for k in KANJI:
    reading='／'.join(k['on']+k['kun'])
    words.append(dict(jp=k['jp'],reading=reading,ru=k['ru'],lesson='Кандзи',kind='kanji',on=k['on'],kun=k['kun'],examples=k['examples']))
    kanji.append(k)
for k,j,r,les in rows(PRES): add(j or k, k if j else '', r, 'Презентации')
# verbs
U2I=dict(zip('うくぐすつぬぶむる','いきぎしちにびみり'))
def conj(kana,g):
    if g==3:
        st={'くる':'き','する':'し'}.get(kana[-2:]); base=kana[:-2]+st
    elif g==2: base=kana[:-1]
    else: base=kana[:-1]+U2I[kana[-1]]
    return dict(masu=base+'ます',masen=base+'ません',mashita=base+'ました',masendeshita=base+'ませんでした')
verbs=[]
for k,j,r,g,note,src in rows(VERBS):
    v=dict(dict=k,kanji=j,ru=r,group=int(g),note=note,src=src,**conj(k,int(g)))
    if k=='ある': v['plain_neg']='ない'
    if k=='いる' and g=='2': v['plain_neg']='いない'
    verbs.append(v)
# translation distractors
E=r'(?=[。、？\s]|$)'
P=r'(?<=[^\s])(?<!^こ)(?<!^そ)(?<!^あ)(?<!^ど)(?<! こ)(?<! そ)(?<! あ)(?<! ど)'
SW=[(r'ませんでした'+E,'ました'),(r'(?<!せん)ました'+E,'ませんでした'),(r'ません'+E,'ます'),(r'(?<!し)ます'+E,'ません'),(r'(?<!せん)ました'+E,'ます'),(r'ませんでした'+E,'ません'),
    (r'あります'+E,'います'),(r'います'+E,'あります'),(r'ありません'+E,'いません'),(r'いません'+E,'ありません'),(r'(?<!せん)でした'+E,'です'),(r'じゃなかったです','じゃないです'),
    (r'じゃないです','でした'),(P+r'も(?= )','は'),(r'ですか','です'),(r'ですか','じゃないですか'),(r'(?<!ない)(?<!った)です。','でした。'),(r'(?<!ない)(?<!った)です。','じゃないです。'),(r'(?<!ない)(?<!った)です。','ですか。'),
    (r'(?<!せん)ます。','ました。'),(r'(?<!せん)ます。','ませんか。'),(r'ません。','ませんでした。'),(r'ません。','ませんか。'),(P+r'の(?= )','を'),(P+r'の(?= )','と'),(P+r'は(?= )','を'),
    (r'にも(?= )','にを'),(r'でも(?= )','で'),(P+r'を(?= )','に'),(P+r'で(?= )','に'),(P+r'に(?= )','を')]
def okd(s,t): return all(s.count(x)==t.count(x) for x in ('この ','その ','あの ','どの '))
def distract1(s):
    r=[]
    for a,b in SW:
        for m in re.finditer(a,s):
            t=s[:m.start()]+b+s[m.end():]
            if t!=s and t not in r and okd(s,t): r.append(t)
    return r
def distract(s,rng):
    outs=[];
    for a,b in SW:
        ms=list(re.finditer(a,s))
        if ms:
            m=rng.choice(ms); t=s[:m.start()]+b+s[m.end():]
            if t!=s and t not in outs and okd(s,t): outs.append(t)
    rng.shuffle(outs)
    if len(outs)<3:
        for o in list(outs):
            for t in distract1(o):
                if t!=s and t not in outs and len(outs)<3 and okd(s,t): outs.append(t)
    return outs[:3]
rng=random.Random(7)
for t in grammar.T:
    for it in t['tr']:
        it['o']=distract(it['jp'],rng)
        if len(it['o'])<3: print('WARN few distractors',it)
# кандзи-написание для слов, у которых в словарике только кана (jp не трогаем — id прогресса = lesson|jp)
for w in words:
    if w.get('kind')=='kanji' or KJ.search(w['jp']): continue
    kj=WORD_KANJI.get(w['jp'])
    if kj: w['kanji']=kj
lessons=['Урок 1','Урок 2','Урок 3','Часы и минуты','Урок 4','Дни и месяцы','Кандзи','Презентации']
out=dict(v=3,lessons=lessons,words=words,verbs=verbs,grammar=grammar.T,kanji=kanji)
json.dump(out,open(os.path.join(ROOT,'data.json'),'w'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print(len(words),Counter(w['lesson'] for w in words))
print('verbs',len(verbs),'kanji',len(kanji),'with spelling',sum(1 for w in words if w.get('kanji')),'topics',len(grammar.T),'quiz',sum(len(t['quiz']) for t in grammar.T),'tr',sum(len(t['tr']) for t in grammar.T))
print('dupes merged:',[(w['jp'],w['also']) for w in words if w.get('also')])
