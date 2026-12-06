"""Run the pinned local Telegram cover reader and publish its data files."""
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory


REMOTE = "https://github.com/paparampan/levorules.com.git"
FILES = ("content/telegram-manual.json", "site/telegram.json", "media/telegram")
HERE = Path(__file__).resolve().parent
STATE = HERE / "state"
OBJECTS = STATE / "repository.git"


def git(cwd, *args, check=True):
    # This job can run in the background. Use the current user's configured
    # credential helper without opening an interactive prompt.
    return subprocess.run(
        ["git", "-C", str(cwd), *args], check=check, capture_output=True,
        encoding="utf-8", errors="replace", timeout=180,
        env={**os.environ, "GIT_TERMINAL_PROMPT": "0", "GCM_INTERACTIVE": "Never"},
    )


def attempt():
    git(OBJECTS, "fetch", "--depth=1", "--no-tags", "--filter=blob:none", "origin",
        "+refs/heads/main:refs/remotes/origin/main")
    revision = git(OBJECTS, "rev-parse", "refs/remotes/origin/main").stdout.strip()
    with TemporaryDirectory(prefix="sync-", dir=STATE) as run_dir:
        worktree = Path(run_dir).resolve() / "data"
        git(OBJECTS, "worktree", "add", "--no-checkout", "--detach", str(worktree), revision)
        try:
            # Read only publication data. The executable helper stays on this
            # computer, outside the Git checkout it reads and writes.
            git(worktree, "reset", "--mixed", revision)
            git(worktree, "checkout", revision, "--", *FILES)
            subprocess.run(
                [sys.executable, "-I", "-B", "-X", "utf8", str(HERE / "sync_rich_telegram_covers.py"),
                 "--repo", str(worktree), "--client-dir", str(Path.home() / ".codex" / "telegram-mcp")],
                check=True, timeout=300,
            )
            git(worktree, "add", "--", *FILES)
            changed = git(worktree, "diff", "--cached", "--name-only").stdout.splitlines()
            if not changed:
                print("Telegram covers are up to date.")
                return True
            git(worktree, "-c", "user.name=Levorules cover sync", "-c", "user.email=bot@levorules.com",
                "commit", "-m", "Cache missing Telegram article covers")
            push = git(worktree, "push", REMOTE, "HEAD:refs/heads/main", check=False)
            if push.returncode == 0:
                print("Published", git(worktree, "rev-parse", "--short", "HEAD").stdout.strip(), *changed)
                return True
            # Concurrent feed refresh. Recompute the small update on the new
            # tip so its posts and counters are preserved.
            if "[rejected]" in push.stderr and ("fetch first" in push.stderr or "non-fast-forward" in push.stderr):
                return False
            raise RuntimeError(push.stderr.strip())
        finally:
            # Only this invocation's newly created, disposable Git worktree.
            if worktree.resolve().parent == Path(run_dir).resolve() and worktree.parent.parent == STATE.resolve():
                git(OBJECTS, "worktree", "remove", "--force", str(worktree))


def main():
    STATE.mkdir(exist_ok=True)
    if not OBJECTS.exists():
        git(STATE, "init", "--bare", str(OBJECTS))
    git(OBJECTS, "config", "remote.origin.url", REMOTE)
    git(OBJECTS, "config", "remote.origin.promisor", "true")
    git(OBJECTS, "config", "remote.origin.partialclonefilter", "blob:none")
    for _ in range(3):
        if attempt():
            return
    raise RuntimeError("The site changed during three consecutive attempts. Retry the cover sync.")


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.exit(exc.stderr or f"Cover sync failed with status {exc.returncode}.")
