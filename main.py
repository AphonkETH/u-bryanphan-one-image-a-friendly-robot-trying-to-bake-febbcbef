"""Copy the bundled entry image to /output/entry.png (stdlib only).

The copy is atomic: bytes land in a temporary file inside /output first
and are then moved into place with os.replace, so a reader can never
observe a half-written entry.png. The byte count is verified against
the source before the rename, and a missing source fails loudly with
a clear message instead of a bare traceback from deep in shutil.
"""
import os
import shutil
import sys
import tempfile


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    src = os.path.join(here, "entry.png")
    if not os.path.isfile(src):
        sys.exit(f"error: bundled entry image not found: {src}")
    src_size = os.path.getsize(src)
    if src_size == 0:
        sys.exit(f"error: bundled entry image is empty: {src}")

    os.makedirs("/output", exist_ok=True)
    dst = "/output/entry.png"
    fd, tmp = tempfile.mkstemp(prefix=".entry-", suffix=".tmp", dir="/output")
    try:
        with os.fdopen(fd, "wb") as out, open(src, "rb") as inp:
            shutil.copyfileobj(inp, out, length=1024 * 1024)
        copied = os.path.getsize(tmp)
        if copied != src_size:
            sys.exit(
                f"error: copy size mismatch: source {src_size} bytes, "
                f"copied {copied} bytes"
            )
        # mkstemp creates 0600; make the published image world-readable
        # so any checker process can open it regardless of uid.
        os.chmod(tmp, 0o644)
        os.replace(tmp, dst)
    except BaseException:
        # Never leave a partial temp file behind on failure.
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


if __name__ == "__main__":
    main()
