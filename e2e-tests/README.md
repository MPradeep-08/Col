# E2E Testing Guide for HR System

## Quick Start

### Prerequisites
```bash
cd e2e-tests
npm install
npx playwright install
```

### Run Tests

```bash
# Run all tests
npm test

# Run with UI mode (for debugging)
npm run test:ui

# Run in headed mode (see browser)
npm run test:headed

# Run specific test file
npx playwright test playwright-tests.spec.js

# Run only chromium
npx playwright test --project=chromium

# Debug mode
npm run test:debug
```

### View Reports

```bash
# Generate and view HTML report
npm run report
```

---

## Test Structure

```
e2e-tests/
├── playwright-tests.spec.js    # Main test suite
├── playwright.config.js        # Test configuration
├── package.json                # Dependencies
└── README.md                   # This file
```

---

## Test Coverage

### Authentication Tests
- ✅ Login page loads correctly
- ✅ Admin login success
- ✅ HR login success
- ✅ Candidate login success
- ✅ Invalid credentials rejected
- ✅ Empty fields validation
- ✅ Logout clears session
- ✅ Session persistence on reload

### RBAC Tests
- ✅ Candidate cannot access admin pages
- ✅ HR can access job management
- ✅ Role-based redirects work

### Navigation Tests
- ✅ Sidebar navigation
- ✅ Breadcrumb navigation
- ✅ Sidebar collapse/expand

### Input Validation Tests
- ✅ SQL injection prevention
- ✅ XSS prevention
- ✅ Long input handling
- ✅ Special characters handling

### Error Handling Tests
- ✅ 404 page handling
- ✅ Network error messages
- ✅ Slow network loading states

### API Tests
- ✅ Health endpoint
- ✅ Protected endpoints require auth

### Console Error Tests
- ✅ No errors on login page
- ✅ No errors after login

### Performance Tests
- ✅ Page load times
- ✅ Dashboard load times

---

## Test Data

### Test Users
```javascript
{
  admin: { email: 'admin@hr.com', password: 'admin123' },
  hr: { email: 'hr@hr.com', password: 'hr123' },
  candidate: { email: 'candidate@test.com', password: 'candidate123' }
}
```

---

## Troubleshooting

### Tests Failing?

1. **Check servers are running:**
   ```bash
   # Backend
   cd ../backend && python -m uvicorn app.main:app --port 8000
   
   # Frontend
   cd ../frontend && npm run dev
   ```

2. **Check health endpoint:**
   ```bash
   curl http://localhost:8000/health
   ```

3. **Clear test cache:**
   ```bash
   npx playwright clear-cache
   ```

4. **Update Playwright:**
   ```bash
   npm update @playwright/test
   npx playwright install
   ```

---

## Adding New Tests

```javascript
test('your test description', async ({ page }) => {
  // Navigate
  await page.goto('http://localhost:5173/your-page');
  
  // Interact
  await page.fill('input[name="field"]', 'value');
  await page.click('button[type="submit"]');
  
  // Assert
  await expect(page.locator('text=Expected')).toBeVisible();
});
```

---

## CI/CD Integration

```yaml
# Example GitHub Actions
- name: Run E2E Tests
  run: |
    cd e2e-tests
    npm ci
    npx playwright install
    npm test
```

---

## Support

For issues or questions, refer to:
- Playwright docs: https://playwright.dev
- Test report: ../E2E_TEST_REPORT.md
