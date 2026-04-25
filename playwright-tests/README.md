# AI Virtual HR System - Playwright E2E Testing Suite

A production-ready, comprehensive end-to-end testing suite using Playwright for the AI Virtual HR System.

## 🎯 Features

- **Complete User Journey Testing**: Signup → Login → Core Features → Logout
- **Multi-Role Coverage**: Candidate, Employee, HR, Admin modules
- **Page Object Model**: Professional, maintainable test architecture
- **Chaos Testing**: Random behavior and edge case simulation
- **Cross-Browser Testing**: Chrome, Firefox, Safari, Mobile
- **Rich Reporting**: HTML, JSON, JUnit, Screenshots, Video, Traces

## 📁 Project Structure

```
playwright-tests/
├── pages/                    # Page Object Models
│   ├── base-page.js         # Base page with common methods
│   ├── login-page.js        # Login page object
│   ├── candidate-page.js    # Candidate module
│   ├── employee-page.js     # Employee module
│   ├── hr-page.js           # HR module
│   ├── admin-page.js        # Admin module
│   └── index.js             # Page exports
├── fixtures/                # Test data
│   └── test-data.js         # Users, form data, edge cases
├── tests/                   # Test suites
│   ├── auth/               # Authentication tests
│   │   └── authentication.spec.js
│   ├── candidate/          # Candidate module tests
│   │   ├── candidate-dashboard.spec.js
│   │   ├── candidate-profile.spec.js
│   │   └── candidate-jobs.spec.js
│   ├── employee/           # Employee module tests
│   │   └── employee-dashboard.spec.js
│   ├── hr/                 # HR module tests
│   │   └── hr-dashboard.spec.js
│   ├── admin/              # Admin module tests
│   │   └── admin-dashboard.spec.js
│   └── chaos/              # Chaos testing
│       └── chaos-testing.spec.js
├── playwright.config.js    # Playwright configuration
├── package.json            # Dependencies and scripts
└── README.md              # This file
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Backend running on `http://localhost:8000`
- Frontend running on `http://localhost:5173`

### Installation

```bash
cd playwright-tests
npm install
npx playwright install
```

### Running Tests

```bash
# Run all tests
npm test

# Run with headed browser (visible)
npm run test:headed

# Run in debug mode
npm run test:debug

# Run with UI mode
npm run test:ui

# Run specific browser
npm run test:chrome
npm run test:firefox
npm run test:webkit

# Run specific module
npm run test:candidate
npm run test:employee
npm run test:hr
npm run test:admin
npm run test:auth

# Run chaos tests
npm run test:chaos
```

## 📊 Test Coverage

### Authentication Module
- ✅ Valid login for all roles
- ✅ Invalid credentials handling
- ✅ Session persistence
- ✅ Logout functionality
- ✅ SQL injection prevention
- ✅ XSS prevention
- ✅ Direct route protection

### Candidate Module
- ✅ Dashboard elements (Welcome, Profile completion, Quick actions)
- ✅ Job browsing and search
- ✅ Job application workflow
- ✅ Profile management (CRUD operations)
- ✅ Applications history
- ✅ Responsive design

### Employee Module
- ✅ Dashboard and stats
- ✅ Leave application workflow
- ✅ Payslip management
- ✅ Profile settings

### HR Module
- ✅ Dashboard with candidate/interview stats
- ✅ Candidate management (search, filter, view)
- ✅ Interview scheduling
- ✅ Job posting management (create, edit, delete)
- ✅ Role-based access control

### Admin Module
- ✅ System dashboard
- ✅ User management (CRUD, deactivate)
- ✅ Job approval workflow
- ✅ System reports generation
- ✅ Cross-role security

### Chaos Testing
- ✅ Rapid navigation
- ✅ Spam actions (multiple clicks)
- ✅ Edge case inputs (special chars, long strings, unicode)
- ✅ Broken sequences (abandon workflows)
- ✅ Concurrent multi-user scenarios
- ✅ Random timing variations
- ✅ State corruption attempts

## 📈 Reports

### View HTML Report
```bash
npm run show-report
```

### Report Location
- HTML: `playwright-report/index.html`
- JSON: `test-results/test-results.json`
- JUnit: `test-results/junit-results.xml`
- Screenshots: `test-results/screenshots/`
- Videos: `test-results/`
- Traces: `test-results/`

## 🔧 Configuration

### Environment Variables
```bash
BASE_URL=http://localhost:5173    # Frontend URL
CI=true                           # Run in CI mode
USE_ALLURE=true                   # Enable Allure reporting
```

### Test Data
Modify `fixtures/test-data.js` to customize:
- User credentials
- Form test data
- Edge case inputs

### Browser Configuration
Edit `playwright.config.js` to customize:
- Browser types
- Viewport sizes
- Parallel execution
- Retry attempts

## 🧪 Writing New Tests

### Using Page Object Model
```javascript
const { test, expect } = require('@playwright/test');
const { LoginPage, CandidatePage } = require('../pages');

test('Example test', async ({ page }) => {
  const loginPage = new LoginPage(page);
  const candidatePage = new CandidatePage(page);
  
  // Use page objects for interactions
  await loginPage.login('user@email.com', 'password');
  await candidatePage.gotoDashboard();
  
  // Assert with Playwright expect
  await expect(page).toHaveURL(/dashboard/);
});
```

## 🐛 Troubleshooting

### Tests timing out
Increase timeout in `playwright.config.js`:
```javascript
timeout: 60000,  // 60 seconds
```

### Browsers not found
```bash
npx playwright install
```

### Server not running
Ensure backend and frontend are running before tests:
```bash
# Backend
cd ../backend
python -m uvicorn app.main:app --port 8000

# Frontend
cd ../frontend
npm run dev
```

## 📦 CI/CD Integration

### GitHub Actions Example
```yaml
name: Playwright Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: 18
      - run: npm ci
      - run: npx playwright install --with-deps
      - run: npm test
      - uses: actions/upload-artifact@v3
        if: always()
        with:
          name: playwright-report
          path: playwright-report/
```

## 📞 Support

For issues or questions:
1. Check test data in `fixtures/test-data.js`
2. Verify page selectors in `pages/` directory
3. Check Playwright documentation: https://playwright.dev

## 🏆 Production Status

✅ **Ready for production deployment**
- All authentication flows tested
- All role modules tested
- Security vulnerabilities checked
- Responsive design verified
- Chaos testing completed
