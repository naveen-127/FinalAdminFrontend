// src/pages/AdminRight/SubtopicPreview.jsx
// "Subtopic Preview" box (shown when a subtopic is selected)
import React from "react";
import { Pencil, Trash2 } from "lucide-react";
import { parseTextWithFormulas } from "../../utils/renderMathText";

export default function SubtopicPreview({ ctx }) {
  const {
    selectedSubTopicUnit,
    selectedSubTopicUnitAudio,
    videoFileInputRef, handleVideoFileSelected,
    isUploadingVideo, videoUploadProgress,
    handleRenameVideo, handleDeleteAiVideo, handleGenerateAIVideo,
    handleSetEditSelecetedSubUnit, selectedSubUnit,
    handleDeleteSubtopicReal,
  } = ctx;

  return (
    <div className="subtopic-detail-box" style={{ marginTop: "20px" }}>
      <h4>Subtopic Preview</h4>
      <p>
        <strong>Title:</strong> {selectedSubTopicUnit.unitName}
      </p>
      {selectedSubTopicUnit.explanation && (
        <div style={{ marginTop: '10px' }}>
          <p><strong>Original Description:</strong></p>
          <div style={{
            padding: '10px',
            background: '#f5f5f5',
            borderLeft: '3px solid #ccc',
            borderRadius: '4px',
            marginTop: '5px'
          }}>
            {parseTextWithFormulas(selectedSubTopicUnit.explanation)}
          </div>
        </div>
      )}

      {selectedSubTopicUnit.customDescription && (
        <div style={{ marginTop: '15px', padding: '10px', border: '2px solid #4CAF50', borderRadius: '8px', background: '#f0f9f0' }}>
          <p>
            <strong style={{ color: '#2e7d32', fontSize: '16px' }}>
              ✨ Ai Page Description:
            </strong>
          </p>
          <div style={{
            padding: '12px',
            background: '#e8f5e9',
            borderLeft: '4px solid #4CAF50',
            borderRadius: '4px',
            marginTop: '8px'
          }}>
            {parseTextWithFormulas(selectedSubTopicUnit.customDescription)}
          </div>

          <div style={{ marginTop: '10px', fontSize: '13px', color: '#666' }}>
            <span>📝 <em>This description was customized for the AI video</em></span>
          </div>
        </div>
      )}
      {/* Tags Display in Preview */}
      {selectedSubTopicUnit.tags && selectedSubTopicUnit.tags.length > 0 && (
        <div style={{ marginTop: '10px' }}>
          <strong>Tags:</strong>
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px',
            marginTop: '5px'
          }}>
            {selectedSubTopicUnit.tags.map((tag, index) => (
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

      {/* Audio Section */}
      <div style={{ paddingLeft: "2px", marginBottom: "12px" }}>
        <h5>Audio:</h5>
        {selectedSubTopicUnitAudio &&
          Array.isArray(selectedSubTopicUnitAudio) &&
          selectedSubTopicUnitAudio.length > 0 ? (
          selectedSubTopicUnitAudio.map((id, index) => {
            const fileName = id.split("/").pop();
            return (
              <div key={index} style={{ marginBottom: "8px" }}>
                <div style={{ marginBottom: "4px", fontWeight: "bold" }}>
                  {fileName}
                </div>
                <audio controls src={id} />
              </div>
            );
          })
        ) : (
          <p>No audio files</p>
        )}
      </div>

      {/* Image Section */}
      <div style={{ paddingLeft: "2px", marginBottom: "12px" }}>
        <h5>Images:</h5>
        {selectedSubTopicUnit.imageUrls &&
          Array.isArray(selectedSubTopicUnit.imageUrls) &&
          selectedSubTopicUnit.imageUrls.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {selectedSubTopicUnit.imageUrls.map((url, idx) => (
              <img
                key={idx}
                src={url}
                alt={`Subtopic image ${idx + 1}`}
                style={{
                  width: "150px",
                  height: "auto",
                  borderRadius: "4px",
                  objectFit: "cover",
                }}
              />
            ))}
          </div>
        ) : (
          <p>No images</p>
        )}
      </div>

      {/* Table Display in Preview */}
      {selectedSubTopicUnit.showMatches && selectedSubTopicUnit.tableData &&
        selectedSubTopicUnit.tableData.length > 0 && (
          <div style={{ marginTop: "15px" }}>
            <h5>Match Table:</h5>
            <div style={{ overflowX: "auto" }}>
              <table
                border="1"
                style={{
                  borderCollapse: "collapse",
                  width: "100%",
                  backgroundColor: "#f8f9fa",
                  marginTop: "8px"
                }}
              >
                <tbody>
                  {selectedSubTopicUnit.tableData.map((row, rowIndex) => (
                    <tr key={rowIndex}>
                      {row.map((cell, colIndex) => (
                        <td
                          key={colIndex}
                          style={{
                            padding: "8px",
                            border: "1px solid #dee2e6",
                            textAlign: "center",
                            minWidth: "80px"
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
          </div>
        )}

      {/* Hidden file input for desktop video upload */}
      <input
        ref={videoFileInputRef}
        type="file"
        accept="video/*"
        style={{ display: "none" }}
        onChange={handleVideoFileSelected}
      />

      <div style={{ paddingLeft: "2px", marginBottom: "12px" }}>
        <h5>AI Generated Video:</h5>

        {isUploadingVideo && (
          <div style={{ margin: "10px 0", maxWidth: "500px" }}>
            <div style={{ fontSize: "13px", marginBottom: "4px" }}>
              ⏳ Uploading... {videoUploadProgress}%
            </div>
            <div style={{ background: "#e0e0e0", borderRadius: "6px", height: "10px" }}>
              <div
                style={{
                  width: `${videoUploadProgress}%`,
                  height: "100%",
                  background: "#28a745",
                  borderRadius: "6px",
                  transition: "width 0.2s",
                }}
              />
            </div>
          </div>
        )}

        {selectedSubTopicUnit.aiVideoUrl ? (
          <div>
            <video
              key={selectedSubTopicUnit.aiVideoUrl}
              controls
              src={selectedSubTopicUnit.aiVideoUrl}
              style={{ width: "100%", maxWidth: "500px", borderRadius: "8px", marginBottom: "10px" }}
            >
              Your browser does not support the video tag.
            </video>

            <div style={{ display: "flex", gap: "10px", marginTop: "10px", flexWrap: "wrap" }}>
              <a
                href={selectedSubTopicUnit.aiVideoUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ padding: "8px 12px", backgroundColor: "#007bff", color: "white", textDecoration: "none", borderRadius: "4px", fontSize: "14px" }}
              >
                🔗 Open Video
              </a>

              <button
                onClick={() => {
                  navigator.clipboard.writeText(selectedSubTopicUnit.aiVideoUrl);
                  alert("Video URL copied to clipboard!");
                }}
                style={{ padding: "8px 12px", backgroundColor: "#28a745", color: "white", border: "none", borderRadius: "4px", fontSize: "14px", cursor: "pointer" }}
              >
                📋 Copy URL
              </button>

              <button
                onClick={handleRenameVideo}
                style={{ padding: "8px 12px", backgroundColor: "#ffc107", color: "#212529", border: "none", borderRadius: "4px", fontSize: "14px", cursor: "pointer" }}
              >
                ✏️ Rename Video File
              </button>

              {/* NEW: Replace */}
              <button
                disabled={isUploadingVideo}
                onClick={() => videoFileInputRef.current?.click()}
                style={{ padding: "8px 12px", backgroundColor: "#6f42c1", color: "white", border: "none", borderRadius: "4px", fontSize: "14px", cursor: isUploadingVideo ? "not-allowed" : "pointer", opacity: isUploadingVideo ? 0.6 : 1 }}
              >
                🔄 Replace Video
              </button>

              {/* NEW: Delete */}
              <button
                disabled={isUploadingVideo}
                onClick={handleDeleteAiVideo}
                style={{ padding: "8px 12px", backgroundColor: "#dc3545", color: "white", border: "none", borderRadius: "4px", fontSize: "14px", cursor: isUploadingVideo ? "not-allowed" : "pointer", opacity: isUploadingVideo ? 0.6 : 1 }}
              >
                🗑️ Delete Video
              </button>
            </div>
          </div>
        ) : (
          <div style={{ padding: "20px", textAlign: "center", backgroundColor: "#f8f9fa", borderRadius: "8px", border: "2px dashed #dee2e6" }}>
            <p style={{ color: "#6c757d", margin: "0" }}>🎬 No video yet</p>
            <p style={{ color: "#6c757d", fontSize: "14px", margin: "5px 0 10px 0" }}>
              Generate an AI video, or upload one from your computer
            </p>
            {/* NEW: Upload */}
            <button
              disabled={isUploadingVideo}
              onClick={() => videoFileInputRef.current?.click()}
              style={{ padding: "8px 14px", backgroundColor: "#17a2b8", color: "white", border: "none", borderRadius: "4px", fontSize: "14px", cursor: isUploadingVideo ? "not-allowed" : "pointer" }}
            >
              ⬆️ Upload Video from Computer
            </button>
          </div>
        )}
      </div>
      <div style={{ marginTop: "15px", marginBottom: "15px" }}>
        <button
          className="generate-button"
          onClick={handleGenerateAIVideo}
        >
          🎬 Generate AI Video for This Subtopic
        </button>
      </div>

      {/* Edit/Delete Buttons */}
      <div className="subtopic-actions" style={{ marginTop: "15px" }}>
        <button
          className="icon-btn"
          onClick={() => handleSetEditSelecetedSubUnit(selectedSubUnit)}
          title="Edit Subtopic"
        >
          <Pencil size={10} /> Edit
        </button>

        <button
          className="icon-btn"
          onClick={() => handleDeleteSubtopicReal(selectedSubUnit)}
          title="Delete Subtopic"
          style={{ marginLeft: "10px" }}
        >
          <Trash2 size={10} /> Delete
        </button>
      </div>
    </div>
  );
}