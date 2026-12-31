"""Render a shared Pomodoro timeline, then add each catalog title with FFmpeg."""

from pathlib import Path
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


def main():
    DEST.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as temp:
        video = Path(temp) / "base.mp4"
        timeline(video)
        for key, title in titles().items():
            print(key, title, flush=True)
            size = min(48, 560 // len(title))
            overlay = f"drawtext=fontfile={FONT}:text={title}:fontsize={size}:fontcolor=white:x=(w-tw)/2:y=44-th/2"
            subprocess.run(
                FFMPEG
                + [
                    "-i",
                    str(video),
                    "-f",
                    "lavfi",
                    "-i",
                    "anullsrc=r=16000:cl=mono",
                    "-t",
                    "1800",
                    "-vf",
                    overlay,
                    "-c:v",
                    "libx264",
                    "-threads",
                    "3",
                    "-preset",
                    "veryfast",
                    "-crf",
                    "23",
                    "-g",
                    "30",
                    "-bf",
                    "0",
                    "-profile:v",
                    "main",
                    "-c:a",
                    "aac",
                    "-hls_flags",
                    "single_file+independent_segments",
                    "-hls_time",
                    "30",
                    "-hls_playlist_type",
                    "vod",
                    key + ".m3u8",
                ],
                cwd=DEST,
                check=True,
            )


if __name__ == "__main__":
    main()
