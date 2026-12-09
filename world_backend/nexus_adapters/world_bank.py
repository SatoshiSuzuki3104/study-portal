"""Pure URL construction for World Bank annual WDI requests."""

from urllib.parse import urlencode


def annual_request_url(base_url, variable, now):
    """Keep the established source, year window, page size and query ordering."""
    return (
        base_url
        + variable
        + "?"
        + urlencode(
            {
                "format": "json",
                "source": 2,
                "date": f"{now.year - 15}:{now.year - 1}",
                "per_page": 50,
            }
        )
    )
