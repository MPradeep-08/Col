# COMPREHENSIVE BUG REPORT - HR SYSTEM
**Date:** April 21, 2026  
**Auditor:** Senior QA Engineer  
**Scope:** Full static code analysis + logic testing + security scan  

---

## SUMMARY TABLE

| Severity | Count | Phase |
|----------|-------|-------|
| Critical | 3 | Phase 1, 2, 4 |
| Major | 7 | Phase 1, 2, 4 |
| Minor | 8 | Phase 1, 3, 5 |
| **TOTAL** | **18** | |

---

## PHASE 1 — STATIC CODE ANALYSIS

### BUG #1
- **File:** `frontend/src/hooks/useApplicationStatus.js:16`
- **Phase:** Phase 1
- **Type:** Async / Null check
- **Severity:** Major
- **Broken code:**
```javascript
const { data } = await api.get(`/candidate/applications/${applicationId}/status`)
return res.data.status  // 'res' is undefined, should be 'data'
```
- **Why it fails:** Variable name mismatch - destructured as `data` but references `res.data`. Will throw ReferenceError.
- **Fix:**
```javascript
const { data } = await api.get(`/candidate/applications/${applicationId}/status`)
return data?.status || 'unknown'  // Also add null safety
```

---

### BUG #2
- **File:** `frontend/src/hooks/useKeyboardShortcuts.js:42`
- **Phase:** Phase 1
- **Type:** Error handling / LocalStorage
- **Severity:** Major
- **Broken code:**
```javascript
const user = JSON.parse(localStorage.getItem('user'))
if (user?.role === 'admin' && (e.key === '?' || e.key === '/')) {
```
- **Why it fails:** If localStorage contains invalid JSON (corrupted, user manually edited), JSON.parse throws uncaught SyntaxError and crashes the app.
- **Fix:**
```javascript
let user = null
try {
  user = JSON.parse(localStorage.getItem('user'))
} catch (e) {
  user = null
}
```

---

### BUG #3
- **File:** `frontend/src/pages/Login.jsx:54`
- **Phase:** Phase 1
- **Type:** Logic / Navigation
- **Severity:** Major
- **Broken code:**
```javascript
navigate(redirectUrl, { replace: true });
// Fallback: force redirect if navigate fails
window.location.href = redirectUrl;
```
- **Why it fails:** This causes a double navigation. The navigate() happens immediately, then 800ms later window.location.href triggers a full page reload, losing React state and causing flicker.
- **Fix:**
```javascript
// Remove the window.location.href line - navigate() is sufficient
setTimeout(() => {
  login(user);
  navigate(redirectUrl, { replace: true });
}, 800);
```

---

### BUG #4
- **File:** `frontend/src/services/api.js:50`
- **Phase:** Phase 1
- **Type:** Async / Wrong instance
- **Severity:** Major
- **Broken code:**
```javascript
await axios.post('/api/auth/refresh'); // Use raw axios or specialized refresh
```
- **Why it fails:** Uses raw axios instead of the configured `api` instance. This bypasses baseURL, headers, and request/response interceptors. Also no error handling for the refresh call.
- **Fix:**
```javascript
await api.post('/auth/refresh');
```

---

### BUG #5
- **File:** `frontend/src/components/ProtectedRoute.jsx:18`
- **Phase:** Phase 1
- **Type:** Type safety
- **Severity:** Minor
- **Broken code:**
```javascript
return <Navigate to={redirects[user.role] || '/login'} replace />
```
- **Why it fails:** If user.role is undefined or null, accessing redirects[undefined] returns undefined, then Navigate gets undefined which may cause warnings.
- **Fix:**
```javascript
return <Navigate to={redirects[user?.role] || '/login'} replace />
```

---

### BUG #6
- **File:** `frontend/src/components/Layout.jsx:75`
- **Phase:** Phase 1
- **Type:** Logic / Routing
- **Severity:** Minor
- **Broken code:**
```javascript
const isActive = location.pathname === link.to
```
- **Why it fails:** Uses strict equality for path matching. Won't match nested routes like `/admin/dashboard` when current path is `/admin/dashboard/reports`.
- **Fix:**
```javascript
const isActive = location.pathname.startsWith(link.to)
// OR for exact match:
const isActive = location.pathname === link.to || location.pathname.startsWith(link.to + '/')
```

---

### BUG #7
- **File:** `frontend/src/pages/AdminDashboard.jsx:35-38`
- **Phase:** Phase 1
- **Type:** Error handling
- **Severity:** Minor
- **Broken code:**
```javascript
const { data, isLoading } = useQuery({
  queryKey: ['admin-analytics'],
  queryFn: async () => api.get('/admin/analytics')
})
```
- **Why it fails:** No error state handling. If API fails, isLoading becomes false but data is undefined. Component uses fallback but doesn't show error to user.
- **Fix:**
```javascript
const { data, isLoading, error } = useQuery({
  queryKey: ['admin-analytics'],
  queryFn: async () => api.get('/admin/analytics')
})

if (error) return <ErrorAlert message={error.message} />
```

---

### BUG #8
- **File:** `frontend/src/pages/Login.jsx:42-55`
- **Phase:** Phase 1
- **Type:** Memory leak
- **Severity:** Minor
- **Broken code:**
```javascript
setTimeout(() => {
  login(user);
  navigate(redirectUrl, { replace: true });
  window.location.href = redirectUrl;
}, 800);
```
- **Why it fails:** If component unmounts before setTimeout fires (user navigates away quickly), setState is called on unmounted component. Also the timeout isn't cleared.
- **Fix:**
```javascript
useEffect(() => {
  if (welcomeMsg) {
    const timer = setTimeout(() => {
      login(user);
      navigate(redirectUrl, { replace: true });
    }, 800);
    return () => clearTimeout(timer);
  }
}, [welcomeMsg]);
```

---

### BUG #9
- **File:** `frontend/src/context/AuthContext.jsx:26`
- **Phase:** Phase 1
- **Type:** Async / Race condition
- **Severity:** Minor
- **Broken code:**
```javascript
useEffect(() => {
  const restoreSession = async () => {
    try {
      const userData = await api.get('/auth/me')
      setUser(userData)
    } catch (err) {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }
  restoreSession()
}, [])
```
- **Why it fails:** If component unmounts during the API call, setUser/setLoading will be called on unmounted component. No cleanup/abort mechanism.
- **Fix:**
```javascript
useEffect(() => {
  let isMounted = true;
  const controller = new AbortController();
  
  const restoreSession = async () => {
    try {
      const userData = await api.get('/auth/me', { signal: controller.signal })
      if (isMounted) setUser(userData)
    } catch (err) {
      if (isMounted) setUser(null)
    } finally {
      if (isMounted) setLoading(false)
    }
  }
  restoreSession()
  
  return () => {
    isMounted = false;
    controller.abort();
  }
}, [])
```

---

## PHASE 2 — LOGIC & EDGE CASE TESTING

### BUG #10
- **File:** `backend/app/routers/candidate.py:235`
- **Phase:** Phase 2
- **Type:** Database / Error handling
- **Severity:** Critical
- **Broken code:**
```python
candidate = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
if interview.candidate_id != candidate.scalar_one().id:  # scalar_one() throws if no results!
```
- **Why it fails:** scalar_one() throws NoResultFound exception if no candidate found. Should use scalar_one_or_none() to handle missing candidate gracefully.
- **Fix:**
```python
candidate_result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
candidate = candidate_result.scalar_one_or_none()
if not candidate or interview.candidate_id != candidate.id:
    raise HTTPException(status_code=403, detail="Not your interview")
```

---

### BUG #11
- **File:** `frontend/src/services/api.js:12-16`
- **Phase:** Phase 2
- **Type:** Security / Config
- **Severity:** Critical
- **Broken code:**
```javascript
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // ...
})
```
- **Why it fails:** Backend uses HttpOnly cookies for auth, but this code also sends token from localStorage in header. Creates inconsistency - could allow token theft via XSS if localStorage is compromised.
- **Fix:** Remove localStorage token injection entirely - rely only on HttpOnly cookies:
```javascript
// REMOVE this entire interceptor - cookies are sent automatically
```

---

### BUG #12
- **File:** `backend/app/routers/candidate.py:143-177`
- **Phase:** Phase 2
- **Type:** Logic / File handling
- **Severity:** Major
- **Broken code:**
```python
@router.post("/resume/upload")
async def upload_candidate_resume(
    file: UploadFile = File(...),
    # ...
):
    content = await file.read()
    filename = f"resume_{current_user.id}_{uuid.uuid4().hex[:8]}{os.path.splitext(file.filename)[1]}"
```
- **Why it fails:** No file size validation. User can upload multi-GB files causing memory exhaustion. Also filename could contain path traversal (../).
- **Fix:**
```python
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

content = await file.read()
if len(content) > MAX_FILE_SIZE:
    raise HTTPException(status_code=413, detail="File too large. Max 10MB.")

# Sanitize filename
safe_filename = os.path.basename(file.filename)  # Remove path traversal
filename = f"resume_{current_user.id}_{uuid.uuid4().hex[:8]}{os.path.splitext(safe_filename)[1]}"
```

---

### BUG #13
- **File:** `backend/app/routers/candidate.py:42`
- **Phase:** Phase 2
- **Type:** Error handling / JSON
- **Severity:** Major
- **Broken code:**
```python
"skills": json.loads(candidate.skills) if candidate and candidate.skills else []
```
- **Why it fails:** If candidate.skills contains invalid JSON (corrupted data), json.loads throws and crashes the endpoint. No try-catch.
- **Fix:**
```python
try:
    skills = json.loads(candidate.skills) if candidate and candidate.skills else []
except json.JSONDecodeError:
    skills = []
```

---

### BUG #14
- **File:** `backend/app/routers/candidate.py:234-236`
- **Phase:** Phase 2
- **Type:** Logic / Security
- **Severity:** Critical
- **Broken code:**
```python
candidate = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
if interview.candidate_id != candidate.scalar_one().id:
    raise HTTPException(status_code=403, detail="Not your interview")
```
- **Why it fails:** scalar_one() will throw NoResultFound if no candidate exists for user, but before it does, candidate is a Result object not the actual candidate. This code has a bug where it doesn't properly extract the scalar before comparison.
- **Fix:**
```python
result = await db.execute(select(Candidate).where(Candidate.user_id == current_user.id))
candidate = result.scalar_one_or_none()
if not candidate:
    raise HTTPException(status_code=404, detail="Candidate profile not found")
if interview.candidate_id != candidate.id:
    raise HTTPException(status_code=403, detail="Not your interview")
```

---

## PHASE 4 — SECURITY SCAN

### BUG #15
- **File:** `backend/app/routers/candidate.py:247`
- **Phase:** Phase 4
- **Type:** Security / XSS
- **Severity:** Major
- **Broken code:**
```python
interview.answers_json = json.dumps(answers)
```
- **Why it fails:** User-submitted interview answers are stored as JSON but not sanitized. If displayed unsanitized in frontend, could lead to XSS.
- **Fix:** Sanitize user input before storage or before display:
```python
import bleach

# Option 1: Sanitize before storage
sanitized_answers = [bleach.clean(ans, tags=[], strip=True) for ans in answers]
interview.answers_json = json.dumps(sanitized_answers)

# Option 2: Sanitize on retrieval (preferable)
```

---

### BUG #16
- **File:** `backend/app/routers/auth.py:40-42`
- **Phase:** Phase 4
- **Type:** Security / Logic
- **Severity:** Minor
- **Broken code:**
```python
disposable = ["mailinator.com", "yopmail.com", "tempmail.com"]
if payload.email.split("@")[-1] in disposable:
```
- **Why it fails:** Only checks exact domain match. Doesn't catch subdomains (test.mailinator.com) or variations. Also case-sensitive.
- **Fix:**
```python
from typing import List
import re

def is_disposable_email(email: str) -> bool:
    domain = email.split("@")[-1].lower()
    disposable_domains = {"mailinator.com", "yopmail.com", "tempmail.com"}
    return any(domain == d or domain.endswith(f".{d}") for d in disposable_domains)
```

---

## PHASE 5 — UI & VISUAL BUGS

### BUG #17
- **File:** `frontend/src/pages/Login.jsx:157`
- **Phase:** Phase 5
- **Type:** UI / Wrong prop
- **Severity:** Minor
- **Broken code:**
```javascript
<Link to="/forgot-password" size={13} className="text-xs font-bold text-blue-600 hover:text-blue-700">
```
- **Why it fails:** `<Link>` component from react-router-dom doesn't accept `size` prop. This should be a style class, not a prop.
- **Fix:**
```javascript
<Link to="/forgot-password" className="text-xs font-bold text-blue-600 hover:text-blue-700">
```

---

### BUG #18
- **File:** `frontend/src/pages/Login.jsx:1-204`
- **Phase:** Phase 5
- **Type:** UI / Accessibility
- **Severity:** Minor
- **Broken code:**
```javascript
<input 
  required 
  type="email" 
  value={email} 
  onChange={e => setEmail(e.target.value)}
  placeholder="name@company.com"
/>
```
- **Why it fails:** Missing accessibility attributes - no `id`, `name`, `aria-label`, or `htmlFor` connection between label and input.
- **Fix:**
```javascript
<label htmlFor="email" className="...">Credentials</label>
<input 
  id="email"
  name="email"
  aria-label="Email address"
  required 
  type="email" 
  value={email} 
  onChange={e => setEmail(e.target.value)}
  placeholder="name@company.com"
/>
```

---

## TOP 3 FIXES TO IMPLEMENT FIRST

### #1: CRITICAL — Fix scalar_one() crash in candidate.py:235
**Why:** This crashes the API endpoint for any user without a candidate profile. Breaking core functionality.  
**Impact:** High - affects all candidate users accessing interviews.  
**Effort:** 5 minutes to fix.

### #2: CRITICAL — Remove conflicting localStorage token auth  
**Why:** Security vulnerability + auth inconsistency. Backend uses HttpOnly cookies but frontend also sends localStorage token, creating bypass risk.  
**Impact:** High - security risk.  
**Effort:** 2 minutes to fix.

### #3: MAJOR — Fix variable name bug in useApplicationStatus.js:16
**Why:** Will crash the application with ReferenceError when viewing application status.  
**Impact:** Medium - breaks candidate application tracking.  
**Effort:** 1 minute to fix.

---

## ADDITIONAL RECOMMENDATIONS

1. **Add comprehensive input validation** on all file uploads (size, type, content)
2. **Implement request timeouts** and cancellation for all API calls
3. **Add error boundaries** around major route components
4. **Sanitize all user-generated content** before storage or display
5. **Add rate limiting** to authentication endpoints
6. **Implement proper CORS** configuration for production

---

**END OF REPORT**
