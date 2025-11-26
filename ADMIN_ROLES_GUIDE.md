# Multi-Level Admin System Guide

## Overview

The system now supports a hierarchical admin structure with two levels of administrators:

### 1. **Super Admin** (超级管理员)
- Has access to **ALL colleges/departments**
- Can upload, view, and delete files for any subject code
- Full system control

### 2. **College Admin** (学院管理员)
- Has access to **ONLY their assigned college**
- Can only upload, view, and delete files for their college's subject code
- Restricted permissions

---

## Database Schema

### New Fields in `users` Table:

```sql
admin_role TEXT       -- 'super_admin' or 'college_admin'
college TEXT          -- College code (e.g., 'COMP', 'MATH', 'ECON')
```

### Migration

All existing admins have been automatically migrated to `super_admin` role.

To add the new fields to existing database, run:
```bash
docker exec new_rag_logic-academic-advisor-1 python /app/backend/app/migrate_admin_roles.py
```

---

## How to Create Admin Users

### Creating a Super Admin (via SQL)

```sql
INSERT INTO users (
    user_id, accountName, email, password, userType, 
    admin_role, college
) VALUES (
    '99000010',                -- User ID
    'super_admin',             -- Account Name
    'superadmin@unsw.edu.au',  -- Email
    '<hashed_password>',       -- Bcrypt hashed password
    'cadmin',                  -- User Type
    'super_admin',             -- Admin Role
    NULL                       -- College (NULL for super admin)
);
```

### Creating a College Admin (via SQL)

```sql
INSERT INTO users (
    user_id, accountName, email, password, userType, 
    admin_role, college
) VALUES (
    '99000011',                    -- User ID
    'comp_admin',                  -- Account Name
    'comp.admin@unsw.edu.au',      -- Email
    '<hashed_password>',           -- Bcrypt hashed password
    'cadmin',                      -- User Type
    'college_admin',               -- Admin Role
    'COMP'                         -- College Code (COMP, MATH, ECON, etc.)
);
```

---

## Permission Matrix

| Action | Super Admin | College Admin (COMP) |
|--------|-------------|----------------------|
| Upload to COMP/ | ✅ | ✅ |
| Upload to MATH/ | ✅ | ❌ |
| View COMP files | ✅ | ✅ |
| View MATH files | ✅ | ❌ |
| Delete COMP files | ✅ | ✅ |
| Delete MATH files | ✅ | ❌ |

---

## Frontend UI Changes

### Upload Page (`/cadmin/upload-course`)

1. **Admin Role Badge**: Displays user's role and college at the top of the page
   - Super Admin: Blue chip "Super Admin - All Colleges"
   - College Admin: Purple chip "College Admin - COMP"

2. **Subject Code Selector**:
   - **Super Admin**: Can select from all subject codes
   - **College Admin**: Can only select their assigned college or "OTHER"
   - Helper text shows restrictions for college admins

3. **Upload History**:
   - **Super Admin**: Sees all uploaded files
   - **College Admin**: Only sees files from their college

---

## Backend API Changes

### Permission Check Function

```python
def check_admin_permission(user_id, subject_code=None):
    """
    Check if user has permission to access/modify resources
    
    Returns: (has_permission: bool, user_info: dict, error_msg: str)
    """
```

### Modified Endpoints

#### 1. `POST /course_pdf_upload`
- Added permission check before upload
- College admins can only upload to their assigned college

#### 2. `DELETE /course_pdf_upload/<filename>`
- Added permission check before deletion
- College admins can only delete their own college's files

#### 3. `GET /course_pdf_upload`
- Filters results based on user role
- College admins only see their college's files

#### 4. `GET /users/me`
- Now includes `admin_role` and `college` fields
- Backward compatible (old admins auto-assigned as super_admin)

---

## Available College Codes

- `COMP` - Computer Science
- `MATH` - Mathematics  
- `GSOE` - Engineering
- `ACCT` - Accounting
- `ARTS` - Arts
- `LAWS` - Law
- `ECON` - Economics
- `OTHER` - Custom code (requires manual input)

---

## Example Usage Scenarios

### Scenario 1: Creating a COMP College Admin

```bash
# Access the Docker container
docker exec -it new_rag_logic-academic-advisor-1 python

# Inside Python shell:
import bcrypt
from backend.app.db_manager import db

password = "comp_admin_password"
hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())

db.create_user({
    "user_id": "99000020",
    "accountName": "COMP Admin",
    "email": "comp.admin@unsw.edu.au",
    "password": hashed,
    "userType": "cadmin",
    "admin_role": "college_admin",
    "college": "COMP"
})
```

### Scenario 2: Upgrading a College Admin to Super Admin

```sql
UPDATE users 
SET admin_role = 'super_admin', college = NULL 
WHERE user_id = '99000020';
```

### Scenario 3: Changing a College Admin's College

```sql
UPDATE users 
SET college = 'MATH' 
WHERE user_id = '99000020';
```

---

## Security Notes

1. ✅ All file operations are protected by JWT token authentication
2. ✅ Permission checks happen on the backend (cannot be bypassed from frontend)
3. ✅ 403 Forbidden error returned when college admin tries to access other colleges
4. ✅ Upload history is filtered server-side (college admins never see other colleges' data)
5. ✅ Existing admins are backward compatible (treated as super_admin if role not set)

---

## Testing Checklist

- [ ] Super admin can upload to all colleges
- [ ] College admin can only upload to their college
- [ ] College admin cannot upload to other colleges (403 error)
- [ ] College admin only sees their college's files in history
- [ ] Super admin sees all files in history
- [ ] Delete function respects college restrictions
- [ ] Frontend UI correctly displays admin role badge
- [ ] Subject selector is filtered for college admins
- [ ] Custom subject code shows warning for college admins

---

## Troubleshooting

### Issue: "Access denied: You can only manage COMP files"
**Cause**: College admin trying to upload/delete files outside their college  
**Solution**: Use your assigned college code or contact super admin

### Issue: Admin role shows as "N/A"
**Cause**: Database not migrated or role not set  
**Solution**: Run migration script or manually set admin_role to 'super_admin'

### Issue: Cannot see uploaded files
**Cause**: College admin viewing wrong college's files  
**Solution**: Files are filtered - you can only see your college's files

---

## Future Enhancements

Potential improvements for the system:

1. **Admin Management UI**: Create a web interface for super admins to manage college admins
2. **Multi-College Assignment**: Allow admins to manage multiple colleges
3. **Granular Permissions**: Add read-only vs. read-write permissions
4. **Audit Logs**: Track all admin actions for security compliance
5. **Email Notifications**: Alert super admins when college admins make changes

---

## Contact

For questions or issues with the admin system, please contact the system administrator.

Last Updated: 2025-11-13


