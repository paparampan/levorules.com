"""Copy leading photos from public @levorules rich posts using the local Telegram client."""
import argparse
import asyncio
import hashlib
import io
import json
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile

from PIL import Image, ImageOps

HANDLE = "levorules"
MAX_BYTES = 16 * 1024 * 1024


def leading_photo(rich):
    """Accept an explicit cover or a leading photo. An illustration inside the text is not a cover."""
    for block in rich.blocks:
        if type(block).__name__ == "PageBlockCover":
            return photo_for_block(rich, block.cover)
    for block in rich.blocks:
        if type(block).__name__ in {"PageBlockAnchor", "PageBlockTitle", "PageBlockSubtitle", "PageBlockHeading1"}:
            continue
        return photo_for_block(rich, block)
    return None


def photo_for_block(rich, block):
    if type(block).__name__ != "PageBlockPhoto" or getattr(block, "spoiler", False):
        return None
    return next((photo for photo in rich.photos if photo.id == block.photo_id), None)


def local_cover(repo, post_id, url):
    if not isinstance(url, str):
        return False
    return (bool(re.fullmatch(rf"/media/telegram/{post_id}-[0-9a-f]{{8,64}}\.webp", url))
            and (repo / url.lstrip("/")).is_file())


def encode_cover(data):
    if not data or len(data) > MAX_BYTES:
        raise ValueError("Unexpected cover file size")
    with Image.open(io.BytesIO(data)) as image:
        if min(image.size) < 2 or image.width * image.height > 32_000_000:
            raise ValueError("Unexpected cover dimensions")
        reduced = ImageOps.exif_transpose(image)
        reduced.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
        buffer = io.BytesIO()
        reduced.convert("RGB").save(buffer, "WEBP", quality=85)
        return buffer.getvalue()


def write_atomic(path, data):
    path.parent.mkdir(exist_ok=True, parents=True)
    temp = NamedTemporaryFile(dir=path.parent, delete=False)
    try:
        with temp:
            temp.write(data)
        Path(temp.name).replace(path)
    finally:
        Path(temp.name).unlink(missing_ok=True)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def save_json(path, document):
    previous = path.read_bytes()
    content = json.dumps(document, indent=2, ensure_ascii=False).encode("utf-8")
    if previous.endswith(b"\n"):
        content += b"\n"
    write_atomic(path, content)


async def sync(repo, get_messages, fetch_full, download_photo):
    manual_path = repo / "content" / "telegram-manual.json"
    feed_path = repo / "site" / "telegram.json"
    manual = read_json(manual_path)
    feed = read_json(feed_path)
    items = {item["id"]: item for item in feed["items"]}
    pending_files = {}
    missing = []
    manual_changed = feed_changed = False
    for pid, item in items.items():
        if type(pid) is not int or pid <= 0:
            raise ValueError("Unexpected Telegram feed ID")
        manual_url = manual["posts"].get(str(pid), {}).get("photo")
        if local_cover(repo, pid, manual_url):
            if item.get("photo") != manual_url:
                item["photo"] = manual_url
                feed_changed = True
        elif not local_cover(repo, pid, item.get("photo")):
            missing.append(pid)
    # Query exactly the IDs already admitted into the site's public feed.
    messages = await get_messages(missing) if missing else ()
    for message in messages:
        pid = getattr(message, "id", None)
        rich = getattr(message, "rich_message", None)
        if pid not in missing or rich is None:
            continue
        if rich.part:
            rich = await fetch_full(pid)
        photo = leading_photo(rich)
        if photo is None:
            continue
        data = encode_cover(await download_photo(photo))
        digest = hashlib.sha256(data).hexdigest()[:16]
        url = f"/media/telegram/{pid}-{digest}.webp"
        pending_files[repo / url.lstrip("/")] = data
        manual["posts"].setdefault(str(pid), {})["photo"] = url
        items[pid]["photo"] = url
        manual_changed = feed_changed = True

    # All network work succeeded. Publish the assets before pointing either JSON at them.
    for path, data in pending_files.items():
        if not path.is_file():
            write_atomic(path, data)
    if manual_changed:
        save_json(manual_path, manual)
    if feed_changed:
        save_json(feed_path, feed)
    print(f"Rich Telegram covers: {len(pending_files)} new, "
          f"feed {'updated' if feed_changed else 'unchanged'}.")


async def run(args):
    # Only the dedicated local connector opens its existing read-only account configuration.
    sys.path.insert(0, str(args.client_dir.resolve(strict=True)))
    from server import DEFAULT_CHANNEL, _authorized_client
    from telethon import functions

    client = channel = None

    async def get_messages(ids):
        nonlocal client, channel
        client = await _authorized_client()
        channel = await client.get_entity(DEFAULT_CHANNEL)
        if not channel.broadcast or (channel.username or "").lower() != HANDLE:
            raise ValueError("The local Telegram connector is not connected to the expected public channel")
        return await client.get_messages(channel, ids=ids)

    async def fetch_full(pid):
        result = await client(functions.messages.GetRichMessageRequest(channel, pid))
        message = next((msg for msg in result.messages if msg.id == pid), None)
        if message is None or not getattr(message, "rich_message", None) or message.rich_message.part:
            raise RuntimeError(f"Telegram did not return the complete article for #{pid}")
        return message.rich_message

    async def download_photo(photo):
        return await client.download_media(photo, file=bytes, thumb=-1)

    try:
        await sync(args.repo, get_messages, fetch_full, download_photo)
    finally:
        if client is not None:
            await client.disconnect()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, required=True, help="Dedicated checkout of the website")
    parser.add_argument("--client-dir", type=Path, required=True, help="Trusted local Telegram connector folder")
    asyncio.run(run(parser.parse_args()))
