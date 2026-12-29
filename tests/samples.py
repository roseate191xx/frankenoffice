"""Makes the sample documents, and checks them with independent libraries.
Usage: samples.py make|check <folder>"""
import sys
import docx, openpyxl, pptx
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font, PatternFill

mode, d = sys.argv[1:]
if mode == "make":
    w = docx.Document(); w.add_heading("Test letter", 0)
    p = w.add_paragraph("This is a "); p.add_run("bold").bold = True; p.add_run(" test paragraph.")
    w.add_paragraph("First bullet", style="List Bullet")
    t = w.add_table(2, 2, style="Table Grid")
    for i, v in enumerate(("Item", "Cost", "Tea", "£3.20")): t.cell(i // 2, i % 2).text = v
    w.sections[0].header.paragraphs[0].text = "Header text"; w.save(f"{d}/sample.docx")
    b = openpyxl.Workbook(); s = b.active; s.title = "Budget"
    for r in (["Item", "Cost", "Qty", "Total"], ["Tea", 3.2, 2, "=B2*C2"], ["Milk", 1.5, 4, "=B3*C3"], ["Sum", None, None, "=SUM(D2:D3)"]): s.append(r)
    for c in s[1]: c.font = Font(bold=True); c.fill = PatternFill("solid", fgColor="FFDDEEFF")
    ch = BarChart(); ch.add_data(Reference(s, min_col=4, min_row=1, max_row=3), titles_from_data=True); s.add_chart(ch, "F2")
    b.create_sheet("Notes")["A1"] = "second sheet"; b.save(f"{d}/sample.xlsx")
    P = pptx.Presentation(); a = P.slides.add_slide(P.slide_layouts[0]); a.shapes.title.text = "Test deck"; a.placeholders[1].text = "Original subtitle"
    c = P.slides.add_slide(P.slide_layouts[1]); c.shapes.title.text = "Second slide"; c.placeholders[1].text = "One bullet"
    c.notes_slide.notes_text_frame.text = "Speaker note"; P.save(f"{d}/sample.pptx")
else:
    w = docx.Document(f"{d}/sample.docx")
    assert w.paragraphs[1].text == "This is a bold test paragraph. Edited here.", w.paragraphs[1].text
    assert [r.text for r in w.paragraphs[1].runs if r.bold] == ["bold"]
    assert w.tables[0].cell(1, 1).text == "£3.20" and w.sections[0].header.paragraphs[0].text == "Header text"
    b = openpyxl.load_workbook(f"{d}/sample.xlsx"); s = b["Budget"]
    assert s["B2"].value == 10 and s["D4"].value == "=SUM(D2:D3)" and s["D2"].value == "=B2*C2"
    assert s["A1"].font.b and s["A1"].fill.fgColor.rgb == "FFDDEEFF" and len(s._charts) == 1 and b["Notes"]["A1"].value == "second sheet"
    P = pptx.Presentation(f"{d}/sample.pptx"); one, two = P.slides
    assert one.shapes.title.text == "Edited title" and one.placeholders[1].text == "Original subtitle"
    assert two.shapes.title.text == "Second slide" and two.notes_slide.notes_text_frame.text == "Speaker note"
    print("PASS files: edits, formulas, formatting, chart and notes all present")
