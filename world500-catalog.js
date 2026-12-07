const WORLD500_GROUPS={"WX": "地上気象", "UP": "高層気象", "AST": "天文・暦", "SW": "宇宙天気", "AIR": "大気環境", "SEA": "海洋", "RIV": "河川・水文", "EQ": "地震・地球科学", "PWR": "電力・エネルギー", "FIN": "経済・金融", "BIO": "季節・生物", "SOC": "社会・公衆衛生"};
const WORLD500_CATALOG=[
 {
  "id": "WX.01",
  "name": "最高気温",
  "category": "WX",
  "supported": true,
  "unit": "℃"
 },
 {
  "id": "WX.02",
  "name": "最低気温",
  "category": "WX",
  "supported": true,
  "unit": "℃"
 },
 {
  "id": "WX.03",
  "name": "平均気温",
  "category": "WX",
  "supported": true,
  "unit": "℃"
 },
 {
  "id": "WX.04",
  "name": "気温（時別）",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.05",
  "name": "最高気温平年差",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.06",
  "name": "最低気温平年差",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.07",
  "name": "日較差",
  "category": "WX",
  "supported": true,
  "unit": "℃"
 },
 {
  "id": "WX.08",
  "name": "相対湿度",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.09",
  "name": "絶対湿度",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.10",
  "name": "露点温度",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.11",
  "name": "水蒸気圧",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.12",
  "name": "現地気圧",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.13",
  "name": "海面更正気圧",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.14",
  "name": "気圧前日差",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.15",
  "name": "平均風速",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.16",
  "name": "最大風速",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.17",
  "name": "最大瞬間風速",
  "category": "WX",
  "supported": true,
  "unit": "m/s"
 },
 {
  "id": "WX.18",
  "name": "卓越風向",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.19",
  "name": "降水量",
  "category": "WX",
  "supported": true,
  "unit": "mm"
 },
 {
  "id": "WX.20",
  "name": "最大1時間降水量",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.21",
  "name": "降水確率",
  "category": "WX",
  "supported": true,
  "unit": "%"
 },
 {
  "id": "WX.22",
  "name": "降雪量",
  "category": "WX",
  "supported": true,
  "unit": "cm"
 },
 {
  "id": "WX.23",
  "name": "積雪深",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.24",
  "name": "日照時間",
  "category": "WX",
  "supported": true,
  "unit": "s"
 },
 {
  "id": "WX.25",
  "name": "全天日射量",
  "category": "WX",
  "supported": true,
  "unit": "MJ/m²"
 },
 {
  "id": "WX.26",
  "name": "直達日射",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.27",
  "name": "散乱日射",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.28",
  "name": "UV指数",
  "category": "WX",
  "supported": true,
  "unit": "指数"
 },
 {
  "id": "WX.29",
  "name": "全雲量",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.30",
  "name": "低層雲量",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.31",
  "name": "中層雲量",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.32",
  "name": "上層雲量",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.33",
  "name": "視程",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.34",
  "name": "体感温度",
  "category": "WX",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "WX.35",
  "name": "天気コード",
  "category": "WX",
  "supported": true,
  "unit": "WMO"
 },
 {
  "id": "UP.01",
  "name": "925hPa気温",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.02",
  "name": "850hPa気温",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.03",
  "name": "700hPa気温",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.04",
  "name": "500hPa気温",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.05",
  "name": "300hPa気温",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.06",
  "name": "850hPa相当温位",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.07",
  "name": "850hPa温位",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.08",
  "name": "850hPa湿度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.09",
  "name": "700hPa湿度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.10",
  "name": "500hPa湿度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.11",
  "name": "850hPa高度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.12",
  "name": "700hPa高度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.13",
  "name": "500hPa高度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.14",
  "name": "300hPa高度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.15",
  "name": "850hPa風速",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.16",
  "name": "850hPa風向",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.17",
  "name": "700hPa風速",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.18",
  "name": "500hPa風速",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.19",
  "name": "300hPa風速",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.20",
  "name": "300hPa風向",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.21",
  "name": "700hPa鉛直流",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.22",
  "name": "500hPa渦度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.23",
  "name": "1000–500hPa層厚",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.24",
  "name": "0℃高度",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.25",
  "name": "CAPE",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.26",
  "name": "CIN",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.27",
  "name": "LCL",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.28",
  "name": "LFC",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.29",
  "name": "EL",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "UP.30",
  "name": "可降水量",
  "category": "UP",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.01",
  "name": "日の出時刻",
  "category": "AST",
  "supported": true,
  "unit": "JST"
 },
 {
  "id": "AST.02",
  "name": "日の入り時刻",
  "category": "AST",
  "supported": true,
  "unit": "JST"
 },
 {
  "id": "AST.03",
  "name": "太陽南中時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.04",
  "name": "太陽南中高度",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.05",
  "name": "日の出方位",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.06",
  "name": "日の入り方位",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.07",
  "name": "可照時間",
  "category": "AST",
  "supported": true,
  "unit": "s"
 },
 {
  "id": "AST.08",
  "name": "可照時間前日差",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.09",
  "name": "市民薄明開始",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.10",
  "name": "市民薄明終了",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.11",
  "name": "航海薄明開始",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.12",
  "name": "航海薄明終了",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.13",
  "name": "天文薄明開始",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.14",
  "name": "天文薄明終了",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.15",
  "name": "月齢",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.16",
  "name": "月照明率",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.17",
  "name": "月の出時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.18",
  "name": "月の入り時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.19",
  "name": "月南中時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.20",
  "name": "月南中高度",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.21",
  "name": "月出方位",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.22",
  "name": "月入方位",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.23",
  "name": "地球月距離",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.24",
  "name": "地球太陽距離",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.25",
  "name": "次の朔時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.26",
  "name": "次の望時刻",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.27",
  "name": "二十四節気",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.28",
  "name": "七十二候",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.29",
  "name": "惑星可視情報",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AST.30",
  "name": "流星群活動予定",
  "category": "AST",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.01",
  "name": "太陽黒点数",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.02",
  "name": "F10.7太陽電波フラックス",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.03",
  "name": "太陽X線フラックス",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.04",
  "name": "最大フレア等級",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.05",
  "name": "M級以上フレア数",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.06",
  "name": "太陽風速度",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.07",
  "name": "太陽風密度",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.08",
  "name": "太陽風温度",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.09",
  "name": "惑星間磁場強度",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.10",
  "name": "磁場Bz",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.11",
  "name": "太陽風動圧",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.12",
  "name": "Kp指数",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.13",
  "name": "日最大Kp",
  "category": "SW",
  "supported": true,
  "unit": "Kp"
 },
 {
  "id": "SW.14",
  "name": "Dst指数",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.15",
  "name": "磁気嵐G等級",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.16",
  "name": "放射線嵐S等級",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.17",
  "name": "電波障害R等級",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.18",
  "name": "陽子フラックス",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.19",
  "name": "電子フラックス",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SW.20",
  "name": "電離圏TEC",
  "category": "SW",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.01",
  "name": "PM2.5",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.02",
  "name": "PM10",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.03",
  "name": "SPM",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.04",
  "name": "NO₂",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.05",
  "name": "NO",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.06",
  "name": "NOx",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.07",
  "name": "SO₂",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.08",
  "name": "CO",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.09",
  "name": "O₃",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.10",
  "name": "光化学オキシダント",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.11",
  "name": "非メタン炭化水素",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.12",
  "name": "黄砂濃度",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.13",
  "name": "エアロゾル光学的厚さ",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.14",
  "name": "AQI（基準名必須）",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "AIR.15",
  "name": "空間放射線量率",
  "category": "AIR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.01",
  "name": "満潮時刻（複数）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.02",
  "name": "満潮潮位（複数）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.03",
  "name": "干潮時刻（複数）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.04",
  "name": "干潮潮位（複数）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.05",
  "name": "日内潮位差",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.06",
  "name": "潮回り",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.07",
  "name": "推算潮位（時別）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.08",
  "name": "実測潮位（時別）",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.09",
  "name": "潮位偏差",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.10",
  "name": "有義波高",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.11",
  "name": "平均波周期",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.12",
  "name": "波向",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.13",
  "name": "うねり波高",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.14",
  "name": "うねり周期",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.15",
  "name": "海面水温",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.16",
  "name": "海水温平年差",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.17",
  "name": "塩分",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.18",
  "name": "海流速度",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.19",
  "name": "海流方向",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SEA.20",
  "name": "海水中溶存酸素",
  "category": "SEA",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.01",
  "name": "淀川水位",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.02",
  "name": "淀川水位前日差",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.03",
  "name": "淀川流量",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.04",
  "name": "流域平均雨量",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.05",
  "name": "上流代表雨量",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.06",
  "name": "琵琶湖水位",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.07",
  "name": "琵琶湖水位前日差",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.08",
  "name": "代表ダム貯水量",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.09",
  "name": "代表ダム貯水率",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.10",
  "name": "代表ダム放流量",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.11",
  "name": "河川水温",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.12",
  "name": "濁度",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.13",
  "name": "pH",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.14",
  "name": "河川電気伝導率",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "RIV.15",
  "name": "洪水危険度区分",
  "category": "RIV",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.01",
  "name": "世界M4.5以上地震数",
  "category": "EQ",
  "supported": true,
  "unit": "件"
 },
 {
  "id": "EQ.02",
  "name": "日本周辺M3以上地震数（定義域固定）",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.03",
  "name": "国内有感地震数",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.04",
  "name": "近畿有感地震数",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.05",
  "name": "世界最大M",
  "category": "EQ",
  "supported": true,
  "unit": "M"
 },
 {
  "id": "EQ.06",
  "name": "国内最大M",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.07",
  "name": "国内最大震度",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.08",
  "name": "最大規模地震の深さ",
  "category": "EQ",
  "supported": true,
  "unit": "km"
 },
 {
  "id": "EQ.09",
  "name": "最大規模地震の震央",
  "category": "EQ",
  "supported": true,
  "unit": "地名"
 },
 {
  "id": "EQ.10",
  "name": "長周期地震動最大階級",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.11",
  "name": "津波情報",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.12",
  "name": "噴火情報",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.13",
  "name": "代表火山火山性地震数",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.14",
  "name": "代表火山噴火警戒レベル",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "EQ.15",
  "name": "地球自転LOD",
  "category": "EQ",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.01",
  "name": "関西電力需要",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.02",
  "name": "関西最大需要",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.03",
  "name": "関西日電力量",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.04",
  "name": "需要予測",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.05",
  "name": "供給力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.06",
  "name": "電力使用率",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.07",
  "name": "予備率",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.08",
  "name": "太陽光発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.09",
  "name": "風力発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.10",
  "name": "水力発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.11",
  "name": "火力発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.12",
  "name": "原子力発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.13",
  "name": "バイオマス発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.14",
  "name": "揚水発電出力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.15",
  "name": "揚水動力",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.16",
  "name": "蓄電池充放電",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.17",
  "name": "連系線潮流",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.18",
  "name": "再エネ比率",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.19",
  "name": "JEPX関西エリア価格",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "PWR.20",
  "name": "JEPXシステム価格",
  "category": "PWR",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.01",
  "name": "日経平均",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.02",
  "name": "TOPIX",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.03",
  "name": "東証グロース250指数",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.04",
  "name": "NYダウ",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.05",
  "name": "NASDAQ総合",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.06",
  "name": "S&P500",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.07",
  "name": "ドル円",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.08",
  "name": "ユーロ円",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.09",
  "name": "ユーロドル",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.10",
  "name": "ポンド円",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.11",
  "name": "日本10年国債利回り",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.12",
  "name": "米国10年国債利回り",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.13",
  "name": "VIX",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.14",
  "name": "WTI原油",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.15",
  "name": "ブレント原油",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.16",
  "name": "天然ガス",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.17",
  "name": "金",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.18",
  "name": "銀",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.19",
  "name": "銅",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.20",
  "name": "ビットコイン円",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.21",
  "name": "イーサリアム円",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.22",
  "name": "日経平均前営業日比",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.23",
  "name": "ドル円前日比",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.24",
  "name": "経済指標発表予定",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "FIN.25",
  "name": "経済指標発表値",
  "category": "FIN",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.01",
  "name": "桜開花",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.02",
  "name": "桜満開",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.03",
  "name": "イチョウ黄葉",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.04",
  "name": "カエデ紅葉",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.05",
  "name": "落葉状況",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.06",
  "name": "スギ花粉",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.07",
  "name": "ヒノキ花粉",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.08",
  "name": "積算気温",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.09",
  "name": "有効積算温度",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.10",
  "name": "霜観測",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.11",
  "name": "セミ初鳴",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.12",
  "name": "渡り鳥観察",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.13",
  "name": "野鳥種数",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.14",
  "name": "昆虫観察",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "BIO.15",
  "name": "季節観察メモ",
  "category": "BIO",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.01",
  "name": "インフルエンザ定点報告",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.02",
  "name": "新型コロナ定点報告",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.03",
  "name": "感染性胃腸炎定点報告",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.04",
  "name": "熱中症搬送数",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.05",
  "name": "食中毒発表",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.06",
  "name": "交通事故公表件数",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.07",
  "name": "火災公表件数",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.08",
  "name": "停電情報",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.09",
  "name": "断水情報",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.10",
  "name": "鉄道運行障害",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.11",
  "name": "航空運航障害",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.12",
  "name": "大阪市行政発表",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.13",
  "name": "吹田市行政発表",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.14",
  "name": "科学技術ニュース",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 },
 {
  "id": "SOC.15",
  "name": "法令公布・施行情報",
  "category": "SOC",
  "supported": false,
  "unit": "未設定"
 }
];
