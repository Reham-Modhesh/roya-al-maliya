---
name: Auth system design decisions
description: Role-based auth with passlib/bcrypt — key quirks and decisions
---

## First-admin logic
If no user in `user_profiles` has `role='admin'`, the next successful `POST /api/auth/register` call becomes admin. This correctly handles legacy rows that have no email/password.

**Why:** The DB had legacy rows from the old onboarding-only flow (no email column). Checking `total_users == 0` would never make anyone admin. Instead we check for any existing admin.

## bcrypt / passlib version pin
`bcrypt 5.0.0` added strict 72-byte validation that breaks `passlib 1.7.4` (raises "password cannot be longer than 72 bytes"). Pin to `bcrypt==4.2.1` in requirements.txt.

**How to apply:** Always include `bcrypt==4.2.1` in requirements.txt alongside `passlib[bcrypt]`.

## Two-step account creation
1. `POST /api/auth/register` creates user with placeholder financial data (income=0).
2. `POST /api/onboard-user` with `existing_user_id` updates that user's financial profile + runs ML.
   - If `existing_user_id` is omitted, it creates a new row (legacy guest flow).

## Role storage
Role is stored in both the DB (`user_profiles.role`) and `localStorage` (`roya_user_role`). `restoreCurrentUser` reads from the API response (which has the DB role) and falls back to localStorage.

## Admin panel
`/src/pages/AdminPanel.jsx` — standalone component that loads via `GET /api/admin/users?requesting_user_id=<id>` and promotes via `POST /api/admin/promote-user`. Shown as the last sidebar tab only when `userRole === 'admin'`.
