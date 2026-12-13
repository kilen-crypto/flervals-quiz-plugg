#!/usr/bin/env python3
"""
Plockar ut texten ur en PowerPoint (.pptx), bild för bild, som Markdown.

    python3 extract_pptx_text.py fil.pptx [--from N] [--to M] [--notes] [-o ut.md]

Bara standardbiblioteket. Läser enbart XML-delarna ur zip-filen, så även
mycket stora filer (hundratals MB bilder) går snabbt.
Bilder utan text markeras med "(ingen text – bara bild)".
"""
import argparse
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

NS = {
    "a": "http://schemas.openxmlformats.org/drawingml/2006/main",
    "p": "http://schemas.openxmlformats.org/presentationml/2006/main",
    "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
    "rel": "http://schemas.openxmlformats.org/package/2006/relationships",
}


def slide_order(z):
    """Bildernas ordning enligt presentation.xml (inte filnamnen)."""
    try:
        pres = ET.fromstring(z.read("ppt/presentation.xml"))
        rels = ET.fromstring(z.read("ppt/_rels/presentation.xml.rels"))
        target = {r.get("Id"): r.get("Target") for r in rels.findall("rel:Relationship", NS)}
        order = []
        for sid in pres.findall("p:sldIdLst/p:sldId", NS):
            t = target.get(sid.get(f"{{{NS['r']}}}id"))
            if t:
                # Mål är relativa till ppt/ ("slides/slide1.xml") eller absoluta ("/ppt/slides/…").
                order.append(t.lstrip("/") if t.startswith("/") else "ppt/" + t)
        if order:
            return order
    except KeyError:
        pass
    names = [n for n in z.namelist() if re.fullmatch(r"ppt/slides/slide\d+\.xml", n)]
    return sorted(names, key=lambda n: int(re.search(r"(\d+)", n.rsplit("/", 1)[1]).group(1)))


def paragraphs(xml_bytes):
    root = ET.fromstring(xml_bytes)
    out = []
    for p in root.iter(f"{{{NS['a']}}}p"):
        text = "".join(t.text or "" for t in p.iter(f"{{{NS['a']}}}t"))
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            out.append(text)
    return out


def notes_for(z, slide_path):
    rels_path = slide_path.replace("slides/", "slides/_rels/") + ".rels"
    try:
        rels = ET.fromstring(z.read(rels_path))
    except KeyError:
        return []
    for r in rels.findall("rel:Relationship", NS):
        if r.get("Type", "").endswith("/notesSlide"):
            target = "ppt/" + r.get("Target").replace("../", "")
            try:
                # Hoppa över bildnummer-platshållare i anteckningarna.
                return [t for t in paragraphs(z.read(target)) if not t.isdigit()]
            except KeyError:
                return []
    return []


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pptx")
    ap.add_argument("--from", dest="start", type=int, default=1, help="första bild (1-baserat)")
    ap.add_argument("--to", dest="end", type=int, default=None, help="sista bild")
    ap.add_argument("--notes", action="store_true", help="ta med talaranteckningar")
    ap.add_argument("-o", "--output", help="skriv till fil i stället för stdout")
    args = ap.parse_args()

    with zipfile.ZipFile(args.pptx) as z:
        order = slide_order(z)
        end = args.end or len(order)
        lines = [f"# {args.pptx.rsplit('/', 1)[-1]} – {len(order)} bilder\n"]
        for i, path in enumerate(order, start=1):
            if i < args.start or i > end:
                continue
            paras = paragraphs(z.read(path))
            lines.append(f"## Bild {i}")
            lines.extend(f"- {t}" for t in paras) if paras else lines.append("(ingen text – bara bild)")
            if args.notes:
                notes = notes_for(z, path)
                if notes:
                    lines.append("  Anteckningar: " + " ".join(notes))
            lines.append("")

    text = "\n".join(lines)
    if args.output:
        with open(args.output, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Skrev {args.output}", file=sys.stderr)
    else:
        sys.stdout.write(text)


if __name__ == "__main__":
    main()
