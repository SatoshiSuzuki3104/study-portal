import unittest,datetime as dt,json,pathlib
import extra507 as e,collect as c
class Test507(unittest.TestCase):
 def setUp(self):e.install();self.now=dt.datetime(2026,12,7,8,tzinfo=c.UTC)
 def test_fred(self):
  rows=e.parse_fred('fred_us10y',b'observation_date,DGS10\n2026-12-04,4.1\n2026-12-05,.\n2026-12-08,5\n','hash','url',self.now,14);self.assertEqual(len(rows),1);self.assertEqual(rows[0]['value_numeric'],4.1);self.assertEqual(rows[0]['local_date'],'2026-12-04')
 def test_fred_bad_header(self):self.assertRaises(ValueError,e.parse_fred,'fred_wti',b'DATE,OTHER\n2026-12-04,7\n','h','u',self.now,14)
 def test_fred_negative_oil(self):self.assertEqual(e.parse_fred('fred_wti',b'DATE,DCOILWTICO\n2026-12-04,-37\n','h','u',self.now,14)[0]['value_numeric'],-37)
 def test_mof(self):
  raw='国債金利情報\n基準日,1年,10年\nR8/12/4,0.1,2.1\n2026/12/07,0.1,2.3\n'.encode('cp932');r=e.parse_jgb(raw,'h','u',self.now,14);self.assertEqual([x['value_numeric'] for x in r],[2.1,2.3])
 def goes(self,s,channel,v):
  raw=json.dumps([{'time_tag':'2026-12-07T00:00:00Z','energy':channel,'flux':v,'satellite':19},{'time_tag':'2026-12-07T09:00:00Z','energy':channel,'flux':v*10}]).encode();return e.parse_goes(s,raw,'h','u',self.now,14)
 def test_xray(self):
  r=self.goes('goes_xray','0.1-0.8nm',5e-5);self.assertEqual(r[0]['value_numeric'],5e-5);self.assertEqual(r[1]['value_text'],'R2');self.assertFalse(r[0]['coverage']['complete_time_window'])
 def test_proton(self):self.assertEqual(self.goes('goes_proton','>=10 MeV',100)[1]['value_text'],'S2')
 def test_electron(self):self.assertEqual(self.goes('goes_electron','>=2 MeV',200)[0]['value_numeric'],200)
 def test_wrong_channel(self):self.assertRaises(ValueError,self.goes,'goes_proton','>=100 MeV',5)
 def test_flare(self):
  raw=json.dumps([{'max_time':'2026-12-07T00:00:00Z','max_class':'M1.2'},{'max_time':'2026-12-07T01:00:00Z','max_class':'C9.9'}]).encode();r=e.parse_goes('goes_flare',raw,'h','u',self.now,14);self.assertEqual(r[0]['value_text'],'M1.2')
 def test_no_zero_on_null(self):
  raw=b'[{"time_tag":"2026-12-07T00:00:00Z","energy":"0.1-0.8nm","flux":null}]';self.assertEqual(e.parse_goes('goes_xray',raw,'h','u',self.now,14),[])
 def test_catalog(self):
  p=pathlib.Path(__file__).resolve().parents[1];a=json.loads((p/'world500_catalog.json').read_text())['metrics'];self.assertEqual(len(a),263);self.assertEqual(sum(m['supported'] for m in a),145);self.assertTrue(set.union(*(set(v) for v in e.ROUTES.values()))<={m['id'] for m in a if m['supported']})
if __name__=='__main__':unittest.main()
