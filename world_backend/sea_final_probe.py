"""Read-only live discovery for JMA tide deviation and WW3 partition peak periods."""

import datetime as dt
import urllib.parse
import urllib.request
from html.parser import HTMLParser

import collect as c

JMA = "https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/genbo.php"
WW3 = "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ww3_global.csv"


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.inputs = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if tag == "input":
            self.inputs.append((a.get("name"), a.get("value")))


def get(url):
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS source probe"})
    with c.OPENER.open(request, timeout=30) as response:
        raw = response.read(2_000_001)
        if response.status != 200 or len(raw) > 2_000_000:
            raise ValueError("source response")
        return raw


def tide():
    now = dt.datetime.now(c.JST)
    query = urllib.parse.urlencode(
        dict(DEP="on", GRAPH2="on", G_HOUR="on", stn="OS", year=now.year, month=f"{now.month:02}")
    )
    for url in (JMA + "?" + query, JMA + "?stn=OS"):
        try:
            p = Links()
            p.feed(get(url).decode("utf-8", errors="replace"))
            print("TIDE PAGE", url, "inputs", p.inputs)
            for link in p.links:
                if ".txt" in link or "dep" in link.lower():
                    print("TIDE LINK", urllib.parse.urljoin(url, link))
        except Exception as exc:
            print("TIDE", type(exc).__name__, str(exc)[:180])


def wave():
    now = dt.datetime.now(c.JST)
    day = now.date() + dt.timedelta(days=1)
    start = dt.datetime.combine(day, dt.time(), c.JST).astimezone(c.UTC)
    end = start + dt.timedelta(hours=23)
    for lat, lon in ((34.0, 135.0), (33.5, 135.0), (34.5, 135.0)):
        index = f"[({c.iso(start)}):1:({c.iso(end)})][(0)][({lat})][({lon})]"
        url = WW3 + "?" + urllib.parse.quote("wper" + index + ",sper" + index, safe=":,().")
        try:
            data = get(url).decode()
            print("WW3", lat, lon, data[:4000])
        except Exception as exc:
            print("WW3", lat, lon, type(exc).__name__, str(exc)[:180])


if __name__ == "__main__":
    tide()
    wave()
