// src/__mocks__/api.js
// Unified Jest manual mock, covering all APIs used by pages/tests.

export const registerUser = jest.fn().mockResolvedValue({
  status: 'Success',
  user_id: 'u1',
});

export const updateUserInfo = jest.fn().mockResolvedValue({});

export const uploadTranscript = jest.fn().mockResolvedValue({
  results: [],
  transfered: [],
});

export const sendVerificationCode = jest.fn().mockResolvedValue({});

export const resetPasswordWithCode = jest.fn().mockResolvedValue({
  status: 'Success',
});

export const updateUserByAdmin = jest.fn().mockResolvedValue({});

// getUserInfo is used on multiple pages:
// - ProgramList.jsx reads userType (converts to LowerCase) and favorite_program
// - LoginPage.jsx reads userType after login and determines the next page to jump to
export const getUserInfo = jest.fn().mockResolvedValue({
  accountName: 'Tester',
  email: 'a@b.com',
  academic_background: 'CS',
  interest: 'AI',
  career_aspirations: 'Engineer',
  userType: 'Enrolled',
  favorite_program: [],
});

// ========= ProgramList.jsx =========
const DEFAULT_PROGRAMS = Array.from({ length: 20 }, (_, i) => ({
  "Program Code": `P${i + 1}`,
  "Study Level": "Bachelor",
  "Program Name": `Program ${i + 1}`,
  "Faculty": "Engineering",
  "Program Link": "#",
}));

export const getProgramList = jest.fn().mockResolvedValue([...DEFAULT_PROGRAMS]);

export const searchProgram = jest.fn().mockImplementation(async (q) => {
  const kw = String(q || '').toLowerCase();
  return DEFAULT_PROGRAMS.filter(p =>
    (p["Program Name"] || '').toLowerCase().includes(kw) ||
    (p["Program Code"] || '').toLowerCase().includes(kw)
  );
});

export const bookmarkProgram = jest.fn().mockResolvedValue({ status: 'ok' });

// ========= UploadProgramPage.jsx =========
const now = Date.now();

export const getProgramUploadLog = jest.fn().mockResolvedValue([
  {
    file_name: 'prog.json',
    "file type": 'json',
    time: now,
    status: 'success',
  },
]);

export const uploadProgramFile = jest.fn().mockResolvedValue({
  status: 'success',
});

// ========= UploadCoursePage.jsx =========
export const getCourseUploadLog = jest.fn().mockResolvedValue({
  log_list: {
    course_log: [
      {
        file_name: 'courses.json',
        "file type": 'json',
        time: now,
        status: 'success',
      },
    ],
  },
});

export const uploadCourseFile = jest.fn().mockResolvedValue({
  status: 'success',
});

// ========= LoginPage.jsx =========
export const loginUser = jest.fn().mockResolvedValue({
  status: 'Success',
  token: 'token123',
});


// Progress check API (give default value, then override in unit test)
export const getProgramCheck = jest.fn().mockResolvedValue({
// Give both camelCase and snake_case to avoid field name mismatches
  totalUOC: 96,
  takenUOC: 0,
  enrolledUOC: 0,
  total_uoc: 96,
  taken_uoc: 0,
  enrolled_uoc: 0,
  categories: [
    { name: 'Core', uoc: 48, courses: [] },
    { name: 'Electives', uoc: 48, courses: [] },
  ],
});