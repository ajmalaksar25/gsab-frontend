---
title: Charts
seoTitle: Create Google Sheets charts in Python or JavaScript
order: 7
summary: Add native Google charts to a sheet from Python or JavaScript, or plot with matplotlib/Plotly via to_dataframe().
---

# Charts

`chart()` adds a native Google chart to the sheet, with no extra dependencies. For plots in Python, pass `to_dataframe()` to matplotlib or Plotly.

You need write access and at least one data row. Give `x` and `y` the field names from your tab.

```python
chart_id = await db.chart(x="brand", y="price_eur", kind="COLUMN", title="Price by brand")
chart_id = await db.chart(x="month", y=["revenue", "cost"], kind="LINE", anchor_col=5)
```

```js
await db.chart({ x: "brand", y: "price_eur", kind: "column", title: "Price by brand" });
const chartId = await db.chart({ x: "month", y: ["revenue", "cost"], kind: "line", anchorCol: 5 });
```

`kind`: `COLUMN` (default), `BAR`, `LINE`, `AREA`, `SCATTER`, `COMBO`, `STEPPED_AREA`, `PIE`, in upper or lower case. `y` takes one field or a list; a pie chart takes one. A combo chart draws the first `y` field as columns and the others as lines. Encrypted fields are refused. Each call adds a new chart and returns its numeric id. Check the tab before retrying a failed request.

The title defaults to the tab name. The chart starts in row 1, leaving one blank column after the data in JavaScript or after the schema fields in Python. Set `anchor_col` or `anchorCol` to choose the column. Counting starts at zero for A, so the second example starts in F.

To plot in Python, install `pip install "gsab[pandas]" plotly`:

```python
import plotly.express as px

df = await db.to_dataframe()
fig = px.bar(df, x="brand", y="price_eur")
fig.show()                        # interactive window
fig.write_html("chart.html")      # standalone HTML you can embed anywhere
```

For a full dashboard UI over a sheet, `gsab cookbook show dashboard` (Streamlit).
