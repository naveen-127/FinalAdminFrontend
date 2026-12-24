import React, { useState } from "react";
import "katex/dist/katex.min.css";
import "./AdminRight.css";
import { API_BASE_URL } from "../config";

import useAdminRightState from "./AdminRight/useAdminRightState";
import useAdminRightData from "./AdminRight/useAdminRightData";
import useAdminRightEffects from "./AdminRight/useAdminRightEffects";
import useMoveHandlers from "./AdminRight/useMoveHandlers";
import useVideoHandlers from "./AdminRight/useVideoHandlers";
import useUnitHandlers from "./AdminRight/useUnitHandlers";
import useSubtopicHandlers from "./AdminRight/useSubtopicHandlers";
import useTestHandlers from "./AdminRight/useTestHandlers";

import LeftPanel from "./AdminRight/LeftPanel";
import RightPanel from "./AdminRight/RightPanel";

const AdminRight = () => {
  // 1. all state
  const s = useAdminRightState();

  // 2. data loading (getAllData, session check, AI-return effects)
  const data = useAdminRightData(s);
  const { getAllData, handleLanguageChange } = data;

  // 3. housekeeping effects
  const effects = useAdminRightEffects(s);

  // 4. handlers
  const move = useMoveHandlers(s, getAllData);
  const video = useVideoHandlers(s);
  const unit = useUnitHandlers(s, getAllData);
  const subtopic = useSubtopicHandlers(s, getAllData);
  const test = useTestHandlers(s, getAllData);

  // everything the child components may need
  const ctx = {
    ...s,
    ...data,
    ...effects,
    ...move,
    ...video,
    ...unit,
    ...subtopic,
    ...test,
  };

  const {
    examTitle, subjectName, standard,
    currentLanguage, courseName, targetSubject,
  } = s;

  // ---------------- Excel import ----------------
  const [isImporting, setIsImporting] = useState(false);

  const sendExcel = async (file, dryRun) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("dbname", courseName);
    fd.append("subjectName", targetSubject);      // collection (Physics / Physics_ta)
    fd.append("subjectFilter", subjectName);      // only Excel rows of this subject
    // previous-year lessons are stored without a standard
    if (standard && !subjectName?.includes("Previous Questions")) fd.append("standard", standard);
    fd.append("language", currentLanguage === "ta" ? "Tamil" : "English");
    fd.append("dryRun", dryRun);

    const res = await fetch(`${API_BASE_URL}/importQuestionsExcel`, {
      method: "POST",
      credentials: "include",
      body: fd,
    });
    const json = await res.json();
    if (!res.ok || json.status === "error") {
      throw new Error(json.message || `HTTP ${res.status}`);
    }
    return json;
  };

  const handleExcelImport = async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // allow picking the same file again
    if (!file) return;

    try {
      setIsImporting(true);

      // Step 1: preview only (nothing is saved)
      const preview = await sendExcel(file, true);

      let msg =
        `Subject: ${subjectName}\n` +
        `Questions in Excel for this subject: ${preview.rowsRead}\n` +
        `Matched to existing lessons: ${preview.matched}\n` +
        `Will be added: ${preview.toAdd}` +
        (preview.duplicates ? `   (duplicates skipped: ${preview.duplicates})` : "") +
        `\n\n${(preview.plan || []).join("\n")}`;

      if (preview.notFound && preview.notFound.length > 0) {
        msg +=
          `\n\n⚠️ LESSON NOT FOUND (these will NOT be imported):\n` +
          preview.notFound.join("\n");
      }
      if (preview.skipped && preview.skipped.length > 0) {
        msg +=
          `\n\nSkipped (${preview.skipped.length}):\n` +
          preview.skipped.slice(0, 10).join("\n");
      }

      if (preview.toAdd === 0) {
        alert(msg + "\n\nNothing to import.");
        return;
      }

      const ok = window.confirm(msg + "\n\nImport these questions now?");
      if (!ok) return;

      // Step 2: real import
      const result = await sendExcel(file, false);
      alert(
        `✅ Import done.\nAdded: ${result.added}\n` +
          `Duplicates skipped: ${result.duplicates}\n` +
          `Lessons not found: ${(result.notFound || []).length}`
      );
      getAllData(); // refresh the lessons tree
    } catch (err) {
      console.error("Excel import failed:", err);
      alert(`❌ Import failed: ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  // ---------------- English -> Tamil ----------------
  const [translateStatus, setTranslateStatus] = useState("");

  const callTranslate = async (dryRun) => {
    const params = new URLSearchParams({
      dbname: courseName,
      subjectName,
      dryRun,
      limit: 1, // one lesson per request, so it does not time out easily
    });
    const res = await fetch(`${API_BASE_URL}/translateToTamil?${params}`, {
      method: "POST",
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || `HTTP ${res.status}`);
    return json;
  };

  const handleTranslate = async () => {
    try {
      setTranslateStatus("Checking...");
      const preview = await callTranslate(true);
      if (preview.remaining === 0) {
        alert("All lessons are already in Tamil.");
        return;
      }
      const ok = window.confirm(
        `Translate ${preview.remaining} of ${preview.totalLessons} lessons to Tamil?\n` +
          `About ${preview.characters.toLocaleString()} characters.`
      );
      if (!ok) return;

      let left = preview.remaining;
      while (left > 0) {
        setTranslateStatus(`Translating... ${left} lessons left`);
        const result = await callTranslate(false);
        left = result.remaining;
      }
      alert("✅ Translation done. Click the Tamil button to check.");
    } catch (err) {
      console.error("Translation failed:", err);
      alert(`❌ Translation stopped: ${err.message}\nClick again to continue.`);
    } finally {
      setTranslateStatus("");
    }
  };

  return (
    <div className="adminright-container">
      <h2 className="title">
        You are in:
        {examTitle && ` ${examTitle} -`}
        {subjectName && ` ${subjectName}`}
        {standard && ` (Standard ${standard})`}
      </h2>

      <div className="language-toggle-container" style={{ margin: "15px 0", display: "flex", gap: "10px" }}>
        {[["en", "English"], ["ta", "தமிழ் (Tamil)"]].map(([code, label]) => (
          <button
            key={code}
            onClick={() => handleLanguageChange(code)}
            style={{
              padding: "8px 16px",
              borderRadius: "4px",
              border: "1px solid #007bff",
              backgroundColor: currentLanguage === code ? "#007bff" : "white",
              color: currentLanguage === code ? "white" : "#007bff",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            {label}
          </button>
        ))}

        {currentLanguage === "en" && subjectName?.includes("Previous Questions") && (
          <button onClick={handleTranslate} disabled={!!translateStatus}>
            {translateStatus || "🌐 Convert to Tamil"}
          </button>
        )}
      </div>

      {/* Excel question import */}
      <div
        style={{
          margin: "10px 0 15px 0",
          padding: "10px 12px",
          border: "1px dashed #28a745",
          borderRadius: "6px",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <strong>📥 Import {subjectName} questions from Excel (.xlsx):</strong>
        <input type="file" accept=".xlsx" disabled={isImporting} onChange={handleExcelImport} />
        {isImporting && <span>⏳ Please wait...</span>}
      </div>

      <div className="adminright-grid">
        <LeftPanel ctx={ctx} />
        {/* Right Panel */}
        <RightPanel ctx={ctx} />
      </div>
    </div>
  );
};

export default AdminRight;