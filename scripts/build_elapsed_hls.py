"""Build 24-hour native Safari PiP clocks and forced catalog subtitles."""

from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont
from build_exam_pomodoro import FONT, subjects, titles

DEST = Path(__file__).resolve().parents[1] / "assets/study-hls/elapsed"
BURNED = "met-1"


def clock(key, title):
    frame = Image.new("RGB", (480, 240), "#142b2b")
    draw = ImageDraw.Draw(frame)
    draw.text((18, 20), title, font=ImageFont.truetype(FONT, 25), fill="#b9e3cf")
    draw.text((18, 169), "停止・登録は NEXUS へ", font=ImageFont.truetype(FONT, 24), fill="#b9e3cf")
    font = ImageFont.truetype("DejaVuSansMono-Bold.ttf", 78)
    pairs = []
    for i in range(60):
        pair = Image.new("RGB", (98, 88), "#142b2b")
        ImageDraw.Draw(pair).text((0, 0), f"{i:02}", font=font, fill="white")
        pairs.append(pair)
    for x in (108, 246):
        draw.text((x, 72), ":", font=font, fill="white")
    cmd = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "480x240",
        "-r",
        "1",
        "-i",
        "-",
        "-f",
        "lavfi",
        "-i",
        "anullsrc=r=8000:cl=mono",
        "-t",
        "86400",
        "-c:a",
        "aac",
        "-pix_fmt",
        "yuv420p",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-threads",
        "3",
        "-x264-params",
        "scenecut=0",
        "-g",
        "120",
        "-bf",
        "0",
        "-crf",
        "34",
        "-hls_segment_type",
        "fmp4",
        "-hls_time",
        "120",
        "-hls_flags",
        "single_file+independent_segments",
        "-hls_playlist_type",
        "vod",
        key + ".m3u8",
    ]
    with subprocess.Popen(cmd, cwd=DEST, stdin=subprocess.PIPE) as proc:
        for t in range(86400):
            for x, value in zip((16, 154, 292), (t // 3600, t // 60 % 60, t % 60)):
                frame.paste(pairs[value], (x, 72))
            proc.stdin.write(frame.tobytes())
    if proc.returncode:
        raise RuntimeError(key)


def main():
    DEST.mkdir(exist_ok=True)
    names = titles()
    names.update({key: exam + " ／ " + subject for key, exam, subject in subjects()})
    clock(BURNED, names.pop(BURNED))
    clock("base", "")
    for key, title in names.items():
        (DEST / (key + ".vtt")).write_text(
            "WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:0\n\n00:00:00.000 --> 24:00:00.000 line:6% position:4% align:start size:92%\n"
            + title
            + "\n",
            encoding="utf8",
        )
        (DEST / (key + "-ja.m3u8")).write_text(
            f"""#EXTM3U
#EXT-X-VERSION:6
#EXT-X-TARGETDURATION:86400
#EXT-X-PLAYLIST-TYPE:VOD
#EXTINF:86400,
{key}.vtt
#EXT-X-ENDLIST
""",
            encoding="utf8",
        )
        (DEST / (key + ".m3u8")).write_text(
            f"""#EXTM3U
#EXT-X-VERSION:7
#EXT-X-MEDIA:TYPE=SUBTITLES,GROUP-ID="titles",NAME="試験名・科目",LANGUAGE="ja",AUTOSELECT=YES,DEFAULT=YES,FORCED=YES,URI="{key}-ja.m3u8"
#EXT-X-STREAM-INF:BANDWIDTH=64000,RESOLUTION=480x240,SUBTITLES="titles"
base.m3u8
""",
            encoding="utf8",
        )


if __name__ == "__main__":
    main()
