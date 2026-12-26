import json

import numpy as np
import pandas as pd

import web_export as W


def test_num_drops_values_json_cannot_hold():
    assert W.num(1.23456) == 1.23
    assert W.num(np.float64(2.5), 0) == 2
    assert W.num(float("nan")) is None and W.num(float("inf")) is None
    assert W.num(None) is None and W.num("x") is None


def test_series_is_compact_and_json_safe():
    s = pd.Series([1.0, np.nan, 3.456], index=pd.to_datetime(["2026-01-01", "2026-01-02", "2026-01-05"]))
    out = W.series(s, 1)
    assert out == {"d": ["2026-01-01", "2026-01-05"], "v": [1.0, 3.5]}
    json.dumps(out, allow_nan=False)


def test_plain_turns_html_bold_into_markdown():
    assert W.plain("<b>Energy</b> led &amp; <span>rose</span>") == "**Energy** led & rose"


def test_iso_marks_naive_times_as_utc():
    assert W.iso("2026-12-08 14:00") == "2026-12-08T14:00:00+00:00"
    assert W.iso(None) is None
