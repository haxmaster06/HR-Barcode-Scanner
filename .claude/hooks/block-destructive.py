#!/usr/bin/env python3
"""PreToolUse guard: blokir perintah yang bisa menghapus data production.

Dipasang di .claude/settings.json (hooks.PreToolUse, matcher "Bash").
Exit 2 = tool call ditolak, stderr dikembalikan ke Claude sebagai alasan.

Beda dengan permissions.deny yang cuma cocok prefix, hook ini regex ke
seluruh string perintah — jadi ikut kena walau dibungkus `docker exec ...`,
`cd backend && ...`, atau digabung dengan `&&` / `;` / pipe.

Self-check: python3 block-destructive.py --test
"""
import json
import re
import sys

# (regex, alasan). Dicocokkan ke seluruh perintah, case-insensitive.
RULES = [
    (r"\bmigrate:(fresh|refresh|reset)\b", "migrate:fresh/refresh/reset = drop semua tabel, data pelamar hilang"),
    (r"\bmigrate:rollback\b", "rollback = drop kolom/tabel yang sudah terisi data production"),
    (r"\bdb:wipe\b", "db:wipe = hapus seluruh isi database"),
    (r"\bdb:seed\b", "db:seed di DB berisi data asli = duplikat/timpa data"),
    (r"\bmigrate\b[^|;&]*--(seed|fresh)\b", "flag --seed/--fresh pada migrate menyentuh data yang sudah ada"),
    (r"\bschema:dump\b[^|;&]*--prune\b", "schema:dump --prune menghapus file migration lama"),
    (r"\bdocker(\s+compose|-compose)?\s+[^|;&]*\bdown\b[^|;&]*(-v\b|--volumes\b)", "down -v menghapus volume mysql_data = database lenyap"),
    (r"\bdocker\s+volume\s+(rm|prune)\b", "menghapus volume Docker = database/storage lenyap"),
    (r"\bdocker\s+system\s+prune\b[^|;&]*--volumes\b", "system prune --volumes ikut menghapus volume mysql_data"),
    (r"\brm\s+-[a-z]*[rf][a-z]*\s+[^|;&]*(backend/storage|/var/www/storage|/mnt/raw-backup)", "menghapus storage = file CV/KTP/ijazah pelamar hilang"),
    (r"\bgit\s+reset\s+--hard\b", "reset --hard membuang perubahan yang belum di-commit"),
    (r"\bgit\s+clean\s+-[a-z]*f", "git clean -f menghapus file untracked (termasuk .env)"),
    (r"\bgit\s+push\b[^|;&]*(--force\b|-f\b|--delete\b)", "force/delete push ke remote production"),
    (r"\bmysqladmin\b[^|;&]*\bdrop\b", "mysqladmin drop = hapus database"),
    (r">\s*\S*/\.env\b", "menimpa file .env production (APP_KEY hilang = KTP terenkripsi tidak bisa dibaca lagi)"),
]

# Pola SQL berbahaya — hanya dicek kalau perintahnya memang menjalankan SQL,
# supaya `grep "delete from" ...` tidak ikut kena.
SQL_CONTEXT = re.compile(r"\b(mysql|mysqladmin|mariadb|tinker|artisan\s+db)\b", re.I)
SQL_RULES = [
    (r"\bdrop\s+(database|schema|table)\b", "DROP DATABASE/TABLE"),
    (r"\btruncate\b", "TRUNCATE"),
    (r"\bdelete\s+from\b(?![^;]*\bwhere\b)", "DELETE FROM tanpa WHERE"),
    (r"\bupdate\s+\w+\s+set\b(?![^;]*\bwhere\b)", "UPDATE tanpa WHERE"),
]


def check(command: str):
    """Kembalikan alasan blokir, atau None kalau perintah aman."""
    for pattern, reason in RULES:
        if re.search(pattern, command, re.I):
            return reason
    if SQL_CONTEXT.search(command):
        for pattern, label in SQL_RULES:
            if re.search(pattern, command, re.I | re.S):
                return f"{label} pada database production"
    return None


def test():
    blocked = [
        "php artisan migrate:fresh",
        "cd backend && php artisan migrate:fresh --seed",
        "docker exec hbm-hrsc-backend php artisan migrate:refresh",
        "docker compose exec backend php artisan db:wipe",
        "php artisan migrate:rollback --step=1",
        "php artisan db:seed --class=UserSeeder",
        "php artisan migrate --seed",
        "docker compose down -v",
        "docker-compose down --volumes",
        "docker volume rm hr-barcode-scanner_mysql_data",
        "rm -rf backend/storage/app/public",
        "rm -rf /mnt/raw-backup/app_data_storage/hbm-hr-system",
        "git reset --hard HEAD~1",
        "git clean -fd",
        "git push --force origin main",
        'docker exec -i hbm-hrsc-mysql mysql -uroot -p hr_recruit_db -e "DROP TABLE applicants"',
        'mysql -e "TRUNCATE applicants"',
        'mysql -e "DELETE FROM applicants"',
        'mysql -e "UPDATE applicants SET status = \'pending\'"',
        "echo 'x' > backend/.env",
    ]
    allowed = [
        "php artisan migrate",
        "php artisan migrate --force",
        "php artisan config:clear",
        "php artisan route:list",
        "docker compose ps",
        "docker compose down",
        "docker compose restart backend",
        "docker compose up -d",
        "npm run build",
        "git status",
        "git push origin feat/x",
        'grep -rn "delete from" backend/app',
        'mysqldump -uroot hr_recruit_db > backup.sql',
        'mysql -e "SELECT count(*) FROM applicants"',
        'mysql -e "DELETE FROM sessions WHERE id = 3"',
        "rm -rf /tmp/claude-1000/scratchpad/foo",
    ]
    for cmd in blocked:
        assert check(cmd), f"SEHARUSNYA DIBLOKIR: {cmd}"
    for cmd in allowed:
        assert not check(cmd), f"SEHARUSNYA LOLOS: {cmd} -> {check(cmd)}"
    print(f"ok: {len(blocked)} diblokir, {len(allowed)} lolos")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test()
        sys.exit(0)

    payload = json.load(sys.stdin)
    command = payload.get("tool_input", {}).get("command", "")
    reason = check(command)
    if reason:
        print(
            f"DIBLOKIR oleh .claude/hooks/block-destructive.py: {reason}.\n"
            "Database ini production (hr_recruit_db, data pelamar asli). "
            "Jangan cari cara lain untuk menjalankan perintah ini — "
            "jelaskan ke user kenapa perintah ini dibutuhkan, tawarkan alternatif "
            "non-destruktif (migration additive, mysqldump dulu), dan tunggu user "
            "menonaktifkan hook ini sendiri.",
            file=sys.stderr,
        )
        sys.exit(2)
    sys.exit(0)
