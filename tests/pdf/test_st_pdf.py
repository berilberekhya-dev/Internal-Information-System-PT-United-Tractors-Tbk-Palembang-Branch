"""Regression checks for the actual server renderer. Run with ReportLab and pypdf."""
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import unittest

from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[2]


class RequestPdfTest(unittest.TestCase):
    def test_routes_amounts_fonts_and_page_breaks(self):
        for roles, long in [(["SUPERVISOR", "SDH", "ADH"], False), (["PDH", "ADH"], False),
                            (["ADH"], False), (["BM", "ADH"], False), (["SUPERVISOR", "SDH", "ADH"], True)]:
            with self.subTest(roles=roles, long=long):
                rough = len(roles) > 1
                record = dict(reference="ST-202611-UJI-PDF", name="Pemohon Uji", nrp="QA-001", departure="2026-12-01",
                              return_date="2026-12-04", destination="Lokasi pengujian", purpose="Pemeriksaan unit",
                              advance=250000 if rough else 0, rough=rough, expenses={"BBM": 0, "TIKET": 350000} if rough else {},
                              subtotal=350000 if rough else None, submitted_at="2026-11-24T17:30:00Z",
                              steps=[dict(role=role, decider_name="Penanggung Jawab Uji " + str(i+1),
                                          decided_at=f"2026-11-{25+i}T18:00:00Z") for i, role in enumerate(roles)])
                if long:
                    record.update(destination="Tujuan panjang " * 18, customer="X" * 255,
                                  purpose=("Periksa komponen dan persiapkan seluruh peralatan. " * 96) + "UJUNG-URAIAN")
                    record["steps"][0]["decider_name"] = "Nama penguji panjang " * 7
                result = subprocess.run([sys.executable, str(ROOT / "scripts" / "st-pdf.py")],
                                        input=json.dumps(record).encode(), stdout=subprocess.PIPE, check=True)
                pages = PdfReader(io.BytesIO(result.stdout)).pages
                self.assertTrue(len(pages) > 1 if long else len(pages) == 1)
                text = "\n".join(page.extract_text() for page in pages)
                for page in pages:
                    self.assertAlmostEqual(float(page.mediabox.width), 297.36, places=2)
                    self.assertAlmostEqual(float(page.mediabox.height), 421.20, places=2)
                    self.assertIn(record["reference"], page.extract_text())
                    self.assertTrue(any("/FontDescriptor" in value.get_object() for value in page["/Resources"]["/Font"].values()))
                self.assertIn("Palembang, 25/11/2026", text)
                self.assertIn("01/12/2026", text)
                self.assertIn("Belum dirinci" if not rough else "Rp350.000", text)
                self.assertEqual("Estimasi kasar total" in text, rough)
                if long:
                    self.assertIn("UJUNG-URAIAN", text)
                attested = [line for line in text.splitlines() if line.startswith("Disetujui oleh")]
                self.assertEqual(attested, [f"Disetujui oleh {'SPV' if r=='SUPERVISOR' else r} pada {26+i}/11/2026"
                                            for i, r in enumerate(roles)])
                if out := os.environ.get("ST_TEST_PDF_DIR"):
                    Path(out).mkdir(exist_ok=True, parents=True)
                    (Path(out) / ("long" if long else roles[0])).with_suffix(".pdf").write_bytes(result.stdout)


if __name__ == "__main__":
    unittest.main()
