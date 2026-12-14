// src/pages/AdminRight/RightPanel.jsx
import React from "react";
import SubtopicPreview from "./SubtopicPreview";
import TestPreview from "./TestPreview";
import ExplanationForm from "./ExplanationForm";
import TestForm from "./TestForm";

export default function RightPanel({ ctx }) {
  const {
    selectedUnit,
    setShowExplanationForm, setShowTestForm,
    selectedSubTopicUnit,
    setSelectedTest, setTestName, setCurrentQuestion,
    setQuestions, setEditingTestIndex,
    selectedTest,
    audio, AudioComponent,
    showExplanationForm, showTestForm,
  } = ctx;

  return (
    <div className="right-panel">
      <div className="explanation-box">
        <h4>Description / Test</h4>
        {selectedUnit && (
          <h3 style={{ color: "#333", margin: "10px 0" }}>
            Selected Lesson: {selectedUnit}
          </h3>
        )}
        <div className="explanation-buttons">
          <button
            onClick={() => {
              setShowExplanationForm(true);
              setShowTestForm(false);
            }}
          >
            Add Content
          </button>
          {selectedSubTopicUnit && selectedSubTopicUnit.test && (
            <button
              onClick={() => {
                if (!selectedUnit) {
                  alert("Please select a lesson before adding a test.");
                  return;
                }
                setShowTestForm(true);
                setShowExplanationForm(false);
                setSelectedTest(true);
                setTestName("");
                setCurrentQuestion({
                  text: "",
                  image: null,
                  options: [
                    { text: "", image: null },
                    { text: "", image: null },
                    { text: "", image: null },
                    { text: "", image: null },
                  ],
                  correctIndex: null,
                  explanation: "",
                });
                setQuestions([]);
                setEditingTestIndex(null);
              }}
            >
              Add Test
            </button>
          )}
        </div>

        {selectedSubTopicUnit && !selectedSubTopicUnit.standard && (
          <SubtopicPreview ctx={ctx} />
        )}

        {selectedTest && <TestPreview ctx={ctx} />}

        {audio?.map((a) => (
          <AudioComponent key={a.id} data={a} />
        ))}

        {showExplanationForm && <ExplanationForm ctx={ctx} />}

        {/* TEST FORM */}
        {showTestForm && <TestForm ctx={ctx} />}
      </div>
    </div>
  );
}