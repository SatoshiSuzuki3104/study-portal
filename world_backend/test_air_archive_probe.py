"""Synthetic archive UI regression, with all external browser requests blocked."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from air_archive_probe import download_station_file, original_file, select_station_search
from air_station_coordinates import parse_station_file
from test_air_station_coordinates import fixture, official_header_fixture


ARCHIVE_UI = """
<button id="measuring_station_tab" onclick="panel.hidden = false">測定局データ</button>
<section id="panel" role="tabpanel" aria-labelledby="measuring_station_tab" hidden>
  <div id="ms_prefs"></div><div id="ms_years"></div>
  <button id="ms_search_button">ダウンロードファイル検索</button>
  <table><tbody id="ms_search_table_body" hidden>
    <tr><td><input type="checkbox" checked></td><td class="file-name-cell">TM20240027.txt</td></tr>
    <tr><td><input type="checkbox" checked></td><td class="file-name-cell">TM20240028.txt</td></tr>
  </tbody></table>
  <button id="ms_download_file">ダウンロード</button>
</section>
<script>
  for (const [id, choices] of [
    ['ms_prefs', [['27', '27大阪府'], ['28', '28兵庫県']]],
    ['ms_years', [['2024', '2024'], ['2023', '2023']]]
  ]) {
    const group = document.getElementById(id);
    group.innerHTML = `<input type="radio" name="${id}" value="all" checked>
      <input type="radio" name="${id}" value="pick">` +
      choices.map(([value, label]) =>
        `<div><input type="checkbox" value="${value}" checked disabled><label>${label}</label></div>`
      ).join('');
    group.querySelector('[value=pick]').addEventListener('change', () => {
      group.querySelectorAll('[type=checkbox]').forEach(box => {
        box.disabled = false;
        box.checked = false;
      });
    });
  }
  document.querySelector('#ms_search_button').onclick = () => {
    const filters = ['ms_prefs', 'ms_years'].map(id =>
      Array.from(document.querySelectorAll('#' + id + ' input:checked'), input => input.value)
    );
    if (JSON.stringify(filters) === '[["pick","27"],["pick","2024"]]')
      document.querySelector('#ms_search_table_body').hidden = false;
  };
  document.querySelector('#ms_download_file').onclick = () => {
    const rows = [...document.querySelectorAll('#ms_search_table_body tr')];
    if (!rows[0].querySelector('input').checked || rows[1].querySelector('input').checked)
      return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([new Uint8Array(window.stationBytes)]));
    link.download = 'TM20240027.txt';
    link.click();
  };
</script>
"""


class AirArchiveProbeTest(unittest.TestCase):
    def test_inactive_tab_and_single_station_download(self):
        from playwright.sync_api import sync_playwright

        with sync_playwright() as playwright, TemporaryDirectory() as directory:
            browser = playwright.chromium.launch()
            page = browser.new_page(accept_downloads=True)
            page.route("**/*", lambda route: route.abort())
            page.set_content(ARCHIVE_UI)
            station_file = official_header_fixture() + fixture()
            page.evaluate("(bytes) => { window.stationBytes = bytes; }", list(station_file))
            self.assertFalse(page.locator("#ms_search_button").is_visible())
            self.assertEqual(
                page.locator('input[value="27"]').evaluate("input => input.labels.length"), 0
            )
            select_station_search(page)
            downloaded = download_station_file(page, Path(directory))
            self.assertEqual(
                list(parse_station_file(original_file(downloaded), 2024)), ["27101001"]
            )
            browser.close()
