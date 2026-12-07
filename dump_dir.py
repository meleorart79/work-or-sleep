
import os
import argparse
from pathlib import Path

# ============================================================
# CONFIGURATION
# ============================================================

TARGET_DIR = ""  # Leave empty to use the script's directory
OUTPUT_FILE = "project_dump.txt"

# Directories to exclude
EXCLUDED_DIRS = {
    ".git",
    ".idea",
    ".vscode",
    "__pycache__",
    "node_modules",
    ".venv",
    "venv",
    "env",
    "build",
    "dist",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".next",
    ".nuxt",
    "coverage",
    "vendor",
    "tmp",
    "temp",
}

# Sensitive files and credentials
EXCLUDED_FILES = {
    ".env",
    ".env.local",
    ".env.production",
    ".env.development",
    "id_rsa",
    "id_ed25519",
    "credentials",
    "secrets.yml",
    "secrets.yaml",
}

# Sensitive extensions
EXCLUDED_EXTENSIONS = {
    ".pem",
    ".key",
    ".p12",
    ".pfx",
    ".crt",
    ".cer",
    ".sqlite",
    ".db",
}

# Binary / irrelevant file extensions
EXCLUDED_BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico",
    ".pdf", ".zip", ".tar", ".gz", ".rar", ".7z",
    ".exe", ".dll", ".so", ".dylib", ".bin",
    ".pyc", ".pyo", ".class", ".jar",
    ".mp3", ".mp4", ".wav", ".ogg", ".mov",
    ".woff", ".woff2", ".ttf", ".otf",
    ".lock",
}

# Maximum file size to include (in MB)
MAX_FILE_SIZE_MB = 2


# ============================================================
# HELPERS
# ============================================================

def should_exclude_file(path):
    name = path.name.lower()

    if name in EXCLUDED_FILES:
        return True

    if path.suffix.lower() in EXCLUDED_EXTENSIONS:
        return True

    if path.suffix.lower() in EXCLUDED_BINARY_EXTENSIONS:
        return True

    return False


def build_directory_tree(target_dir):
    lines = [f"PROJECT STRUCTURE: {target_dir.name}", ""]

    for root, dirs, files in os.walk(target_dir):
        dirs[:] = sorted(
            d for d in dirs
            if d not in EXCLUDED_DIRS
            and not Path(root, d).is_symlink()
        )

        relative = Path(root).relative_to(target_dir)
        depth = len(relative.parts)

        if depth == 0:
            continue

        lines.append(
            f"{'  ' * (depth - 1)}{Path(root).name}/"
        )

        for filename in sorted(files):
            path = Path(root) / filename

            if should_exclude_file(path):
                continue

            if path.is_symlink():
                continue

            if path.stat().st_size > MAX_FILE_SIZE_MB * 1024 * 1024:
                continue

            lines.append(f"{'  ' * depth}{filename}")

    return "\n".join(lines)


# ============================================================
# MAIN DUMP
# ============================================================

def dump_directory(target_dir, output_file):

    target_dir = Path(target_dir).resolve()
    output_file = Path(output_file).resolve()

    current_script = Path(__file__).resolve()

    if not target_dir.is_dir():
        raise ValueError(f"Target directory does not exist: {target_dir}")

    dumped_files = 0
    skipped_files = 0

    with output_file.open("w", encoding="utf-8") as outfile:

        # ----------------------------------------------------
        # PROJECT STRUCTURE
        # ----------------------------------------------------

        outfile.write("=" * 70 + "\n")
        outfile.write("PROJECT DIRECTORY STRUCTURE\n")
        outfile.write("=" * 70 + "\n\n")

        outfile.write(build_directory_tree(target_dir))
        outfile.write("\n\n")

        # ----------------------------------------------------
        # FILE CONTENTS
        # ----------------------------------------------------

        outfile.write("=" * 70 + "\n")
        outfile.write("PROJECT FILE CONTENTS\n")
        outfile.write("=" * 70 + "\n")

        for root, dirs, files in os.walk(target_dir):

            dirs[:] = sorted(
                d for d in dirs
                if d not in EXCLUDED_DIRS
                and not Path(root, d).is_symlink()
            )

            for filename in sorted(files):

                file_path = Path(root) / filename

                # Skip output, script and symbolic links
                if file_path.resolve() in {
                    output_file,
                    current_script,
                }:
                    continue

                if file_path.is_symlink():
                    skipped_files += 1
                    continue

                if should_exclude_file(file_path):
                    skipped_files += 1
                    continue

                relative_path = file_path.relative_to(target_dir)

                # File size protection
                if file_path.stat().st_size > MAX_FILE_SIZE_MB * 1024 * 1024:
                    outfile.write(
                        f"\n[SKIPPED: {relative_path} - File too large]\n"
                    )
                    skipped_files += 1
                    continue

                outfile.write("\n" + "=" * 70 + "\n")
                outfile.write(f"FILE: {relative_path}\n")
                outfile.write("=" * 70 + "\n\n")

                try:
                    with file_path.open("r", encoding="utf-8") as infile:
                        content = infile.read()

                    outfile.write(content)
                    dumped_files += 1

                except UnicodeDecodeError:
                    outfile.write("[SKIPPED: Binary or non-UTF-8 file]\n")
                    skipped_files += 1

                except OSError as e:
                    outfile.write(f"[ERROR: {e}]\n")
                    skipped_files += 1

                outfile.write("\n")

    print("\nProject dump completed!")
    print(f"Target:   {target_dir}")
    print(f"Output:   {output_file}")
    print(f"Included: {dumped_files} files")
    print(f"Skipped:  {skipped_files} files")


# ============================================================
# ENTRY POINT
# ============================================================

if __name__ == "__main__":

    parser = argparse.ArgumentParser(
        description="Generate a structured source-code dump."
    )

    parser.add_argument(
        "directory",
        nargs="?",
        default=TARGET_DIR or str(Path(__file__).resolve().parent),
        help="Project directory to dump."
    )

    parser.add_argument(
        "-o", "--output",
        default=OUTPUT_FILE,
        help="Output filename."
    )

    args = parser.parse_args()

    dump_directory(args.directory, args.output)
