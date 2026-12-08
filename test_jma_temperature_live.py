import csv,datetime as dt,io,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(sys.argv[1]).resolve()/'world_backend'))
sys.argv=sys.argv[:1]
import jma_temperature_live as j
class Tests(unittest.TestCase):
 def raw(self,metric='WX.01',date=(2026,12,8),hour=11,quality=8,station='47772',value='15.3'):
  buf=io.StringIO();w=csv.writer(buf);w.writerow(['観測所番号','都道府県','地点','国際地点番号','年','月','日','時','分','当日の'+j.METRICS[metric][1]+'(℃)','品質情報','起時','起分','品質情報']);w.writerow(['62078','大阪府','大阪',station,*date,hour,0,value,quality,10,30,8]);return buf.getvalue().encode('cp932')
 def test_today(self):
  day=dt.date(2026,12,8);now=dt.datetime(2026,12,8,12,tzinfo=j.c.JST);row=j.parse(self.raw(),'WX.01',day,now,j.ROOT+'mxtemsadext00_rct.csv');self.assertEqual(row['value_numeric'],15.3);self.assertEqual(row['data_type'],'OBS');self.assertFalse(row['extra']['day_complete']);self.assertEqual(row['valid_to'],'2026-12-08T02:00:00Z')
 def test_previous(self):
  day=dt.date(2026,12,7);now=dt.datetime(2026,12,8,12,tzinfo=j.c.JST);row=j.parse(self.raw('WX.02',(2026,12,7),24),'WX.02',day,now,j.ROOT+'mntemsadext1207.csv');self.assertTrue(row['extra']['day_complete'])
 def test_bad(self):
  day=dt.date(2026,12,8);now=dt.datetime(2026,12,8,12,tzinfo=j.c.JST)
  for raw in [self.raw(quality=1),self.raw(station='12345'),self.raw(date=(2026,12,7)),self.raw(hour=13),self.raw(value='nan')]:
   with self.assertRaises(ValueError):j.parse(raw,'WX.01',day,now,'test')
if __name__=='__main__':unittest.main()
