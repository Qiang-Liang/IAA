import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import { Tabs, Tab, Box } from "@mui/material";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import DescriptionIcon from "@mui/icons-material/Description";
import { getUserInfo } from "../api";

// Import existing upload components
import UploadCourseContent from "./UploadCoursePage";
import UploadProgramContent from "./UploadProgramPage";
import UploadCoursePDFContent from "./UploadCoursePDFPage";

const UploadCenterPage = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [userType, setUserType] = useState(null);
  
  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const userInfo = await getUserInfo();
        setUserType(userInfo.userType);
      } catch (err) {
        console.error("Failed to fetch user info:", err);
      }
    };
    fetchUserInfo();
  }, []);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <div className="flex h-screen">
      <Sidebar role={userType || "loading"} />
      <div className="flex flex-col flex-1">
        <Topbar />

        <main className="flex-1 bg-gray-100 overflow-auto">
          <div className="px-10 py-6">
            <h1 className="text-3xl font-bold mb-6">📁 Upload Center</h1>
            
            <div className="bg-white rounded-lg shadow-lg">
              <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tabs 
                  value={activeTab} 
                  onChange={handleTabChange}
                  variant="fullWidth"
                  sx={{
                    '& .MuiTab-root': {
                      fontSize: '1rem',
                      fontWeight: 600,
                      textTransform: 'none',
                      py: 2.5,
                    },
                    '& .Mui-selected': {
                      color: '#FCD34D',
                    },
                    '& .MuiTabs-indicator': {
                      backgroundColor: '#FCD34D',
                      height: 3,
                    },
                  }}
                >
                  <Tab 
                    icon={<PictureAsPdfIcon />} 
                    iconPosition="start"
                    label="Upload Course Materials (PDF)" 
                  />
                  <Tab 
                    icon={<CloudUploadIcon />} 
                    iconPosition="start"
                    label="Upload Program (JSON)" 
                  />
                  <Tab 
                    icon={<DescriptionIcon />} 
                    iconPosition="start"
                    label="Upload Course (JSON)" 
                  />
                </Tabs>
              </Box>

              <div className="p-6">
                {activeTab === 0 && (
                  <div>
                    <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <h3 className="font-semibold text-yellow-900 mb-2">📄 Course Materials PDF Upload</h3>
                      <p className="text-sm text-yellow-700">
                        Upload PDF course materials (lecture notes, outlines, etc.). PDFs will be automatically converted to text for AI indexing.
                      </p>
                      <p className="text-xs text-yellow-600 mt-2">
                        <strong>Storage:</strong> File System → <code>agent/data/&#123;SUBJECT&#125;/</code>
                      </p>
                    </div>
                    <PDFUploadTab />
                  </div>
                )}
                
                {activeTab === 1 && (
                  <div>
                    <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <h3 className="font-semibold text-yellow-900 mb-2">🎓 Program JSON Upload</h3>
                      <p className="text-sm text-yellow-700">
                        Upload program information in JSON format. This will update the program database with structure, specializations, and requirements.
                      </p>
                      <p className="text-xs text-yellow-600 mt-2">
                        <strong>Storage:</strong> MongoDB Database → <code>program_collection</code>
                      </p>
                    </div>
                    <ProgramUploadTab />
                  </div>
                )}
                
                {activeTab === 2 && (
                  <div>
                    <div className="mb-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                      <h3 className="font-semibold text-yellow-900 mb-2">📚 Course JSON Upload</h3>
                      <p className="text-sm text-yellow-700">
                        Upload course information in JSON format. This will update the course database with metadata like course code, name, prerequisites, etc.
                      </p>
                      <p className="text-xs text-yellow-600 mt-2">
                        <strong>Storage:</strong> MongoDB Database → <code>courses_collection</code>
                      </p>
                    </div>
                    <CourseUploadTab />
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

// Extract the core upload logic from existing pages
const CourseUploadTab = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const inputRef = React.useRef();

  const { uploadCourseFile, getCourseUploadLog } = require("../api");

  React.useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await getCourseUploadLog();
        const logs = res.log_list?.course_log || [];
        const formatted = logs.slice().reverse().map((item) => ({
          fileName: item.file_name,
          fileType: item["file type"]?.toUpperCase(),
          time: new Date(item.time).toLocaleString("en-AU", {
            dateStyle: "long",
            timeStyle: "short",
          }),
          status: item.status === "success" ? "Success" : "Fail",
        }));
        setUploadRecords(formatted);
      } catch (err) {
        console.error("Failed to load course upload history:", err);
      }
    };
    fetchHistory();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const now = new Date();
    const record = {
      fileName: file.name,
      fileType: file.name.split(".").pop().toUpperCase(),
      time: now.toLocaleString("en-AU", { dateStyle: "long", timeStyle: "short" }),
      status: "Pending",
    };

    setUploadRecords((prev) => [record, ...prev]);

    try {
      await uploadCourseFile(file);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Success";
        return updated;
      });
      setSuccessMessage(`File "${file.name}" uploaded successfully`);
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
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => inputRef.current.click()}
          className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-4 py-2 rounded shadow"
        >
          <CloudUploadIcon fontSize="small" />
          Upload Course JSON
        </button>
        <a href="/course_sample.json" download className="text-blue-600 hover:underline text-sm">
          Download sample file
        </a>
        <input ref={inputRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{successMessage}</div>
      )}

      <div className="bg-gray-50 rounded p-4">
        <h3 className="font-semibold mb-3">Upload History</h3>
        <table className="w-full text-left text-sm">
          <thead className="border-b text-gray-400">
            <tr>
              <th className="py-2 px-3">File Name</th>
              <th className="py-2 px-3">Type</th>
              <th className="py-2 px-3">Time</th>
              <th className="py-2 px-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {uploadRecords.length === 0 ? (
              <tr><td className="py-3 px-3 text-gray-400" colSpan="4">No uploads yet.</td></tr>
            ) : (
              uploadRecords.slice(0, 5).map((record, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-100">
                  <td className="py-3 px-3">{record.fileName}</td>
                  <td className="py-3 px-3">{record.fileType}</td>
                  <td className="py-3 px-3">{record.time}</td>
                  <td className="py-3 px-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      record.status === "Success" ? "bg-green-100 text-green-700" : 
                      record.status === "Fail" ? "bg-red-100 text-red-700" : "bg-gray-100"
                    }`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ProgramUploadTab = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const inputRef = React.useRef();

  const { uploadProgramFile, getProgramUploadLog } = require("../api");

  React.useEffect(() => {
    const fetchHistory = async () => {
      try {
        const logs = await getProgramUploadLog();
        const formatted = logs.slice().reverse().map((item) => ({
          fileName: item.file_name,
          fileType: item["file type"]?.toUpperCase(),
          time: new Date(item.time).toLocaleString("en-AU", {
            dateStyle: "long",
            timeStyle: "short",
          }),
          status: item.status === "success" ? "Success" : "Fail",
        }));
        setUploadRecords(formatted);
      } catch (err) {
        console.error("Failed to load program upload history:", err);
      }
    };
    fetchHistory();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const now = new Date();
    const record = {
      fileName: file.name,
      fileType: "JSON",
      time: now.toLocaleString("en-AU", { dateStyle: "long", timeStyle: "short" }),
      status: "Pending",
    };

    setUploadRecords((prev) => [record, ...prev]);

    try {
      await uploadProgramFile(file);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Success";
        return updated;
      });
      setSuccessMessage(`File "${file.name}" uploaded successfully`);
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
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => inputRef.current.click()}
          className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-4 py-2 rounded shadow"
        >
          <CloudUploadIcon fontSize="small" />
          Upload Program JSON
        </button>
        <a href="/program_sample.json" download className="text-blue-600 hover:underline text-sm">
          Download sample file
        </a>
        <input ref={inputRef} type="file" accept=".json" className="hidden" onChange={handleFileChange} />
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{successMessage}</div>
      )}

      <div className="bg-gray-50 rounded p-4">
        <h3 className="font-semibold mb-3">Upload History</h3>
        <table className="w-full text-left text-sm">
          <thead className="border-b text-gray-400">
            <tr>
              <th className="py-2 px-3">File Name</th>
              <th className="py-2 px-3">Type</th>
              <th className="py-2 px-3">Time</th>
              <th className="py-2 px-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {uploadRecords.length === 0 ? (
              <tr><td className="py-3 px-3 text-gray-400" colSpan="4">No uploads yet.</td></tr>
            ) : (
              uploadRecords.slice(0, 5).map((record, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-100">
                  <td className="py-3 px-3">{record.fileName}</td>
                  <td className="py-3 px-3">{record.fileType}</td>
                  <td className="py-3 px-3">{record.time}</td>
                  <td className="py-3 px-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      record.status === "Success" ? "bg-green-100 text-green-700" : 
                      record.status === "Fail" ? "bg-red-100 text-red-700" : "bg-gray-100"
                    }`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const PDFUploadTab = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [customSubject, setCustomSubject] = useState("");
  const inputRef = React.useRef();

  const { uploadCoursePDF, getPDFUploadLog } = require("../api");
  const { TextField, MenuItem } = require("@mui/material");

  const SUBJECT_CODES = [
    { code: "COMP", name: "Computer Science" },
    { code: "MATH", name: "Mathematics" },
    { code: "GSOE", name: "Engineering" },
    { code: "ACCT", name: "Accounting" },
    { code: "ARTS", name: "Arts" },
    { code: "LAWS", name: "Law" },
    { code: "ECON", name: "Economics" },
    { code: "OTHER", name: "Other (Custom)" },
  ];

  React.useEffect(() => {
    const fetchHistory = async () => {
      try {
        const logs = await getPDFUploadLog();
        const formatted = logs.slice().reverse().map((item) => ({
          fileName: item.file_name,
          subjectCode: item.subject_code,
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
    fetchHistory();
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const subjectCode = selectedSubject === "OTHER" ? customSubject.toUpperCase() : selectedSubject;
    if (!subjectCode) {
      alert("Please specify a subject code");
      return;
    }

    const now = new Date();
    const record = {
      fileName: file.name,
      subjectCode,
      time: now.toLocaleString("en-AU", { dateStyle: "long", timeStyle: "short" }),
      status: "Pending",
    };

    setUploadRecords((prev) => [record, ...prev]);

    try {
      await uploadCoursePDF(file, subjectCode);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Success";
        return updated;
      });
      setSuccessMessage(`File "${file.name}" uploaded to ${subjectCode}/`);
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
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <TextField
          select
          label="Subject Code"
          value={selectedSubject}
          onChange={(e) => setSelectedSubject(e.target.value)}
          fullWidth
          size="small"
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
            placeholder="e.g., COMP"
          />
        )}
      </div>

      <div className="flex justify-between items-center mb-4">
        <button
          onClick={() => inputRef.current.click()}
          disabled={!selectedSubject}
          className={`flex items-center gap-2 font-semibold px-4 py-2 rounded shadow ${
            selectedSubject
              ? "bg-yellow-400 hover:bg-yellow-500 text-black"
              : "bg-gray-300 text-gray-500 cursor-not-allowed"
          }`}
        >
          <PictureAsPdfIcon fontSize="small" />
          Upload PDF
        </button>
        <span className="text-sm text-gray-600">
          Save to: <code className="bg-gray-100 px-2 py-1 rounded">agent/data/{selectedSubject || "[SUBJECT]"}/</code>
        </span>
        <input ref={inputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileChange} />
      </div>

      {successMessage && (
        <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{successMessage}</div>
      )}

      <div className="bg-gray-50 rounded p-4">
        <h3 className="font-semibold mb-3">Upload History</h3>
        <table className="w-full text-left text-sm">
          <thead className="border-b text-gray-400">
            <tr>
              <th className="py-2 px-3">File Name</th>
              <th className="py-2 px-3">Subject</th>
              <th className="py-2 px-3">Time</th>
              <th className="py-2 px-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {uploadRecords.length === 0 ? (
              <tr><td className="py-3 px-3 text-gray-400" colSpan="4">No uploads yet.</td></tr>
            ) : (
              uploadRecords.slice(0, 5).map((record, idx) => (
                <tr key={idx} className="border-b hover:bg-gray-100">
                  <td className="py-3 px-3">{record.fileName}</td>
                  <td className="py-3 px-3">
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                      {record.subjectCode}
                    </span>
                  </td>
                  <td className="py-3 px-3">{record.time}</td>
                  <td className="py-3 px-3">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      record.status === "Success" ? "bg-green-100 text-green-700" : 
                      record.status === "Fail" ? "bg-red-100 text-red-700" : "bg-gray-100"
                    }`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UploadCenterPage;



