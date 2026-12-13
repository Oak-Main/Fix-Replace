"""Check committed public AEO files and pre-rendered Next.js pages."""

from __future__ import annotations

import argparse
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil

from aeo_build_linter import load_config, render, require, run_master_lint, verify_or_write

UTM_RE = re.compile(r"[?&]utm_[a-z0-9_]+=", re.IGNORECASE)
LAST_UPDATED_RE = re.compile(r"Last\s+updated\b", re.IGNORECASE)


class StdlibMasterAudit(HTMLParser):
    """Zero-dependency HTML audit used by CI jobs without third-party Python packages."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.has_main = False
        self.has_article = False
        self.has_article_header = False
        self.autosubmit = False
        self.in_article = 0
        self.in_header = 0
        self.in_ld = False
        self.in_skip = 0
        self.header_parts: list[str] = []
        self.body_parts: list[str] = []
        self.ld_blocks: list[str] = []
        self._current_ld: list[str] = []

    def handle_starttag(self, tag: str, entries: list[tuple[str, str | None]]) -> None:
        attrs = dict(entries)
        lower = tag.lower()
        if lower == "form" and "toolautosubmit" in attrs:
            self.autosubmit = True
        if lower == "main":
            self.has_main = True
        if lower == "article":
            self.has_article = True
            self.in_article += 1
        if lower == "header" and self.in_article > 0:
            self.has_article_header = True
            self.in_header += 1
        if lower == "script" and (attrs.get("type") or "").lower() == "application/ld+json":
            self.in_ld = True
            self._current_ld = []
        if lower in {"script", "style", "template", "noscript"}:
            self.in_skip += 1

    def handle_endtag(self, tag: str) -> None:
        lower = tag.lower()
        if lower == "article" and self.in_article > 0:
            self.in_article -= 1
        if lower == "header" and self.in_header > 0:
            self.in_header -= 1
        if lower == "script" and self.in_ld:
            self.in_ld = False
            self.ld_blocks.append("".join(self._current_ld).strip())
        if lower in {"script", "style", "template", "noscript"} and self.in_skip > 0:
            self.in_skip -= 1

    def handle_data(self, data: str) -> None:
        if self.in_ld:
            self._current_ld.append(data)
        if self.in_skip == 0:
            self.body_parts.append(data)
            if self.in_header > 0:
                self.header_parts.append(data)


def verify_master_stdlib(config: dict, build_dir: Path, public_dir: Path) -> int:
    global_blacklist = list(config.get("stale_blacklist", []))
    pages = config.get("pages", [])
    require(bool(pages), "Expected at least one configured page in aeo.config.json")

    for page in pages:
        rel_file = page.get("file")
        require(bool(rel_file), f"Missing file entry for page {page.get('id')}")
        html_path = (build_dir / rel_file).resolve()
        require(html_path.is_file() and html_path.is_relative_to(build_dir), f"Missing pre-rendered HTML: {rel_file}")

        parser = StdlibMasterAudit()
        parser.feed(html_path.read_text(encoding="utf-8-sig"))
        parser.close()

        require(not parser.autosubmit, f"Forbidden toolautosubmit attribute in {rel_file}")
        require(parser.has_main, f"Missing <main> landmark in {rel_file}")
        require(parser.has_article, f"Missing <article> landmark in {rel_file}")
        require(parser.has_article_header, f"Missing <article><header> in {rel_file}")
        header_text = " ".join("".join(parser.header_parts).split())
        require(bool(LAST_UPDATED_RE.search(header_text)), f"Missing 'Last updated' in {rel_file}")
        require(bool(parser.ld_blocks), f"Missing JSON-LD script in {rel_file}")
        for raw_ld in parser.ld_blocks:
            parsed_ld = json.loads(raw_ld)
            require(isinstance(parsed_ld, (dict, list)), f"Invalid JSON-LD structure in {rel_file}")

        body_folded = " ".join("".join(parser.body_parts).split()).casefold()
        for phrase in global_blacklist + list(page.get("stale_blacklist", [])):
            norm = " ".join(phrase.split()).casefold()
            require(norm not in body_folded, f"Stale blacklist match {phrase!r} in {rel_file}")

    llms_path = public_dir / "llms.txt"
    require(llms_path.is_file(), "Missing public/llms.txt")
    llms_text = llms_path.read_text(encoding="utf-8")
    require(len(llms_text.encode("utf-8")) < 4096, "public/llms.txt exceeds 4096 bytes")
    require(not UTM_RE.search(llms_text), "public/llms.txt contains UTM tracking parameters")
    return len(pages) + 1


def sync_public_mirrors(config_path: Path, build_dir: Path, public_dir: Path) -> None:
    from compile_md_mirrors import compile_mirrors

    compile_mirrors(config_path, build_dir)
    kv_dir = build_dir / "_aeo_kv"
    shutil.copy2(build_dir / "llms.txt", public_dir / "llms.txt")
    pub_kv = public_dir / "_aeo_kv"
    pub_kv.mkdir(parents=True, exist_ok=True)
    shutil.copy2(kv_dir / "llms.txt", pub_kv / "llms.txt")
    for md_file in kv_dir.rglob("*.md"):
        rel = md_file.relative_to(kv_dir)
        dst_pub = public_dir / rel
        dst_pub.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(md_file, dst_pub)


def main() -> None:
    path = Path(__file__).resolve().parents[1]
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()

    try:
        config_path = path / "aeo.config.json"
        config, facts = load_config(config_path)
        build = (path / ".next/server/app").resolve(strict=True)
        public_dir = (path / "public").resolve()

        if config.get("version") == 2 or config.get("master_checks"):
            if args.write:
                sync_public_mirrors(config_path, build, public_dir)
            try:
                import bs4  # noqa: F401

                errors = run_master_lint(config_path, build)
                if errors:
                    raise ValueError("; ".join(errors))
            except ImportError:
                pass
            checked = verify_master_stdlib(config, build, public_dir)
            print(f"Verified {checked} Master AEO v2 artifacts for {config['origin']}")
            return

        outputs = render(config, facts, build)
        verify_or_write(outputs, public_dir, args.write)
        print(f"Verified {len(outputs)} public AEO files for {config['origin']}")
    except (OSError, ValueError, json.JSONDecodeError) as error:
        parser.exit(1, f"AEO build gate: {error}\n")


if __name__ == "__main__":
    main()
