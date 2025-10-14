# Jest Software Quality Testing Guide

This project uses **Jest** for unit testing to ensure code quality and functional integrity.

## Testing Architecture

### Unit Tests (Jest)
- **Location**: `src/**/__tests__/` and `src/**/*.test.jsx`
- **Framework**: Jest + React Testing Library
- **Coverage Goal**: 70%

## Running Tests

### Install Dependencies
```bash
npm install
```

### Run All Tests
```bash
# Run Jest unit tests
npm test

# Run Jest in watch mode
npm run test:watch

# Run coverage report
npm run test:coverage
```

### Run Specific Tests
```bash
# Run tests for a specific file
npm test -- --testPathPattern=Sidebar

# Run a specific test suite
npm test -- --testNamePattern="Sidebar Component"

# Run a single test file
npx jest src/__tests__/simple.test.js
```

## Test File Structure
```
frontend/
├── src/
│   ├── __mocks__/
│   │   └── api.js__/
│   │       └── fileMock.js
│   ├── __tests__/
│   │   └── App.test.jsx
│   ├── components/
│   │   └── __tests__/
│   │       ├── CreateAccountCard.test.jsx
│   │       ├── EditAccountCard.test.jsx
│   │       ├── EditEnrolledAcademicInfoCard.test.jsx
│   │       ├── EditProspectiveAcademicInfoCard.test.jsx
│   │       ├── EditUserCard.test.jsx
│   │       ├── EnrolledAcademicInfoCard.test.jsx
│   │       ├── EnrolledProgramCard.test.jsx
│   │       ├── ForgetPasswordDialog.test.jsx
│   │       ├── MarkdownRenderer.test.jsx
│   │       ├── ProspectiveAcademicInfoCard.test.jsx
│   │       ├── ProtectedRoute.test.jsx
│   │       ├── Sidebar.test.jsx
│   │       ├── Topbar.smoke.test.jsx
│   │       └── UOCProgressBar.test.jsx
│   ├── pages/
│   │   └── __tests__/
│   │       ├── ChatPage.test.jsx
│   │       ├── FavoriteProgramList.test.jsx
│   │       ├── Home.test.jsx
│   │       ├── LoginPage.test.jsx
│   │       ├── ManageUserPage.test.jsx
│   │       ├── ProgramList.test.jsx
│   │       ├── ProgressCheckPage.test.jsx
│   │       ├── RegisterPage.test.jsx
│   │       ├── UploadCoursePage.test.jsx
│   │       ├── UploadProgramPage.test.jsx
│   │       └── UserInfoPage.test.jsx
│   ├── setupTests.js
│   └── test-utils.js
├── jest.config.cjs
├── .babelrc
└── TESTING.md
```

## Types of Tests

### Component Tests (Jest)
Test rendering, interaction, and state changes of React components.

**Example**:
```javascript
import { render, screen } from '@testing-library/react';
import Sidebar from '../Sidebar';

test('renders navigation items', () => {
  render(<Sidebar role="enrolled" />);
  expect(screen.getByText('Chat')).toBeInTheDocument();
});
```

### Utility Function Tests
Test pure functions to verify logic correctness.

**Example**:
```javascript
test('should validate email format', () => {
  const isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  expect(isValidEmail('test@example.com')).toBe(true);
  expect(isValidEmail('invalid-email')).toBe(false);
});
```

## Testing Best Practices

### Unit Testing
1. **Test Component Rendering**: Ensure components render correctly
2. **Test User Interaction**: Simulate user clicks, input, and other actions
3. **Test State Change**: Verify component state updates
4. **Test Error Handling**: Ensure errors are handled correctly
5. **Use Descriptive Test Names**: Clearly state the purpose of the test

### Utility Function Testing
1. **Test Boundary Conditions**: Test for empty values, null, and undefined
2. **Test Exceptions**: Verify error handling logic
3. **Test Return Value**: Ensure functions return correct results
4. **Test Side Effects**: Verify that functions produce expected side effects

## Custom Utility Functions

### Jest Utility Functions
```javascript
// Rendering components with Router
const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

// Simulating API calls
const mockApiCall = (data) => {
  return Promise.resolve(data);
};
```

## Debugging Tests

### Jest Debugging
```bash
# Running a single test file
npm test -- --testPathPattern=Sidebar.test.jsx

# Debug Mode
node --inspect-brk node_modules/.bin/jest --runInBand

# Show verbose output
npm test -- --verbose
```

## Continuous Integration

Tests will be automatically run in the following situations:
- When code is committed
- When a pull request is created
- Before deployment

## Quality Inspection Metrics

### Code Quality
- **Readability**: Clear code structure and naming conventions
- **Maintainability**: Modular design and low coupling
- **Testability**: High function purity and dependency injection

### Test Quality
- **Coverage**: Achieve 70% or more
- **Test Independence**: Each test runs independently
- **Test Readability**: Clear test names and structure
- **Test Stability**: Consistent and reliable test results

## Contribution Guidelines

1. **Writing Tests**: Write tests for new features
2. **Updating Tests**: Update relevant tests when modifying features
3. **Maintaining Coverage**: Ensure test coverage is at least 70%
4. **Test Naming**: Use clear test names and descriptions