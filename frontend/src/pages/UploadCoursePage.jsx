import React, { useState, useRef, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DeleteIcon from "@mui/icons-material/Delete";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import { Alert, Collapse, Stack, TextField, MenuItem, IconButton, Tooltip, CircularProgress, Chip } from "@mui/material";
import { uploadCourseFile, getCourseUploadLog, uploadCoursePDF, getPDFUploadLog, deletePDFUpload, deleteCourseUpload, getUserInfo } from "../api";

const UploadCoursePage = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const [fileType, setFileType] = useState("pdf"); // "json" or "pdf"
  const [selectedSubject, setSelectedSubject] = useState("COMP");
  const [customSubject, setCustomSubject] = useState("");
  const [adminRole, setAdminRole] = useState(null);
  const [userCollege, setUserCollege] = useState(null);
  const [userType, setUserType] = useState(null);
  const jsonInputRef = useRef();
  const pdfInputRef = useRef();

  const ALL_SUBJECT_CODES = [
    { code: "COMP", name: "Computer Science" },
    { code: "MATH", name: "Mathematics" },
    { code: "GSOE", name: "Engineering" },
    { code: "ACCT", name: "Accounting" },
    { code: "ARTS", name: "Arts" },
    { code: "LAWS", name: "Law" },
    { code: "ECON", name: "Economics" },
    { code: "OTHER", name: "Other" },
  ];
  
  // Filter subject codes based on user's role
  const SUBJECT_CODES = adminRole === 'college_admin' && userCollege
    ? ALL_SUBJECT_CODES.filter(s => s.code === userCollege || s.code === "OTHER")
    : ALL_SUBJECT_CODES;

  const handleTriggerUpload = () => {
    if (fileType === "json") {
      jsonInputRef.current.click();
    } else {
      pdfInputRef.current.click();
    }
  };

  const fetchHistory = async () => {
    try {
      if (fileType === "json") {
        const res = await getCourseUploadLog();
        const logs = res.log_list?.course_log || [];
        const formatted = logs
          .slice()
          .reverse()
          .map((item) => ({
            originalFileName: item.original_file_name || item.file_name,
            renamedFileName: item.renamed_file_name || item.file_name,
            courseCode: item.course_code || "-",
            fileType: item["file type"] || item.file_type?.toUpperCase(),
            uploadedBy: item.uploaded_by || "Unknown",
            subject: "-",
            time: new Date(item.time).toLocaleString("en-AU", {
              dateStyle: "long",
              timeStyle: "short",
            }),
            status: item.status === "success" ? "Success" : "Fail",
          }));
        setUploadRecords(formatted);
      } else {
        const logs = await getPDFUploadLog();
        const formatted = logs
          .slice()
          .reverse()
          .map((item) => ({
            originalFileName: item.original_file_name || item.file_name,
            renamedFileName: item.renamed_file_name || item.file_name,
            courseCode: "-",
            fileType: "PDF",
            subject: item.subject_code,
            uploadedBy: item.uploaded_by || "Unknown",
            time: new Date(item.time).toLocaleString("en-AU", {
              dateStyle: "long",
              timeStyle: "short",
            }),
            status: item.status === "success" ? "Success" : "Fail",
          }));
        setUploadRecords(formatted);
      }
    } catch (err) {
      console.error("Failed to load upload history:", err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [fileType]);
  
  useEffect(() => {
    // Fetch user info to get admin role and college
    const fetchUserInfo = async () => {
      try {
        const userInfo = await getUserInfo();
        setUserType(userInfo.userType);
        setAdminRole(userInfo.admin_role || 'super_admin');
        setUserCollege(userInfo.college);
        
        // Set default selected subject to user's college if college admin
        if (userInfo.admin_role === 'college_admin' && userInfo.college) {
          setSelectedSubject(userInfo.college);
        }
      } catch (err) {
        console.error("Failed to fetch user info:", err);
      }
    };
    
    fetchUserInfo();
  }, []);

  const handleJSONFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const now = new Date();
    const newRecords = files.map(file => ({
      fileName: file.name,
      fileType: file.name.split(".").pop().toUpperCase(),
      subject: "-",
      time: now.toLocaleString("en-AU", {
        dateStyle: "long",
        timeStyle: "short",
      }),
      status: "Pending",
    }));

    setUploadRecords((prev) => [...newRecords, ...prev]);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      try {
        await uploadCourseFile(files[i]);
        setUploadRecords((prev) => {
          const updated = [...prev];
          const index = updated.findIndex(r => r.fileName === files[i].name && r.status === "Pending");
          if (index !== -1) {
            updated[index].status = "Success";
          }
          return updated;
        });
        successCount++;
      } catch (err) {
        console.error("Upload error:", err);
        setUploadRecords((prev) => {
          const updated = [...prev];
          const index = updated.findIndex(r => r.fileName === files[i].name && r.status === "Pending");
          if (index !== -1) {
            updated[index].status = "Fail";
          }
          return updated;
        });
        failCount++;
      }
    }

    jsonInputRef.current.value = null;
    
    if (successCount > 0) {
      setSuccessMessage(`Successfully uploaded ${successCount} file(s)${failCount > 0 ? `, ${failCount} failed` : ''}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const handlePDFFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const subjectCode = selectedSubject === "OTHER" ? customSubject.toUpperCase() : selectedSubject;
    if (!subjectCode) {
      alert("Please specify a subject code");
      return;
    }

    const now = new Date();
    const newRecords = files.map(file => ({
      fileName: file.name,
      fileType: "PDF",
      subject: subjectCode,
      time: now.toLocaleString("en-AU", {
        dateStyle: "long",
        timeStyle: "short",
      }),
      status: "Pending",
    }));

    setUploadRecords((prev) => [...newRecords, ...prev]);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < files.length; i++) {
      try {
        await uploadCoursePDF(files[i], subjectCode);
        setUploadRecords((prev) => {
          const updated = [...prev];
          const index = updated.findIndex(r => r.fileName === files[i].name && r.status === "Pending");
          if (index !== -1) {
            updated[index].status = "Success";
          }
          return updated;
        });
        successCount++;
      } catch (err) {
        console.error("Upload error:", err);
        setUploadRecords((prev) => {
          const updated = [...prev];
          const index = updated.findIndex(r => r.fileName === files[i].name && r.status === "Pending");
          if (index !== -1) {
            updated[index].status = "Fail";
          }
          return updated;
        });
        failCount++;
      }
    }

    pdfInputRef.current.value = null;
    
    if (successCount > 0) {
      setSuccessMessage(`Successfully uploaded ${successCount} PDF(s) to ${subjectCode}/${failCount > 0 ? `, ${failCount} failed` : ''}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const handleDeleteFile = async (fileName) => {
    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) {
      return;
    }

    try {
      if (fileType === "json") {
        await deleteCourseUpload(fileName);
      } else {
        await deletePDFUpload(fileName);
      }

      // Filter by renamedFileName since that's what we're passing now
      setUploadRecords((prev) => prev.filter(record => record.renamedFileName !== fileName));
      setSuccessMessage(`File "${fileName}" deleted successfully`);
      setTimeout(() => setSuccessMessage(null), 2000);
    } catch (err) {
      console.error("Delete error:", err);
      alert(err.message || "Delete failed");
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar role={userType || "loading"} />
      <div className="flex flex-col flex-1">
        <Topbar />

        {/* Top floating window prompt */}
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4">
          <Collapse in={!!successMessage}>
            <Stack sx={{ width: "100%" }} spacing={2}>
              <Alert severity="success" onClose={() => setSuccessMessage(null)}>
                {successMessage}
              </Alert>
            </Stack>
          </Collapse>
        </div>

        <main className="flex-1 bg-gray-100 px-10 py-6 overflow-auto">
          <div className="flex items-center gap-4 mb-6">
            <h1 className="text-2xl font-bold">Upload Course Materials</h1>
            {adminRole && (
              <Chip
                icon={<AdminPanelSettingsIcon />}
                label={
                  adminRole === 'super_admin'
                    ? "Super Admin - All Colleges"
                    : `College Admin - ${userCollege || 'N/A'}`
                }
                color={adminRole === 'super_admin' ? 'primary' : 'secondary'}
                variant="outlined"
              />
            )}
          </div>

          {/* File Type Selection */}
          <div className="bg-white rounded shadow p-6 mb-6">
            <div className="flex gap-4 mb-4">
              <button
                onClick={() => setFileType("pdf")}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  fileType === "pdf"
                    ? "bg-yellow-400 text-black shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                📄 Upload Course PDF
              </button>
              <button
                onClick={() => setFileType("json")}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  fileType === "json"
                    ? "bg-yellow-400 text-black shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                📝 Upload Course JSON
              </button>
            </div>

            {/* JSON Upload Section */}
            {fileType === "json" && (
              <div>
                <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <p className="text-sm text-yellow-700 mb-1">
                    <strong>JSON Upload:</strong> Upload course information in JSON format to update the database.
                  </p>
                  <p className="text-xs text-yellow-600">
                    Storage: MongoDB → <code>courses_collection</code>
                  </p>
                </div>

                <div className="flex justify-between items-center">
                  <button
                    onClick={handleTriggerUpload}
                    className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-4 py-2 rounded shadow"
                  >
                    <CloudUploadIcon fontSize="small" />
                    Upload JSON File(s)
                  </button>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-gray-500">✨ Supports multiple files</span>
                    <a
                      href="/course_sample.json"
                      download
                      className="text-blue-600 hover:underline text-sm"
                    >
                      Click to download sample file
                    </a>
                  </div>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json"
                    multiple
                    className="hidden"
                    onChange={handleJSONFileChange}
                  />
                </div>
              </div>
            )}

            {/* PDF Upload Section */}
            {fileType === "pdf" && (
              <div>
                <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                  <p className="text-sm text-yellow-700 mb-1">
                    <strong>PDF Upload:</strong> Upload course materials (lecture notes, outlines, etc.). Will be automatically converted to text.
                  </p>
                  <p className="text-xs text-yellow-600">
                    Storage: File System → <code>agent/data/&#123;SUBJECT&#125;/</code>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <TextField
                    select
                    label="Subject Code"
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    fullWidth
                    size="small"
                    helperText={
                      adminRole === 'college_admin' && userCollege
                        ? `You can only upload to ${userCollege}`
                        : undefined
                    }
                  >
                    {SUBJECT_CODES.map((subject) => (
                      <MenuItem key={subject.code} value={subject.code}>
                        {subject.code} - {subject.name}
                      </MenuItem>
                    ))}
                  </TextField>

                  {selectedSubject === "OTHER" && (
                    <TextField
                      label="Custom Subject Code"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value.toUpperCase())}
                      fullWidth
                      size="small"
                      placeholder="e.g., PHYS, CHEM"
                      helperText={
                        adminRole === 'college_admin'
                          ? "⚠️ You can only use your assigned college code"
                          : undefined
                      }
                    />
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <button
                    onClick={handleTriggerUpload}
                    className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-4 py-2 rounded shadow"
                  >
                    <PictureAsPdfIcon fontSize="small" />
                    Upload PDF File(s)
                  </button>
                  <div className="flex items-center gap-4">
                    <span className="text-xs text-gray-500">✨ Supports multiple files</span>
                    <span className="text-sm text-gray-600">
                      Save to: <code className="bg-gray-100 px-2 py-1 rounded">agent/data/{selectedSubject || "SUBJECT"}/</code>
                    </span>
                  </div>
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept=".pdf"
                    multiple
                    className="hidden"
                    onChange={handlePDFFileChange}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Upload History */}
          <div className="bg-white rounded shadow p-4 overflow-x-auto">
            <h2 className="text-lg font-semibold mb-4">Upload History - {fileType === "json" ? "JSON" : "PDF"}</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-400 border-gray-200">
                <tr>
                  <th className="py-3 px-4">Original Name</th>
                  <th className="py-3 px-4">Renamed As</th>
                  {fileType === "json" && <th className="py-3 px-4">Course Code</th>}
                  {fileType === "pdf" && <th className="py-3 px-4">Subject</th>}
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {uploadRecords.length === 0 ? (
                  <tr>
                    <td className="py-4 px-4 text-gray-400" colSpan={fileType === "pdf" ? "8" : "7"}>
                      No uploads yet.
                    </td>
                  </tr>
                ) : (
                  uploadRecords.map((record, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50 border-gray-200">
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-800">{record.originalFileName}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm font-medium text-blue-600">{record.renamedFileName}</div>
                      </td>
                      {fileType === "json" && (
                        <td className="py-4 px-4">
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-medium">
                            {record.courseCode}
                          </span>
                        </td>
                      )}
                      {fileType === "pdf" && (
                        <td className="py-4 px-4">
                          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-medium">
                            {record.subject}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-700">{record.uploadedBy}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="text-sm text-gray-600">{record.time}</div>
                      </td>
                      <td className="py-4 px-4">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            record.status === "Success"
                              ? "bg-green-100 text-green-700"
                              : record.status === "Fail"
                              ? "bg-red-100 text-red-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        {record.status === "Success" && (
                          <Tooltip title="Delete file">
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteFile(record.renamedFileName)}
                              sx={{ color: '#ef4444' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
};

export default UploadCoursePage;
