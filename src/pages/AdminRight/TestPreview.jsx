// src/pages/AdminRight/TestPreview.jsx
// "Test Preview" box (shown when a test is selected)
import React, { useState } from "react";
import { parseTextWithFormulas } from "../../utils/renderMathText";

export default function TestPreview({ ctx }) {
  const { selectedTest, handleEditTest, handleDeleteQuestion } = ctx;
  const [isBusy, setIsBusy] = useState(false);

  // all questions of the selected test
  const allQuestions =
    selectedTest.questionsList || selectedTest.questions || [];

  const onEditQuestion = (idx) => {
    handleEditTest(selectedTest, idx);
    // bring the edit form into view
    setTimeout(() => {
      document
        .querySelector(".test-form")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 300);
  };

  const onDeleteQuestion = async (idx) => {
    try {
      setIsBusy(true);
      await handleDeleteQuestion(selectedTest, idx);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="test-detail-box" style={{ marginTop: "20px" }}>
      <h4>🧾 Test Preview</h4>
      <p>
        <strong>Name:</strong>{" "}
        {selectedTest.testName || selectedTest.name}
      </p>
      <p>
        <strong>Pass Percentage:</strong>{" "}
        {selectedTest.marks || selectedTest.passPercentage}%
      </p>

      <p>
        <strong>Total Questions:</strong>{" "}
        <span
          style={{
            background: "#e8f5e9",
            color: "#2e7d32",
            padding: "2px 10px",
            borderRadius: "12px",
            fontWeight: "bold",
          }}
        >
          {allQuestions.length}
        </span>
      </p>

      {selectedTest.tags && selectedTest.tags.length > 0 && (
        <div style={{ marginTop: '10px' }}>
          <strong>Tags:</strong>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginTop: '5px'
          }}>
            {selectedTest.tags.map((tag, index) => (
              <span
                key={index}
                style={{
                  background: '#e3f2fd',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '13px',
                  color: '#1976d2'
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      )}

      <h5 style={{ marginTop: "15px" }}>
        <strong>Questions ({allQuestions.length}):</strong>
      </h5>

      <ol>
        {allQuestions.map((q, idx) => {
          // ✅ Safely get question images - only string URLs
          const questionImages = (q.questionImages || []).filter(
            (img) =>
              img &&
              typeof img === "string" &&
              img !== "NO_QUESTION_IMAGE"
          );

          // ✅ Safely get solution images - only string URLs
          const solutionImages = (q.solutionImages || []).filter(
            (img) =>
              img &&
              typeof img === "string" &&
              img !== "NO_SOLUTION_IMAGE"
          );

          // ✅ Safely get options
          const options = [
            {
              text: q.option1 || "",
              image:
                q.option1Image &&
                  typeof q.option1Image === "string" &&
                  q.option1Image !== "NO_OPTION_IMAGE"
                  ? q.option1Image
                  : null,
            },
            {
              text: q.option2 || "",
              image:
                q.option2Image &&
                  typeof q.option2Image === "string" &&
                  q.option2Image !== "NO_OPTION_IMAGE"
                  ? q.option2Image
                  : null,
            },
            {
              text: q.option3 || "",
              image:
                q.option3Image &&
                  typeof q.option3Image === "string" &&
                  q.option3Image !== "NO_OPTION_IMAGE"
                  ? q.option3Image
                  : null,
            },
            {
              text: q.option4 || "",
              image:
                q.option4Image &&
                  typeof q.option4Image === "string" &&
                  q.option4Image !== "NO_OPTION_IMAGE"
                  ? q.option4Image
                  : null,
            },
          ];

          const correctIndex =
            typeof q.correctIndex === "number" ? q.correctIndex : 0;

          // ✅ Get table data
          const tableData =
            Array.isArray(q.tableData) && q.tableData.length
              ? q.tableData
              : [];

          return (
            <li
              key={idx}
              style={{
                marginBottom: "25px",
                background: "#fff",
                border: "1px solid #ddd",
                borderRadius: "10px",
                padding: "15px",
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
              }}
            >
              {/* Per-question Edit / Delete */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "16px",
                  marginBottom: "8px",
                }}
              >
                <button
                  type="button"
                  className="edit-btn"
                  disabled={isBusy}
                  onClick={() => onEditQuestion(idx)}
                  title={`Edit Q${idx + 1}`}
                >
                  ✏️ Edit Q{idx + 1}
                </button>

                <button
                  type="button"
                  className="delete-btn"
                  disabled={isBusy}
                  onClick={() => onDeleteQuestion(idx)}
                  title={`Delete Q${idx + 1}`}
                >
                  🗑️ Delete Q{idx + 1}
                </button>
              </div>

              {/* Question */}
              <p>
                <strong>Q{idx + 1}.</strong>{" "}
                {parseTextWithFormulas(q.question || q.text || "")}
              </p>

              {/* Question Images */}
              {questionImages.length > 0 && (
                <div style={{ marginBottom: "12px" }}>
                  <h5>Question Images:</h5>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    {questionImages.map((url, i) => (
                      <img
                        key={i}
                        src={url}
                        alt={`question-${i}`}
                        style={{
                          width: "150px",
                          height: "auto",
                          maxHeight: "150px",
                          borderRadius: "4px",
                          objectFit: "cover",
                          border: "1px solid #ccc",
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Match Table */}
              {tableData.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <h5>Match Table:</h5>
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      border: "1px solid #ccc",
                      background: "#fafafa",
                    }}
                  >
                    <tbody>
                      {tableData.map((row, rIdx) => (
                        <tr key={rIdx}>
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              style={{
                                border: "1px solid #ccc",
                                padding: "6px",
                                textAlign: "center",
                              }}
                            >
                              {parseTextWithFormulas(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Options */}
              <div style={{ marginTop: "10px" }}>
                <h5>Options:</h5>
                <ul style={{ listStyle: "none", padding: 0 }}>
                  {options.map((opt, i) => {
                    const isCorrect = i === correctIndex;
                    return (
                      <li
                        key={i}
                        style={{
                          marginBottom: "8px",
                          background: isCorrect
                            ? "#e8f9e9"
                            : "#f9f9f9",
                          border: isCorrect
                            ? "1px solid #7ed957"
                            : "1px solid #ddd",
                          borderRadius: "6px",
                          padding: "8px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                        }}
                      >
                        <span>
                          {isCorrect && "✅"}{" "}
                          {parseTextWithFormulas(opt.text || "")}
                        </span>
                        {opt.image && (
                          <img
                            src={opt.image}
                            alt={`option-${i}`}
                            style={{
                              width: "120px",
                              height: "auto",
                              maxHeight: "120px",
                              borderRadius: "4px",
                              objectFit: "cover",
                              border: "1px solid #ccc",
                            }}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Explanation */}
              {q.explanation && (
                <div style={{ marginTop: "10px" }}>
                  <strong>Explanation:</strong>{" "}
                  {parseTextWithFormulas(q.explanation)}
                </div>
              )}

              {/* Solution Images */}
              {solutionImages.length > 0 && (
                <div style={{ marginBottom: "12px" }}>
                  <h5>Solution Images:</h5>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                    }}
                  >
                    {solutionImages.map((url, i) => (
                      <img
                        key={i}
                        src={url}
                        alt={`solution-${i}`}
                        style={{
                          width: "150px",
                          height: "auto",
                          maxHeight: "150px",
                          borderRadius: "4px",
                          objectFit: "cover",
                          border: "1px solid #ccc",
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {q.tags && q.tags.length > 0 && (
                <div style={{ marginTop: '8px' }}>
                  <small style={{ color: '#666', fontSize: '12px' }}>
                    <strong>Question Tags:</strong>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                      {q.tags.map((tag, tagIdx) => (
                        <span
                          key={tagIdx}
                          style={{
                            background: '#e3f2fd',
                            padding: '2px 6px',
                            borderRadius: '12px',
                            fontSize: '10px',
                            color: '#1976d2'
                          }}
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </small>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}