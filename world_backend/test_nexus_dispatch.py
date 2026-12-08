"""Test dispatch without network or database calls."""

import unittest
from unittest.mock import Mock

from nexus_dispatch import dispatch_source


class DispatchTests(unittest.TestCase):
    def test_dispatch_and_windows(self):
        ctx, expanded = Mock(), Mock()
        expanded.DEFS = {"extra": {}}
        now = object()
        for mode, window in (("probe", 30), ("backfill", 30), ("collect", 7)):
            dispatch_source(ctx, expanded, "extra", now, mode, 30)
            expanded.run.assert_called_with("extra", now, window)
            dispatch_source(ctx, expanded, "om_archive", now, mode, 30)
            ctx.weather.assert_called_with("om_archive", now, window)
            dispatch_source(ctx, expanded, "usgs", now, mode, 30)
            ctx.usgs.assert_called_with(now, window)
            dispatch_source(ctx, expanded, "noaa_swpc", now, mode, 30)
            ctx.noaa.assert_called_with(now, 7)


if __name__ == "__main__":
    unittest.main()
