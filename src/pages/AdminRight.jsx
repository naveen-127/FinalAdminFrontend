import React from "react";
import { Navigate } from "react-router-dom";
import parse from "html-react-parser";
import "katex/dist/katex.min.css";
import { FaCheckCircle } from "react-icons/fa";
import "./AdminRight.css";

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
    currentLanguage,
  } = s;

  return (
    <div className="adminright-container">
      <h2 className="title">
        You are in:
        {examTitle && ` ${examTitle} -`}
        {subjectName && ` ${subjectName}`}
        {standard && ` (Standard ${standard})`}
      </h2>

      <div className="language-toggle-container" style={{ margin: '15px 0', display: 'flex', gap: '10px' }}>
        <button
          onClick={() => handleLanguageChange('en')}
          style={{
            padding: '8px 16px',
            borderRadius: '4px',
            border: '1px solid #007bff',
            backgroundColor: currentLanguage === 'en' ? '#007bff' : 'white',
            color: currentLanguage === 'en' ? 'white' : '#007bff',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          English
        </button>
        <button
          onClick={() => handleLanguageChange('ta')}
          style={{
            padding: '8px 16px',
            borderRadius: '4px',
            border: '1px solid #007bff',
            backgroundColor: currentLanguage === 'ta' ? '#007bff' : 'white',
            color: currentLanguage === 'ta' ? 'white' : '#007bff',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          தமிழ் (Tamil)
        </button>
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