"""Generate the silent 24-hour iPad PiP clock using Pillow and FFmpeg."""

from pathlib import Path
import subprocess

from PIL import Image, ImageDraw


def main():
    output = Path(__file__).resolve().parents[1] / "assets/study-clock.mp4"
    frame = Image.new("RGB", (320, 112), "#142b2b")
    draw = ImageDraw.Draw(frame)
    for x in (104, 212):
        for y in (41, 64):
            draw.rectangle((x, y, x + 5, y + 5), fill="white")
    segments = [
        (4, 0, 31, 5),
        (30, 4, 35, 29),
        (30, 34, 35, 59),
        (4, 58, 31, 63),
        (0, 34, 5, 59),
        (0, 4, 5, 29),
        (4, 29, 31, 34),
    ]
    digits = []
    for mask in (63, 6, 91, 79, 102, 109, 125, 7, 127, 111):
        digit = Image.new("RGB", (36, 64), "#142b2b")
        for index, box in enumerate(segments):
            if mask & (1 << index):
                ImageDraw.Draw(digit).rectangle(box, fill="white")
        digits.append(digit)
    command = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "320x112",
        "-r",
        "1",
        "-i",
        "-",
        "-an",
        "-c:v",
        "libx264",
        "-profile:v",
        "main",
        "-pix_fmt",
        "yuv420p",
        "-g",
        "60",
        "-bf",
        "0",
        "-crf",
        "22",
        "-movflags",
        "+faststart",
        str(output),
    ]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
        for seconds in range(86400):
            label = f"{seconds // 3600:02}{seconds // 60 % 60:02}{seconds % 60:02}"
            for x, char in zip((16, 58, 121, 163, 226, 268), label):
                frame.paste(digits[int(char)], (x, 24))
            encoder.stdin.write(frame.tobytes())
    if encoder.returncode:
        raise SystemExit(encoder.returncode)


if __name__ == "__main__":
    main()
