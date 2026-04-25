// Test Data - User Credentials and Test Values
const testUsers = {
  admin: {
    email: 'admin@hr.com',
    password: 'admin123',
    role: 'admin',
    fullName: 'Admin User'
  },
  hr: {
    email: 'hr@hr.com',
    password: 'hr123',
    role: 'hr',
    fullName: 'HR Manager'
  },
  candidate: {
    email: 'candidate@test.com',
    password: 'candidate123',
    role: 'candidate',
    fullName: 'Test Candidate'
  },
  employee: {
    email: 'employee@company.com',
    password: 'employee123',
    role: 'employee',
    fullName: 'Test Employee'
  }
};

// Test data for form inputs
const testFormData = {
  newUser: {
    name: 'John Test',
    email: 'john.test@example.com',
    password: 'TestPass123!',
    phone: '9876543210'
  },
  jobPosting: {
    title: 'Senior Software Engineer',
    description: 'We are looking for an experienced software engineer...',
    requirements: '5+ years of experience with React and Node.js',
    location: 'Remote',
    salary: '$100k - $150k'
  },
  leaveApplication: {
    type: 'sick',
    fromDate: '2024-12-20',
    toDate: '2024-12-22',
    reason: 'Medical appointment'
  },
  profileUpdate: {
    fullName: 'Updated Name',
    phone: '1234567890',
    bio: 'Updated bio text'
  }
};

// Edge case test data
const edgeCases = {
  invalidEmails: [
    'notanemail',
    '@nodomain.com',
    'spaces in@email.com',
    'admin\' OR \'1\'=\'1',
    '<script>alert("xss")</script>@test.com',
    'a'.repeat(100) + '@test.com'
  ],
  invalidPasswords: [
    '123',
    'password',
    'a'.repeat(500),
    'no numbers or specials'
  ],
  sqlInjection: [
    "admin' OR '1'='1",
    "1'; DROP TABLE users; --",
    "admin'--",
    "' OR 1=1 --"
  ],
  xssAttempts: [
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    'javascript:alert(1)',
    '<iframe src=javascript:alert(1)>'
  ]
};

// Expected error messages (for validation)
const expectedErrors = {
  loginFailed: /invalid|incorrect|wrong|failed/i,
  emailRequired: /email is required|enter email|provide email/i,
  passwordRequired: /password is required|enter password|provide password/i,
  invalidEmailFormat: /valid email|invalid email|email format/i,
  sessionExpired: /session expired|login again|timed out/i,
  unauthorized: /unauthorized|access denied|forbidden/i
};

module.exports = {
  testUsers,
  testFormData,
  edgeCases,
  expectedErrors
};
