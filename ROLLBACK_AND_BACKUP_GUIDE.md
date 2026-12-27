# Rollback and Backup Guide — Avinya Diagnostics Hostinger Deployment

> **Safety correction (27 Dec 2026):** Do not use the delete/overwrite or database-restore steps below without an exact verified diagnostics-only scope, a verified backup, and explicit approval. Hostinger's diagnostics dashboard currently links a deployment of `avinya-care-foundation`, and its File Manager opened the parent-domain tree. A blanket `public_html` replacement or database restore could damage the Foundation website or real data. No production backup has yet been created or verified.

**Purpose:** This guide documents the backup procedures and rollback steps for the Avinya Diagnostics Hostinger deployment. It ensures that if anything goes wrong during or after deployment, the system can be restored to a previous safe state.

---

## 1. BACKUP STRATEGY

### 1.1 Backup Types

| Backup Type | Description | Frequency | Storage Location |
|---|---|---|---|
| **Full file backup** | Complete copy of `public_html/` directory (API + React build + assets) | Before deployment; before any risky operations | Local machine, separate hosting, or hPanel "Backups" |
| **Database backup** | MySQL dump of entire production database | Before deployment; before any schema changes | hPanel MySQL → "Export"; local machine; cloud storage |
| **`.env` backup** | Copy of production `.env` file outside `public_html` | Before first deployment | `/home/<username>/.env` backup copy; local machine |
| **Report files backup** | Existing uploaded diagnostic report PDFs | Before any storage changes | `<account>/storage/reports/` backup; or copy to local machine |
| **Git commit** | Snapshot of repository at deployment point | After successful deployment | Git repository (GitHub) — last commit before/after deploy |

### 1.2 Backup Commands and Procedures

#### A. Database Backup via hPanel
1. Log in to hPanel → "Databases" → "MySQL Databases"
2. Select the production database (`avinya_diagnostics_prod`)
3. Click "Backup" → "Download backup"
4. **Alternative:** Use phpMyAdmin → Export → Save as SQL file
5. Store the `.sql` backup in a secure location

#### B. File Backup via hPanel File Manager
1. Log in to hPanel → "File Manager"
2. Navigate to `public_html/`
3. Select all files → "Compress" → download the `.zip`
4. **Alternative:** Use FTP to download entire `public_html/` directory

#### C. `.env` Backup
1. Copy `/home/<username>/.env` to a safe location on local machine
2. Or download via FTP from the home directory level
3. Store with filename `.env-backup-YYYYMMDD-HHMMSS`

#### D. Report Files Backup
1. Navigate to `<account>/storage/reports/`
2. Download all report PDFs (or compress as `.zip`)
3. Store in secure location with date label

#### E. Git Commit Snapshot
```bash
# Check current state
git status
git log --oneline -5

# Create commit before deployment
git add .
git commit -m "deploy: pre-production-backup-$(date +%Y%m%d-%H%M%S)"
# Or after successful deployment
git commit -m "deploy: post-successful-deployment-$(date +%Y%m%d-%H%M%S)"
git push origin main
```

---

## 2. ROLLBACK PROCEDURES

### 2.1 When to Rollback
Rollback if any of the following occur:
- Deployment breaks the website (white screen, 500 errors)
- Database schema changes cause data loss or corruption
- `.env` configuration causes PHP errors or database connection failure
- SSL certificate misconfiguration prevents HTTPS access
- Critical security vulnerabilities introduced
- Frontend build has errors preventing page rendering

### 2.2 Rollback Steps

#### Step 1: Restore Previous File Set
**Via hPanel File Manager:**
1. Log in to hPanel → "File Manager"
2. Navigate to `public_html/`
3. **Option A:** Delete all current `public_html/` files (except `.htaccess` if already correct)
4. **Option B:** Upload the backed-up `.zip` and extract it (overwrite existing)
5. Or use FTP to upload the previous `public_html/` backup

**Via Git Rollback:**
```bash
# Go back to last successful deployment commit
git checkout <commit-hash-before-deployment>

# Re-deploy the previous version files to public_html/
# (copy from the checked-out directory to Hostinger public_html/)
```

#### Step 2: Restore Previous `.env`
1. Restore the previous `.env` from backup (`/home/<username>/.env-backup-...`)
2. If the `.env` caused the issue (wrong DB credentials, etc.), fix the values
3. Verify `APP_ENV` and `APP_DEBUG` settings

#### Step 3: Restore Database (if schema/data corrupted)
1. Log in to hPanel → "Databases" → "MySQL Databases"
2. Select the production database
3. Click "Backup" → "Restore" → upload the `.sql` backup file
4. **Alternative:** Use phpMyAdmin → Import → select the backup `.sql` file
5. **Critical:** This will overwrite current database data — only do if database is corrupted

#### Step 4: Restore Report Files (if lost)
1. Navigate to `<account>/storage/reports/`
2. Delete any corrupted/missing files
3. Upload the backed-up report PDFs
4. Verify report download functionality

#### Step 5: Verify Rollback Success
1. Visit `https://diagnostics.avinyacarefoundation.org`
2. Check `https://diagnostics.avinyacarefoundation.org/api/health` returns `200 OK`
3. Test critical workflows (login, test catalogue, appointment booking)
4. Verify SSL is still active
5. Check browser console for any errors

### 2.3 Automatic Rollback (from Original HOSTINGER_DEPLOYMENT.md)
The original staging deployment script had automatic rollback:
> "Pushes to `main` auto-deploy staging through `.github/workflows/deploy-staging.yml` when repository variable `STAGING_ENABLED=true` and the documented secrets are set. See `HOSTINGER_DEPLOYMENT.md` §14 for the full Hostinger staging + GitHub Actions setup."

**For production manual deployment:** No automatic rollback — follow the manual procedures above.

---

## 3. PRE-DEPLOYMENT BACKUP CHECKLIST

**Must complete before starting deployment:**

- [ ] **Database backup** exported and stored (via hPanel → MySQL → Backup)
- [ ] **`public_html/` files** backed up (via hPanel → File Manager → Compress/download OR FTP download)
- [ ] **`/.env`** backed up from `/home/<username>/` (download copy)
- [ ] **Report files** (`<account>/storage/reports/`) backed up (download all PDFs)
- [ ] **Git commit** created with "pre-deployment" label
- [ ] **Backup location** confirmed (all backups stored in secure location)
- [ ] **Backup verification** (try restoring database to test environment to verify it's not corrupted)

---

## 4. POST-DEPLOYMENT BACKUP

**After successful deployment, create:**

- [ ] **New database backup** (immediately after confirming database integrity)
- [ ] **New `public_html/` file snapshot** (after verifying all files are correct)
- [ ] **New `/.env`** confirmation (verify the production .env is correct and accessible)
- [ ] **Git commit** with "post-successful-deployment" label
- [ ] **Report files** verification (confirm all existing reports still accessible)

---

## 5. ROLLBACK DECISION TREE

```
                    +----------------------+
                    |   Deployment started |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    |   Deployment success?|
                    +----------+-----------+
                               |   No
                               v
                    +----------------------+                    +----------------------+
                    |   Critical issue?    |--------------------|   Manual rollback    |
                    +----------+-----------+                    +----------+-----------+
                               |   Yes                  |
                               v                        v
                    +----------------------+    +----------------------+
                    |   Can issue be fixed |    |   Escalate to user   |
                    +----------+-----------+    +----------+-----------+
                                   |   No       |
                                   v            v
                    +----------------------+    +----------------------+
                    |   Escalate to user   |    |   Halt deployment    |
                    +----------------------+    +----------------------+
```

---

## 6. EMERGENCY CONTACTS AND ESCALATION

| Issue | Action | Escalation |
|---|---|---|
| **Website completely down** (500 errors, white screen) | Immediate rollback from pre-deployment backup | Contact user for approval if rollback doesn't fix |
| **Database corruption** | Restore from database backup | If backup also corrupted, contact Hostinger support |
| **SSL certificate failed** | Let's Encrypt re-provision or contact Hostinger SSL support | May need to wait for auto-reissue (typically < 1 hour) |
| **`.env` misconfiguration** (wrong DB creds) | Restore `.env` from backup; fix values | If unsure, stop and ask user for correct values |
| **SSL certificate failed** | Re-provision via hPanel → SSL Let's Encrypt | Contact Hostinger support if auto-reissue fails |
| **File permissions issue** | Adjust via hPanel File Manager or FTP | CHMOD 755/644 as needed; if unsure, ask user |
| **DNS propagation delay** | Wait 15 min to 24 hr for propagation | Not an error — wait and verify with nslookup |
| **Forgotten `.env` password/credentials** | Restore from backup; if backup also lost, create new database user | May require Hostinger support to reset MySQL user |

---
*This guide must be reviewed and approved before executing any rollback. When in doubt, stop and ask the user for approval rather than performing actions that may cause further data loss.*
