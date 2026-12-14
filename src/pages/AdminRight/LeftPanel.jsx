// src/pages/AdminRight/LeftPanel.jsx
import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import UnitTree from "./UnitTree";
import renderSubtopicsRecursive from "./renderSubtopicsRecursive";

export default function LeftPanel({ ctx }) {
  const {
    editingLessonIndex, newUnit, setNewUnit,
    handleAddheadUnit, editHeadUnit,
    unitData, currentUnits,
    handleEditLesson, handleDeleteLesson,
    unitSelection, selectedUnit,
    lessonSubtopicsMap, setSelectedSubtopic,
    lessonTestsMap,
    setSelectedTest, setShowTestForm, setShowExplanationForm,
    navigate, location,
  } = ctx;

  return (
    <div className="left-panel">
      <h3>
        {editingLessonIndex !== null ? "Edit Lesson" : "Add New Lesson"}
      </h3>
      <input
        type="text"
        placeholder="Enter lesson name"
        value={newUnit}
        onChange={(e) => setNewUnit(e.target.value)}
      />
      <button onClick={handleAddheadUnit}>
        {editingLessonIndex !== null || editHeadUnit !== ""
          ? "Update Lesson"
          : "Add Lesson"}
      </button>
      <div className="bottom-box">
        <h3>All Lessons</h3>
        <h4>Select Lesson</h4>
        <div>
          {unitData && <UnitTree ctx={ctx} units={unitData} />}
          {currentUnits.map((unit, index) => (
            <button key={index}>{unit.unitName}</button>
          ))}
        </div>
        {currentUnits.map((unit, index) => (
          <React.Fragment key={index}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                margin: "8px 0",
              }}
            >
              <button
                className="lesson-btn"
                onClick={() => {
                  unitSelection(unit);
                }}
              >
                📚 {unit}
              </button>
              <button
                className="icon-btn"
                onClick={() => handleEditLesson(index)}
                title="Edit"
              >
                <Pencil size={18} />
              </button>
              <button
                className="icon-btn"
                onClick={() => handleDeleteLesson(index)}
                title="Delete"
              >
                <Trash2 size={18} />
              </button>
            </div>

            {/* Subtopics */}
            {selectedUnit === unit &&
              lessonSubtopicsMap[unit]?.length > 0 && (
                <ul
                  style={{
                    marginLeft: "20px",
                    marginTop: "5px",
                    color: "blue",
                  }}
                >
                  {renderSubtopicsRecursive(lessonSubtopicsMap[unit], setSelectedSubtopic)}
                </ul>
              )}
            {/* Tests */}
            {selectedUnit === unit && lessonTestsMap[unit]?.length > 0 && (
              <ul
                style={{
                  marginLeft: "20px",
                  marginTop: "5px",
                  color: "green",
                }}
              >
                {lessonTestsMap[unit].map((test, idx) => (
                  <li
                    key={`test-${idx}`}
                    onClick={() => {
                      console.log(
                        "🎯 Selected test from lessonTestsMap:",
                        test
                      );
                      // Use the actual test data structure
                      const frontendTest = {
                        name: test.name || test.testName,
                        testName: test.testName || test.name,
                        marks: test.marks || test.passPercentage,
                        passPercentage: test.marks || test.passPercentage,
                        questionsList:
                          test.questionsList || test.questions || [],
                        questions:
                          test.questionsList || test.questions || [],
                      };

                      setSelectedTest(frontendTest);
                      console.log("✅ Set selectedTest to:", frontendTest);
                      setShowTestForm(false);
                      setShowExplanationForm(false);
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    📝 {test.name || test.testName}
                  </li>
                ))}
              </ul>
            )}
          </React.Fragment>
        ))}
      </div>
      <button onClick={() => {
        // Store the state in sessionStorage
        sessionStorage.setItem('adminReturnState', JSON.stringify({
          returnToCard: true,
          cardId: location.state?.cardId,
          mode: location.state?.courseName || location.state?.mode,
          timestamp: Date.now()
        }));

        // Navigate
        navigate("/adminhome");
      }}>
        Back to Admin Home
      </button>
    </div>
  );
}