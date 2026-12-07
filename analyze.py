"""Normalize the supplied VK and Telegram exports. Build aggregate-only page data."""
import collections
import argparse
import datetime as dt
import json
import re
import statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MSK = dt.timezone(dt.timedelta(hours=3))
NAMES = ['Ильдан', 'Шарфик']
STOP = set('это как что так еще уже все мне меня тебе тебя есть нет да для или если там тут просто чтобы когда очень тоже было был будет про они она его при чем вот только даже надо можно себя без этот этой того такой где кто всё быть бы же на не из по за до от мы вы он я ты и а но с у в к о то ну ли уж'.split())

def flatten(value):
    return value if isinstance(value, str) else ''.join(v if isinstance(v, str) else v.get('text', '') for v in value)

def normalized(source, ident, timestamp, name, text, media, forwarded):
    return dict(source=source, id=ident, ts=int(timestamp), date=dt.datetime.fromtimestamp(int(timestamp), MSK).isoformat(), name=name, text=text, media=media, forwarded=forwarded)

def load_messages(telegram_path=None, vk_path=None):
    telegram = json.loads((telegram_path or ROOT.parent / 'result.json').read_text())
    vk = json.loads((vk_path or ROOT.parent / 'vk-chat-264575117.json').read_text())
    messages = []
    for x in telegram['messages']:
        if x['type'] != 'message':
            continue
        media = collections.Counter()
        for kind, field in [('voice_message','voice'), ('video_message','video'), ('sticker','stickers')]:
            if x.get('media_type') == kind:
                media[field] += 1
        media['voiceSeconds'] = x.get('duration_seconds', 0) if x.get('media_type') == 'voice_message' else 0
        media['photos'] = int('photo' in x)
        messages.append(normalized('tg', x['id'], x['date_unixtime'], x['from'], flatten(x['text']), dict(media), bool(x.get('forwarded_from'))))
    for x in vk['items']:
        media = collections.Counter()
        for a in x['attachments']:
            kind = a['type']
            if kind == 'audio_message':
                media['voice'] += 1
                media['voiceSeconds'] += a[kind].get('duration', 0)
            elif kind == 'sticker':
                media['stickers'] += 1
            elif kind == 'photo':
                media['photos'] += 1
        # out=1 is the export owner's account. The names are also confirmed by direct address in text.
        messages.append(normalized('vk', x['id'], x['date'], 'Ильдан' if x['out'] else 'Шарфик', x['text'], dict(media), bool(x['fwd_messages'])))
    messages.sort(key=lambda x: (x['ts'], x['source'], x['id']))
    assert len({(x['source'],x['id']) for x in messages}) == len(messages), 'Duplicate source IDs'
    assert set(x['name'] for x in messages) == set(NAMES)
    offsets = collections.Counter(int(dt.datetime.fromisoformat(x['date']).replace(tzinfo=dt.timezone.utc).timestamp())-int(x['date_unixtime']) for x in telegram['messages'])
    assert set(offsets) == {28800}, offsets
    return messages, telegram

def stats(messages):
    people = []
    responses = collections.defaultdict(list)
    starts3 = collections.Counter()
    starts6 = collections.Counter()
    # Response/return sequences stay inside each messenger, even for the combined view.
    for source in ['vk', 'tg']:
        stream = [x for x in messages if x['source'] == source]
        for a, b in zip(stream, stream[1:]):
            gap = b['ts'] - a['ts']
            if a['name'] != b['name'] and 0 <= gap <= 10800:
                responses[b['name']].append(gap)
            if gap > 10800:
                starts3[b['name']] += 1
            if gap > 21600:
                starts6[b['name']] += 1
    for name in NAMES:
        own = [x for x in messages if x['name'] == name]
        hours = [0]*24
        week = [0]*7
        words = collections.Counter()
        media = collections.Counter()
        for x in own:
            date = dt.datetime.fromisoformat(x['date'])
            hours[date.hour] += 1
            week[date.weekday()] += 1
            media.update(x['media'])
            if not x['forwarded'] and len(x['text']) < 1000:
                words.update(w for w in re.findall('[а-яё]{3,}',x['text'].lower()) if w not in STOP)
        rs = responses[name]
        people.append(dict(name=name,count=len(own),text=sum(bool(x['text']) for x in own),**{k:media[k] for k in ['voice','video','stickers','photos','voiceSeconds']},night=round(sum(hours[:6])/max(1,len(own))*100,1),hours=hours,week=week,words=words.most_common(8),median=statistics.median(rs) if rs else None,mean=round(statistics.mean(rs)) if rs else None,sample=len(rs),starts3=starts3[name],starts6=starts6[name]))
    months = collections.Counter(x['date'][:7] for x in messages)
    days = collections.Counter(x['date'][:10] for x in messages)
    gaps = sorted([(b['ts']-a['ts'],a['date'][:10],b['date'][:10],b['name']) for a,b in zip(messages,messages[1:])],reverse=True)
    return dict(count=len(messages),people=people,days=days.most_common(5),months=dict(sorted(months.items())),activeDays=len(days),gaps=gaps[:4],bySource=dict(collections.Counter(x['source'] for x in messages)),first=messages[0]['date'] if messages else None,last=messages[-1]['date'] if messages else None)


def build(telegram_path=None, vk_path=None):
    messages, telegram = load_messages(telegram_path, vk_path)
    years = sorted({x['date'][:4] for x in messages})
    result = dict(views={})
    for source in ['all','vk','tg']:
        selected = [x for x in messages if source == 'all' or x['source']==source]
        result['views'][source] = {year:stats([x for x in selected if year=='all' or x['date'].startswith(year)]) for year in ['all']+years}
    selection = {'vk':[191,437,488,804,1648,2481,2868,2934,3347,4695,6284,6466,7469,7470,7661,7789], 'tg':[66086,80785,153700,273069,273070,297509,438808,495268,534945,539325,539326,553108,568359]}
    result['quotes'] = [dict(source=x['source'],id=x['id'],date=x['date'][:10],ts=x['ts'],name=x['name'],text=x['text']) for x in messages if x['id'] in selection[x['source']]]
    # Exact same content/time/name across platforms is an ambiguity worth surfacing, not automatically merging.
    seen=collections.defaultdict(set)
    for x in messages:
        if x['text'].strip():seen[(x['ts'],x['name'],x['text'].strip())].add(x['source'])
    cross_duplicates = sum(len(s)>1 for s in seen.values())
    result['meta']=dict(first=messages[0]['date'],last=messages[-1]['date'],years=years,timezone='UTC+3 · Москва / Казань',telegramOriginalOffset='UTC+8',service=sum(x['type']!='message' for x in telegram['messages']),crossExactMatches=cross_duplicates,sources={s:dict(first=result['views'][s]['all']['first'],last=result['views'][s]['all']['last'],count=result['views'][s]['all']['count']) for s in ['vk','tg']})
    output = ROOT / 'data' / 'archive.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(result,ensure_ascii=False))
    total=result['views']['all']['all']
    print(json.dumps({k:v for k,v in total.items() if k!='months'},ensure_ascii=False,indent=2))
    print('YEARS',[(y,result['views']['all'][y]['count']) for y in years])
    print('META',result['meta'])
    print('MONTH TOP',sorted(total['months'].items(),key=lambda x:x[1],reverse=True)[:5])

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--telegram', type=Path, default=ROOT.parent / 'result.json')
    parser.add_argument('--vk', type=Path, default=ROOT.parent / 'vk-chat-264575117.json')
    args = parser.parse_args()
    build(args.telegram, args.vk)
