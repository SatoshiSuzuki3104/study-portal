"""Daily World Log v5 pilot. Only fixed public regional data; no personal state."""
import argparse,datetime as dt,hashlib,json,math,os,re,sys,time,random,urllib.request,urllib.error,urllib.parse
from collections import defaultdict
UTC=dt.timezone.utc; JST=dt.timezone(dt.timedelta(hours=9)); VERSION='5.0.2-pilot2'
USGS_VERSION='5.0.2-usgs-count2'
USGS_COUNT='https://earthquake.usgs.gov/fdsnws/event/1/count'
LAT,LON=34.71,135.47 # approximate public Tsukamoto district representative point, not residence
BASE={'om_forecast':'https://api.open-meteo.com/v1/forecast','om_archive':'https://archive-api.open-meteo.com/v1/archive','usgs':'https://earthquake.usgs.gov/fdsnws/event/1/query','noaa_swpc':'https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json'}
DOC={'om_forecast':'https://open-meteo.com/en/docs','om_archive':'https://open-meteo.com/en/docs/historical-weather-api','usgs':'https://earthquake.usgs.gov/fdsnws/event/1/','noaa_swpc':'https://www.spaceweather.gov/products/planetary-k-index'}
ATTR={'om_forecast':'Open-Meteo / weather model providers (CC BY 4.0 data; non-commercial API)','om_archive':'Open-Meteo / reanalysis providers (CC BY 4.0 data; non-commercial API)','usgs':'USGS Earthquake Catalog','noaa_swpc':'NOAA SWPC estimated planetary Kp'}
FIELDS={'temperature_2m_max':('WX.01','℃','°C',-90,65),'temperature_2m_min':('WX.02','℃','°C',-90,65),'temperature_2m_mean':('WX.03','℃','°C',-90,65),'wind_gusts_10m_max':('WX.17','m/s','m/s',0,150),'precipitation_sum':('WX.19','mm','mm',0,2000),'precipitation_probability_max':('WX.21','%','%',0,100),'snowfall_sum':('WX.22','cm','cm',0,1000),'sunshine_duration':('WX.24','s','s',0,86400),'shortwave_radiation_sum':('WX.25','MJ/m²','MJ/m²',0,60),'uv_index_max':('WX.28','指数','',0,30),'weather_code':('WX.35','WMO','wmo code',0,99),'daylight_duration':('AST.07','s','s',0,86400)}
# A deliberately narrower historical selection. No archive forecast replacement.
ARCHIVE_FIELDS=['temperature_2m_max','temperature_2m_min','temperature_2m_mean','wind_gusts_10m_max','precipitation_sum','snowfall_sum','sunshine_duration','shortwave_radiation_sum','weather_code']
FORECAST_FIELDS=[x for x in FIELDS if x!='temperature_2m_mean']+['sunrise','sunset']
def iso(d):return d.astimezone(UTC).isoformat().replace('+00:00','Z')
def span(day):
 a=dt.datetime.combine(day,dt.time(),JST);return a,a+dt.timedelta(days=1)
def sha(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def number(x,lo,hi):return isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and lo<=x<=hi
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,req,fp,code,msg,headers,newurl):return None
OPENER=urllib.request.build_opener(NoRedirect())
def fetch(url,params=None):
 if params:url+='?'+urllib.parse.urlencode(params)
 if not any(url==b or url.startswith(b+'?') for b in [*BASE.values(),USGS_COUNT]):raise ValueError('source allowlist')
 for i in range(3):
  try:
   with OPENER.open(urllib.request.Request(url,headers={'User-Agent':'StudyPortal-WorldLog/5.0 noncommercial','Accept':'text/plain' if url.startswith(USGS_COUNT+'?') else 'application/json'}),timeout=20) as r:
    if r.status!=200:raise ValueError('unexpected HTTP status')
    raw=r.read(8_000_001)
    if len(raw)>8_000_000:raise ValueError('response too large')
    return json.loads(raw),hashlib.sha256(raw).hexdigest(),url
  except urllib.error.HTTPError as e:
   if e.code!=429 and e.code<500:raise
   if i==2:raise
   try:delay=min(120,max(0,int(e.headers.get('Retry-After','0'))))
   except ValueError:delay=0
   time.sleep(max(delay,5*2**i)+random.random())
  except (urllib.error.URLError,TimeoutError):
   if i==2:raise
   time.sleep(5*2**i+random.random())
def record(source,metric,day,kind,value,unit,now,raw_hash,url,location,quality,*,snapshot='',coverage=None,extra=None,raw=None):
 a,b=span(day);payload={'metric_id':metric,'source_id':source,'dataset_id':source,'location_id':location['id'],'local_date':day.isoformat(),'data_type':kind,'valid_from':iso(a),'valid_to':iso(b),'value_numeric':value if isinstance(value,(int,float)) else None,'value_text':value if isinstance(value,str) else None,'raw_value':value if raw is None else raw,'canonical_unit':unit,'raw_unit':(extra or {}).get('raw_unit',unit),'issued_at':None,'model_run_at':None,'fetched_at':iso(now),'status':{'FCST':'FORECAST','CALC':'CALCULATED','ANALYSIS':'REANALYSIS','DERIVED':'DERIVED','OBS':'OBS_PROVISIONAL'}[kind],'quality_flag':quality,'coverage':coverage,'source_url':url,'docs_url':DOC[source],'attribution':ATTR[source],'raw_hash':raw_hash,'adapter_version':VERSION,'snapshot_id':snapshot or None,'location':location,'extra':extra or {}}
 payload['record_id']=sha([source,metric,location['id'],day.isoformat(),kind,snapshot]);return payload

def parse_weather(data,digest,url,source,now,start,end,snapshot):
 d=data.get('daily');units=data.get('daily_units');lat=data.get('latitude');lon=data.get('longitude')
 if not isinstance(d,dict) or not isinstance(units,dict) or data.get('utc_offset_seconds')!=32400 or not number(lat,34,36) or not number(lon,134,137):raise ValueError('weather schema / timezone / grid mismatch')
 if abs(lat-LAT)>.5 or abs(lon-LON)>.5:raise ValueError('unexpected grid')
 times=d.get('time');keys=FORECAST_FIELDS if source=='om_forecast' else ARCHIVE_FIELDS
 if not isinstance(times,list) or times!=[(start+dt.timedelta(days=i)).isoformat() for i in range((end-start).days+1)]:raise ValueError('weather date coverage mismatch')
 for k in keys:
  if not isinstance(d.get(k),list) or len(d[k])!=len(times):raise ValueError('missing column '+k)
  expected=FIELDS[k][2] if k in FIELDS else 'iso8601'
  if units.get(k)!=expected and not(k=='uv_index_max' and units.get(k) in ('','index')):raise ValueError('unit mismatch '+k+':'+str(units.get(k)))
 out=[];loc={'id':f'tsukamoto-grid:{lat:.4f},{lon:.4f}','name':'塚本周辺・モデル格子','kind':'grid','latitude':lat,'longitude':lon,'requested_latitude':LAT,'requested_longitude':LON,'altitude':data.get('elevation'),'timezone':'Asia/Tokyo'}
 for i,t in enumerate(times):
  day=dt.date.fromisoformat(t);hi=d['temperature_2m_max'][i];lo=d['temperature_2m_min'][i]
  if hi is not None and lo is not None and hi<lo:raise ValueError('max below min')
  for k in keys:
   v=d[k][i]
   if v is None:continue # missing is not zero; day UI labels absence
   if k in ('sunrise','sunset'):
    local=dt.datetime.fromisoformat(v)
    if local.date()!=day or local.tzinfo is not None:raise ValueError('astronomy time mismatch')
    out.append(record(source,'AST.01' if k=='sunrise' else 'AST.02',day,'CALC',local.strftime('%H:%M'),'JST',now,digest,url,loc,'提供元天文計算・国立天文台未照合',raw=v,extra={'formula':'provider astronomical calculation','raw_unit':'iso8601'}));continue
   m,u,rawu,l,h=FIELDS[k]
   if not number(v,l,h):raise ValueError('invalid '+k)
   kind='CALC' if k=='daylight_duration' else 'FCST' if source=='om_forecast' else 'ANALYSIS'
   quality='提供元天文計算・国立天文台未照合' if kind=='CALC' else '日別モデル予報（発表時刻未提供）' if kind=='FCST' else 'モデル再解析（実測・確定値ではない）'
   out.append(record(source,m,day,kind,v,u,now,digest,url,loc,quality,snapshot=snapshot if kind=='FCST' else '',extra={'variable':k,'raw_unit':rawu,'model':'best_match' if source=='om_forecast' else 'era5'}))
  if number(hi,-90,65) and number(lo,-90,65):
   kind='FCST' if source=='om_forecast' else 'ANALYSIS'
   out.append(record(source,'WX.07',day,kind,round(hi-lo,4),'℃',now,digest,url,loc,'同じモデル日別最高−最低',snapshot=snapshot if kind=='FCST' else '',extra={'formula':'WX.01-WX.02','inputs':[hi,lo]}))
 return out

def weather(source,now,days,start_override=None,end_override=None):
 today=now.astimezone(JST).date()
 if source=='om_forecast':start,end=today,today+dt.timedelta(days=7);keys=FORECAST_FIELDS;snapshot=now.astimezone(JST).strftime('%Y-%m-%dT%H:00+09:00')
 else:end=today-dt.timedelta(days=5);start=end-dt.timedelta(days=days-1);keys=ARCHIVE_FIELDS;snapshot=''
 if start_override is not None:
  if source!='om_archive' or end_override is None or end_override>end or start_override>end_override:raise ValueError('unsupported archive range')
  start,end=start_override,end_override
 params={'latitude':LAT,'longitude':LON,'daily':','.join(keys),'timezone':'Asia/Tokyo','wind_speed_unit':'ms','start_date':start.isoformat(),'end_date':end.isoformat(),'models':'era5' if source=='om_archive' else 'best_match'}
 response=fetch(BASE[source],params);retrieved=dt.datetime.now(UTC)
 if source=='om_forecast':snapshot=retrieved.astimezone(JST).strftime('%Y-%m-%dT%H:00+09:00')
 return parse_weather(*response,source,retrieved,start,end,snapshot)

class USGSIncomplete(ValueError):
 pass

def parse_usgs(data,digest,url,now,start,end,*,external_count=None):
 if not isinstance(data,dict):raise USGSIncomplete('USGS response is not an object')
 f=data.get('features');meta=data.get('metadata',{})
 if data.get('type')!='FeatureCollection':raise USGSIncomplete('USGS unexpected response type '+repr(data.get('type'))[:60])
 if not isinstance(f,list):raise USGSIncomplete('USGS features is not a list')
 if not isinstance(meta,dict):raise USGSIncomplete('USGS metadata is not an object')
 count=meta.get('count')
 if count is None and external_count is not None:count=external_count
 if type(count) is not int or count!=len(f):raise USGSIncomplete('USGS count mismatch: metadata.count='+repr(count)[:40]+', features='+str(len(f)))
 if len(f)>=20000:raise USGSIncomplete('USGS result reached 20000-event limit')
 buckets=defaultdict(list);seen=set()
 for x in f:
  p=x.get('properties',{});g=x.get('geometry',{});coords=g.get('coordinates');eid=x.get('id')
  if not eid or eid in seen or not number(p.get('mag'),4.5,10.5) or not number(p.get('time'),0,1e14) or g.get('type')!='Point' or not isinstance(coords,list) or len(coords)!=3 or not number(coords[2],-20,800):raise ValueError('invalid USGS event')
  seen.add(eid);t=dt.datetime.fromtimestamp(p['time']/1000,UTC).astimezone(JST);day=t.date()
  if start<=day<=end and t<=now:buckets[day].append((p,coords,eid))
 out=[];loc={'id':'world','name':'全球・USGS M4.5以上','kind':'global','timezone':'Asia/Tokyo'}
 for i in range((end-start).days+1):
  day=start+dt.timedelta(days=i);es=buckets[day];a,b=span(day);covered=min(now,b)-a
  if covered.total_seconds()<0:continue
  cov={'through':iso(min(now,b)),'events':len(es),'complete_time_window':now>=b}
  quality='USGSカタログ速報・後日訂正あり（当日途中を含む）'
  out.append(record('usgs','EQ.01',day,'OBS',len(es),'件',now,digest,url,loc,quality,coverage=cov,extra={'threshold':'M >= 4.5','event_ids':[x[2] for x in es]}))
  if es:
   p,c,e=max(es,key=lambda x:(x[0]['mag'],x[2]));extra={'event_id':e,'event_url':p.get('url'),'magnitude':p['mag'],'depth_km':c[2],'longitude':c[0],'latitude':c[1],'time_utc':iso(dt.datetime.fromtimestamp(p['time']/1000,UTC))}
   for m,v,u in [('EQ.05',p['mag'],'M'),('EQ.08',c[2],'km'),('EQ.09',p.get('place') or '地名未提供','地名')]:out.append(record('usgs',m,day,'OBS',v,u,now,digest,url,loc,quality,coverage=cov,extra=extra))
  else:
   for m,u in [('EQ.05','M'),('EQ.08','km'),('EQ.09','地名')]:
    r=record('usgs',m,day,'OBS','該当なし',u,now,digest,url,loc,quality,coverage=cov);r['status']='NOT_APPLICABLE';out.append(r)
 return out

def usgs(now,days,start_override=None,end_override=None):
 end=now.astimezone(JST).date();start=end-dt.timedelta(days=days-1)
 if start_override is not None:
  if end_override is None or end_override>end or start_override>end_override:raise ValueError('invalid USGS range')
  start,end=start_override,end_override
 def query(lo,hi):
  a,_=span(lo);_,b=span(hi)
  # USGS timestamps are milliseconds. Exclude the next day's midnight.
  last=min(now,b-dt.timedelta(milliseconds=1))
  if last<a:return []
  params={'format':'geojson','starttime':iso(a),'endtime':last.astimezone(UTC).isoformat(timespec='milliseconds').replace('+00:00','Z'),'minmagnitude':4.5,'limit':20000,'eventtype':'earthquake'}
  try:
   response=fetch(BASE['usgs'],params)
   data=response[0];count_proof=None
   if (isinstance(data,dict) and data.get('type')=='FeatureCollection'
       and isinstance(data.get('features'),list) and isinstance(data.get('metadata',{}),dict)
       and data.get('metadata',{}).get('count') is None):
    # The catalog may omit metadata.count. Check the official independent count
    # endpoint with exactly the same filters, without the query's result limit.
    count_params={k:v for k,v in params.items() if k not in ('format','limit')}
    expected,count_hash,count_url=fetch(USGS_COUNT,count_params)
    if type(expected) is not int or expected<0:
     raise USGSIncomplete('USGS count endpoint returned an invalid count')
    actual=len(data['features'])
    print('usgs count endpoint '+str(lo)+'..'+str(hi)+': expected='+str(expected)+', features='+str(actual))
    if expected!=actual:
     raise USGSIncomplete('USGS independent count mismatch: expected='+str(expected)+', features='+str(actual))
    count_proof={'method':'independent_count','count':expected,'source_url':count_url,'raw_hash':count_hash}
   rows=parse_usgs(*response,now,lo,hi,external_count=count_proof['count'] if count_proof else None)
  except USGSIncomplete as e:
   print('usgs validation '+str(lo)+'..'+str(hi)+': '+str(e),file=sys.stderr)
   if lo>=hi:raise
   mid=lo+(hi-lo)//2
   return query(lo,mid)+query(mid+dt.timedelta(days=1),hi)
  for r in rows:
   r['fetched_at']=iso(dt.datetime.now(UTC));r['adapter_version']=USGS_VERSION
   r['extra']['event_type']='earthquake'
   r['extra']['count_verification']=count_proof or {'method':'metadata.count','count':response[0]['metadata']['count']}
  return rows
 # Bound query size for backfills. No results are sent to DB until all ranges validate.
 rows=[];lo=start
 while lo<=end:
  hi=min(end,lo+dt.timedelta(days=6));rows.extend(query(lo,hi));lo=hi+dt.timedelta(days=1)
 return rows

def parse_noaa(data,digest,url,now):
 # Reject unknown formats rather than guessing columns. Kp is an estimated index.
 if not isinstance(data,list) or not data:raise ValueError('Kp schema')
 if isinstance(data[0],list):
  head=data[0];
  if 'time_tag' not in head or 'Kp' not in head:raise ValueError('Kp columns changed')
  items=[dict(zip(head,x)) for x in data[1:] if isinstance(x,list) and len(x)==len(head)]
  if len(items)!=len(data)-1:raise ValueError('Kp row shape')
 elif isinstance(data[0],dict):items=data
 else:raise ValueError('Kp row type')
 groups=defaultdict(dict)
 for x in items:
  t=dt.datetime.fromisoformat(x['time_tag'].replace('Z','+00:00'));t=t.replace(tzinfo=UTC) if t.tzinfo is None else t.astimezone(UTC);v=float(x.get('Kp',x.get('kp_index')))
  if not number(v,0,9) or t.hour%3 or t.minute or t.second:raise ValueError('invalid Kp or interval')
  # NOAA product tags a 3-hour UTC interval; complete intervals only. JST day aligns at UTC 15:00.
  if t+dt.timedelta(hours=3)>now:continue
  day=t.astimezone(JST).date();groups[day][iso(t)]=v
 loc={'id':'global-kp','name':'全球・NOAA推定Kp','kind':'global','timezone':'UTC'};out=[]
 for day,vals in groups.items():
  if len(vals)>8:raise ValueError('unexpected Kp intervals')
  if day<now.astimezone(JST).date() and len(vals)<8:continue # rolling window may lose old intervals; do not overwrite a complete day
  out.append(record('noaa_swpc','SW.13',day,'OBS',max(vals.values()),'Kp',now,digest,url,loc,'推定Kp・取得済み3時間区間の最大（確定ではない）',coverage={'intervals':len(vals),'expected':8},extra={'interval_start_values':vals}))
 return out

def noaa(now,days):
 response=fetch(BASE['noaa_swpc']);return parse_noaa(*response,dt.datetime.now(UTC))

def db_request(path,payload):
 root=os.environ.get('WORLD_SUPABASE_URL','').rstrip('/');key=os.environ.get('WORLD_SUPABASE_SECRET','')
 if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',root) or not key:raise ValueError('server configuration missing')
 headers={'apikey':key,'Content-Type':'application/json','Accept':'application/json'}
 if not key.startswith('sb_secret_'):headers['Authorization']='Bearer '+key
 req=urllib.request.Request(root+'/rest/v1/'+path,data=json.dumps(payload,allow_nan=False).encode(),headers=headers,method='POST')
 with OPENER.open(req,timeout=30) as r:return r.read()

def main():
 sys.modules.setdefault('collect',sys.modules[__name__])
 import expanded
 expanded.install()
 ap=argparse.ArgumentParser();ap.add_argument('--mode',choices=['probe','collect','backfill'],default='probe');ap.add_argument('--days',type=int,default=30);ap.add_argument('--sources',default='');args=ap.parse_args()
 if not 1<=args.days<=365:ap.error('days 1–365')
 enabled={x.strip() for x in os.environ.get('WORLD_ENABLED_SOURCES','').split(',') if x.strip()};now=dt.datetime.now(UTC)
 if args.mode!='probe' and not enabled:print('No enabled sources. Run probe and review before enabling.');return
 sources=list(BASE) if args.mode=='probe' else [s for s in BASE if s in enabled]
 if args.sources:
  wanted={x.strip() for x in args.sources.split(',') if x.strip()}
  if not wanted<=set(BASE):ap.error('unknown source')
  sources=[s for s in sources if s in wanted]
 if args.mode=='backfill':sources=[s for s in sources if s in ('om_archive','usgs','om_hourly_archive','om_cities_archive')]
 # forecast only at JST morning/evening on schedule; manual workflow can force it.
 if args.mode=='collect' and os.environ.get('WORLD_SCHEDULED')=='true' and now.astimezone(JST).hour not in (6,7,8,18,19,20):sources=[s for s in sources if s not in ('om_forecast','om_hourly','om_air','om_marine','om_cities')]
 for s in sources:
  rid=sha([s,iso(now),args.mode]);started=iso(dt.datetime.now(UTC));rows=[];err=None
  try:
   rows=expanded.run(s,now,args.days if args.mode in ('probe','backfill') else 7) if s in expanded.DEFS else weather(s,now,args.days if args.mode in ('probe','backfill') else 7) if s.startswith('om_') else usgs(now,args.days if args.mode in ('probe','backfill') else 7) if s=='usgs' else noaa(now,7)
   if not rows:raise ValueError('no valid records')
   if args.mode!='probe':
    for i in range(0,len(rows),100):db_request('rpc/world500_ingest',{'p_rows':rows[i:i+100]})
   print(s,'validated records',len(rows),'date range',min(r['local_date'] for r in rows),max(r['local_date'] for r in rows))
  except Exception as e:
   err=type(e).__name__+': '+str(e)[:180];print(s,'FAILED',err,file=sys.stderr)
  if args.mode!='probe':
   try:db_request('rpc/world500_log',{'p_run':{'run_id':rid,'source_id':s,'start_at':started,'end_at':iso(dt.datetime.now(UTC)),'status':'failed' if err else 'success','accepted':0 if err else len(rows),'error':err,'adapter_version':VERSION}})
   except Exception as e:print(s,'log failed',type(e).__name__,file=sys.stderr)
  if err:globals()['_failed']=True
 if globals().get('_failed'):sys.exit(1)
if __name__=='__main__':main()
