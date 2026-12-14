# Database Backup & Restore Guide

Backups produced by [db-backup.yml](../.github/workflows/db-backup.yml) are custom-format `pg_dump` archives (`-Fc --no-owner --no-acl`) encrypted symmetrically using GPG (`AES256`).

## Prerequisites

- **GPG** (`gpg`) matching the `BACKUP_ENCRYPTION_PASSPHRASE` stored in your password manager.
- **PostgreSQL client tools** (`pg_restore`) of major version `>=` the dumped server version (`PG_MAJOR` in the workflow).
- **`$TARGET_URL`**: a direct or Supabase Session pooler connection string (port `5432`, **not** transaction mode `6543`) for the target scratch or recovery database.

## Restore Steps

1. Download `db-backup-<run_id>` from GitHub Actions and extract `backup.dump.gpg`.
2. Decrypt and restore into `$TARGET_URL`:

```bash
gpg --decrypt backup.dump.gpg > backup.dump && pg_restore --no-owner --no-acl -d "$TARGET_URL" backup.dump
```

3. Remove the unencrypted intermediate dump after verification:

```bash
shred -u backup.dump
```

## Periodic Verification

- After any major Postgres upgrade on Supabase, update `PG_MAJOR` in `.github/workflows/db-backup.yml`.
- Always test-restore into a scratch database rather than production first.
