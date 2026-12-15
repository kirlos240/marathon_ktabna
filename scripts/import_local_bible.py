"""
Import local Bible .doc files from ./bible data/ into Supabase (bible_books & bible_verses).
Supports Windows Microsoft Word COM (pywin32) or LibreOffice (soffice) / antiword fallback.
"""

import os
import re
import glob
import tempfile
import subprocess
from pathlib import Path
from typing import List, Dict, Tuple, Optional

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from supabase import create_client, Client

BIBLE_DATA_DIR = Path(__file__).resolve().parent.parent / "bible data"

# Mapping for common Arabic book names if not parsed from title
ARABIC_NAMES = {
    "Genesis": "التكوين", "Exodus": "الخروج", "Leviticus": "اللاويين", "Numbers": "العدد",
    "Deuteronomy": "التثنية", "Joshua": "يشوع", "Judges": "القضاة", "Ruth": "راعوث",
    "1-Samuel": "صموئيل الأول", "2-Samuel": "صموئيل الثاني", "1-Kings": "ملوك الأول", "2-Kings": "ملوك الثاني",
    "1-Chronicles": "أخبار الأيام الأول", "2-Chronicles": "أخبار الأيام الثاني", "Ezra": "عزرا", "Nehemiah": "نحميا",
    "Tobit": "طوبيا", "Judith": "يهوديت", "Esther": "أستير", "Job": "أيوب",
    "Psalms": "المزامير", "Proverbs": "الأمثال", "Ecclesiastes": "الجامعة", "Song-of-Solomon": "نشيد الأنشاد",
    "Wisdom": "الحكمة", "Sirach": "يشوع بن سيراخ", "Isaiah": "إشعياء", "Jeremiah": "إرميا",
    "Lamentations": "مراثي إرميا", "Baruch": "باروخ", "Ezekiel": "حزقيال", "Daniel": "دانيال",
    "Hosea": "هوشع", "Joel": "يوئيل", "Amos": "عاموس", "Obadiah": "عوبديا",
    "Jonah": "يونان", "Micah": "ميخا", "Nahum": "ناحوم", "Habakkuk": "حبقوق",
    "Zephaniah": "صفنيا", "Haggai": "حجي", "Zechariah": "زكريا", "Malachi": "ملاخي",
    "1-Maccabees": "المكابيين الأول", "2-Maccabees": "المكابيين الثاني",
    "Matthew": "متى", "Mark": "مرقس", "Luke": "لوقا", "John": "يوحنا",
    "Acts": "أعمال الرسل", "Romans": "رومية", "1-Corinthians": "كورنثوس الأولى", "2-Corinthians": "كورنثوس الثانية",
    "Galatians": "غلاطية", "Ephesians": "أفسس", "Philippians": "فيلبي", "Colossians": "كولوسي",
    "1-Thessalonians": "تسالونيكي الأولى", "2-Thessalonians": "تسالونيكي الثانية",
    "1-Timothy": "تيموثاوس الأولى", "2-Timothy": "تيموثاوس الثانية", "Titus": "تيطس", "Philemon": "فليمون",
    "Hebrews": "العبرانيين", "James": "يعقوب", "1-Peter": "بطرس الأولى", "2-Peter": "بطرس الثانية",
    "1-John": "يوحنا الأولى", "2-John": "يوحنا الثانية", "3-John": "يوحنا الثالثة",
    "Jude": "يهوذا", "Revelation": "الرؤيا"
}


def read_url_files(folder: Path) -> Dict[str, str]:
    urls: Dict[str, str] = {}
    for url_file in folder.glob("*.url"):
        text = url_file.read_text(encoding="utf-8", errors="ignore")
        m = re.search(r"URL=(.+)", text)
        if m:
            urls[url_file.stem] = m.group(1).strip()
    return urls


def extract_text_from_doc(doc_path: Path) -> str:
    # 1. Try Windows Word COM (pywin32)
    try:
        import win32com.client  # type: ignore
        word = win32com.client.Dispatch("Word.Application")
        word.Visible = False
        doc = word.Documents.Open(str(doc_path.resolve()), ReadOnly=True)
        text = doc.Content.Text
        doc.Close(False)
        word.Quit()
        return text
    except Exception:
        pass

    # 2. Try LibreOffice soffice
    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            subprocess.run(
                ["soffice", "--headless", "--convert-to", "txt:Text", "--outdir", tmpdir, str(doc_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            txt_file = Path(tmpdir) / f"{doc_path.stem}.txt"
            if txt_file.exists():
                return txt_file.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        pass

    # 3. Try antiword
    try:
        res = subprocess.run(["antiword", str(doc_path)], capture_output=True, text=True, check=True)
        return res.stdout
    except Exception as e:
        raise RuntimeError(f"Could not extract text from {doc_path.name}. Install pywin32, LibreOffice, or antiword.") from e


def parse_chapters_and_verses(text: str) -> List[Tuple[int, int, str]]:
    verses: List[Tuple[int, int, str]] = []
    current_chapter = 1
    lines = [ln.strip() for ln in text.replace("\r", "\n").split("\n") if ln.strip()]

    chapter_re = re.compile(r"^(?:الأصحاح|الإصحاح|أصحاح|إصحاح|Chapter)\s+(\d+)", re.IGNORECASE)
    verse_re = re.compile(r"^(\d+)[\s\.\-:]+(.+)$")

    for line in lines:
        cm = chapter_re.match(line)
        if cm:
            current_chapter = int(cm.group(1))
            continue
        vm = verse_re.match(line)
        if vm:
            v_num = int(vm.group(1))
            v_text = vm.group(2).strip()
            if v_text:
                verses.append((current_chapter, v_num, v_text))

    return verses


def main():
    url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise SystemExit("Missing SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY in environment.")

    if not BIBLE_DATA_DIR.exists():
        raise SystemExit(f"Folder not found: {BIBLE_DATA_DIR}")

    supabase: Client = create_client(url, key)
    external_links = read_url_files(BIBLE_DATA_DIR)
    print(f"Found {len(external_links)} .url reference links.")

    doc_files = sorted(glob.glob(str(BIBLE_DATA_DIR / "*.doc")))
    print(f"Found {len(doc_files)} .doc files in {BIBLE_DATA_DIR}")

    for idx, filepath in enumerate(doc_files, start=1):
        path = Path(filepath)
        stem = path.stem  # e.g. 01-Genesis or 17-Tobit__Deu
        is_deu = "__Deu" in stem
        clean_stem = stem.replace("__Deu", "")
        m = re.match(r"^(\d+)-(.+)$", clean_stem)
        book_order = int(m.group(1)) if m else idx
        name_en_slug = m.group(2) if m else clean_stem
        name_en = name_en_slug.replace("-", " ")
        name_ar = ARABIC_NAMES.get(name_en_slug, name_en)
        testament = "OT" if book_order <= 46 else "NT"
        book_id = name_en_slug.lower()
        tafsir_url = f"https://st-takla.org/pub_Bible-Interpretations/Holy-Bible-Tafsir-01-Old-Testament/index.html" if testament == "OT" else "https://st-takla.org/pub_Bible-Interpretations/Holy-Bible-Tafsir-02-New-Testament/index.html"

        print(f"[{idx}/{len(doc_files)}] Processing {path.name} ({name_ar} / {name_en})...")
        text = extract_text_from_doc(path)
        parsed_verses = parse_chapters_and_verses(text)
        chapters_count = max((c for c, _, _ in parsed_verses), default=1)

        supabase.table("bible_books").upsert({
            "id": book_id,
            "slug": book_id,
            "book_order": book_order,
            "testament": testament,
            "is_deuterocanonical": is_deu,
            "name_ar": name_ar,
            "name_en": name_en,
            "chapters_count": chapters_count,
            "tafsir_url": tafsir_url,
        }).execute()

        # Batch upsert verses (chunks of 500)
        batch = []
        for ch, v_num, v_text in parsed_verses:
            batch.append({
                "book_id": book_id,
                "chapter": ch,
                "verse_number": v_num,
                "text_ar": v_text,
                "text_en": "",
            })
            if len(batch) >= 500:
                supabase.table("bible_verses").upsert(batch, on_conflict="book_id,chapter,verse_number").execute()
                batch.clear()
        if batch:
            supabase.table("bible_verses").upsert(batch, on_conflict="book_id,chapter,verse_number").execute()

        print(f"   -> Uploaded {len(parsed_verses)} verses across {chapters_count} chapters.")

    print("Bible import completed successfully!")


if __name__ == "__main__":
    main()
