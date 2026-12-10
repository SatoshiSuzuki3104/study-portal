"""Compatibility entrypoints for marine post-ingest readback."""

import collect as c
from nexus_marine_readback import verify_saved
import nexus_marine_readback as marine


def readback(rows):
    return marine.readback(rows, c.OPENER, verify_saved)


def audit_marine_rows(rows):
    return marine.audit_marine_rows(rows, readback)
