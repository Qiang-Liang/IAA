import React, { useState, useRef, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import { Alert, Collapse, Stack, TextField, MenuItem } from "@mui/material";
import { uploadCourseFile, getCourseUploadLog, uploadCoursePDF, getPDFUploadLog } from "../api";

const UploadCoursePage = () => {
  const [uploadRecords, setUploadRecords] = useState([]);
  const [successMessage, setSuccessMessage] = useState(null);
  const [fileType, setFileType] = useState("json"); // "json" or "pdf"
  const [selectedSubject, setSelectedSubject] = useState("COMP");
  const [customSubject, setCustomSubject] = useState("");
  const jsonInputRef = useRef();
  const pdfInputRef = useRef();

  const SUBJECT_CODES = [
    { code: "COMP", name: "Computer Science" },
    { code: "MATH", name: "Mathematics" },
    { code: "GSOE", name: "Engineering" },
    { code: "ACCT", name: "Accounting" },
    { code: "ARTS", name: "Arts" },
    { code: "LAWS", name: "Law" },
    { code: "ECON", name: "Economics" },
    { code: "OTHER", name: "Other" },
  ];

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
            fileName: item.file_name,
            fileType: item["file type"]?.toUpperCase(),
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
            fileName: item.file_name,
            fileType: "PDF",
            subject: item.subject_code,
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

  const handleJSONFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const now = new Date();
    const fileName = file.name;
    const fileTypeUpper = file.name.split(".").pop().toUpperCase();

    const record = {
      fileName,
      fileType: fileTypeUpper,
      subject: "-",
      time: now.toLocaleString("en-AU", {
        dateStyle: "long",
        timeStyle: "short",
      }),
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
      jsonInputRef.current.value = null;
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  const handlePDFFileChange = async (e) => {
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
      fileType: "PDF",
      subject: subjectCode,
      time: now.toLocaleString("en-AU", {
        dateStyle: "long",
        timeStyle: "short",
      }),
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
      setSuccessMessage(`PDF "${file.name}" uploaded to ${subjectCode}/ successfully`);
    } catch (err) {
      console.error("Upload error:", err);
      setUploadRecords((prev) => {
        const updated = [...prev];
        updated[0].status = "Fail";
        return updated;
      });
      alert(err.message || "Upload failed");
    } finally {
      pdfInputRef.current.value = null;
      setTimeout(() => setSuccessMessage(null), 2000);
    }
  };

  return (
    <div className="flex h-screen">
      <Sidebar role="cadmin" />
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
          <h1 className="text-2xl font-bold mb-6">Upload Course Materials</h1>

          {/* File Type Selection */}
          <div className="bg-white rounded shadow p-6 mb-6">
            <div className="flex gap-4 mb-4">
              <button
                onClick={() => setFileType("json")}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
                  fileType === "json"
                    ? "bg-blue-500 text-white shadow-md"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                📝 Upload Course JSON
              </button>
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
            </div>

            {/* JSON Upload Section */}
            {fileType === "json" && (
              <div>
                <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-700 mb-1">
                    <strong>JSON Upload:</strong> Upload course information in JSON format to update the database.
                  </p>
                  <p className="text-xs text-blue-600">
                    Storage: MongoDB → <code>courses_collection</code>
                  </p>
                </div>

                <div className="flex justify-between items-center">
                  <button
                    onClick={handleTriggerUpload}
                    className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white font-semibold px-4 py-2 rounded shadow"
                  >
                    <CloudUploadIcon fontSize="small" />
                    Upload JSON File
                  </button>
                  <a
                    href="/course_sample.json"
                    download
                    className="text-blue-600 hover:underline text-sm"
                  >
                    Click to download sample file
                  </a>
                  <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".json"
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
                    />
                  )}
                </div>

                <div className="flex justify-between items-center">
                  <button
                    onClick={handleTriggerUpload}
                    className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-black font-semibold px-4 py-2 rounded shadow"
                  >
                    <PictureAsPdfIcon fontSize="small" />
                    Upload PDF File
                  </button>
                  <span className="text-sm text-gray-600">
                    Save to: <code className="bg-gray-100 px-2 py-1 rounded">agent/data/{selectedSubject || "SUBJECT"}/</code>
                  </span>
                  <input
                    ref={pdfInputRef}
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={handlePDFFileChange}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Upload History */}
          <div className="bg-white rounded shadow p-4">
            <h2 className="text-lg font-semibold mb-4">Upload History - {fileType === "json" ? "JSON" : "PDF"}</h2>
            <table className="w-full text-left text-sm">
              <thead className="border-b text-gray-400 border-gray-200">
                <tr>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4">File Type</th>
                  {fileType === "pdf" && <th className="py-3 px-4">Subject</th>}
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {uploadRecords.length === 0 ? (
                  <tr>
                    <td className="py-4 px-4 text-gray-400" colSpan={fileType === "pdf" ? "5" : "4"}>
                      No uploads yet.
                    </td>
                  </tr>
                ) : (
                  uploadRecords.map((record, idx) => (
                    <tr key={idx} className="border-b hover:bg-gray-50 border-gray-200">
                      <td className="py-4 px-4">{record.fileName}</td>
                      <td className="py-4 px-4">{record.fileType}</td>
                      {fileType === "pdf" && (
                        <td className="py-4 px-4">
                          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-medium">
                            {record.subject}
                          </span>
                        </td>
                      )}
                      <td className="py-4 px-4">{record.time}</td>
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

export default UploadCoursePage;
