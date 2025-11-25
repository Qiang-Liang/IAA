import React, { useState, useRef, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import { Alert, Collapse, Stack, TextField, MenuItem } from "@mui/material";
import { uploadCoursePDF, getPDFUploadLog, getUserInfo } from "../api";

// Common subject codes
const SUBJECT_CODES = [
  { code: "COMP", name: "Computer Science" },
  { code: "MATH", name: "Mathematics" },
  { code: "GSOE", name: "Graduate School of Engineering" },
  { code: "ACCT", name: "Accounting" },
  { code: "ARTS", name: "Arts" },
  { code: "LAWS", name: "Law" },
  { code: "ECON", name: "Economics" },
  { code: "FINS", name: "Finance" },
  { code: "MGMT", name: "Management" },
  { code: "INFS", name: "Information Systems" },
  { code: "MARK", name: "Marketing" },
  { code: "CVEN", name: "Civil Engineering" },
  { code: "ELEC", name: "Electrical Engineering" },
  { code: "MECH", name: "Mechanical Engineering" },
  { code: "PHYS", name: "Physics" },
  { code: "CHEM", name: "Chemistry" },
  { code: "BIOL", name: "Biology" },
  { code: "PSYC", name: "Psychology" },
  { code: "EDST", name: "Education" },
  { code: "MDIA", name: "Media" },
  { code: "OTHER", name: "Other" },
];

const UploadCoursePDFPage = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const [userType, setUserType] = useState(null);
  const inputRef = useRef();

  const fetchHistory = async () => {
    try {
      const logs = await getPDFUploadLog();
      const formatted = logs
        .slice()
        .reverse()
        .map((item) => ({
          originalFileName: item.original_file_name || item.file_name,
          renamedFileName: item.renamed_file_name || item.file_name,
          fileType: item.file_type?.toUpperCase(),
          subjectCode: item.subject_code,
          textFile: item.text_file,
          uploadedBy: item.uploaded_by || "Unknown",
          time: new Date(item.time).toLocaleString("en-AU", {
            dateStyle: "long",
            timeStyle: "short",
          }),
          status: item.status === "success" ? "Success" : "Fail",
        }));
      setUploadRecords(formatted);
    } catch (err) {
      console.error("Failed to load PDF upload history:", err);
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const userInfo = await getUserInfo();
        setUserType(userInfo.userType);
      } catch (err) {
        console.error("Failed to fetch user info:", err);
      }
    };
    fetchData();
    fetchHistory();
  }, []);

  const handleTriggerUpload = () => {
    if (!selectedSubject && !customSubject) {
      alert("Please select or enter a subject code first");
      return;
    }
    inputRef.current.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const subjectCode = selectedSubject === "OTHER" ? customSubject.toUpperCase() : selectedSubject;

    if (!subjectCode) {
      alert("Please specify a subject code");
      return;
    }

    const now = new Date();
    const fileName = file.name;
    const fileType = "PDF";

    const record = {
      fileName,
      fileType,
      subjectCode,
      time: now.toLocaleString("en-AU", {
        dateStyle: "long",
        timeStyle: "short",
      }),
      status: "Pending",
    };

    setUploadRecords((prev) => [record, ...prev]);

    try {
      const result = await uploadCoursePDF(file, subjectCode);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Success";
        updated[0].textFile = result.text_file;
        return updated;
      });
      setSuccessMessage(`File "${file.name}" uploaded successfully to ${subjectCode}/`);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Fail";
        return updated;
      });
      alert(err.message || "Upload failed");
    } finally {
      inputRef.current.value = null;
      setTimeout(() => setSuccessMessage(null), 3000);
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
          <h1 className="text-2xl font-bold mb-6">Upload Course Materials (PDF)</h1>

          <div className="bg-white rounded shadow p-6 mb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <TextField
                select
                label="Subject Code"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                fullWidth
                helperText="Select the subject for this course material"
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
                  placeholder="e.g., COMP, MATH"
                  helperText="Enter 4-letter subject code"
                />
              )}
            </div>

            <div className="flex justify-between items-center">
              <button
                onClick={handleTriggerUpload}
                disabled={!selectedSubject && !customSubject}
                className={`flex items-center gap-2 font-semibold px-4 py-2 rounded shadow ${
                  selectedSubject || customSubject
                    ? "bg-yellow-300 hover:bg-yellow-400 text-black"
                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                }`}
              >
                <CloudUploadIcon fontSize="small" />
                Upload PDF File
              </button>
              
              <div className="text-sm text-gray-600">
                <p>📁 Files will be saved to: <strong>/agent/data/{selectedSubject || customSubject || "[SUBJECT]"}/</strong></p>
                <p className="text-xs text-gray-500 mt-1">
                  PDF will be automatically converted to text for indexing
                </p>
              </div>

              <input
                ref={inputRef}
                type="file"
                accept=".pdf"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>
          </div>

          <div className="bg-white rounded shadow p-4 overflow-x-auto">
            <h2 className="text-lg font-semibold mb-4">Upload History</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-400 border-gray-200">
                <tr>
                  <th className="py-3 px-4">Original Name</th>
                  <th className="py-3 px-4">Renamed As</th>
                  <th className="py-3 px-4">Subject</th>
                  <th className="py-3 px-4">Uploaded By</th>
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {uploadRecords.length === 0 ? (
                  <tr>
                    <td className="py-4 px-4 text-gray-400" colSpan="6">
                      No PDF uploads yet.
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
                        {record.textFile && (
                          <div className="text-xs text-gray-500 mt-1">TXT: {record.textFile}</div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-medium">
                          {record.subjectCode}
                        </span>
                      </td>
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

export default UploadCoursePDFPage;



