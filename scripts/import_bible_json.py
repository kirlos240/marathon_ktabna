"""
Import full Bible data from scripts/bible_export.json into Supabase (bible_books & bible_verses)
in batches of 1000 verses with progress reporting and final count verification.
"""

import json
import os
from pathlib import Path

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from supabase import create_client, Client

JSON_PATH = Path(__file__).resolve().parent / "bible_export.json"
BATCH_SIZE = 1000


def main():
    url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
    key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise SystemExit("Missing SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env")

    if not JSON_PATH.exists():
        raise SystemExit(f"JSON file not found: {JSON_PATH}")

    print(f"Loading {JSON_PATH}...")
    data = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    books = data.get("books", [])
    verses = data.get("verses", [])
    print(f"Loaded {len(books)} books and {len(verses)} verses.")

    supabase: Client = create_client(url, key)

    print("Upserting bible_books...")
    for i in range(0, len(books), 100):
        chunk = books[i : i + 100]
        supabase.table("bible_books").upsert(chunk).execute()
    print(f"Upserted {len(books)} books.")

    # Deduplicate verses by (book_id, chapter, verse_number)
    deduped = {}
    for v in verses:
        k = (v["book_id"], v["chapter"], v["verse_number"])
        deduped[k] = v
    unique_verses = list(deduped.values())
    total = len(unique_verses)
    print(f"Upserting {total} unique verses in batches of {BATCH_SIZE}...")

    for i in range(0, total, BATCH_SIZE):
        batch = unique_verses[i : i + BATCH_SIZE]
        supabase.table("bible_verses").upsert(
            batch, on_conflict="book_id,chapter,verse_number"
        ).execute()
        done = min(i + BATCH_SIZE, total)
        pct = (done / total) * 100 if total else 100
        print(f"  Progress: {done}/{total} ({pct:.1f}%)")

    # Verify counts
    books_res = supabase.table("bible_books").select("id", count="exact", head=True).execute()
    verses_res = supabase.table("bible_verses").select("id", count="exact", head=True).execute()
    print(f"Verification -> bible_books count: {books_res.count}, bible_verses count: {verses_res.count}")


if __name__ == "__main__":
    main()
