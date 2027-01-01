"""Build Safari VOD assets with FFmpeg and Pillow. Run build_timer_video.py first."""

from pathlib import Path
import subprocess

from PIL import Image, ImageDraw, ImageFont

ASSETS = Path(__file__).resolve().parents[1] / "assets"
OUTPUT = ASSETS / "study-hls"


def playlist(name, duration, rate, interval):
    return [
        "-f",
        "lavfi",
        "-i",
        f"anullsrc=r={rate}:cl=mono",
        "-t",
        str(duration),
        "-c:a",
        "aac",
        "-hls_flags",
        "single_file+independent_segments",
        "-hls_time",
        str(interval),
        "-hls_playlist_type",
        "vod",
        f"{name}.m3u8",
    ]


def main():
    OUTPUT.mkdir(exist_ok=True)
    ffmpeg = ["ffmpeg", "-y", "-loglevel", "error"]
    subprocess.run(
        ffmpeg
        + ["-i", "../study-clock.mp4"]
        + playlist("clock", 86400, 8000, 60)[:-1]
        + ["-c:v", "copy", "clock.m3u8"],
        cwd=OUTPUT,
        check=True,
    )
    font = ImageFont.truetype("DejaVuSansMono-Bold.ttf", 130)
    caption = ImageFont.truetype("DejaVuSans-Bold.ttf", 38)
    command = ffmpeg + [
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
    ]
    command += playlist("pomodoro", 1800, 44100, 6)[:-1] + [
        "-vf",
        "fps=30",
        "-c:v",
        "libx264",
        "-profile:v",
        "main",
        "-pix_fmt",
        "yuv420p",
        "-g",
        "60",
        "-preset",
        "veryfast",
        "pomodoro.m3u8",
    ]
    with subprocess.Popen(command, cwd=OUTPUT, stdin=subprocess.PIPE) as encoder:
        for second in range(1800):
            focus = second < 1500
            total = 1500 if focus else 300
            remaining = (1500 if focus else 1800) - second
            frame = Image.new("RGB", (640, 360), "#123532" if focus else "#293763")
            draw = ImageDraw.Draw(frame)
            accent = "#82efbf" if focus else "#ffda86"
            draw.text(
                (320, 58), "FOCUS" if focus else "BREAK", font=caption, anchor="mm", fill=accent
            )
            draw.text(
                (320, 162),
                f"{remaining // 60:02}:{remaining % 60:02}",
                font=font,
                anchor="mm",
                fill="white",
            )
            draw.rectangle((80, 245, 560, 254), fill="#526664")
            draw.rectangle((80, 245, 80 + 480 * remaining / total, 254), fill=accent)
            encoder.stdin.write(frame.tobytes())
    if encoder.returncode:
        raise SystemExit(encoder.returncode)


if __name__ == "__main__":
    main()
