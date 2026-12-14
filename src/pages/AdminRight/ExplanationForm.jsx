// src/pages/AdminRight/ExplanationForm.jsx
// "Add Subtopic / Update Subtopic" form
import React from "react";
import { generateTable, getSafeImageUrl, getSafeAudioUrl } from "./helpers";

export default function ExplanationForm({ ctx }) {
  const {
    selectedSubtopic,
    subTitle, setSubTitle, subDesc, setSubDesc,
    subtopicTableRows, setSubtopicTableRows,
    subtopicTableCols, setSubtopicTableCols,
    subtopicTableData, setSubtopicTableData,
    showSubtopicMatches, setShowSubtopicMatches,
    subtopicTableEditable, setSubtopicTableEditable,
    tags, setTags, tagInput, setTagInput,
    subjectName, selectedUnit, selectedSubTopicUnit,
    subtopicImages, setSubtopicImages,
    isRecording, handleStartRecording, handleStopRecording, recordingTime,
    currentQuestion, setCurrentQuestion,
    recordedVoiceFiles, setRecordedVoiceFiles,
    uploadedVoiceFiles, setUploadedVoiceFiles,
    editSelecetedSubUnit, handleDeleteServerAudio,
    toastMessage,
    handleUpdateSubtopic, handleAddChildSubtopic, handleAddSubtopic,
    resetExplanationForm,
  } = ctx;

  return (
    <div className="explanation-form">
      <h4>
        {selectedSubtopic ? "Add Child Subtopic" : "Add Subtopic"}
      </h4>
      <input
        type="text"
        placeholder="Subtopic title"
        value={subTitle}
        onChange={(e) => setSubTitle(e.target.value)}
      />
      <textarea
        placeholder={`Subtopic description (supports automatic formatting):

• Start lines with * or - for bullet points
1. Start with numbers for ordered lists
# For headings
**bold text** or __italic text__

Or just write a paragraph normally.`}
        rows={8}
        value={subDesc}
        onChange={(e) => setSubDesc(e.target.value)}
        style={{
          width: '100%',
          padding: '12px',
          border: '1px solid #ddd',
          borderRadius: '6px',
          fontSize: '14px',
          lineHeight: '1.6',
          fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
          resize: 'vertical',
          whiteSpace: 'pre-wrap'
        }}
        onKeyDown={(e) => {
          // Auto-format on Enter
          if (e.key === 'Enter') {
            const textarea = e.target;
            const cursorPos = textarea.selectionStart;
            const textBefore = subDesc.substring(0, cursorPos);
            const lastLine = textBefore.split('\n').pop();

            // Auto-continue bullet points
            if (lastLine.match(/^[*-]\s/)) {
              e.preventDefault();
              const newText = subDesc.substring(0, cursorPos) + '\n* ' + subDesc.substring(cursorPos);
              setSubDesc(newText);

              // Move cursor after bullet
              setTimeout(() => {
                textarea.selectionStart = textarea.selectionEnd = cursorPos + 3;
              }, 0);
            }
            // Auto-continue numbered lists
            else if (lastLine.match(/^\d+\.\s/)) {
              e.preventDefault();
              const match = lastLine.match(/^(\d+)\./);
              if (match) {
                const nextNum = parseInt(match[1]) + 1;
                const newText = subDesc.substring(0, cursorPos) + `\n${nextNum}. ` + subDesc.substring(cursorPos);
                setSubDesc(newText);

                setTimeout(() => {
                  textarea.selectionStart = textarea.selectionEnd = cursorPos + (nextNum.toString().length) + 3;
                }, 0);
              }
            }
          }
        }}
      />

      <div style={{ marginTop: '8px', fontSize: '12px', color: '#666' }}>
        <strong>Live Preview:</strong>
        <div style={{
          marginTop: '5px',
          padding: '10px',
          background: '#f9f9f9',
          border: '1px solid #eee',
          borderRadius: '4px',
          minHeight: '50px',
          whiteSpace: 'pre-wrap'
        }}>
          {subDesc.split('\n').map((line, i) => {
            if (line.match(/^[*-]\s/)) {
              return <div key={i} style={{ marginLeft: '20px' }}>• {line.substring(2)}</div>;
            } else if (line.match(/^\d+\.\s/)) {
              const match = line.match(/^(\d+)\.\s(.*)/);
              return <div key={i} style={{ marginLeft: '20px' }}>{match[1]}. {match[2]}</div>;
            } else if (line.match(/^#\s/)) {
              return <div key={i} style={{ fontWeight: 'bold', fontSize: '16px' }}>{line.substring(2)}</div>;
            } else {
              return <div key={i}>{line}</div>;
            }
          })}
        </div>
      </div>

      {/* Table Controls for Subtopic */}
      <div style={{ marginTop: "15px", padding: "10px", border: "1px solid #ddd", borderRadius: "4px" }}>
        <h5>Match Table (Optional)</h5>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
          <div>
            <label>Rows: </label>
            <input
              type="number"
              min="1"
              max="10"
              value={subtopicTableRows}
              onChange={(e) => {
                const rows = parseInt(e.target.value);
                setSubtopicTableRows(rows);
                if (showSubtopicMatches) {
                  const newTable = generateTable(rows, subtopicTableCols);
                  setSubtopicTableData(newTable);
                }
              }}
              style={{ width: "50px", marginLeft: "5px" }}
              disabled={showSubtopicMatches && !subtopicTableEditable}
            />
          </div>

          <div>
            <label>Cols: </label>
            <input
              type="number"
              min="1"
              max="10"
              value={subtopicTableCols}
              onChange={(e) => {
                const cols = parseInt(e.target.value);
                setSubtopicTableCols(cols);
                if (showSubtopicMatches) {
                  const newTable = generateTable(subtopicTableRows, cols);
                  setSubtopicTableData(newTable);
                }
              }}
              style={{ width: "50px", marginLeft: "5px" }}
              disabled={showSubtopicMatches && !subtopicTableEditable}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setShowSubtopicMatches(!showSubtopicMatches);
              if (!showSubtopicMatches) {
                const newTable = generateTable(subtopicTableRows, subtopicTableCols);
                setSubtopicTableData(newTable);
                setSubtopicTableEditable(true);
              }
            }}
            style={{
              padding: "6px 12px",
              background: showSubtopicMatches ? "#dc3545" : "#28a745",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer"
            }}
          >
            {showSubtopicMatches ? "Remove Table" : "Add Match Table"}
          </button>

          {showSubtopicMatches && (
            <button
              type="button"
              onClick={() => setSubtopicTableEditable(!subtopicTableEditable)}
              style={{
                padding: "6px 12px",
                background: subtopicTableEditable ? "#ffc107" : "#17a2b8",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer"
              }}
            >
              {subtopicTableEditable ? "Lock Table" : "Edit Table"}
            </button>
          )}
        </div>

        {/* Table Display/Editor */}
        {showSubtopicMatches && subtopicTableData.length > 0 && (
          <div style={{ overflowX: "auto", marginTop: "10px" }}>
            <table
              border="1"
              style={{
                borderCollapse: "collapse",
                width: "100%",
                backgroundColor: "#f8f9fa"
              }}
            >
              <tbody>
                {subtopicTableData.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.map((cell, colIndex) => (
                      <td
                        key={colIndex}
                        style={{
                          padding: "8px",
                          border: "1px solid #dee2e6",
                          minWidth: "80px"
                        }}
                      >
                        {subtopicTableEditable ? (
                          <input
                            type="text"
                            value={cell}
                            onChange={(e) => {
                              const newTable = [...subtopicTableData];
                              newTable[rowIndex][colIndex] = e.target.value;
                              setSubtopicTableData(newTable);
                            }}
                            style={{
                              width: "100%",
                              padding: "4px",
                              border: "1px solid #ced4da",
                              borderRadius: "3px"
                            }}
                            placeholder={`Row ${rowIndex + 1}, Col ${colIndex + 1}`}
                          />
                        ) : (
                          <div style={{ padding: "8px", minHeight: "20px" }}>
                            {cell || `Row ${rowIndex + 1}, Col ${colIndex + 1}`}
                          </div>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ marginTop: "10px", fontSize: "12px", color: "#6c757d" }}>
              <small>
                💡 Use this table for matching exercises, comparison tables, or organized data.
                {subtopicTableEditable && " Click 'Lock Table' when finished editing."}
              </small>
            </div>
          </div>
        )}
      </div>

      {/* Tag Input Section - Add after description textarea */}
      <div style={{ marginTop: '15px' }}>
        <h5>Tags & Keywords</h5>

        {/* Display Current Subject, Lesson, Subtopic for Context */}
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
            placeholder="Add a tag (e.g., 'physics', 'formula', 'theory')"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && tagInput.trim()) {
                e.preventDefault();
                if (!tags.includes(tagInput.trim())) {
                  setTags([...tags, tagInput.trim()]);
                }
                setTagInput('');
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
              if (tagInput.trim() && !tags.includes(tagInput.trim())) {
                setTags([...tags, tagInput.trim()]);
                setTagInput('');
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

        {/* Display tags */}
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
          {tags.length === 0 ? (
            <span style={{ color: '#999', fontStyle: 'italic' }}>
              No tags added yet. Add tags to help categorize this subtopic.
            </span>
          ) : (
            tags.map((tag, index) => (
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
                    setTags(tags.filter((_, i) => i !== index));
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

        {/* Tag suggestions with Subject, Lesson, Subtopic names */}
        <div style={{
          marginTop: '8px',
          fontSize: '12px',
          color: '#666'
        }}>
          <strong>Quick Add Tags:</strong>
          <div style={{
            display: 'flex',
            gap: '5px',
            flexWrap: 'wrap',
            marginTop: '5px'
          }}>
            {/* Subject Name Button */}
            {subjectName && (
              <button
                type="button"
                onClick={() => {
                  if (!tags.includes(subjectName)) {
                    setTags([...tags, subjectName]);
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                + {subjectName}
              </button>
            )}

            {/* Lesson Name Button (only first part before slash) */}
            {selectedUnit && (
              <button
                type="button"
                onClick={() => {
                  const cleanLessonName = selectedUnit.split('/')[0];
                  if (!tags.includes(cleanLessonName)) {
                    setTags([...tags, cleanLessonName]);
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#28a745',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                + {selectedUnit.split('/')[0]}
              </button>
            )}

            {/* Subtopic Name Button */}
            {selectedSubTopicUnit?.unitName && (
              <button
                type="button"
                onClick={() => {
                  if (!tags.includes(selectedSubTopicUnit.unitName)) {
                    setTags([...tags, selectedSubTopicUnit.unitName]);
                  }
                }}
                style={{
                  padding: '2px 8px',
                  background: '#ffc107',
                  color: '#333',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '11px',
                  cursor: 'pointer'
                }}
              >
                + {selectedSubTopicUnit.unitName}
              </button>
            )}

            {/* Separator and common suggestions */}
            <span style={{ color: '#ccc', margin: '0 4px' }}>|</span>

            {['formula', 'theory', 'example', 'definition', 'practice', 'concept', 'diagram', 'calculation'].map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  if (!tags.includes(suggestion)) {
                    setTags([...tags, suggestion]);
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
      {/* ✅ Add Description Button */}
      <button
        type="button"
        onClick={() => {
          document.getElementById("imageInput").click(); // open file picker manually
        }}
        style={{
          padding: "8px 12px",
          borderRadius: "6px",
          background: "#28a745",
          color: "white",
          border: "none",
          cursor: "pointer",
        }}
      >
        ➕ Add Images
      </button>
      {/* ✅ Hidden input for multiple images */}
      <input
        id="imageInput"
        type="file"
        accept="image/*"
        multiple
        style={{ display: "none" }}
        onChange={(e) => {
          const files = Array.from(e.target.files);
          // ✅ FIXED: Directly set the File objects
          setSubtopicImages(prev => [...prev, ...files]);
          e.target.value = ""; // reset so user can re-select same files
        }}
      />
      {/* ✅ FIXED: Use subtopicImages instead of currentQuestion.image */}
      {subtopicImages && subtopicImages.length > 0 && (
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginTop: "10px",
          }}
        >
          {subtopicImages.map((img, idx) => {
            const imgSrc = getSafeImageUrl(img);
            return imgSrc ? (
              <div key={idx} style={{ position: "relative" }}>
                <img
                  src={imgSrc}
                  alt={`upload-preview-${idx}`}
                  width="120"
                  height="120"
                  style={{ objectFit: "cover", borderRadius: 6 }}
                />
                <button
                  type="button"
                  onClick={() =>
                    // ✅ FIXED: Remove from subtopicImages instead of currentQuestion
                    setSubtopicImages(prev => prev.filter((_, i) => i !== idx))
                  }
                  style={{
                    position: "absolute",
                    top: "4px",
                    right: "4px",
                    background: "black",
                    color: "white",
                    border: "none",
                    borderRadius: "50%",
                    width: "20px",
                    height: "20px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "12px",
                    lineHeight: "1",
                    padding: "0",
                  }}
                >
                  ✕
                </button>
              </div>
            ) : null;
          })}
        </div>
      )}
      {/* Record Audio */}
      <div className="recordaudio">
        <h5>Record Audio</h5>
        {/* 🎙️ Record / Stop Buttons */}
        {isRecording ? (
          <>
            <button onClick={handleStopRecording}>
              Stop Recording
            </button>
            <span style={{ fontWeight: "bold", marginLeft: "10px" }}>
              Recording:{" "}
              {String(Math.floor(recordingTime / 60)).padStart(
                2,
                "0"
              )}
              :{String(recordingTime % 60).padStart(2, "0")}
            </span>
          </>
        ) : (
          <button onClick={handleStartRecording}>Record Audio</button>
        )}
        {Array.isArray(currentQuestion?.audio) &&
          currentQuestion.audio.length > 0 && (
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                marginTop: "10px",
              }}
            >
              {currentQuestion.audio.map((audio, index) => {
                const audioSrc = getSafeAudioUrl(audio);
                {
                  /* ✅ Use the global function */
                }
                return audioSrc ? (
                  <li key={index} style={{ marginTop: "10px" }}>
                    <audio controls src={audioSrc} />
                    <button
                      className="remove-button"
                      onClick={() =>
                        setCurrentQuestion((prev) => ({
                          ...prev,
                          audio: prev.audio.filter(
                            (_, i) => i !== index
                          ),
                        }))
                      }
                    >
                      Remove
                    </button>
                  </li>
                ) : null;
              })}
            </ul>
          )}
        {/* 🎙️ Newly Recorded Audios */}
        {recordedVoiceFiles.map((file, index) => {
          const audioSrc = getSafeAudioUrl(file); // Use the same safe function
          return audioSrc ? (
            <li key={index} style={{ marginTop: "10px" }}>
              <audio controls src={audioSrc} />
              <button
                className="remove-button"
                onClick={() =>
                  setRecordedVoiceFiles((prev) =>
                    prev.filter((_, i) => i !== index)
                  )
                }
              >
                Remove
              </button>
            </li>
          ) : null;
        })}
      </div>
      {/* Upload Audio */}
      <div style={{ marginTop: "20px" }}>
        <h5>Upload Audio</h5>
        <input
          type="file"
          accept=".mp3,.wav,.flac,.aac,.m4a"
          multiple
          // In your uploaded audio handling:
          onChange={(e) => {
            const files = Array.from(e.target.files);
            const validTypes = [
              "audio/mpeg",
              "audio/wav",
              "audio/flac",
              "audio/aac",
              "audio/x-m4a",
              "audio/mp4",
            ];
            const validFiles = files.filter((file) =>
              validTypes.includes(file.type)
            );
            if (validFiles.length < files.length) {
              alert("Some files were skipped. Only supported formats are allowed.");
            }
            // ✅ FIXED: Directly set File objects
            setUploadedVoiceFiles((prev) => [...prev, ...validFiles]);
            e.target.value = "";
          }}
        />

        {((selectedSubTopicUnit &&
          selectedSubTopicUnit.audioFileId?.length > 0) ||
          uploadedVoiceFiles.length > 0) && (
            <ul style={{ listStyle: "none", padding: 0 }}>
              {/* Show audio files from backend (already uploaded) */}
              {editSelecetedSubUnit === "value" &&
                selectedSubTopicUnit.audioFileId?.map((id, index) => (
                  <li key={index} style={{ marginTop: "10px" }}>
                    <audio controls src={id} />
                    <button
                      className="remove-button"
                      onClick={() => handleDeleteServerAudio(id)}
                    >
                      Delete
                    </button>
                    {/* Optional: Add a delete button for server audio if you want */}
                  </li>
                ))}

              {/* Show newly selected files before upload */}
              {uploadedVoiceFiles.map((file, index) => {
                const audioSrc = getSafeAudioUrl(file);
                return audioSrc ? (
                  <li
                    key={`local-${index}`}
                    style={{ marginTop: "10px" }}
                  >
                    <audio controls src={audioSrc} />
                    <button
                      className="remove-button"
                      onClick={() =>
                        setUploadedVoiceFiles((prev) =>
                          prev.filter((_, i) => i !== index)
                        )
                      }
                    >
                      Remove
                    </button>
                  </li>
                ) : null;
              })}
            </ul>
          )}
      </div>
      <div>
        {toastMessage && (
          <div
            style={{
              position: "fixed",
              top: "20px",
              right: "20px",
              backgroundColor: "#4caf50",
              color: "white",
              padding: "12px 20px",
              borderRadius: "8px",
              boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
              zIndex: 9999,
              fontWeight: "bold",
              transition: "opacity 0.5s ease-in-out",
            }}
          >
            {toastMessage}
          </div>
        )}
      </div>
      <div className="action-buttons">
        <button
          type="button" // ✅ Prevents form submission
          onClick={(e) => {
            e.preventDefault(); // Extra safety
            if (editSelecetedSubUnit) {
              handleUpdateSubtopic();
            } else if (selectedSubtopic) {
              handleAddChildSubtopic(selectedSubtopic, e);
            } else {
              handleAddSubtopic(e);
            }
          }}
        >
          {editSelecetedSubUnit
            ? "Update Subtopic"
            : selectedSubtopic
              ? "Add Child Subtopic"
              : "Add Subtopic"}
        </button>

        <button
          type="button" // ✅ Prevents form submission
          onClick={() => {
            if (isRecording) {
              alert("Stop recording first before adding a subtopic.");
              return;
            }
            resetExplanationForm();
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}