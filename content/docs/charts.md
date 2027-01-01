---
title: Charts
seoTitle: Create Google Sheets charts and plots in Python
order: 7
summary: Embed native Google charts in the sheet, or plot with matplotlib/Plotly via to_dataframe().
---

# Charts

Charts are Python-only. `chart()` embeds a native Google chart in the sheet, with no extra dependencies. For plots in Python, pass `to_dataframe()` to matplotlib or Plotly.

The first and last examples chart a sheet with `brand` and `price_eur` columns, the second one with `month`, `revenue` and `cost`.

```python
chart_id = await db.chart(x="brand", y="price_eur", kind="COLUMN", title="Price by brand")
chart_id = await db.chart(x="month", y=["revenue", "cost"], kind="LINE")
```

`kind`: `COLUMN`, `BAR`, `LINE`, `AREA`, `SCATTER`, `COMBO`, `STEPPED_AREA`, `PIE`. `y` may be a single field or a list. Returns the new chart's id.

To plot in Python, install `pip install "gsab[pandas]" plotly`:

```python
import plotly.express as px

df = await db.to_dataframe()
fig = px.bar(df, x="brand", y="price_eur")
fig.show()                        # interactive window
fig.write_html("chart.html")      # standalone HTML you can embed anywhere
```

For a full dashboard UI over a sheet, `gsab cookbook show dashboard` (Streamlit).
