// src/pages/AdminRight/useVideoHandlers.js
// Video upload / delete / rename + "Generate AI Video" button handler
import { API_BASE_URL, FRONTEND_URL_AI } from "../../config";
import {
  getUnitStandard as getUnitStandardBase,
  findParentId,
  findParentLesson,
  findLessonNameById,
  findSubtopicPath,
} from "./helpers";

export default function useVideoHandlers(s) {
  const {
    selectedSubTopicUnit, setSelectedSubTopicUnit,
    courseName, subjectName, targetSubject, standard,
    firstClicked, lastClicked, rootId,
    unitData, setUnitData, selectedUnit,
    setVideoUploadProgress, setIsUploadingVideo,
    setToastMessage, setIsMoving, setMovingItem,
  } = s;

  const getUnitStandard = (unit) => getUnitStandardBase(unit, subjectName, standard);

  // Upload a video file with progress (XHR, so we can show a % bar)
  const uploadVideoWithProgress = (file, folderName = "subtopics/videos") =>
    new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folderName", folderName);

      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${API_BASE_URL}/subtopic-video/upload`);
      xhr.withCredentials = true;

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          setVideoUploadProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const data = JSON.parse(xhr.responseText);
            resolve(data.fileUrl);
          } catch (err) {
            reject(new Error("Invalid server response"));
          }
        } else {
          reject(new Error(`Upload failed: ${xhr.status} ${xhr.responseText}`));
        }
      };
      xhr.onerror = () => reject(new Error("Network error during upload"));
      xhr.send(formData);
    });

  // Save (or clear) the video URL on the subtopic
  const saveVideoUrlToSubtopic = async (newUrl) => {
    const unit = selectedSubTopicUnit;
    if (!unit) throw new Error("No subtopic selected");
    const unitId = unit._id || unit.id;

    const payload = {
      dbname: courseName,
      subjectName: targetSubject,
      standard: standard,
      parentId: unitId,
      rootId: firstClicked,
      unitName: unit.unitName,
      explanation: unit.explanation || "",
      customDescription: unit.customDescription || "",
      description: unit.customDescription || unit.explanation || "",
      audioFileId: unit.audioFileId || [],
      imageUrls: unit.imageUrls || [],
      tags: unit.tags || [],
      aiVideoUrl: newUrl, // "" = delete
      tableData: unit.tableData || [],
      rows: unit.rows || 1,
      cols: unit.cols || 1,
      showMatches: unit.showMatches || false,
    };

    const resp = await fetch(`${API_BASE_URL}/updateSubsection`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await resp.json();
    if (data.status !== "updated") throw new Error("Could not save video URL");

    // update local state
    setSelectedSubTopicUnit((prev) => ({ ...prev, aiVideoUrl: newUrl }));
    const updateTree = (units) =>
      (units || []).map((u) =>
        u.id === unitId || u._id === unitId
          ? { ...u, aiVideoUrl: newUrl }
          : { ...u, units: updateTree(u.units) }
      );
    setUnitData((prev) => updateTree(prev));
  };

  const handleVideoFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("video/")) {
      alert("❌ Please select a video file (mp4, webm, mov...)");
      return;
    }
    if (file.size > 500 * 1024 * 1024) {
      alert("❌ Video is larger than 500 MB");
      return;
    }

    try {
      setIsUploadingVideo(true);
      setVideoUploadProgress(0);

      const safeStd = (getUnitStandard(selectedSubTopicUnit) || standard || "std")
        .toString().replace(/[^a-zA-Z0-9]/g, "_");
      const safeSubject = (subjectName || "subject").replace(/[^a-zA-Z0-9]/g, "_");
      const safeTopic = (selectedSubTopicUnit.unitName || "topic").replace(/[^a-zA-Z0-9]/g, "_");

      const url = await uploadVideoWithProgress(
        file,
        `subtopics/videos/standard_${safeStd}/${safeSubject}/${safeTopic}`
      );
      if (!url) throw new Error("No URL returned from server");

      await saveVideoUrlToSubtopic(url);
      setToastMessage("✅ Video uploaded successfully!");
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      console.error(err);
      alert(`❌ ${err.message}`);
    } finally {
      setIsUploadingVideo(false);
      setVideoUploadProgress(0);
    }
  };

  const handleDeleteAiVideo = async () => {
    const oldUrl = selectedSubTopicUnit?.aiVideoUrl;
    if (!oldUrl) return;
    if (!window.confirm("Delete this video from the subtopic? This also removes the file from storage.")) return;

    try {
      await saveVideoUrlToSubtopic("");

      // best-effort delete from S3 (backend endpoint below)
      try {
        await fetch(`${API_BASE_URL}/subtopic-video/delete-file`, {
          method: "DELETE",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileUrl: oldUrl }),
        });
      } catch (e) {
        console.warn("S3 delete failed (DB link already removed):", e);
      }

      setToastMessage("🗑️ Video deleted");
      setTimeout(() => setToastMessage(""), 4000);
    } catch (err) {
      alert(`❌ ${err.message}`);
    }
  };

  const handleRenameVideo = async () => {
    const currentUrl = selectedSubTopicUnit?.aiVideoUrl;

    if (!currentUrl) {
      alert("No video URL found");
      return;
    }

    try {
      // Parse the current URL to get components
      const urlParts = currentUrl.split('/');
      const bucket = urlParts[2].split('.')[0];
      const fullPath = urlParts.slice(3).join('/');
      const filename = fullPath.split('/').pop() || 'video.mp4';

      // Get current path components
      const currentPath = fullPath.substring(0, fullPath.lastIndexOf('/') + 1);

      // Get the standard
      const unitStandard = getUnitStandard(selectedSubTopicUnit) || standard || '11';

      // ✅ Get the parent ID from the selected subtopic (MUST be defined before use)
      const parentId = selectedSubTopicUnit.parentId ||
        findParentId(unitData, selectedSubTopicUnit._id || selectedSubTopicUnit.id) ||
        lastClicked;

      // ✅ Build the full hierarchical path for nested topics
      const buildHierarchicalPath = (unit) => {
        const pathSegments = [];
        let currentUnit = unit;

        // Helper function to find a unit by ID in the tree
        const findUnitPath = (units, targetId, currentPath = []) => {
          if (!units || !Array.isArray(units)) return null;

          for (const u of units) {
            // Check if this is the target unit
            if (u._id === targetId || u.id === targetId) {
              return [...currentPath, u.unitName];
            }

            // Check children recursively
            if (u.units && Array.isArray(u.units)) {
              const result = findUnitPath(u.units, targetId, [...currentPath, u.unitName]);
              if (result) return result;
            }
          }
          return null;
        };

        // Find the full path of parent folders
        const fullPathSegments = findUnitPath(unitData, selectedSubTopicUnit._id || selectedSubTopicUnit.id);

        if (fullPathSegments) {
          // Remove the last segment (current unit) to get just the parent path
          const parentPathSegments = fullPathSegments.slice(0, -1);

          // Sanitize each segment and join with '/'
          const sanitizedSegments = parentPathSegments.map(segment =>
            segment?.replace(/[^a-zA-Z0-9]/g, '_') || ''
          ).filter(segment => segment.length > 0);

          return sanitizedSegments.join('/');
        }

        // Fallback to just the parent lesson if path not found
        return findParentLesson(unitData, selectedSubTopicUnit._id || selectedSubTopicUnit.id) ||
          selectedUnit ||
          selectedSubTopicUnit.unitName;
      };

      // ✅ Get the full hierarchical parent path
      const hierarchicalParentPath = buildHierarchicalPath(selectedSubTopicUnit);

      // Sanitize the current subtopic name
      const safeSubtopicName = selectedSubTopicUnit.unitName?.replace(/[^a-zA-Z0-9]/g, '_') || 'video';

      // ✅ Create a clean suggested path with proper hierarchy
      const suggestedPath = `s3://trilokinnovations-test-admin/subtopics/aivideospath/standard_${unitStandard}/${subjectName}/${hierarchicalParentPath}/${safeSubtopicName}/${filename}`;

      const newFullS3Path = prompt(
        `📋 EDIT THE FULL S3 PATH BELOW\n\n` +
        `This will COPY the video to the new path (original will be preserved)\n\n` +
        `Current path: ${currentPath}\n` +
        `Filename: ${filename}\n\n` +
        `Suggested new path:`,
        suggestedPath
      );

      if (!newFullS3Path) return;

      if (!newFullS3Path.startsWith('s3://') || !newFullS3Path.endsWith('.mp4')) {
        alert("❌ Path must start with s3:// and end with .mp4");
        return;
      }

      console.log("🔄 Starting COPY process...");
      console.log("📌 Parent ID being sent:", parentId);

      const requestBody = {
        sourceUrl: currentUrl,
        destinationPath: newFullS3Path,
        dbname: courseName,
        subjectName: targetSubject,
        subtopicId: selectedSubTopicUnit._id || selectedSubTopicUnit.id,
        rootId: firstClicked,
        parentId: parentId,  // ✅ Now parentId is defined
        standard: unitStandard,
        lessonName: hierarchicalParentPath,
        customDescription: selectedSubTopicUnit.customDescription || selectedSubTopicUnit.description || ""
      };

      console.log("📤 Request Body:", requestBody);

      setIsMoving(true);
      setMovingItem(selectedSubTopicUnit);

      const response = await fetch(`${FRONTEND_URL_AI}/api/copy-s3-file`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log("📨 Response:", result);

      if (result.success) {
        alert(
          `✅ Video copied successfully!\n\n` +
          `Database updated: ${result.database_updated ? '✅ Yes' : '❌ No'}\n\n` +
          `New video URL: ${result.newUrl}`
        );

        // Update local state with new URL
        const updatedUnit = {
          ...selectedSubTopicUnit,
          aiVideoUrl: result.newUrl
        };

        setSelectedSubTopicUnit(updatedUnit);

        // Also update in the unitData tree
        const updateUnitInTree = (units) => {
          if (!units || !Array.isArray(units)) return units;

          return units.map(unit => {
            // Check if this is the target unit
            if (unit.id === selectedSubTopicUnit.id || unit._id === selectedSubTopicUnit._id) {
              return { ...unit, aiVideoUrl: result.newUrl };
            }

            // Check children
            if (unit.units && Array.isArray(unit.units)) {
              return {
                ...unit,
                units: updateUnitInTree(unit.units)
              };
            }

            return unit;
          });
        };

        setUnitData(prev => updateUnitInTree(prev));

      } else {
        alert(`❌ Copy failed: ${result.error || 'Unknown error'}`);
      }

    } catch (error) {
      console.error("❌ Error:", error);
      alert(`❌ Error: ${error.message}`);
    } finally {
      setIsMoving(false);
      setMovingItem(null);
    }
  };

  // "🎬 Generate AI Video for This Subtopic" button (was an inline onClick in the JSX)
  const handleGenerateAIVideo = async () => {
    if (!selectedSubTopicUnit) {
      alert("Please select a subtopic first");
      return;
    }

    console.log("🔍 ========== AI VIDEO DEBUG START ==========");

    const subtopicTitle = selectedSubTopicUnit.unitName || "";
    const subtopicId = selectedSubTopicUnit._id || selectedSubTopicUnit.id;

    // ✅ FIXED: Get the selected lesson (top-level unit)
    let selectedLesson = selectedUnit;

    // If selectedUnit is not set, try to find the parent lesson
    if (!selectedLesson && subtopicId) {
      selectedLesson = findLessonNameById(unitData, subtopicId);
    }

    // If still not found, try to get from parentId
    if (!selectedLesson && selectedSubTopicUnit.parentId) {
      selectedLesson = findLessonNameById(unitData, selectedSubTopicUnit.parentId);
    }

    // Get the standard
    const selectedStandard = getUnitStandard(selectedSubTopicUnit);

    // Get the full nested path for the subtopic
    const subtopicPath = findSubtopicPath(unitData, subtopicId);

    console.log("📋 PATH COMPONENTS FOR S3:", {
      standard: selectedStandard,
      subject: subjectName,
      lesson: selectedLesson,
      topic: subtopicTitle,
      fullPath: subtopicPath
    });

    // Get the latest custom description from backend
    let customDescription = "";
    let originalDescription = selectedSubTopicUnit.explanation || "";

    try {
      console.log("🔄 Fetching latest subtopic data from backend...");
      const response = await fetch(
        `${API_BASE_URL}/getLatestSubtopic/${subtopicId}?dbname=${courseName}&subjectName=${encodeURIComponent(targetSubject)}`,
        {
          method: "GET",
          credentials: "include"
        }
      );

      if (response.ok) {
        const latestData = await response.json();
        console.log("✅ Latest subtopic data:", latestData);

        if (latestData.found) {
          // Update selectedSubTopicUnit with latest data
          setSelectedSubTopicUnit(latestData);

          // Use the latest customDescription
          customDescription = latestData.customDescription || latestData.description || selectedSubTopicUnit.explanation || "";
        }
      }
    } catch (error) {
      console.log("⚠️ Could not fetch latest data, using current state");
      // Fallback to current state
      customDescription = selectedSubTopicUnit.customDescription ||
        selectedSubTopicUnit.description ||
        selectedSubTopicUnit.explanation || "";
    }

    // If fetch failed, use current state values
    if (!customDescription) {
      // Priority: Use customDescription field first
      if (selectedSubTopicUnit.customDescription) {
        customDescription = selectedSubTopicUnit.customDescription;
        console.log("✅ Found customDescription in unit data:", customDescription);
      }
      else if (selectedSubTopicUnit.description && selectedSubTopicUnit.description !== "description") {
        customDescription = selectedSubTopicUnit.description;
        console.log("✅ Using description field as custom description:", customDescription);
      }
      else {
        customDescription = selectedSubTopicUnit.explanation || "";
        console.log("⚠️ No customDescription found, using explanation:", customDescription);
      }
    }

    // Truncate descriptions to prevent 413 error
    const truncateText = (text, maxLength = 1000) => {
      if (!text) return "";
      if (text.length > maxLength) {
        console.log(`⚠️ Truncating text from ${text.length} to ${maxLength} characters`);
        return text.substring(0, maxLength) + "... [truncated]";
      }
      return text;
    };

    const safeOriginalDescription = truncateText(originalDescription, 1500);
    const safeCustomDescription = truncateText(customDescription, 1500);
    const safeSubtopicTitle = truncateText(subtopicTitle, 200);
    const safeLessonName = truncateText(selectedLesson || subtopicTitle, 200);
    const safeSubjectName = truncateText(subjectName, 200);
    const safeStandard = truncateText(selectedStandard || 'no_standard', 50);

    console.log("📝 FINAL VALUES for AI video:");
    console.log("• Standard:", safeStandard);
    console.log("• Subject:", safeSubjectName);
    console.log("• Lesson:", safeLessonName);
    console.log("• Subtopic Title:", safeSubtopicTitle);
    console.log("• Subtopic ID:", subtopicId);
    console.log("• Parent ID:", lastClicked || selectedSubTopicUnit.parentId);
    console.log("• Root ID:", firstClicked || rootId);
    console.log("• Custom Description Length:", safeCustomDescription.length);
    console.log("• Original Description Length:", safeOriginalDescription.length);

    // Prepare AI video parameters with ALL path components
    const aiVideoParams = new URLSearchParams({
      subtopic: encodeURIComponent(safeSubtopicTitle),
      description: encodeURIComponent(safeOriginalDescription),
      customDescription: encodeURIComponent(safeCustomDescription),
      subtopicId: subtopicId,
      parentId: lastClicked || selectedSubTopicUnit.parentId || "",
      rootId: firstClicked || rootId || "",
      dbname: courseName,
      subjectName: safeSubjectName,
      standard: safeStandard,
      lessonName: safeLessonName,
      returnTo: encodeURIComponent(window.location.href),
      timestamp: Date.now(),
      source: "adminright",
      hasCustomDescription: customDescription ? "true" : "false",
      fullPath: subtopicPath || `${safeStandard}/${safeSubjectName}/${safeLessonName}/${safeSubtopicTitle}`
    });

    const aiVideoUrl = `${FRONTEND_URL_AI}/?${aiVideoParams.toString()}`;
    console.log("📏 URL Length:", aiVideoUrl.length, "characters");

    if (aiVideoUrl.length > 8000) {
      console.warn("⚠️ WARNING: URL is very long, may cause 413 error");
    }

    console.log("========== AI VIDEO DEBUG END ==========");

    // Open in new tab
    window.open(aiVideoUrl, "_blank");
  };

  return {
    uploadVideoWithProgress,
    saveVideoUrlToSubtopic,
    handleVideoFileSelected,
    handleDeleteAiVideo,
    handleRenameVideo,
    handleGenerateAIVideo,
    getUnitStandard,
  };
}