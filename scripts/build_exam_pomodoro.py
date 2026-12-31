"""Render a shared Pomodoro timeline, then add each catalog title with FFmpeg."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import argparse
import json
import re
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets/study-hls/exams"
FFMPEG = ["ffmpeg", "-loglevel", "error", "-y"]
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"


def titles():
    catalog = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf8")
    entries = dict(re.findall(r"^Q\('([a-zA-Z0-9]+)','([^']+)'", catalog, re.M))
    entries.pop("gasC", None)
    entries["pe2"] = "技術士・第二次"
    entries["design2"] = "二級建築士・製図"
    return entries


def timeline(path):
    number = ImageFont.truetype("DejaVuSansMono-Bold.ttf", 140)
    label = ImageFont.truetype(FONT, 34)
    small = ImageFont.truetype(FONT, 29)
    command = FFMPEG + [
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "640x360",
        "-r",
        "1",
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "12",
        "-pix_fmt",
        "yuv420p",
        str(path),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for second in range(1800):
            focus = second < 1500
            total = 1500 if focus else 300
            left = (1500 if focus else 1800) - second
            accent = "#96f3bf" if focus else "#ffda86"
            if second in (0, 1500):
                base = Image.new("RGB", (640, 360), "#103631" if focus else "#233564")
                draw = ImageDraw.Draw(base)
                draw.rounded_rectangle((46, 92, 194, 144), radius=26, fill=accent)
                draw.text(
                    (120, 116), "集中" if focus else "休憩", font=label, anchor="mm", fill="#123130"
                )
                draw.text(
                    (594, 116),
                    "次は 休憩 5分" if focus else "次は 集中 25分",
                    font=small,
                    anchor="rm",
                    fill=accent,
                )
                draw.rounded_rectangle((46, 308, 594, 324), radius=8, fill="#587374")
            frame = base.copy()
            draw = ImageDraw.Draw(frame)
            draw.text(
                (320, 212),
                f"{left // 60:02}:{left % 60:02}",
                font=number,
                anchor="mm",
                fill="white",
            )
            draw.rounded_rectangle((46, 308, 46 + 548 * left / total, 324), radius=8, fill=accent)
            encoder.stdin.write(frame.tobytes())
    if encoder.returncode:
        raise SystemExit(encoder.returncode)


def subjects():
    catalog = (ROOT / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf8")
    rows = catalog.split("const data=[", 1)[1].split("\n];", 1)[0]
    departments = json.loads(re.search(r"const peDepartments = (.*);", catalog).group(1))
    for row in re.split(r"^Q\(", rows, flags=re.M)[1:]:
        key = row.split("'")[1]
        if key == "gasC":
            continue
        names = re.findall(r"""\bS\(['"]([^'"]+)['"]""", row)
        if not names or len(names) != row.count("S("):
            raise ValueError(key)
        if key == "pe":
            names.extend(dept + "部門" for dept in departments if dept + "部門" not in names)
        if key in ("sekoE", "sekoP", "sekoT"):
            names.extend(["A問題", "B問題"])
        for index, name in enumerate(names):
            yield f"{key}-{index}", titles()[key], name

    second = []
    for dept, fields in departments.items():
        second.append(dept + "部門・必須Ⅰ")
        second.extend(
            f"{dept}部門・{field}・{part}" for field in fields for part in ("Ⅱ-1", "Ⅱ-2", "Ⅲ")
        )
    second.extend(["総合技術監理部門・必須Ⅰ（択一）", "総合技術監理部門・必須Ⅰ（記述）"])
    for index, name in enumerate(second):
        yield f"pe2-{index}", titles()["pe2"], name


def render(video, key, title, subject):
    print(key, title, subject, flush=True)
    size = min(48, 560 // len(title))
    overlay = f"drawtext=fontfile={FONT}:text={title}:fontsize={size}:fontcolor=white:x=(w-tw)/2:y=44-th/2"
    if subject:
        for text in (title, subject):
            if re.search(r"[:'%,;\[\]\\]", text):
                raise ValueError(text)
        size = min(40, 570 // len(title))
        small = min(30, 570 // len(subject))
        overlay = (
            f"drawtext=fontfile={FONT}:text={title}:fontsize={size}:fontcolor=white:x=(w-tw)/2:y=27-th/2,"
            f"drawtext=fontfile={FONT}:text={subject}:fontsize={small}:fontcolor=0xC8E7F1:x=(w-tw)/2:y=68-th/2,"
            "scale=480:270"
        )
    if key.startswith("pe2-"):
        # The second exam has more than 200 modules. Compact fragmented MP4 avoids TS padding.
        subprocess.run(
            FFMPEG
            + [
                "-threads",
                "1",
                "-i",
                str(video),
                "-filter_threads",
                "1",
                "-vf",
                overlay,
                "-c:v",
                "libx264",
                "-threads",
                "1",
                "-preset",
                "veryfast",
                "-crf",
                "31",
                "-g",
                "60",
                "-bf",
                "0",
                "-profile:v",
                "main",
                "-hls_segment_type",
                "fmp4",
                "-hls_flags",
                "single_file+independent_segments",
                "-hls_time",
                "60",
                "-hls_playlist_type",
                "vod",
                key + ".m3u8",
            ],
            cwd=DEST,
            check=True,
        )
        return
    step = "60" if subject else "30"
    subprocess.run(
        FFMPEG
        + [
            "-threads",
            "1",
            "-i",
            str(video),
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=16000:cl=mono",
            "-t",
            "1800",
            "-filter_threads",
            "1",
            "-vf",
            overlay,
            "-c:v",
            "libx264",
            "-threads",
            "1",
            "-preset",
            "veryfast",
            "-crf",
            "28" if subject else "23",
            "-g",
            step,
            "-bf",
            "0",
            "-profile:v",
            "main",
            "-c:a",
            "aac",
            "-hls_flags",
            "single_file+independent_segments",
            "-hls_time",
            step,
            "-hls_playlist_type",
            "vod",
            key + ".m3u8",
        ],
        cwd=DEST,
        check=True,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--subjects-only", action="store_true")
    args = parser.parse_args()
    DEST.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temp:
        video = Path(temp) / "base.mp4"
        timeline(video)
        jobs = list(subjects())
        if not args.subjects_only:
            jobs.extend((key, title, "") for key, title in titles().items())
        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(lambda job: render(video, *job), jobs))


if __name__ == "__main__":
    main()
