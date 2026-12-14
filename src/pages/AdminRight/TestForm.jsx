// src/pages/AdminRight/TestForm.jsx
// "Test Settings / Add Question" form
import React from "react";
import { generateTable, getSafeImageUrl } from "./helpers";

export default function TestForm({ ctx }) {
  const {
    testName, setTestName,
    passPercentage, setPassPercentage,
    testTags, setTestTags, testTagInput, setTestTagInput,
    currentQuestion, setCurrentQuestion, emptyQuestion,
    questionTags, setQuestionTags, questionTagInput, setQuestionTagInput,
    subjectName, selectedUnit, selectedSubTopicUnit,
    setQuestions, setEditingQuestionIndex, setFormData,
    editingQuestionIndex, questions, setSelectedUnit,
    editingTestIndex, setEditingTestIndex,
    oldQuestionForDeletion, setOldQuestionForDeletion,
    handleUpdateTest, handleSaveTest, resetTestForm,
    showTestForm,
  } = ctx;

  return (
    <div className="test-form">
      <h4>Test Settings</h4>

      {/* Test Name */}
      <input
        type="text"
        placeholder="Test Name"
        value={testName}
        onChange={(e) => setTestName(e.target.value)}
        required
      />

      {/* Pass Percentage */}
      <input
        type="number"
        placeholder="Pass Percentage"
        min="1"
        max="100"
        value={passPercentage}
        onChange={(e) => setPassPercentage(e.target.value)}
      />


      {/* 🔥 NEW: Test Tags Section */}
      <div style={{ marginTop: '15px' }}>
        <h5>Test Tags & Categories</h5>
        <div style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '10px'
        }}>
          <input
            type="text"
            placeholder="Add a tag (e.g., 'difficult', 'mcq', 'practice', 'exam')"
            value={testTagInput}
            onChange={(e) => setTestTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && testTagInput.trim()) {
                e.preventDefault();
                if (!testTags.includes(testTagInput.trim())) {
                  setTestTags([...testTags, testTagInput.trim()]);
                }
                setTestTagInput('');
              }
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              border: '1px solid #ddd',
              borderRadius: '4px'
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (testTagInput.trim() && !testTags.includes(testTagInput.trim())) {
                setTestTags([...testTags, testTagInput.trim()]);
                setTestTagInput('');
              }
            }}
            style={{
              padding: '8px 16px',
              background: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Add Tag
          </button>
        </div>

        {/* Display test tags */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          minHeight: '40px',
          padding: '8px',
          border: '1px solid #eee',
          borderRadius: '4px',
          background: '#f9f9f9'
        }}>
          {testTags.length === 0 ? (
            <span style={{ color: '#999', fontStyle: 'italic' }}>
              No tags added yet. Add tags to help categorize this test.
            </span>
          ) : (
            testTags.map((tag, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: '#e3f2fd',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  fontSize: '14px'
                }}
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => {
                    setTestTags(testTags.filter((_, i) => i !== index));
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#666',
                    cursor: 'pointer',
                    fontSize: '16px',
                    padding: '0',
                    width: '20px',
                    height: '20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        {/* Test tag suggestions */}
        <div style={{
          marginTop: '8px',
          fontSize: '12px',
          color: '#666'
        }}>
          <strong>Common Test Tags:</strong>
          <div style={{
            display: 'flex',
            gap: '5px',
            flexWrap: 'wrap',
            marginTop: '5px'
          }}>
            {['mcq', 'difficult', 'easy', 'practice', 'exam', 'quiz', 'concept', 'calculation', 'theory', 'application'].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  if (!testTags.includes(suggestion)) {
                    setTestTags([...testTags, suggestion]);
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#f0f0f0',
                  border: '1px solid #ddd',
                  borderRadius: '12px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                + {suggestion}
              </button>
            ))}
          </div>
        </div>
      </div>

      <h4>Add Question</h4>

      {/* Question Text */}
      <input
        type="text"
        placeholder="Question"
        value={currentQuestion.text}
        onChange={(e) =>
          setCurrentQuestion((q) => ({ ...q, text: e.target.value }))
        }
      />

      {/* Question Tags Section - Add this after the question text input */}
      <div style={{ marginTop: '15px', marginBottom: '15px' }}>
        <h6>Question Tags & Keywords</h6>

        {/* Display Current Subject, Lesson, Subtopic */}
        <div style={{
          marginBottom: '12px',
          padding: '8px 12px',
          background: '#f0f7ff',
          borderRadius: '6px',
          borderLeft: '3px solid #2196f3',
          fontSize: '13px'
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
            {subjectName && (
              <span>📚 <strong>Subject:</strong> {subjectName}</span>
            )}
            {selectedUnit && (
              <span>📖 <strong>Lesson:</strong> {selectedUnit.split('/')[0]}</span>
            )}
            {selectedSubTopicUnit?.unitName && (
              <span>📝 <strong>Subtopic:</strong> {selectedSubTopicUnit.unitName}</span>
            )}
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '10px',
          marginBottom: '10px'
        }}>
          <input
            type="text"
            placeholder="Add question tag (e.g., 'algebra', 'geometry', 'difficult', 'tricky')"
            value={questionTagInput}
            onChange={(e) => setQuestionTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && questionTagInput.trim()) {
                e.preventDefault();
                if (!questionTags.includes(questionTagInput.trim())) {
                  const newTags = [...questionTags, questionTagInput.trim()];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({
                    ...prev,
                    tags: newTags
                  }));
                }
                setQuestionTagInput('');
              }
            }}
            style={{
              flex: 1,
              padding: '6px 10px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (questionTagInput.trim() && !questionTags.includes(questionTagInput.trim())) {
                const newTags = [...questionTags, questionTagInput.trim()];
                setQuestionTags(newTags);
                setCurrentQuestion(prev => ({
                  ...prev,
                  tags: newTags
                }));
                setQuestionTagInput('');
              }
            }}
            style={{
              padding: '6px 12px',
              background: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Add Tag
          </button>
        </div>

        {/* Display question tags */}
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '6px',
          minHeight: '30px',
          padding: '6px',
          border: '1px solid #eee',
          borderRadius: '4px',
          background: '#f5f5f5'
        }}>
          {questionTags.length === 0 ? (
            <span style={{ color: '#999', fontStyle: 'italic', fontSize: '12px' }}>
              No question tags added yet. Tags help categorize individual questions.
            </span>
          ) : (
            questionTags.map((tag, index) => (
              <div
                key={index}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: '#e9ecef',
                  padding: '2px 8px',
                  borderRadius: '15px',
                  fontSize: '12px'
                }}
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => {
                    const newTags = questionTags.filter((_, i) => i !== index);
                    setQuestionTags(newTags);
                    setCurrentQuestion(prev => ({
                      ...prev,
                      tags: newTags
                    }));
                  }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#666',
                    cursor: 'pointer',
                    fontSize: '14px',
                    padding: '0',
                    width: '16px',
                    height: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>

        {/* Question tag suggestions */}
        <div style={{
          marginTop: '8px',
          fontSize: '11px',
          color: '#666'
        }}>
          <strong>Quick Add Tags:</strong>
          <div style={{
            display: 'flex',
            gap: '4px',
            flexWrap: 'wrap',
            marginTop: '5px'
          }}>
            {/* Subject Name */}
            {subjectName && (
              <button
                type="button"
                onClick={() => {
                  if (!questionTags.includes(subjectName)) {
                    const newTags = [...questionTags, subjectName];
                    setQuestionTags(newTags);
                    setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '10px',
                  cursor: 'pointer'
                }}
              >
                + {subjectName}
              </button>
            )}

            {/* Lesson Name - only the first part before slash */}
            {selectedUnit && (
              <button
                type="button"
                onClick={() => {
                  const cleanLessonName = selectedUnit.split('/')[0];
                  if (!questionTags.includes(cleanLessonName)) {
                    const newTags = [...questionTags, cleanLessonName];
                    setQuestionTags(newTags);
                    setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '10px',
                  cursor: 'pointer'
                }}
              >
                + {selectedUnit.split('/')[0]}
              </button>
            )}

            {/* Subtopic Name */}
            {selectedSubTopicUnit?.unitName && (
              <button
                type="button"
                onClick={() => {
                  if (!questionTags.includes(selectedSubTopicUnit.unitName)) {
                    const newTags = [...questionTags, selectedSubTopicUnit.unitName];
                    setQuestionTags(newTags);
                    setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#ffc107',
                  color: '#333',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '10px',
                  cursor: 'pointer'
                }}
              >
                + {selectedSubTopicUnit.unitName}
              </button>
            )}

            {/* Separator */}
            <span style={{ color: '#ccc', margin: '0 2px' }}>|</span>

            {/* Formula Button */}
            <button
              type="button"
              onClick={() => {
                if (!questionTags.includes('formula')) {
                  const newTags = [...questionTags, 'formula'];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                }
              }}
              style={{
                padding: '2px 8px',
                background: '#17a2b8',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              + Formula
            </button>

            {/* Equation Button */}
            <button
              type="button"
              onClick={() => {
                if (!questionTags.includes('equation')) {
                  const newTags = [...questionTags, 'equation'];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                }
              }}
              style={{
                padding: '2px 8px',
                background: '#20c997',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              + Equation
            </button>

            {/* Additional common suggestions */}
            <button
              type="button"
              onClick={() => {
                if (!questionTags.includes('theory')) {
                  const newTags = [...questionTags, 'theory'];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                }
              }}
              style={{
                padding: '2px 8px',
                background: '#000000',
                border: '1px solid #ddd',
                borderRadius: '12px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              + theory
            </button>

            <button
              type="button"
              onClick={() => {
                if (!questionTags.includes('practice')) {
                  const newTags = [...questionTags, 'practice'];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                }
              }}
              style={{
                padding: '2px 8px',
                background: '#000000',
                border: '1px solid #ddd',
                borderRadius: '12px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              + practice
            </button>

            {/* Additional common suggestions - ADD "Problem" here */}
            <button
              type="button"
              onClick={() => {
                if (!questionTags.includes('problem')) {
                  const newTags = [...questionTags, 'problem'];
                  setQuestionTags(newTags);
                  setCurrentQuestion(prev => ({ ...prev, tags: newTags }));
                }
              }}
              style={{
                padding: '2px 8px',
                background: '#000000',
                border: '1px solid #ddd',
                borderRadius: '12px',
                fontSize: '10px',
                cursor: 'pointer'
              }}
            >
              + Problem
            </button>
          </div>
        </div>
      </div>

      <div style={{ marginTop: "0.5rem" }}>
        <button
          type="button"
          onClick={() =>
            setCurrentQuestion((q) => ({
              ...q,
              showQuestionInput: true,
            }))
          }
        >
          Question Images
        </button>
        {currentQuestion.showQuestionInput && (
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = Array.from(e.target.files);
              setCurrentQuestion((q) => ({
                ...q,
                questionImages: [
                  ...(q.questionImages || []),
                  ...files,
                ],
              }));
            }}
            style={{ marginTop: "0.5rem" }}
          />
        )}
        {currentQuestion.questionImages && currentQuestion.questionImages.length > 0 && (
          <div
            style={{
              marginTop: "1rem",
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {currentQuestion.questionImages.map((img, index) => {
              const imgSrc = getSafeImageUrl(img);
              return imgSrc ? (
                <div
                  key={index}
                  style={{
                    position: "relative",
                    display: "inline-block",
                  }}
                >
                  <img
                    src={imgSrc}
                    alt={`question-${index}`}
                    width={100}
                    style={{
                      border: "1px solid #ccc",
                      borderRadius: "6px",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      // Remove the image at the specific index
                      setCurrentQuestion((q) => ({
                        ...q,
                        questionImages: q.questionImages.filter((_, i) => i !== index),
                      }));
                    }}
                    style={{
                      position: "absolute",
                      top: "-8px",
                      right: "-8px",
                      background: "#ff4444",
                      color: "white",
                      border: "none",
                      borderRadius: "50%",
                      width: "24px",
                      height: "24px",
                      cursor: "pointer",
                      fontSize: "14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                    }}
                    title="Remove image"
                  >
                    ×
                  </button>
                </div>
              ) : null;
            })}
          </div>
        )}

        {/* Table Data */}
        <input
          type="number"
          min="1"
          max="10"
          value={currentQuestion.rows}
          onChange={(e) =>
            setCurrentQuestion((q) => ({
              ...q,
              rows: parseInt(e.target.value),
            }))
          }
          style={{ marginLeft: "1rem", width: "50px" }}
        />
        <span> Rows </span>
        <input
          type="number"
          min="1"
          max="10"
          value={currentQuestion.cols}
          onChange={(e) =>
            setCurrentQuestion((q) => ({
              ...q,
              cols: parseInt(e.target.value),
            }))
          }
          style={{ marginLeft: "0.5rem", width: "50px" }}
        />
        <span> Cols </span>
        <button
          type="button"
          onClick={() =>
            setCurrentQuestion((q) => ({
              ...q,
              showMatches: true,
              tableData: generateTable(q.rows, q.cols),
              tableEditable: true,
            }))
          }
          style={{ marginLeft: "0.5rem" }}
        >
          Add Matches
        </button>
      </div>
      {currentQuestion.showMatches && (
        <div style={{ marginTop: "1rem" }}>
          <button
            type="button"
            onClick={() =>
              setCurrentQuestion((q) => ({
                ...q,
                tableEditable: !q.tableEditable,
              }))
            }
          >
            {currentQuestion.tableEditable
              ? "Lock Table"
              : "Edit Table"}
          </button>

          <table
            border="1"
            style={{
              marginTop: "0.5rem",
              borderCollapse: "collapse",
            }}
          >
            <tbody>
              {currentQuestion.tableData.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, colIndex) => (
                    <td
                      key={colIndex}
                      style={{
                        width: 80,
                        height: 40,
                        textAlign: "center",
                        padding: "4px",
                      }}
                    >
                      {currentQuestion.tableEditable ? (
                        <input
                          type="text"
                          value={cell}
                          onChange={(e) => {
                            const newTable =
                              currentQuestion.tableData.map(
                                (r, rIdx) =>
                                  rIdx === rowIndex
                                    ? r.map((c, cIdx) =>
                                      cIdx === colIndex
                                        ? e.target.value
                                        : c
                                    )
                                    : r
                              );
                            setCurrentQuestion((q) => ({
                              ...q,
                              tableData: newTable,
                            }));
                          }}
                          style={{ width: "100%" }}
                        />
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Options */}
      <h5>Options</h5>
      {currentQuestion.options.map((opt, idx) => {
        const optionImageSrc = getSafeImageUrl(opt.image);
        return (
          <div key={idx} className="option-row">
            <input
              type="radio"
              name="correct"
              checked={currentQuestion.correctIndex === idx}
              onChange={() =>
                setCurrentQuestion((q) => ({
                  ...q,
                  correctIndex: idx,
                }))
              }
            />
            <input
              type="text"
              placeholder={`Option ${idx + 1}`}
              value={opt.text}
              onChange={(e) => {
                const newOpts = [...currentQuestion.options];
                newOpts[idx] = e.target.value;
                setCurrentQuestion((q) => ({
                  ...q,
                  options: newOpts,
                }));
              }}
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  const newOpts = [...currentQuestion.options];
                  newOpts[idx] = { ...newOpts[idx], image: file };
                  setCurrentQuestion((q) => ({
                    ...q,
                    options: newOpts,
                  }));
                }
              }}
            />
            {optionImageSrc && (
              <img
                src={optionImageSrc}
                alt={`Option ${idx + 1} Preview`}
                style={{ width: "100px", marginLeft: "10px" }}
              />
            )}
          </div>
        );
      })}

      {/* Explanation */}
      <textarea
        placeholder="Explain the correct answer"
        rows={3}
        value={currentQuestion.explanation || ""}
        onChange={(e) =>
          setCurrentQuestion((q) => ({
            ...q,
            explanation: e.target.value,
          }))
        }
      />

      {/* Solution Image */}
      <button
        type="button"
        onClick={() =>
          setCurrentQuestion((q) => ({
            ...q,
            showSolutionInput: true,
          }))
        }
      >
        Solution Image
      </button>
      {currentQuestion.showSolutionInput && (
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            const files = Array.from(e.target.files);
            setCurrentQuestion((q) => ({
              ...q,
              solutionImages: [...(q.solutionImages || []), ...files],
            }));
          }}
          style={{ marginTop: "0.5rem" }}
        />
      )}
      {currentQuestion.solutionImages &&
        currentQuestion.solutionImages.length > 0 && (
          <div
            style={{
              marginTop: "0.5rem",
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {currentQuestion.solutionImages.map((img, index) => {
              const imgSrc = getSafeImageUrl(img);
              return imgSrc ? (
                <img
                  key={index}
                  src={imgSrc}
                  alt={`solution-${index}`}
                  width={100}
                  style={{
                    border: "1px solid #ccc",
                    borderRadius: "6px",
                  }}
                />
              ) : null;
            })}
          </div>
        )}

      <button
        onClick={() => {
          // 1️⃣ Add the current question to the array
          setQuestions((prev) => [...prev, { ...currentQuestion }]);

          // 2️⃣ Reset everything using emptyQuestion
          setCurrentQuestion({ ...emptyQuestion });

          // 3️⃣ Clear editing index
          setEditingQuestionIndex(null);

          // 4️⃣ Clear form data question list
          setFormData((prevForm) => ({
            ...prevForm,
            questionsList: [],
          }));

          // 5️⃣ Clear file inputs (images)
          const fileInputs =
            document.querySelectorAll('input[type="file"]');
          fileInputs.forEach((input) => (input.value = ""));

          // 6️⃣ Optional feedback
          alert("✅ Question added and all fields reset!");
        }}
      >
        Add Question
      </button>
      {editingQuestionIndex !== null && (
        <button
          onClick={() => {
            setEditingQuestionIndex(null);
            setCurrentQuestion({ ...emptyQuestion });
          }}
          style={{ marginLeft: "10px" }}
        >
          Cancel Edit
        </button>
      )}

      {Array.isArray(questions) && questions.length > 0 && (
        <ol>
          {questions.map((q, idx) => {
            const imageSrc = getSafeImageUrl(q.image);
            return (
              <li key={idx} style={{ marginBottom: "10px" }}>
                <div>
                  {q.text && <strong>{q.text}</strong>}
                  {imageSrc && (
                    <div>
                      <img
                        src={imageSrc}
                        alt="Question"
                        style={{
                          maxWidth: "150px",
                          display: "block",
                          marginTop: "5px",
                        }}
                      />
                    </div>
                  )}
                </div>
                <div style={{ marginTop: "5px" }}>
                  <button
                    onClick={() => {
                      // Prefill currentQuestion safely
                      setCurrentQuestion({
                        text: q.text || "",
                        questionImages: q.questionImages || [],
                        options: Array.isArray(q.options)
                          ? q.options.map((opt) => ({
                            text:
                              typeof opt === "string"
                                ? opt
                                : opt?.text || "",
                            image:
                              typeof opt === "object" && opt?.image
                                ? opt.image
                                : null,
                          }))
                          : [
                            { text: "", image: null },
                            { text: "", image: null },
                            { text: "", image: null },
                            { text: "", image: null },
                          ],
                        correctIndex:
                          typeof q.correctIndex === "number"
                            ? q.correctIndex
                            : null,
                        explanation: q.explanation || "",
                        solutionImages: q.solutionImages || [],
                        rows: q.rows || 0,
                        cols: q.cols || 0,
                        tableData: q.tableData || [],
                        showMatches: q.showMatches || false,
                        tableEditable: q.tableEditable ?? false,
                        showQuestionInput: false,
                        showSolutionInput: false,
                      });
                      setEditingQuestionIndex(idx);
                    }}
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => {
                      const confirmed = window.confirm(
                        "Are you sure You want to Delete this whole unit?"
                      );
                      if (!confirmed) return;

                      const updatedQuestions = questions.filter(
                        (_, i) => i !== idx
                      );
                      setQuestions(updatedQuestions);

                      if (editingQuestionIndex === idx) {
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
                        setEditingQuestionIndex(null);
                      }
                    }}
                    style={{ marginLeft: "10px" }}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
      {showTestForm && (
        <div className="action-buttons">
          <button
            type="button" // ✅ Prevents form submission
            onClick={() => {
              const isEditMode = editingTestIndex !== null && oldQuestionForDeletion;

              if (isEditMode) {
                handleUpdateTest();
              } else {
                handleSaveTest();
              }
            }}
          >
            {editingTestIndex !== null && oldQuestionForDeletion
              ? "Update Test"
              : "Save Test"}
          </button>

          <button
            type="button" // ✅ Prevents form submission
            onClick={() => {
              resetTestForm();
              setEditingTestIndex(null);
              setOldQuestionForDeletion("");
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}