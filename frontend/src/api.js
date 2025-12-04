const API_BASE = process.env.NODE_ENV === 'production' 
  ? '' // In a production environment, the API and front-end are under the same domain name
  : 'http://localhost:3900';

export const registerUser = async (data) => {
  const res = await fetch(`${API_BASE}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  return await res.json();
};

export const loginUser = async (data) => {
  const res = await fetch(`${API_BASE}/users/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  
  const result = await res.json();
  
  // If response is not ok, throw error with status and message
  if (!res.ok) {
    const error = new Error(result.msg || 'Login failed');
    error.response = { data: result, status: res.status };
    throw error;
  }
  
  return result;
};


export const getUserInfo = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/users/me`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch user info: ${res.status}`);
  }

  return await res.json();
};

export const updateUserInfo = async (updatedFields) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/users/me`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(updatedFields),
  });

  if (!res.ok) {
    throw new Error("Failed to update user info");
  }

  return await res.json();
};

export const getUserList = async () => {
  const res = await fetch(`${API_BASE}/users`);
  if (!res.ok) {
    throw new Error(`Failed to fetch users: ${res.status}`);
  }
  return await res.json();
};

export const deleteUser = async (user_id) => {
  const res = await fetch(`${API_BASE}/users/${user_id}`, {
    method: "DELETE",
  });

  if (res.status === 404) {
    throw new Error("User not found");
  }
  if (res.status === 403) {
    throw new Error("Cannot delete the last system admin");
  }
  if (!res.ok) {
    throw new Error(`Delete failed: ${res.status}`);
  }
};

export const resetPassword = async (userId) => {
  const res = await fetch(`${API_BASE}/users/${userId}/reset-password`, {
    method: 'PATCH',
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.msg || 'Reset failed');
  }

  return await res.json();
};

// update base info by sadmin
export const updateUserByAdmin = async (userId, updatedFields) => {
  const res = await fetch(`${API_BASE}/users/${userId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(updatedFields),
  });

  if (!res.ok) {
    throw new Error("Update failed");
  }

  return await res.json();
};

export const uploadTranscript = async (file) => {
  const token = localStorage.getItem("token");
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/course_profile_upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Failed to upload transcript");
  }

  return await res.json();
};

// upload course JSON file
export const uploadCourseFile = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/course_info_upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result?.message || "Upload failed");
  }
  return result;
};

// upload course log
export const getCourseUploadLog = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/course_info_upload`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.error || "Failed to fetch course upload log");
  }

  return result;
};

// upload program JSON file
export const uploadProgramFile = async (file) => {
  const token = localStorage.getItem("token");

  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/program_info_upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.error || "Upload failed");
  }

  return result;
};

// upload program log
export const getProgramUploadLog = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/program_info_upload`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.error || "Failed to fetch upload log");
  }

  return result.log_list?.program_log || [];
};

// upload PDF file for course materials
export const uploadCoursePDF = async (file, subjectCode) => {
  const token = localStorage.getItem("token");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("subject_code", subjectCode);

  const res = await fetch(`${API_BASE}/course_pdf_upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.msg || result.error || "PDF upload failed");
  }

  return result;
};

// get PDF upload log
export const getPDFUploadLog = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/course_pdf_upload`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.msg || "Failed to fetch PDF upload log");
  }

  return result.log_list?.pdf_log || [];
};

// delete PDF upload
export const deletePDFUpload = async (filename) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/course_pdf_upload/${encodeURIComponent(filename)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.msg || "Failed to delete PDF");
  }

  return result;
};

// delete course JSON upload record
export const deleteCourseUpload = async (filename) => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/course_info_upload/${encodeURIComponent(filename)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const result = await res.json();

  if (!res.ok) {
    throw new Error(result.msg || "Failed to delete course upload record");
  }

  return result;
};


// get all program
export const getProgramList = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/program_list`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) throw new Error("Failed to fetch program list");
  return res.json();
};

// program search
export const searchProgram = async (keyword) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/program_list/search`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ search: keyword }),
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.error || "Search failed");
  }

  return await res.json();
};

// send verification code
export const sendVerificationCode = async (email) => {
  const res = await fetch(`${API_BASE}/send_code`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email }),
  });

  const result = await res.json();
  if (!res.ok) {
    throw new Error(result.msg || "Failed to send verification code");
  }
  return result;
}

// bookmark program
export const bookmarkProgram = async (programCode, tag) => {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE}/users/me/bookmark`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      "Program Code": programCode,
      bookmark: tag,
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.message || "Bookmark failed");
  }

  return await response.json();
};

// progress check
export const getProgramCheck = async () => {
  const token = localStorage.getItem("token");

  const res = await fetch(`${API_BASE}/program_check`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const error = new Error(errorData.msg || errorData.message || "Failed to fetch program check data");
    error.status = res.status;
    throw error;
  }


  const result = await res.json();
  return result;
};


// forget password and reset password
export const resetPasswordWithCode = async ({ email, code, newPassword }) => {
  const res = await fetch(`${API_BASE}/users/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code, newPassword }),
  });
  return await res.json();
}

// check chat status
export const checkChatStatus = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/chat`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Failed to check chat status");
  return await res.json();
};

// get chat history
export const recallChatHistory = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/chat_recall`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Failed to recall chat history");
  return await res.json();
};

// Dify chat
export const sendChatMessage = async (message, conversationId) => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      message,
      conversation_id: conversationId,
    }),
  });
  if (!res.ok) throw new Error("Failed to send chat message");
  return await res.json();
};


export async function streamChatMessage(message, conversationId) {
  const token = localStorage.getItem("token");
  const response = await fetch(`${API_BASE}/chat_stream`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      conversation_id: conversationId,
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error("Failed to connect to chat stream");
  }

  return response.body.getReader();
}

// Clear all chat history (SQL + Redis short memory + profile cache)
export const clearAllChatHistory = async () => {
  const token = localStorage.getItem("token");
  const res = await fetch(`${API_BASE}/chat/clear-all`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const error = await res.json();
    throw new Error(error.msg || "Failed to clear chat history");
  }

  return await res.json();
};
