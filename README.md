# CFI Endorsement Labels

A free web tool for flight instructors to make logbook endorsement stickers on **Avery 8163** labels (2″ × 4″, 10 per sheet).

- All 96 sample endorsements from **AC 61-65K, Appendix A** (issued 11/14/2025)
- Put any endorsement on any of the 10 labels, and mark labels already used on a partial sheet so nothing is wasted
- Student name and aircraft fill in automatically; empty blanks print as lines to write on
- Limitations field (fills the AC's conditions blank where there is one, otherwise appends "Limitations: …")
- Edit the wording by hand, or make a fully custom label
- Saved instructor and student lists, so several CFIs can share one computer
- Signature line, date (blank / today / pick a date), CFI number, and expiration or RE date
- Generates an exact-size PDF; print it at **100% / Actual size**
- Everything stays in your browser (localStorage). No accounts, no server.

## Printing tips

Save each printer you use (e.g. Home, Work) under *Printers & alignment*. Each keeps its own shift and loading direction. The orientation test page shows which side and edge to load, and "Fix the shift from a test print" calculates the shift from four measurements.


1. In the PDF viewer, print at 100% / "Actual size", not "Fit to page".
2. The layout is shifted 0.10″ down by default to correct the common case of printers placing the page slightly high. Turn on label outlines, print on plain paper, hold it over a label sheet, and adjust the nudge under *Print options & alignment* if your printer differs.

## Run locally

It's a static site with no build step:

```
python3 -m http.server
```

then open http://localhost:8000.

## Deploy

Import this repo in Vercel (Framework preset: **Other**, no build command, output directory: root). Every push to `main` redeploys.

## Files

- `index.html`: page and styles
- `js/endorsements.js`: endorsement text, titles and references (edit here when the AC changes)
- `js/pdf.js`: text filling and the Avery 8163 PDF layout
- `js/app.js`: the interface
- `js/vendor/jspdf.umd.min.js`: [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 (MIT)

## Disclaimer

Endorsement wording is taken from AC 61-65K. The instructor is responsible for each endorsement they sign; review the text against the current AC and 14 CFR before signing.
