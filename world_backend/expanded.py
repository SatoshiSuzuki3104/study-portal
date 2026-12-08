"""Compatibility facade for the expanded model collectors."""

import datetime as dt, math
import collect as c
from nexus_adapters.expanded_model import AIR, CITY, CITIES, F, HIST, MARINE, days_between, make_loc

_adapter = c.get_expanded_adapter()
DEFS = _adapter.DEFS
install = _adapter.install
check_grid = _adapter.check_grid
parse_hourly = _adapter.parse_hourly
parse_cities = _adapter.parse_cities
run = _adapter.run
