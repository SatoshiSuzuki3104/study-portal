"""Japanese change notes from first-parent diffs and public commit messages."""

import json
import re
import subprocess
from collections import Counter
from pathlib import Path, PurePosixPath

# Match specific features before the broader modules that contain them.
FEATURES = {
    r"(?:^|/)origin(?:[./_-]|$)|origin_history": "開発年代記",
    "study-grove|forest|grove": "学習の森",
    "jma_temperature": "気象庁の気温データ",
    "todo": "やることリスト",
    "roadmap": "学習計画",
    "intelligence": "ニュースと公開情報",
    "diary": "日記",
    "memory": "記憶トレーニング",
    "discovery": "ディスカバリー",
    "paper": "論文探求",
    "observation-dashboard": "世界観測のカード",
    "observation-statistics|analysis": "世界解析",
    "encyclopedia": "世界百科事典",
    "cosmos|astronomy": "天体観測",
    "law-lab": "法律の教材",
    "sounding|upper.air": "高層気象の観測",
    "river|dam_": "河川・ダムの観測",
    "marine|sea_": "海洋観測",
    "earthquake|eq_": "地震の観測",
    "wdi": "世界銀行の統計",
    r"(?:^|[/_-])air_|atmosphere": "大気の観測",
    "catalog|ledger": "観測項目の一覧",
    "world_backend": "観測データの収集",
    "world": "世界観測",
    "cloud|supabase|storage": "アカウントとデータ保存",
    "frontend/study|portal4": "資格学習",
    "study portal": "アプリのメイン画面",
    "startup": "起動画面",
    "home|index.html": "ホーム画面",
    "intelligence": "ニュースと公開情報",
    "sw.js|pwa": "オフライン利用",
    "github/workflows": "自動実行の設定",
    "docs/|\\.md$": "説明資料",
    "tests/": "動作テスト",
    "scripts/": "開発用ツール",
}
TOPICS = {
    "solar wind": "太陽風",
    "solar|sunspot": "太陽の観測",
    "read.only": "データを書き換えない確認処理",
    "auth|owner.only": "利用者の認証",
    "dialogue|conversation[s]?": "対話機能",
    "review mode": "復習モード",
    "cursor": "再開位置",
    "roadmap": "学習計画",
    "exercise[s]?": "練習問題",
    "listening": "聞き取り",
    "exoplanets?": "太陽系外惑星",
    "sorting|sort": "並べ替え",
    "volcano(es)?": "火山",
    "mountains?": "山の情報",
    "rivers?": "河川",
    "dam[s]?": "ダム",
    "fuel": "燃料",
    "electricity": "電力",
    "transport": "交通",
    "tax": "税収",
    "energy": "エネルギー",
    "pca": "主成分分析",
    "thresholds?": "判定の境界値",
    "scientific|science": "科学解説",
    "atlas": "図鑑",
    "attribution|license": "利用条件の表示",
    "observatory": "観測所",
    "checkbox": "チェックボックス",
    "duplicates?|deduplicated": "重複の扱い",
    "sync": "データ同期",
    "deployment|deploy": "公開手順",
    "database|db": "データベース",
    "diagnostic[s]?": "エラーの原因調査",
    "policy": "運用ルール",
    "microphone|voice|speech": "音声入力",
    "drought": "干ばつ",
    "soil": "土壌",
    "humidity": "湿度",
    "equilibrium": "平衡状態",
    "flood": "洪水",
    "moon|lunar": "月の観測",
    "sunset|sunrise|twilight": "日の出・日の入り",
    "water": "水の観測",
    "height|elevation": "高さ",
    "equation|mathematical": "数式の説明",
    "timer": "学習時間の計測",
    "backup|restore|recovery": "バックアップと復元",
    "login|authentication|sign.in": "ログイン",
    "account|device|cross.device": "アカウント・端末別の管理",
    "true.false|shuffle": "選択肢の並び順",
    "startup|splash": "起動時の演出",
    "todo": "やることリスト",
    "audit": "データの点検",
    "browser": "ブラウザでの動作",
    "history": "履歴の管理",
    "forecast": "予報の表示",
    "download|export": "データの書き出し",
    "import": "データの読み込み",
    "icon": "アイコン",
    "color|colour": "色分け",
    "zoom": "拡大・縮小",
    "jma": "気象庁の観測値",
    "osaka": "大阪の観測値",
    "earthquake": "地震情報",
    "theme": "配色テーマ",
    "session": "利用状態の保持",
    "navigation": "画面の移動",
    "annual": "年次データ",
    "rain|precipitation": "降水量",
    "seasonal": "季節ごとの比較",
    "collection|collector": "データ収集",
    "comparison": "データの比較",
    "catalog": "掲載項目の一覧",
    "selector": "項目の選択",
    "quota": "利用回数の制限",
    "photos?|photograph|images?|figures?": "図や写真",
    "cache|offline|service worker": "オフライン保存",
    "gallery": "画像ギャラリー",
    "chart|graph|plot": "グラフ",
    "axis|axes|scale": "目盛り",
    "legend": "凡例",
    "gesture|drag|swipe": "タッチ操作",
    "mobile|iphone|phone": "スマホ表示",
    "layout|responsive": "画面配置",
    "search|filters?": "検索・絞り込み",
    "keyboard|focus": "キーボード操作",
    "accessibility": "使いやすさ",
    "missing|gaps?": "欠測値の扱い",
    "quality flags?": "品質表示",
    "timestamps?|utc|timezone": "時刻の扱い",
    "date|calendar|weekday": "日付表示",
    "units?": "単位",
    "labels?": "表示名",
    "freshness|stale": "更新状況の判定",
    "provenance|sources?|evidence": "出典の確認",
    "readback": "保存値の再照合",
    "correlation": "相関分析",
    "temperature": "気温",
    "wind": "風の観測",
    "weather": "気象情報",
    "equations?|formula": "数式の解説",
    "lessons?|articles?|drafts?": "教材の内容",
    "flashcards?|review cards?": "復習",
    "lazy|defer": "必要な時だけ読み込む処理",
    "csv": "CSVデータ",
}
MODULES = [(re.compile(pattern, re.I), label) for pattern, label in FEATURES.items()]
KEYWORDS = [(re.compile(rf"\b(?:{pattern})\b", re.I), label) for pattern, label in TOPICS.items()]


def changes(revision):
    # A merge describes the net change relative to the branch it landed on.
    data = subprocess.check_output(
        [
            "git",
            "log",
            "--root",
            "--diff-merges=first-parent",
            "--no-renames",
            "--name-status",
            "-z",
            "--format=@%H",
            revision,
        ],
        encoding="utf-8",
        errors="replace",
    )
    fields = iter(data.rstrip("\0").split("\0"))
    result = {}
    for field in fields:
        if field.startswith("@"):
            files = result[field[1:]] = []
        else:
            files.append((field.strip(), next(fields)))
    return result


JAPANESE = re.compile("[ぁ-んァ-ヶ一-龥]")
ARTICLE = re.compile(r"\b[A-Z]{2,6}\.\d+\b")


def article_titles():
    titles = {}
    for path in Path("assets/world-encyclopedia/items").glob("*.json"):
        for key, item in json.loads(path.read_text(encoding="utf8")).get("items", {}).items():
            if item.get("title_ja"):
                titles[key] = item["title_ja"]
    return titles


def release_notes(revision):
    log = subprocess.check_output(
        ["git", "log", "--format=@%H", "--root", "-U0", revision, "--", "CHANGELOG*", "NEXUS*md"],
        encoding="utf8",
        errors="replace",
    )
    notes = {}
    for line in log.splitlines():
        if re.fullmatch("@[a-f0-9]{40}", line):
            sha = line[1:]
        elif line.startswith("+#") and JAPANESE.search(line) and len(line) <= 90:
            notes.setdefault(sha, line.lstrip("+# "))
    return notes


def action(title, paths, merge, focus):
    if merge and re.search(r"\bmain\b|remote-tracking branch", title, re.I):
        return "並行して進んだ作業を取り込み、開発中の内容と統合しました"
    if re.search(r"refresh .*cache|update .*cache|bump .*cache", title, re.I):
        return "端末に残った古いファイルを更新できるよう、保存版を切り替えました"
    if re.search(r"avoid unreachable microsoft apt", title, re.I):
        return "接続できない配布元が原因でブラウザ検査が止まる問題に対処しました"
    if re.search(r"without changing ids", title, re.I):
        return "データ識別子を維持して表示名を変更しました"
    if re.search(r"merge (branch|commit)|synchronize .*integration", title, re.I):
        return "別の開発作業の変更を取り込みました"

    if re.search(r"^style|prettier|formatting|\bruff\b", title, re.I):
        return "コードの書き方を統一しました"
    if all("test" in path for path in paths) or re.match(r"test\b", title, re.I):
        return "動作を確認する自動テストを更新しました"
    if re.match(r"^ci\b", title, re.I):
        return "自動検査の実行手順を変更しました"
    if re.match(r"^refactor\b", title, re.I):
        return "内部の処理を整理しました"
    if re.match(r"^fix\b|repair\b|correct\b", title, re.I):
        return "不具合を修正しました"
    if re.search(r"\bdrafts?\b", title, re.I) and "encyclopedia" in " ".join(paths):
        return "教材の下書きを更新しました"
    if re.match(r"^verify|^audit|^check\b", title, re.I):
        return "検証内容を更新しました"
    if re.match(r"^rename\b", title, re.I):
        return "名称を変更しました"
    if re.match(r"^restore\b", title, re.I):
        return "以前の状態に戻す変更を加えました"
    if re.match(r"^docs\b|^document\b", title, re.I):
        return "説明を更新しました"
    if focus and re.match(r"^(add |feat[:(]|enable |support )", title, re.I):
        return f"{focus}に関する機能や内容を追加しました"
    if focus and re.match(r"^expand|extend|deepen", title, re.I):
        return f"{focus}の内容を拡充しました"
    if merge:
        return "別の開発作業で行った変更を取り込みました"
    return ""


def describe(subject, merge, files, titles, note=None):
    if not files:
        return (
            "履歴を統合しました。ファイルの内容は変わっていません。"
            if merge
            else "ファイル変更のない記録です。"
        )
    title = subject.split(" · Merge pull request")[0]
    paths = [path for _, path in files]
    modules = Counter()
    for path in paths:
        label = next((name for pattern, name in MODULES if pattern.search(path)), None)
        if label:
            modules[label] += 1
    areas = "・".join(name for name, _ in modules.most_common(2))
    filename = PurePosixPath(paths[0]).name
    target = areas or f"「{filename}」"
    codes = ARTICLE.findall(title)
    if not codes and len(paths) < 20:
        codes = list(dict.fromkeys(ARTICLE.findall(" ".join(paths))))
    topics = [titles.get(code, code) for code in codes[:2]]
    topics.extend(name for pattern, name in KEYWORDS if pattern.search(title))
    title = re.sub(r"^[a-z]+(?:\([^)]+\))?:\s*", "", title) if JAPANESE.search(title) else title
    japanese = JAPANESE.search(title)
    focus = "、".join(topics[:2]) if not japanese else ""

    counts = Counter(op for op, _ in files)
    actions = "、".join(
        f"{counts[op]}件を{name}"
        for op, name in [("A", "追加"), ("M", "更新"), ("D", "削除"), ("T", "形式変更")]
        if counts[op]
    )
    if japanese:
        detail = re.sub(r"\s*\(#\d+\)$", "", title).rstrip("。")
        if detail.startswith(target + "｜"):
            detail = detail[len(target) + 1 :]
    elif note:
        detail = f"変更記録「{note}」"
    else:
        detail = action(title, paths, merge, focus)
    if not detail and focus:
        detail = f"{focus}に関する部分を更新しました"
    if focus and focus not in detail:
        target += f"（{focus}）"
    if len(paths) == 1:
        evidence = f"「{filename}」を" + {
            "A": "追加",
            "M": "更新",
            "D": "削除",
            "T": "形式変更",
        }.get(files[0][0], "変更")
        if not areas:
            target = "ファイルの変更"
    else:
        evidence = f"ファイル{actions}"
        if not detail and not focus:
            evidence += f"（{filename} など）"
    return f"{target} ｜ {detail + '。' if detail else ''}{evidence}。"
