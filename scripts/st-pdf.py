"""Render a verified, finally approved request from JSON on stdin. Output only PDF bytes."""
import io
import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import reportlab
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

WIB = timezone(timedelta(hours=7))
WIDTH, HEIGHT = 297.36, 421.20  # MediaBox of the supplied branch form (A6 scan).
LEFT, RIGHT = 21, WIDTH - 21


def rupiah(value):
    return "-" if value is None else "Rp" + f"{int(value):,}".replace(",", ".")


def day(value):
    if len(value) == 10:
        return date.fromisoformat(value).strftime("%d/%m/%Y")
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(WIB).strftime("%d/%m/%Y")


def lines(text, width, font, size):
    for paragraph in str(text or "-").splitlines():
        line = ""
        for word in paragraph.split():
            combined = (line + " " + word).strip()
            if line and pdfmetrics.stringWidth(combined, font, size) > width:
                yield line
                line = ""
            for char in (" " if line else "") + word:
                if line and pdfmetrics.stringWidth(line + char, font, size) > width:
                    yield line
                    line = ""
                line += char
        yield line or " "


class Form:
    def __init__(self, record):
        self.record = record
        self.buffer = io.BytesIO()
        self.pdf = canvas.Canvas(self.buffer, pagesize=(WIDTH, HEIGHT), pageCompression=1)
        self.pdf.setTitle("Permohonan Pembuatan ST")
        self.header()

    def header(self):
        p = self.pdf
        p.roundRect(11, 11, WIDTH-22, HEIGHT-22, 9)
        title = "PERMOHONAN PEMBUATAN ST"
        p.setFont("FormBold", 12)
        p.drawCentredString(WIDTH/2, HEIGHT-34, title)
        half = pdfmetrics.stringWidth(title, "FormBold", 12)/2
        p.line(WIDTH/2-half, HEIGHT-36, WIDTH/2+half, HEIGHT-36)
        p.setFont("Form", 7)
        p.drawCentredString(WIDTH/2, HEIGHT-48, "Ref. pengajuan " + self.record["reference"])
        self.y = HEIGHT-66

    def space(self, height):
        if self.y-height < 18:
            self.pdf.showPage()
            self.header()

    def text(self, value, x=LEFT, bold=False, size=8.5):
        self.pdf.setFont("FormBold" if bold else "Form", size)
        self.pdf.drawString(x, self.y, value)

    def field(self, label, value):
        x = LEFT+92
        self.space(10)
        self.text(label)
        self.text(":", x-7)
        for line in lines(value, RIGHT-x, "Form", 8.5):
            self.space(10)
            self.text(line, x)
            self.y -= 11
        self.y -= 1

    def render(self):
        r = self.record
        for label, value in [
            ("NAMA", r["name"]), ("NRP", r["nrp"]), ("TGL. BERANGKAT", day(r["departure"])),
            ("TGL. KEMBALI", day(r["return_date"])), ("TUJUAN", r["destination"]),
            ("CUSTOMER", r.get("customer")), ("SR. NOMOR", r.get("sr_number")),
            ("BEBAN", r.get("allocation")), ("KEPERLUAN", r["purpose"]), ("UANG MUKA", rupiah(r["advance"])),
        ]:
            self.field(label, value)
        self.space(76)
        self.y -= 3
        self.text("ESTIMASI BIAYA (RP)", bold=True)
        self.y -= 13
        expenses = r["expenses"] or {}
        for i, (first, second) in enumerate(zip(("UPD","BBM","HOTEL"), ("TIKET","TAXI","LAIN-LAIN"))):
            for number, category, x in [(i+1,first,LEFT), (i+4,second,WIDTH/2)]:
                self.text(f"{number}. {category}", x, size=7.5)
                self.text(": "+rupiah(expenses.get(category)), x+47, size=7.5)
            self.y -= 11
        self.field("Subtotal rincian", rupiah(r["subtotal"]) if r["subtotal"] is not None else "Belum dirinci")
        if r["rough"]:
            self.field("Estimasi kasar total", rupiah(r["advance"]))
        self.space(28)
        self.y -= 3
        self.pdf.setFont("Form", 8.5)
        self.pdf.drawRightString(RIGHT, self.y, "Palembang, " + day(r["submitted_at"]))
        self.y -= 18
        for step in r["steps"]:
            role = "SPV" if step["role"] == "SUPERVISOR" else step["role"]
            self.space(24)
            self.text("Disetujui oleh " + role + " pada " + day(step["decided_at"]), bold=True)
            self.y -= 11
            for line in lines(step["decider_name"], RIGHT-LEFT, "Form", 8.5):
                self.space(10)
                self.text(line)
                self.y -= 11
            self.y -= 4
        self.pdf.save()
        return self.buffer.getvalue()


if __name__ == "__main__":
    fonts = Path(reportlab.__file__).parent / "fonts"
    for name, vera, dejavu in [("Form","Vera.ttf","DejaVuSans.ttf"), ("FormBold","VeraBd.ttf","DejaVuSans-Bold.ttf")]:
        font = Path("/usr/share/fonts/truetype/dejavu") / dejavu
        pdfmetrics.registerFont(TTFont(name, str(font if font.exists() else fonts / vera)))
    sys.stdout.buffer.write(Form(json.load(sys.stdin.buffer)).render())
