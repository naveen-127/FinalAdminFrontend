// src/pages/AdminRight/UnitTree.jsx
// The lessons / subtopics tree shown in the left panel (was renderUnitTree)
import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { findRootOfUnit } from "./helpers";

export default function UnitTree({ ctx, units, parentPath = "" }) {
  const {
    selectedSubTopicUnit,
    handleUnitClick,
    handleMoveLesson, handleMoveSubtopic, handleMoveTest,
    isMoving, movingItem,
    handleEditHeadLesson, handleDeleteHeadLesson,
    expandedUnits, unitData,
    setSelectedTest, setFirstClicked, setLastClicked, setSelectedSubTopicUnit,
    setShowTestForm, setShowExplanationForm,
  } = ctx;

  // ✅ SAFE CHECK: Prevent "map is not a function" error
  if (!Array.isArray(units) || units.length === 0) {
    return (
      <div style={{ padding: "10px", color: "#666", fontStyle: "italic" }}>
        No units available
      </div>
    );
  }

  return (
    <ul style={{ listStyleType: "none", paddingLeft: "10px" }}>
      {units.map((unit, index) => {
        const currentPath = parentPath
          ? `${parentPath}/${unit.unitName}`
          : unit.unitName;
        const unitId = unit.id || unit._id;
        const selectedId = selectedSubTopicUnit?.id || selectedSubTopicUnit?._id;
        const isSelected = !!selectedId && unitId === selectedId;

        return (
          <li key={unit.id || currentPath}>
            <div style={{ cursor: "pointer", userSelect: "none" }}>
              <div
                style={{ display: "flex", alignItems: "center", gap: "10px" }}
              >
                <div style={{ marginBottom: "0px" }}>
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <div style={{ flexGrow: 1 }}>
                      <button
                        data-unit-id={unitId}
                        className={`${unit.standard ? "lesson-btn" : "none"} ${
                          isSelected ? "selected-unit" : ""
                        }`}
                        style={{
                          padding: unit.standard ? "0" : "2px 6px",
                          margin: unit.standard ? "0" : "0px",
                          color: unit.standard ? undefined : "blue",
                          display: "flex",
                          justifyContent: "flex-end",
                          alignItems: "center",
                          width: "100%",
                        }}
                        onClick={() => handleUnitClick(unit, currentPath)}
                      >
                        📚 {unit.unitName}
                      </button>
                    </div>

                    {unit.standard && (
                      <>
                        <div style={{ display: "flex", alignItems: "center", marginLeft: "5px" }}>
                          <button
                            className="move-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveLesson(unit, "up");
                            }}
                            title="Move Lesson Up"
                            disabled={isMoving && movingItem?.id === unit.id || index === 0}
                            style={{
                              marginLeft: "2px",
                              opacity: index === 0 ? 0.5 : 1,
                              cursor: index === 0 ? "not-allowed" : "pointer",
                              fontSize: "12px",
                              padding: "2px 5px",
                              background: "#f0f0f0",
                              border: "1px solid #ddd",
                              borderRadius: "3px"
                            }}
                          >
                            ⬆️
                          </button>
                          <button
                            className="move-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMoveLesson(unit, "down");
                            }}
                            title="Move Lesson Down"
                            disabled={isMoving && movingItem?.id === unit.id || index === units.length - 1}
                            style={{
                              marginLeft: "2px",
                              opacity: index === units.length - 1 ? 0.5 : 1,
                              cursor: index === units.length - 1 ? "not-allowed" : "pointer",
                              fontSize: "12px",
                              padding: "2px 5px",
                              background: "#f0f0f0",
                              border: "1px solid #ddd",
                              borderRadius: "3px"
                            }}
                          >
                            ⬇️
                          </button>
                        </div>
                      </>
                    )}

                    {/* MOVE BUTTONS FOR SUBTOPICS (non-head units) */}
                    {!unit.standard && (
                      <div style={{ display: "flex", alignItems: "center", marginLeft: "5px" }}>
                        <button
                          className="move-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveSubtopic(unit, "up");
                          }}
                          title="Move Up"
                          disabled={isMoving && movingItem?.id === unit.id || index === 0}
                          style={{
                            marginLeft: "2px",
                            opacity: index === 0 ? 0.5 : 1,
                            cursor: index === 0 ? "not-allowed" : "pointer",
                            fontSize: "12px",
                            padding: "2px 5px",
                            background: "#f0f0f0",
                            border: "1px solid #ddd",
                            borderRadius: "3px"
                          }}
                        >
                          ⬆️
                        </button>
                        <button
                          className="move-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveSubtopic(unit, "down");
                          }}
                          title="Move Down"
                          disabled={isMoving && movingItem?.id === unit.id || index === units.length - 1}
                          style={{
                            marginLeft: "2px",
                            opacity: index === units.length - 1 ? 0.5 : 1,
                            cursor: index === units.length - 1 ? "not-allowed" : "pointer",
                            fontSize: "12px",
                            padding: "2px 5px",
                            background: "#f0f0f0",
                            border: "1px solid #ddd",
                            borderRadius: "3px"
                          }}
                        >
                          ⬇️
                        </button>
                      </div>
                    )}

                    {unit.standard && (
                      <>
                        <button
                          className="icon-btn"
                          onClick={() => handleEditHeadLesson(unit.unitName)}
                          title="Edit"
                          style={{ marginLeft: "5px" }}
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          className="icon-btn"
                          onClick={() =>
                            handleDeleteHeadLesson(unit.unitName)
                          }
                          title="Delete"
                          style={{ marginLeft: "5px" }}
                        >
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-start",
                    }}
                  >
                    {expandedUnits[currentPath] &&
                      unit.test &&
                      Array.isArray(unit.test) &&
                      unit.test.map((test, idx) => {
                        // Check multiple conditions to identify lessons
                        const isLesson = unit.isLesson ||
                          unit.unitLevel === 0 ||
                          unit.level === 0 ||
                          (unit.parentId === null || unit.parentId === undefined) ||
                          (unitData && findRootOfUnit(unit.id, unitData) === unit.id);

                        return (
                          <div key={idx} style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "2px" }}>
                            <button
                              onClick={() => {
                                console.log("🎯 Selected test from backend:", test);

                                const frontendTest = {
                                  name: test.testName,
                                  testName: test.testName,
                                  marks: test.marks,
                                  passPercentage: test.marks,
                                  questionsList: test.questionsList || [],
                                  questions: test.questionsList || [],
                                  unitName: unit.unitName,
                                };

                                setSelectedTest(frontendTest);

                                console.log(
                                  "✅ Set selectedTest and selectedUnit:",
                                  frontendTest,
                                  unit.unitName
                                );

                                const rootId = findRootOfUnit(unit.id, unitData);
                                setFirstClicked(rootId);
                                setLastClicked(unit.id);
                                setSelectedSubTopicUnit(unit);

                                setShowTestForm(false);
                                setShowExplanationForm(false);
                              }}
                              style={{
                                padding: "0px",
                                marginLeft: "0px",
                                background: "none",
                                color: "blue",
                                textAlign: "left"
                              }}
                            >
                             📝 {test.testName} {isLesson ? "- Assessment" : ""} ({(test.questionsList || []).length})
                            </button>

                            {/* TEST MOVE BUTTONS */}
                            <div style={{ display: "flex", alignItems: "center" }}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveTest(test, "up");
                                }}
                                title="Move Test Up"
                                disabled={isMoving && movingItem?.testName === test.testName || idx === 0}
                                style={{
                                  fontSize: "10px",
                                  padding: "1px 4px",
                                  opacity: idx === 0 ? 0.5 : 1,
                                  cursor: idx === 0 ? "not-allowed" : "pointer",
                                  background: "#f0f0f0",
                                  border: "1px solid #ddd",
                                  borderRadius: "3px",
                                  marginLeft: "5px"
                                }}
                              >
                                ⬆️
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleMoveTest(test, "down");
                                }}
                                title="Move Test Down"
                                disabled={isMoving && movingItem?.testName === test.testName || idx === unit.test.length - 1}
                                style={{
                                  fontSize: "10px",
                                  padding: "1px 4px",
                                  opacity: idx === unit.test.length - 1 ? 0.5 : 1,
                                  cursor: idx === unit.test.length - 1 ? "not-allowed" : "pointer",
                                  background: "#f0f0f0",
                                  border: "1px solid #ddd",
                                  borderRadius: "3px",
                                  marginLeft: "2px"
                                }}
                              >
                                ⬇️
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {unit.units && unit.units.length > 0 && (
                <span style={{ marginLeft: "0px", color: "gray" }}>
                  {expandedUnits[currentPath]}
                </span>
              )}
            </div>

            {unit.units &&
              Array.isArray(unit.units) &&
              unit.units.length > 0 &&
              expandedUnits[currentPath] && (
                <UnitTree ctx={ctx} units={unit.units} parentPath={currentPath} />
              )}
          </li>
        );
      })}
    </ul>
  );
}