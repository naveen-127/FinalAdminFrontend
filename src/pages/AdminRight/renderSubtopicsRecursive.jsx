// src/pages/AdminRight/renderSubtopicsRecursive.jsx
import React from "react";

const renderSubtopicsRecursive = (subtopics, setSelectedSubtopic, depth = 0) => {
  return subtopics.map((sub, idx) => (
    <li
      key={`${sub.title}-${idx}`}
      style={{ marginTop: "5px", marginLeft: `${depth * 10}px` }}
    >
      <span
        onClick={() => setSelectedSubtopic(sub)}
        style={{ cursor: "pointer" }}
      >
        📘 {sub.title}
      </span>
      {sub.children && sub.children.length > 0 && (
        <ul style={{ marginLeft: "15px" }}>
          {renderSubtopicsRecursive(sub.children, setSelectedSubtopic, depth + 1)}
        </ul>
      )}
    </li>
  ));
};

export default renderSubtopicsRecursive;