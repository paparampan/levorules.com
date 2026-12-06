import io
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock

from PIL import Image

from sync_rich_telegram_covers import leading_photo, sync


def block(name, **fields):
    return type(name, (SimpleNamespace,), {})(**fields)


def article(blocks):
    return SimpleNamespace(blocks=blocks, photos=[SimpleNamespace(id=7)], part=False)


class RichCovers(unittest.IsolatedAsyncioTestCase):
    def test_cover_order(self):
        heading = block("PageBlockHeading1")
        photo = block("PageBlockPhoto", photo_id=7)
        paragraph = block("PageBlockParagraph")
        self.assertEqual(leading_photo(article([heading, photo, paragraph])).id, 7)
        self.assertIsNone(leading_photo(article([heading, paragraph, photo])))
        self.assertIsNone(leading_photo(article([block("PageBlockPhoto", photo_id=7, spoiler=True)])))
        self.assertEqual(leading_photo(article([paragraph, block("PageBlockCover", cover=photo)])).id, 7)

    async def test_only_covers_change_and_repeat_skips_download(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            (repo / "content").mkdir()
            (repo / "site").mkdir()
            manifest = repo / "content/telegram-manual.json"
            feed = repo / "site/telegram.json"
            manifest.write_text('{"posts":{"11":{"title":"Approved title"}}}', encoding="utf-8")
            feed.write_text('{"items":[{"id":11,"title":"Live title","photo":null}]}', encoding="utf-8")
            cover = article([block("PageBlockPhoto", photo_id=7)])
            partial = SimpleNamespace(part=True)
            source = io.BytesIO()
            Image.new("RGB", (40, 20), "red").save(source, "JPEG")
            download = AsyncMock(return_value=source.getvalue())
            fetch_full = AsyncMock(return_value=cover)

            records = [SimpleNamespace(id=12, rich_message=cover),
                       SimpleNamespace(id=11, rich_message=partial),
                       SimpleNamespace(id=10, rich_message=cover)]
            get_messages = AsyncMock(return_value=records)
            await sync(repo, get_messages, fetch_full, download)
            get_messages.assert_awaited_once_with([11])
            posts = json.loads(manifest.read_text(encoding="utf-8"))["posts"]
            self.assertEqual(set(posts), {"11"})
            self.assertEqual(posts["11"]["title"], "Approved title")
            self.assertEqual(json.loads(feed.read_text(encoding="utf-8"))["items"],
                             [{"id": 11, "title": "Live title", "photo": posts["11"]["photo"]}])
            for pid, entry in posts.items():
                self.assertTrue(entry["photo"].startswith(f"/media/telegram/{pid}-"))
                self.assertTrue((repo / entry["photo"].lstrip("/")).is_file())
            fetch_full.assert_awaited_once_with(11)
            self.assertEqual(download.await_count, 1)
            before = (manifest.read_bytes(), feed.read_bytes())
            await sync(repo, get_messages, fetch_full, download)
            self.assertEqual((manifest.read_bytes(), feed.read_bytes()), before)
            feed.write_text('{"items":[{"id":11,"title":"Live title","photo":null}]}', encoding="utf-8")
            await sync(repo, get_messages, fetch_full, download)
            self.assertEqual((manifest.read_bytes(), feed.read_bytes()), before)
            self.assertEqual(get_messages.await_count, 1)
            self.assertEqual(download.await_count, 1)
            self.assertEqual(fetch_full.await_count, 1)

    async def test_failed_download_leaves_feed_and_manifest_untouched(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            (repo / "content").mkdir()
            (repo / "site").mkdir()
            manifest = repo / "content/telegram-manual.json"
            feed = repo / "site/telegram.json"
            manifest.write_text('{"posts": {}}', encoding="utf-8")
            feed.write_text('{"items":[{"id":12,"photo":null}]}', encoding="utf-8")
            before = (manifest.read_bytes(), feed.read_bytes())
            cover = article([block("PageBlockPhoto", photo_id=7)])
            with self.assertRaises(OSError):
                await sync(repo, AsyncMock(return_value=[SimpleNamespace(id=12, rich_message=cover)]),
                           AsyncMock(), AsyncMock(side_effect=OSError("offline")))
            self.assertEqual((manifest.read_bytes(), feed.read_bytes()), before)
            self.assertFalse((repo / "media").exists())
