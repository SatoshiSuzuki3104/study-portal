"""Japanese change notes from first-parent diffs using both sides of each patch."""

import hashlib
import re
import subprocess
import tempfile
from pathlib import PurePosixPath

# Match specific features before the broader modules that contain them.
FEATURES = {
    r"(?:^|/)origin(?:[./_-]|$)": "開発年代記",
    "study-grove|forest|grove": "ひびの森",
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
    "sw.js|pwa": "オフライン利用",
    "github/workflows": "自動実行の設定",
    "docs/|\\.md$": "説明資料",
    "tests/": "動作テスト",
    "scripts/": "開発用ツール",
}
MODULES = [(re.compile(pattern, re.I), label) for pattern, label in FEATURES.items()]


def patches(stream):
    """Stream one file at a time. Git prefixes every patch line, including blank lines."""
    current = None
    path = None
    lines = []
    for line in stream:
        if line.startswith((b"diff --git ", b"@")) and not line.startswith(b"@@"):
            if path is not None:
                yield current, path, b"".join(lines)
            lines = []
            if line.startswith(b"@"):
                current = line.strip()[1:].decode("ascii")
                path = None
                yield current, None, b""
            else:
                path = line.rstrip().split(b" b/", 1)[-1].decode("utf8", "replace")
        elif len(lines) < 360 and line.startswith(
            (b"+", b"-", b"@@", b"Binary", b"new ", b"deleted ", b"old ")
        ):
            if path and path.endswith(("world500-catalog.js", ".html")):
                lines.append(line[:2000000].rstrip(b"\n") + b"\n")
            else:
                lines.append(line[:2048].rstrip(b"\n") + b"\n")
    if path is not None:
        yield current, path, b"".join(lines)


def summaries(commits):
    if not commits:
        return {}
    result = {}
    reusable = {}
    command = [
        "git",
        "-c",
        "core.quotePath=false",
        "log",
        "--no-walk=unsorted",
        "--stdin",
        "--root",
        "--diff-merges=first-parent",
        "--no-renames",
        "--no-color",
        "--no-ext-diff",
        "--no-textconv",
        "--format=@%H",
        "-U0",
    ]
    with tempfile.TemporaryFile() as revisions:
        revisions.write("\n".join(commits).encode("ascii") + b"\n")
        revisions.seek(0)
        with subprocess.Popen(command, stdin=revisions, stdout=subprocess.PIPE) as process:
            for sha, path, patch in patches(process.stdout):
                if path is None:
                    result[sha] = []
                else:
                    options = result[sha]
                    key = (path, hashlib.sha256(patch).digest())
                    if key not in reusable:
                        reusable[key] = analyze(path, patch)
                    options.extend(reusable[key])
                    options.sort(reverse=True, key=lambda item: item[0])
                    del options[12:]
            if process.wait():
                raise RuntimeError("Git history read failed")
    return {sha: combine(options) for sha, options in result.items()}


# Only extract short, recognizable facts. Do not publish raw diff lines.
PRIVATE = re.compile(
    r"password|secret|token|api.?key|bearer|https?://|[\w.-]+@[\w.-]+|[A-Za-z0-9_=-]{45}", re.I
)
JAPANESE = re.compile("[ぁ-んァ-ヶ一-龥]")
WORDS = re.compile(r"[A-Z]+(?=[A-Z][a-z]|$)|[A-Z]?[a-z]+|\d+")
LABELS = {
    "width": "幅",
    "height": "高さ",
    "max-width": "最大幅",
    "min-height": "最低の高さ",
    "font-size": "文字サイズ",
    "padding": "内側の余白",
    "margin": "外側の余白",
    "gap": "項目の間隔",
    "opacity": "不透明度",
    "timeout": "待ち時間",
    "timeout-minutes": "制限時間（分）",
    "limit": "上限",
    "max": "最大値",
    "min": "最小値",
    "interval": "間隔",
    "days": "日数",
    "delay": "待機時間",
    "version": "バージョン",
    "cron": "自動実行時刻",
    "disabled": "操作の無効化",
    "hidden": "非表示",
    "enabled": "有効化",
    "required": "必須指定",
    "display": "表示方法",
    "overflow": "はみ出した部分の表示",
    "border-radius": "角の丸み",
    "color": "文字色",
    "background": "背景",
    "grid-template-columns": "列の配置",
    "line-height": "行の高さ",
    "position": "配置方法",
    "title_ja": "日本語の題名",
    "label": "表示名",
    "title": "見出し",
    "unit": "単位",
    "name": "名前",
}
FUNCTION = re.compile(r"(?:^|\s)(?:function\s*\*?|def|class)\s+([A-Za-z_]\w*)\s*[(::\\{]")
VALUE = re.compile(
    r"""^\s*['"]?([\w-]+)['"]?\s*(?::|=(?!=))\s*['"]?([\w.%# -]{1,35})['"]?[,;]?\s*$"""
)
TEXT = re.compile(r"""['"`>]([^'"<>\n`{}$\\|]{2,90})['"`<]""")
NORMALIZE = re.compile(r"""[\s,;{}()'"]+""")
TERMS = {
    "date": "日付",
    "time": "時刻",
    "timer": "タイマー",
    "chart": "グラフ",
    "cache": "キャッシュ",
    "diary": "日記",
    "todo": "予定",
    "voice": "音声",
    "memory": "記憶練習",
    "answer": "回答",
    "question": "問題",
    "observation": "観測値",
    "metric": "観測項目",
    "world": "世界観測",
    "dashboard": "一覧画面",
    "day": "日付",
    "history": "履歴",
    "summary": "要約",
    "button": "ボタン",
    "card": "カード",
    "review": "復習",
    "study": "学習",
    "record": "記録",
    "series": "時系列",
    "station": "観測地点",
    "file": "ファイル",
    "storage": "保存領域",
    "backup": "バックアップ",
    "session": "利用状態",
    "user": "利用者",
    "source": "出典",
    "label": "表示名",
    "legend": "凡例",
    "axis": "軸",
    "data": "データ",
    "value": "値",
    "settings": "設定",
    "input": "入力",
    "filter": "絞り込み",
    "image": "画像",
    "photo": "写真",
    "lesson": "教材",
    "search": "検索",
    "report": "報告書",
    "error": "エラー",
    "quality": "品質",
    "missing": "欠測",
    "result": "結果",
    "event": "イベント",
    "weather": "気象情報",
    "forecast": "予報",
    "notification": "通知",
    "news": "ニュース",
    "paper": "論文",
    "catalog": "一覧",
    "table": "表",
    "location": "地点",
    "route": "経路",
    "color": "色",
    "theme": "テーマ",
    "sync": "同期",
    "analysis": "解析",
    "schedule": "予定",
    "progress": "進捗",
    "account": "アカウント",
    "animal": "動物",
    "grove": "ひびの森",
    "sky": "空",
    "trees": "木々",
    "panel": "パネル",
    "feedback": "フィードバック",
    "quiz": "一問一答",
    "selection": "選択内容",
    "interval": "間隔",
    "layout": "配置",
    "message": "メッセージ",
    "prompt": "指示文",
    "detail": "詳細",
    "marker": "目印",
    "snapshot": "保存時点のデータ",
}
VERBS = {
    "render": "を画面に描く",
    "show": "を表示する",
    "load": "を読み込む",
    "fetch": "を取得する",
    "read": "を読み取る",
    "save": "を保存する",
    "store": "を保存する",
    "parse": "を読み解く",
    "format": "の表示を整える",
    "build": "を組み立てる",
    "create": "を作る",
    "update": "を更新する",
    "validate": "を検証する",
    "check": "を確認する",
    "normalize": "の表記を統一する",
    "select": "を選ぶ",
    "filter": "を絞り込む",
    "restore": "を復元する",
    "remove": "を取り除く",
    "delete": "を削除する",
    "clear": "をクリアする",
    "reset": "を初期化する",
    "open": "を開く",
    "add": "を追加する",
    "collect": "を集める",
    "draw": "を描く",
    "calculate": "を計算する",
    "compare": "を比較する",
    "get": "を取り出す",
    "set": "を設定する",
    "ensure": "を確認する",
    "write": "を書き込む",
}


def function_label(name):
    words = [word.lower() for word in WORDS.findall(name)]
    objects = list(dict.fromkeys(TERMS[w] for w in words if w in TERMS))
    verb = next((VERBS[w] for w in words if w in VERBS), "")
    return "・".join(objects[-2:]) + verb + "処理" if objects and verb else ""


def literals(lines):
    for line in lines:
        if not JAPANESE.search(line):
            continue
        for value in TEXT.findall(line):
            if (
                JAPANESE.search(value)
                and not PRIVATE.search(value)
                and len(value.strip()) >= 2
                and value.count("（") == value.count("）")
                and not value.endswith((".html", ".js", ".md"))
            ):
                yield value.strip()


def fields(lines):
    result = {}
    for line in lines:
        match = VALUE.match(line)
        if match:
            key, value = match.groups()
            if key in LABELS:
                result[key] = value
    return result


CSS = re.compile(r"(?:^|[;{])\s*([a-z-]+)\s*:\s*([.#\w% -]{1,32})(?=[;}])")
ASSIGN = re.compile(r"""^(?:(?:const|let|var)\s+)?([\w.]+)\s*=\s*([^=;]{1,55});?$""")
EVENTS = {
    "click": "クリック",
    "change": "選択変更",
    "submit": "送信",
    "input": "入力",
    "scroll": "スクロール",
    "keydown": "キー入力",
    "resize": "画面サイズ変更",
    "pointerdown": "押し始め",
    "pointermove": "指やマウスの移動",
    "pointerup": "指やマウスを離す",
}
API = {
    "AbortController(": "進行中の処理を途中で取り消せるようにしました",
    ".abort(": "進行中の処理を中断する呼び出しを加えました",
    "preventDefault(": "ブラウザの既定動作を止める処理を加えました",
    "stopPropagation(": "操作が親要素にも伝わるのを防ぐ処理を加えました",
    "IntersectionObserver(": "要素が表示範囲に入ったかどうかを監視します",
    "ResizeObserver(": "表示領域の大きさの変化を監視します",
    "requestAnimationFrame(": "画面の再描画に合わせて処理を実行します",
    "scrollIntoView(": "対象が見える位置まで画面をスクロールします",
    "Number.isFinite(": "数値が有限かどうかを判定します",
    "Array.isArray(": "値が配列かどうかを確認します",
    "Math.round(": "数値を四捨五入する処理を加えました",
    "Promise.all(": "複数の非同期処理の完了をまとめて待ちます",
    "Promise.allSettled(": "一部が失敗しても、すべての非同期処理の結果を待ちます",
    "toLocaleString('ja-JP'": "日本語の表記規則で値を表示します",
    "If-None-Match": "保存版の識別子をサーバーに送り、更新の有無を確認します",
    "aria-label": "読み上げ用の名前を設定する記述を加えました",
    'loading="lazy"': "画像などの読み込みを表示位置に近づくまで遅らせます",
    "clearTimeout(": "予約したタイマーを解除する処理を加えました",
    "setTimeout(": "時間を置いて処理を実行するようにしました",
    "JSON.parse(": "JSON形式の文字列を読み取る処理を加えました",
    "JSON.stringify(": "データをJSON形式の文字列に変換します",
    "math.isfinite(": "無限大や非数を区別する判定を加えました",
    "raise ValueError(": "不正な値をエラーとして扱う分岐を加えました",
    "raise RuntimeError(": "処理を続けられない場合にエラーを通知します",
    "assert.throws(": "想定したエラーが発生するかテストします",
    "assert.rejects(": "非同期処理が想定どおり失敗するかテストします",
    "assert.deepEqual(": "入れ子になったデータの中身まで一致するかテストします",
    "assertRaises(": "指定した例外が発生するかテストします",
    "wait_for(": "対象の準備が整うのを待つ処理を加えました",
    "workflow_dispatch:": "GitHubの画面から手動実行できるようにしました",
    "fetch-depth: 0": "最新の版だけでなくGitの全履歴を取得します",
}


def paired_lines(before, after):
    if len(before) != len(after):
        return
    for a, b in zip(before, after):
        if a == b or not a or not b:
            continue
        left, right = ASSIGN.fullmatch(a), ASSIGN.fullmatch(b)
        if left and right and left[1] == right[1] and left[2] != right[2]:
            key = left[1].split(".")[-1]
            label = LABELS.get(key, TERMS.get(key, key))
            if key == "disabled" and right[2] in ("true", "false"):
                yield (
                    90,
                    "操作を無効にしました。" if right[2] == "true" else "操作を有効に戻しました。",
                )
            elif key == "CACHE":
                yield 42, "端末のキャッシュを新しい版に切り替えました。"
            elif key not in ("i", "x", "y", "_") and len(key) > 1:
                yield 61, f"{label}に設定する値を「{left[2]}」から「{right[2]}」に変更しました。"
        old_css = dict(CSS.findall(a))
        for key, val in CSS.findall(b):
            if key in LABELS and key in old_css and old_css[key] != val:
                yield 91, f"{LABELS[key]}を{old_css[key]}から{val}に変更しました。"
        if len(a) > 400 or len(b) > 400:
            continue
        if a.startswith(("if ", "if(")) and b.startswith(("if ", "if(")):
            old_condition = a[2:].strip().rstrip(" {:")
            new_condition = b[2:].strip().rstrip(" {:")
            if len(old_condition) + len(new_condition) < 116 and old_condition != new_condition:
                yield 67, f"分岐の条件を「{old_condition}」から「{new_condition}」に変更しました。"
        if re.match(r"^[\w.]+\(", a) and re.match(r"^[\w.]+\(", b):
            old_call = a.split("(")[0]
            new_call = b.split("(")[0]
            if old_call != new_call and old_call != "if":
                yield 59, f"呼び出す処理を「{old_call}」から「{new_call}」に切り替えました。"


def syntax_facts(old, new):
    if "local_date.gte." in old and "eq.{day}" in new and "local_date" in new:
        yield (
            112,
            "日付の範囲でまとめて取得する方法から、指定日ごとに読み出す方法に切り替えました。",
        )
    if "return False" in new and "古文書" in new and "手紙" in new:
        yield 115, "手紙や古文書が見つかったという見出しを、科学の発見記事から除外します。"
    if "openOrigin(archive," in old and "openOrigin(days," in new:
        yield (
            110,
            "従来の画面と同じく日別の履歴を先頭で受け取り、マージ数と版の情報を別に渡せるようにしました。",
        )
    if (
        "summary.toLowerCase().includes(query)" in new
        and "title.toLowerCase().includes(query)" in old
    ):
        yield (
            115,
            "件名とコミット番号に加え、日本語の要約に含まれる言葉でも検索できるようにしました。",
        )
    if "data.days" in new and "summarizeHistory(" in new and "search.oninput" in new:
        yield 110, "開発履歴を日付ごとにまとめ、入力した言葉で絞り込めるようにしました。"
    for api, desc in API.items():
        if api in new and api not in old:
            yield 62, desc + "。"
    for match in re.finditer(r"""(?:function|def)\s+(\w+)\(([^)\n]{1,150})\)""", new):
        prior = re.search(r"(?:function|def)\s+" + re.escape(match[1]) + r"\(([^)\n]+)\)", old)
        if prior:
            previous = {x.strip().split("=")[0].strip() for x in prior[1].split(",")}
            args = [x.strip().split("=")[0].strip() for x in match[2].split(",")]
            extra = [arg for arg in args if arg not in previous and arg.isidentifier()]
            if extra:
                yield 81, f"「{match[1]}」に「{'、'.join(extra[:3])}」を渡せるようにしました。"
    if not old and new:
        for key, value in CSS.findall(new):
            if key in LABELS:
                yield 56, f"{LABELS[key]}を{value}に設定する指定を追加しました。"
                break


def changed_words(before, after):
    """Locate the replaced terms after eliminating common prefixes and suffixes."""
    a, b = before.split(), after.split()
    while a and b and a[-1] == b[-1]:
        a.pop()
        b.pop()
    index = 0
    while index < min(len(a), len(b)) and a[index] == b[index]:
        index += 1
    return " ".join(a[index:]), " ".join(b[index:])


def small_change(old, new, path):
    if "【重要事項・正誤の色分け（必須）】" in old and "教材の視覚的表現" in new:
        yield 106, "教材作成の指示に、重要な語句だけに下線や背景色、太字を付ける指定を加えました。"
    if "継続指示・引継ぎと最適化" in new and path == "AGENTS.md":
        yield (
            86,
            "短い継続指示でも担当範囲と統合手順を守り、未解決事項を台帳へ引き継ぐルールを加えました。",
        )
    if "utc-new" in old and '"date-only-today", "recent"' in new:
        yield (
            101,
            "ニュースの並び順のテストを、当日の日付だけが分かる記事を直近の記事より前に置く期待値に直しました。",
        )
    if ".diary418-kind-bad strong" in old and ".count() == 4" in new:
        yield (
            105,
            "日記の表示テストで、分類欄の数と太字のラベル・本文の数を別々に確かめるようにしました。",
        )
    if "air-dose-level-survey" in new and old.replace(chr(92) * 2, chr(92)) == new:
        yield 93, "空間線量の公表ページとPDFを探すパターンから、余分なエスケープを取り除きました。"
    if "catalog_urls = re.findall" in new and "catalog_urls = re.findall" in old:
        yield 66, "テストで図鑑データの読み込み先と版番号を探す正規表現の書き方を整理しました。"
    if "run: python3 -m pip install" in old and "run: |" in new:
        yield (
            86,
            "依存パッケージのインストール手順を、複数行のコマンドを実行できる形式に変更しました。",
        )
    if "ledger_anchor" in old and "ledger_anchor" in new:
        yield 53, "履歴のテストで使う目印の文字列の組み立て方を変更しました。"
    if path == "sw.js" and ("study-portal-v" in old or "study-portal-v" in new):
        yield 43, "オフライン用の保存先を新しい版に切り替え、旧版と区別します。"
    if not old.strip() and not new.strip():
        yield 6, "空行の配置を調整しました。"
        return
    if "reviews.length ? reviews : active" in new and "reviewCount" in new:
        yield (
            116,
            "復習待ちのカードがあるときは、それらを先に並べ、なくなったら通常のカードに戻るようにしました。",
        )
    if "function groveLight" in new and "朝焼け" in new:
        yield 115, "ひびの森で時間帯に応じて空の明るさや朝焼けを切り替える処理を追加しました。"
    if "chart" in path.lower() or "dashboard" in path.lower():
        if "hitLeft" in new and "hitRight" in new and "local.x" in new:
            yield (
                107,
                "グラフ上でカーソルが反応する左右の範囲を、描画範囲とは別に指定できるようにしました。",
            )
    if "sourceid" in old and "sourceid" in new and "world_bank" in path and "not in" in new:
        yield 71, "世界銀行から届いたデータの提供元を判定する条件を変更しました。"
    if "packages.microsoft.com" in new and ("disable" in new.lower() or "mv " in new):
        yield 92, "テスト準備中に接続できないMicrosoftの配布元を無効化する手順を加えました。"
    for name, desc in [
        ("source_id", "データの出典"),
        ("metric_id", "観測項目"),
        ("order", "並べ替えの順序"),
        ("path", "対象のパス"),
        ("run", "実行コマンド"),
        ("uses", "自動処理に使う部品"),
    ]:
        pattern = rf"""(?m)^['"]?{name}['"]?:\s*['"]?([\w.*/@ -]{{2,55}})['"]?,?$"""
        match = re.search(pattern, new)
        if match and match[1] not in old:
            prior = re.search(pattern, old)
            if prior:
                yield 83, f"{desc}を「{prior[1]}」から「{match[1]}」に変更しました。"
            else:
                yield 46, f"{desc}に「{match[1]}」を追加しました。"
    for match in re.finditer(r"([\w.]+)\s*(>=|<=|===|==|>|<)\s*(\d+)\b", new):
        prev = re.search(re.escape(match[1]) + r"\s*" + re.escape(match[2]) + r"\s*(\d+)\b", old)
        if (
            prev
            and prev[1] != match[3]
            and len(match[1]) > 1
            and len(re.findall(re.escape(match[1]) + r"\s*" + re.escape(match[2]) + r"\s*\d+", old))
            == 1
        ):
            bound = {">=": "以上", ">": "超", "<": "未満", "<=": "以下"}.get(match[2], "")
            key = match[1].replace(".length", "の長さ")
            yield 92, f"「{key}」の判定基準を{prev[1]}{bound}から{match[3]}{bound}に変更しました。"
    if "test" in path:
        for match in re.finditer(r"""(?:test|it)\(['"]([^'"]{4,90})['"]""", new):
            if match[1] not in old:
                yield 43, f"「{match[1]}」というテストを定義しました。"
        for pattern, label in [
            (r"assert(?:\.|\s+)([\w.]+)", "検査"),
            (r"\.toHaveText\(['\"]([^'\"]+)", "表示の確認"),
        ]:
            match = re.search(pattern, new)
            if match and match[0] not in old:
                yield 44, f"「{match[1]}」を使う{label}を加えました。"
    if path.endswith((".md", ".txt")):
        heading = re.search(r"(?m)^#+ (.{3,75})$", new)
        if heading and heading[1] not in old:
            yield 30, f"説明資料に「{heading[1]}」の見出しを追加しました。"
    for match in re.finditer(r"""(?:require|readFileSync|import)\(['"]([\w./-]+)['"]""", new):
        if match[1] not in old:
            yield 51, f"「{match[1]}」を読み込む処理を加えました。"
    for match in re.finditer(r"(?m)^from ([\w.]+) import ([\w, ]+)", new):
        if match[0] not in old:
            yield 36, f"「{match[1]}」から読み込む機能に「{match[2][:48]}」を指定しました。"
    # Keep short, concrete evidence for changes that do not match a feature rule.
    if len(old) + len(new) < 4000:
        left, right = changed_words(old, new)
        if (
            left
            and right
            and len(left) + len(right) < 80
            and re.search(r"\w", left)
            and re.search(r"\w", right)
        ):
            yield 32, f"記述を「{left}」から「{right}」に置き換えました。"
    for match in re.finditer(r"\b([a-zA-Z_]\w{3,}(?:\.\w+)*)\(", new):
        if match[0] not in old and match[1] not in ("function", "return", "else", "catch"):
            label = function_label(match[1])
            yield 31, f"{label or '処理'}「{match[1]}」を呼び出す記述を追加しました。"
            break


def facts(before, after, path):
    old, new = "\n".join(before), "\n".join(after)
    if old and new and NORMALIZE.sub("", old) == NORMALIZE.sub("", new):
        yield 16, "改行や区切り記号を整理し、コードの書式をそろえました。"
        return
    yield from small_change(old, new, path)
    yield from paired_lines(before, after)
    yield from syntax_facts(old, new)
    previous, current = fields(before), fields(after)
    for key, value in current.items():
        if key in previous and previous[key] != value:
            yield 94, f"{LABELS[key]}を「{previous[key]}」から「{value}」に変更しました。"
        elif key == "cron" and not previous.get(key):
            yield 88, f"自動実行の時刻を「{value}」（UTC）に設定しました。"
    if (
        "Math.round(interval / 3)" in new
        and "Math.max(1," in new
        and "missed.has(event.date)" in new
    ):
        yield (
            125,
            "同じ日に一度間違えた復習では、次の間隔を前回の3分の1に短縮し、四捨五入して最短1日にしました。",
        )
    if "renderDiaryButtonDate(" in new and "world500Prev" in new and "world500Next" in new:
        yield 125, "日記で選んだ日を基準に、前日と翌日のボタンにそれぞれの日付を表示します。"
    if "setStatus(" in new and "現在の回答は残しています" in new:
        yield 120, "回答中に連続練習を止めても、入力済みの回答を消さずに残すようにしました。"
    if "title_ja" in new and "title_ja" not in old:
        for line in after:
            if "title_ja" in line and "未作成" not in line:
                for title in literals([line]):
                    yield 95, f"「{title}」を日本語の項目名として追加しました。"
                    break
                break
    texts = set(literals(before))
    fresh = list(dict.fromkeys(t for t in literals(after) if t not in texts and t not in old))
    removed = sorted(t for t in texts if t not in new)
    if len(removed) == len(fresh) == 1 and len(before) == len(after) == 1:
        yield 96, f"「{removed[0]}」という記述を「{fresh[0]}」に変更しました。"
    elif fresh:
        text = next((s for s in fresh if len(s) >= 6), fresh[0])
        if any(
            text in line
            and any(word in line for word in ("textContent", "setStatus(", "el(", "toast("))
            for line in after
        ):
            yield 80, f"画面に「{text}」を表示する処理を加えました。"
        elif path.endswith(".json"):
            yield 68, f"掲載内容に「{text}」を加えました。"
        else:
            yield 63 if len(text) > 4 else 44, f"「{text}」という記述を加えました。"
    elif len(removed) == 1 and not new:
        yield 49, f"「{removed[0]}」という記述を削除しました。"
    if path.endswith((".md", ".txt")):
        for line in after:
            note = line.lstrip("# -*").strip()
            if (
                6 <= len(note) <= 80
                and "担当" not in note
                and "共通ファイル" not in note
                and JAPANESE.search(note)
                and note not in old
                and "`" not in note
            ):
                yield (
                    100 if "CHANGELOG" in path and "変更" in note else 71,
                    f"説明に「{note}」を追記しました。",
                )
                break
    for pattern, message in [
        (r"\.addEventListener\(['\"](\w+)", "「{}」の操作に反応する処理を追加しました。"),
        (
            r"\.classList\.add\(['\"]([\w-]+)",
            "画面の要素に「{}」のスタイルを適用する処理を追加しました。",
        ),
        (r"\.setItem\(['\"]([\w.-]+)", "「{}」を端末に保存する処理を追加しました。"),
        (r"\.getItem\(['\"]([\w.-]+)", "端末に保存された「{}」を読み出す処理を追加しました。"),
        (r"\.removeItem\(['\"]([\w.-]+)", "端末に保存された「{}」を削除する処理を追加しました。"),
    ]:
        for match in re.finditer(pattern, new):
            if match[0] not in old:
                yield 78, message.format(EVENTS.get(match[1], match[1]))
                break
    for src, other, verb in [(new, old, "追加"), (old, new, "削除")]:
        for func in FUNCTION.findall(src):
            if func not in other and len(func) > 2:
                label = function_label(func)
                if func.startswith("test_"):
                    yield 52, f"「{func[5:]}」を確かめるテストを{verb}しました。"
                else:
                    yield (
                        79 if label else 46,
                        f"{label or '処理'}「{func}」の定義を{verb}しました。",
                    )
                break
    if len(before) == len(after) == 1:
        a, b = before[0], after[0]
        if a.startswith("return ") and b.startswith("return ") and max(len(a), len(b)) < 52:
            yield 69, f"返す値を「{a[7:].rstrip(';')}」から「{b[7:].rstrip(';')}」に変更しました。"


def inline_text(body):
    """Compare visible text inside compact HTML and embedded study instructions."""
    old, new = {}, {}
    for line in body.splitlines():
        if not line.startswith(("-", "+")):
            continue
        side = new if line[0] == "+" else old
        for value in re.findall(r">([^<>]{2,240})<", line):
            for sentence in value.split("。"):
                if (
                    JAPANESE.search(sentence)
                    and len(sentence) <= 65
                    and not PRIVATE.search(sentence)
                ):
                    side[sentence] = True
        if "baseCommon=" in line:
            for value in line[1:].split(r"\n"):
                if 7 <= len(value) <= 65 and JAPANESE.search(value) and not PRIVATE.search(value):
                    side[value] = side.get(value, 0) + 1
    dropped = [s for s in old if old[s] > new.get(s, 0)]
    added = [s for s in new if new[s] > old.get(s, 0)]
    if any("ChatGPTへ話しかける前提" in s for s in dropped) and any(
        "NEXUS内のマイク・手入力" in s for s in added
    ):
        yield (
            112,
            "日記の入力案内を、ChatGPTへの音声入力に加えて、NEXUS内のマイクや手入力も選べる説明に変えました。",
        )
    if len(dropped) == len(added) == 1:
        yield 98, f"画面の案内を「{dropped[0]}」から「{added[0]}」に変更しました。"
    elif added and len(added) <= 3:
        yield 88, "画面の案内に『" + "。".join(added[:2]) + "』と明記しました。"
    if dropped and not added and all(s in new for s in dropped):
        yield 101, f"教材の指示で重複していた「{dropped[0]}」などを一度だけ記載するようにしました。"
    opacity = re.findall(r"青バッジのみ(\d+%)", body)
    if len(opacity) == 2 and opacity[0] != opacity[1]:
        yield (
            113,
            f"専門用語を示す青いバッジの背景の不透明度を{opacity[0]}から{opacity[1]}に変えました。",
        )


def asset_facts(body, path):
    # Extract only typed public values from long generated lines. Never emit URLs.
    if path.endswith(".html"):
        yield from inline_text(body)
    before, after = {}, {}
    for line in body.splitlines():
        if not line.startswith(("+", "-")):
            continue
        values = after if line.startswith("+") else before
        if path.endswith((".html", ".js", ".mjs")):
            for file, version in re.findall(r"([\w.-]+\.(?:js|css|json))\?v=([.\w-]{1,80})", line):
                values[file] = version
            if (
                path.endswith(".html")
                and "nexus-startup-art.js" in line
                and line.startswith("+")
                and "async" in line
                and "-<" in body
                and body.count("nexus-startup-art.js") == 1
            ):
                yield (
                    104,
                    "起動画面の演出を、ほかの画面の読み込みと並行して読み込めるようにしました。",
                )
            for heading in re.findall(r"<h[1-4]>([^<>]{2,48})</h[1-4]>", line):
                if JAPANESE.search(heading) and not PRIVATE.search(heading):
                    values["見出し"] = heading
        if path.endswith("ledger.csv"):
            row = line[1:].split(",", 5)
            if len(row) == 6 and re.fullmatch(r"[A-Z]+\.\d+", row[0]):
                values[row[0]] = row[1], row[3]
        elif path.endswith("world500-catalog.js"):
            line = line.replace('": "', '":"').replace('", "', '","')
            for code, title, stage in re.findall(
                r'"id":"([A-Z]+\.\d+)","name":"([^"]{1,70})",[^{}]{0,240}?"stage":"(\w+)"', line
            ):
                values[code] = title, stage
    for key, value in after.items():
        if key not in before or before[key] == value:
            continue
        other = before[key]
        if isinstance(value, tuple):
            if value[0] != other[0] and not PRIVATE.search(value[0] + other[0]):
                yield 89, f"{key}の項目名を「{other[0]}」から「{value[0]}」に変更しました。"
            elif other[1] == "not_implemented" and value[1] == "adapter_unverified":
                yield (
                    89,
                    f"{key}の収集状況を未実装から、取得処理を用意して検証を待つ段階に変更しました。",
                )
        elif key == "見出し":
            yield 93, f"見出しを「{other}」から「{value}」に変更しました。"
        elif not PRIVATE.search(other + value) and len(other + value) < 74:
            yield 37, f"{key}の読み込み先を旧版（{other}）から新版（{value}）に切り替えました。"
    if "commons.wikimedia.org/wiki/File:" in body and "CC BY" in body:
        ids = re.findall(r"(?m)^\+\s*(P\d+):", body)
        if ids:
            yield 79, "、".join(ids[:5]) + "に写真の出典と利用条件を登録しました。"
    if (
        "-          WORLD_INTELLIGENCE_GEMINI_API_KEY:" in body
        and "+          NEXUS_GEMINI_API_KEY:" in body
    ):
        yield 101, "ニュース要約の認証設定を、専用の設定から既存のNEXUS用の設定に切り替えました。"


def feature_changes(path, added):
    """Prefer connected actions and visible results over incidental styling."""
    if (
        path.endswith("/grove-scene.mjs")
        and re.search(r"(?m)^function wander\(", added)
        and "drawAnimal(" in added
        and "visitors" in added
    ):
        yield 118, "島を訪れる動物を一体ずつ描き、時間の経過に合わせて動き回るようにしました。"
    if (
        path.endswith(".html")
        and "日記プロンプトをコピー" in added
        and "寝る前の一問一答" in added
        and ".slice(0, 10)" in added
    ):
        yield (
            118,
            "昨日の日記が未登録ならホームから入力でき、寝る前に最大10問の一問一答に取り組めるようにしました。",
        )
    if "function " in added or "def " in added:
        for name in FUNCTION.findall(added):
            label = function_label(name)
            if label and added.count(name + "(") > 1:
                yield 89, f"{label}「{name}」を定義し、呼び出す箇所も追加しました。"


def rule_changes(patch):
    """Read changes to the analyzer itself without interpreting its sample strings."""
    definitions = set(re.findall(rb"(?m)^\+def (\w+)\(", patch))
    if b"rule_changes" in definitions:
        return "要約ルール自身の変更を別に判定し、コード中の説明例をアプリの機能変更として扱わないようにしました。"
    if b"feature_changes" in definitions and b"+        unique.setdefault(" in patch:
        return (
            "画面の機能に関する変更を優先し、引用符だけが違う重複した説明をまとめるようにしました。"
        )
    if b"summaries" in definitions and b"--diff-merges=first-parent" in patch:
        return "取り込み先の直前の版と比較し、追加行と削除行から変更点を抽出するようにしました。"
    if b"describe" in definitions:
        return "コミットの件名と変更されたファイルから日本語の説明を作る処理を追加しました。"
    return "コードの差分から要約に載せる内容を選ぶルールを変更しました。"


def analyze(path, patch):
    if path == "scripts/origin_summary.py":
        return [(100, "開発年代記", rule_changes(patch))]
    if path == "scripts/test_origin_summary.py":
        return [(35, "開発年代記", "コードの変更例と日本語の要約を照合するテストを更新しました。")]
    module = next(
        (label for pattern, label in MODULES if pattern.search(path)), PurePosixPath(path).name
    )
    penalty = (
        23
        if "test" in path
        else 18
        if path in ("sw.js", "world500.js", "portal4.js", "world-encyclopedia.js")
        else 0
    )
    options = []
    chunks = patch.decode("utf8", "replace").split("\n@@ ")
    header = chunks[0]
    mode = (
        "追加" if "new file mode" in header else "削除" if "deleted file mode" in header else "変更"
    )
    filename = PurePosixPath(path).name
    if path.endswith("nexus-startup-design-review.svg"):
        return [(60, module, f"起動時の背景を一覧で比較できるプレビュー画像を{mode}しました。")]
    if "Binary files" in header:
        kind = (
            "画像" if path.lower().endswith((".webp", ".png", ".jpg", ".gif")) else "バイナリ素材"
        )
        return [(12, module, f"{kind}「{filename}」を{mode}しました。")]
    if (
        path == "scripts/origin_history.py"
        and b"+    notes = previous_notes(version)" in patch
        and b"if sha not in notes" in patch
    ):
        options.append(
            (
                140,
                module,
                "コードの追加行と削除行から要約を作る方式に切り替えました。要約ルールが同じなら、前回の結果を再利用して新しいコミットだけを解析します。",
            )
        )
    if b"diaryDateLabel(today)" in patch and b"diaryDateLabel(tomorrow)" in patch:
        options.append(
            (121, module, "やることリストの「今日」と「明日」に実際の日付を添えました。")
        )
    if (
        b"62078" in patch
        and b"47772" in patch
        and b"select_station(rows" in patch
        and b"candidates" in patch
    ):
        options.append(
            (
                120,
                module,
                "大阪の気温データを国際地点番号だけで探す方式から、アメダスの観測所番号62078で選び、地点名なども照合する方式に変えました。",
            )
        )
    if path.endswith((".js", ".mjs", ".html", ".py")) and not penalty:
        added = "\n".join(
            line[1:]
            for line in patch.decode("utf8", "replace").splitlines()
            if line.startswith("+") and len(line) < 2049 and not PRIVATE.search(line)
        )
        options.extend((score, module, text) for score, text in feature_changes(path, added))
    for chunk in chunks[1:]:
        _, _, body = chunk.partition("\n")
        if (
            path.endswith(".html")
            or "?v=" in body
            or "<h" in body
            or "commons.wikimedia" in body
            or "GEMINI_API_KEY:" in body
            or path.endswith(("ledger.csv", "world500-catalog.js"))
        ):
            options.extend(
                (score - penalty, module, text) for score, text in asset_facts(body, path)
            )
        lines = [
            line for line in body.splitlines() if len(line) < 2049 and not PRIVATE.search(line)
        ]
        before = [line[1:].strip() for line in lines if line.startswith("-") and line[1:].strip()]
        after = [line[1:].strip() for line in lines if line.startswith("+") and line[1:].strip()]
        if not before and not after:
            if path == "sw.js" and "study-portal-v" in body:
                options.append((29, module, "端末に保存するキャッシュの版を切り替えました。"))
            elif not any(line.strip("+- ") for line in body.splitlines()):
                options.append((5, module, "空行の配置を調整しました。"))
            continue
        for score, text in facts(before, after, path):
            options.append((score - penalty, module, text))
        if not options:
            # Only use identifiers introduced or removed by this hunk, never Git's
            # nearest preceding signature (it can belong to a different function).
            for src, other, verb in [(after, before, "加え"), (before, after, "削除し")]:
                other_names = set(re.findall(r"[A-Za-z_]\w+", " ".join(other)))
                names = [
                    n
                    for n in re.findall(r"[A-Za-z_]\w{3,}", " ".join(src))
                    if n not in other_names
                    and n
                    not in (
                        "null",
                        "true",
                        "false",
                        "return",
                        "function",
                        "const",
                        "else",
                        "None",
                        "async",
                        "undefined",
                        "class",
                        "self",
                        "this",
                        "from",
                        "import",
                        "assert",
                        "await",
                        "string",
                        "type",
                    )
                ]
                if names:
                    name = names[0]
                    options.append(
                        (9, module, f"「{filename}」で「{name}」を使う記述を{verb}ました。")
                    )
                    break
    if not options:
        if "old mode" in header:
            return [(10, module, f"「{filename}」の実行権限を変更しました。")]
        options.append((1, module, f"「{filename}」を{mode}しました。"))
    # Keep a CSS property change only once even when both parsers found it.
    unique = {}
    for score, area, text in sorted(options, key=lambda x: -x[0]):
        if path.endswith(".css") and score >= 90:
            score = 77
        unique.setdefault(text.replace("「", "").replace("」", ""), (score, area, text))
    return list(unique.values())[:4]


def combine(options):
    if not options:
        return "直前の版と比較して内容の違いはありません。"
    notes = []
    for score, module, text in options:
        if notes and score < max(35, options[0][0] - 40):
            break
        if (
            (notes and options[0][0] >= 96)
            or module != options[0][1]
            or sum(map(len, notes)) + len(text) > 175
            and notes
        ):
            continue
        if text not in notes and len(notes) < 2:
            notes.append(text)
    return options[0][1] + " ｜ " + "".join(notes)
