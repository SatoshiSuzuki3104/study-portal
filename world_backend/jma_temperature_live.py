"""Official JMA CSV daily extrema: Osaka station 47772; provisional observations."""
import argparse,csv,datetime as dt,hashlib,io,os,sys,urllib.request,unicodedata,re
import collect as c
SOURCE='jma_osaka_temp_live'; VERSION='jma-osaka-temp-live-2'; ROOT='https://www.data.jma.go.jp/stats/data/mdrr/tem_rct/alltable/'
DOC='https://www.data.jma.go.jp/stats/data/mdrr/docs/csv_dl_readme_new.html'
LOC={'id':'jma-osaka-47772','name':'気象庁 大阪観測所（47772）','kind':'station','timezone':'Asia/Tokyo'}
METRICS={'WX.01':('mxtemsadext','最高気温'),'WX.02':('mntemsadext','最低気温')}
c.DOC[SOURCE]=DOC;c.ATTR[SOURCE]='気象庁 最新の気象データ（速報値、後日訂正あり）'
def norm(value):
    return unicodedata.normalize('NFKC',value).strip()

def select_station(rows):
    # CSV field 0 is the AMeDAS identifier; field 3 is WMO (optional).
    candidates=[r for r in rows if len(r)>=4 and norm(r[0])=='62078']
    near=[r[:4] for r in rows if len(r)>=4 and (norm(r[0])=='62078' or norm(r[3])=='47772' or (norm(r[1]) in ('大阪','大阪府') and norm(r[2]).startswith('大阪')))]
    if len(candidates)!=1:
        raise ValueError(f'Osaka AMeDAS 62078 count={len(candidates)}; candidates={near[:8]!r}')
    r=candidates[0]
    if len(r)<14 or norm(r[1]) not in ('大阪','大阪府') or not re.fullmatch(r'大阪(?:\s*\(オオサカ\))?\s*\*?',norm(r[2])) or norm(r[3]) not in ('','47772'):
        raise ValueError(f'Osaka 62078 identity/schema conflict: {r[:4]!r}')
    return r

def parse(raw,metric,day,now,url):
    rows=list(csv.reader(io.StringIO(raw.decode('cp932')))); label=METRICS[metric][1]
    if len(rows)<2 or len(rows[0])<14 or label not in rows[0][9] or '品質' not in rows[0][10]:raise ValueError('JMA CSV header mismatch')
    r=select_station(rows[1:]); date=dt.date(*map(int,r[4:7])); hour,minute=map(int,r[7:9]); a,b=c.span(day)
    if date!=day or not 0<=hour<=24 or not 0<=minute<60 or (hour==24 and minute!=0):raise ValueError('date/time mismatch')
    covered=a+dt.timedelta(hours=hour,minutes=minute)
    if covered>now.astimezone(c.JST) or (day<now.astimezone(c.JST).date() and covered!=b) or covered<=a:raise ValueError('incomplete past day or future time')
    quality=int(r[10]); value=float(r[9]);
    if quality not in (5,8) or not c.number(value,-90,65):raise ValueError('unusable quality/value')
    out=c.record(SOURCE,metric,day,'OBS',value,'℃',now,hashlib.sha256(raw).hexdigest(),url,LOC,'気象庁実測速報・'+('当日途中' if covered<b else '日集計（後日訂正あり）')+'・品質'+str(quality),extra={'jma_quality':quality,'observation_through':c.iso(covered),'day_complete':covered==b,'station_number':'47772','amedas_station_number':'62078','csv_station_fields':r[:4],'extreme_time':r[11]+':'+r[12] if r[13] in ('5','8') else None})
    out['adapter_version']=VERSION;out['valid_to']=c.iso(covered);return out

def download(url):
    with c.OPENER.open(urllib.request.Request(url,headers={'User-Agent':'StudyPortal-NEXUS/1.0','Accept':'text/csv'}),timeout=25) as f:
        raw=f.read(4_000_001)
    if len(raw)>4_000_000:raise ValueError('CSV too large')
    return raw

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--mode',choices=['probe','collect'],default='probe');ap.add_argument('--days',type=int,default=2);args=ap.parse_args()
    if not 1<=args.days<=8:ap.error('days must be 1–8')
    if args.mode=='collect' and SOURCE not in {x.strip() for x in os.getenv('WORLD_ENABLED_SOURCES','').split(',')}:ap.error('source not enabled; probe first')
    print('adapter='+VERSION+' / AMeDAS=62078 / WMO=47772',flush=True)
    now=dt.datetime.now(c.UTC);today=now.astimezone(c.JST).date();fail=False
    for i in range(args.days):
        day=today-dt.timedelta(days=i)
        for metric,(prefix,_) in METRICS.items():
            url=ROOT+prefix+('00_rct' if i==0 else day.strftime('%m%d'))+'.csv';start=dt.datetime.now(c.UTC);err=None;accepted=0
            try:
                row=parse(download(url),metric,day,dt.datetime.now(c.UTC),url)
                if args.mode=='collect':c.db_request('rpc/world500_ingest',{'p_rows':[row]})
                accepted=1;print(metric,day,row['value_numeric'],row['extra']['observation_through'],row['extra']['csv_station_fields'],flush=True)
            except Exception as e:
                fail=True;err=type(e).__name__+': '+str(e)[:500];print(metric,day,err,file=sys.stderr)
            if args.mode=='collect':
                c.db_request('rpc/world500_log',{'p_run':{'run_id':c.sha([SOURCE,metric,str(day),c.iso(start)]),'source_id':SOURCE,'start_at':c.iso(start),'end_at':c.iso(dt.datetime.now(c.UTC)),'status':'failed' if err else 'success','accepted':accepted,'error':err,'adapter_version':VERSION}})
    if fail:sys.exit(1)
if __name__=='__main__':main()
