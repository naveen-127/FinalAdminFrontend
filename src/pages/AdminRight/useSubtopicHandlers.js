// src/pages/AdminRight/useSubtopicHandlers.js
// Subtopic add / edit / update, audio recording, audio upload
import { API_BASE_URL } from "../../config";
import { updateSubtopicTree, uploadFileToBackend, uploadFileToBackend1 } from "./helpers";

export default function useSubtopicHandlers(s, getAllData) {
  const {
    courseName, targetSubject, standard,
    firstClicked, lastClicked,
    selectedUnit, setSelectedUnit,
    subTitle, setSubTitle, subDesc, setSubDesc,
    subtopicImages, setSubtopicImages,
    recordedVoiceFiles, setRecordedVoiceFiles,
    uploadedVoiceFiles, setUploadedVoiceFiles,
    tags, setTags, setTagInput,
    showSubtopicMatches, setShowSubtopicMatches,
    subtopicTableData, setSubtopicTableData,
    subtopicTableRows, setSubtopicTableRows,
    subtopicTableCols, setSubtopicTableCols,
    setSubtopicTableEditable,
    lessonSubtopicsMap, setLessonSubtopicsMap,
    setAnimFiles, setEditingSubtopicIndex,
    setShowExplanationForm, setShowTestForm,
    setSelectedSubtopic,
    editSelecetedSubUnit, setEditSelecetedSubUnit,
    selectedSubTopicUnit, setSelectedSubTopicUnit,
    selectedSubTopicUnitAudio, setSelectedSubTopicUnitAudio,
    setSelectedSubUnit, setUnitData,
    setServerAudioFiles,
    isRecording, setIsRecording, setRecordingTime,
    mediaRecorderRef, audioChunks, recordingIntervalRef,
    setLastClicked, setFirstClicked,
    currentQuestion, setCurrentQuestion, setSavedItems,
  } = s;

  // -----------------------------
  // 🟩 API Base URL
  // -----------------------------
  const API_BASE_URL3 = `${API_BASE_URL}`;

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunks.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => {
        audioChunks.current.push(e.data);
      };
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/webm" });
        setRecordedVoiceFiles((prev) => [...prev, audioBlob]);
        audioChunks.current = [];
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert("Microphone access denied or not supported.");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(recordingIntervalRef.current);

      // ✅ FIXED: Create proper File object from recorded audio
      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunks.current, { type: "audio/webm" });
        // Convert Blob to File with proper name
        const audioFile = new File([audioBlob], `recording-${Date.now()}.webm`, {
          type: "audio/webm"
        });
        setRecordedVoiceFiles((prev) => [...prev, audioFile]);
        audioChunks.current = [];
      };
    }
  };

  // your save function
  const handleSaveImage = () => {
    if (!currentQuestion.image) {
      alert("Please upload an image.");
      return;
    }
    if (!subDesc.trim()) {
      alert("Please enter a subtopic description.");
      return;
    }

    // Save image name + description as text
    setSavedItems((prev) => [
      ...prev,
      {
        imageName: currentQuestion.image.name || "uploaded-image",
        description: subDesc,
      },
    ]);

    // reset inputs
    setCurrentQuestion((q) => ({ ...q, image: null }));
    setSubDesc("");
  };

  // -----------------------------
  // 🟩 Add Subtopic - Full Working Version
  // -----------------------------
  const handleAddSubtopic = async (e) => {
    e?.preventDefault();

    // Validation
    if (!selectedUnit || !subTitle.trim()) {
      alert("Please select a lesson and enter a subtopic title");
      return;
    }

    if (!lastClicked) {
      alert("Error: Missing parent unit reference. Please select a unit first.");
      return;
    }

    try {
      console.log("🔄 Starting subtopic creation process...");

      const cleanedDescription = subDesc;

      console.log("📝 Description being saved:", cleanedDescription);

      console.log("📸 Subtopic images:", subtopicImages);

      // ✅ FIXED: Properly handle image uploads
      const imageUrls = [];
      if (subtopicImages && subtopicImages.length > 0) {
        console.log(`📤 Uploading ${subtopicImages.length} images...`);
        for (const img of subtopicImages) {
          if (img instanceof File) {
            // New file - upload it
            const imageUrl = await uploadFileToBackend1(img, "subtopics/images");
            if (imageUrl) {
              imageUrls.push(imageUrl);
              console.log("✅ Image uploaded:", imageUrl);
            }
          } else if (typeof img === "string" && img.startsWith("http")) {
            // Existing URL - keep it (for edit scenarios)
            imageUrls.push(img);
          }
        }
      }

      // ✅ FIXED: Properly handle audio uploads
      const audioFileIds = [];
      const allAudios = [
        ...(recordedVoiceFiles || []),
        ...(uploadedVoiceFiles || []),
      ];

      if (allAudios.length > 0) {
        console.log(`📤 Uploading ${allAudios.length} audio files...`);
        for (const audioFile of allAudios) {
          if (audioFile instanceof File || audioFile instanceof Blob) {
            const audioUrl = await uploadFileToBackend1(audioFile, "subtopics/audios");
            if (audioUrl) {
              audioFileIds.push(audioUrl);
              console.log("✅ Audio uploaded:", audioUrl);
            }
          } else if (typeof audioFile === "string" && audioFile.startsWith("http")) {
            // Existing URL - keep it
            audioFileIds.push(audioFile);
          }
        }
      }

      const tableData = showSubtopicMatches && subtopicTableData.length > 0
        ? subtopicTableData
        : [];

      // ✅ FIXED: Payload for backend
      const payload = {
        parentId: lastClicked,
        rootId: firstClicked,
        dbname: courseName,
        subjectName: targetSubject,
        unitName: subTitle.trim(),
        explanation: cleanedDescription,
        imageUrls: imageUrls, // ✅ Now contains actual uploaded image URLs
        audioFileId: audioFileIds, // ✅ Now contains actual uploaded audio URLs
        aiVideoUrl: "",
        standard: standard,
        tags: tags,
        tableData: tableData, // ✅ Add table data
        rows: subtopicTableRows,
        cols: subtopicTableCols,
        showMatches: showSubtopicMatches,
      };

      console.log("📤 Sending payload to backend:", payload);

      // Call backend
      const res = await fetch(`${API_BASE_URL3}/addSubtopic`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errorText}`);
      }

      const result = await res.json();
      console.log("✅ Backend response:", result);

      const insertedId = result.insertedSubId || result.insertedId;
      if (!insertedId) {
        alert("⚠️ Subtopic not inserted. Check backend logs.");
        return;
      }

      localStorage.setItem("lastInsertedSubtopicId", insertedId);

      // ✅ FIXED: Update frontend tree with actual URLs
      const newSub = {
        id: insertedId,
        unitName: payload.unitName,
        explanation: payload.explanation,
        imageUrls: payload.imageUrls, // ✅ Contains actual image URLs
        audioFileId: payload.audioFileId, // ✅ Contains actual audio URLs
        aiVideoUrl: payload.aiVideoUrl,
        parentId: payload.parentId,
        children: [],
        tags: payload.tags,
      };

      setLessonSubtopicsMap((prev) => {
        const current = prev[selectedUnit] || [];
        return {
          ...prev,
          [selectedUnit]: updateSubtopicTree(current, payload.parentId, newSub),
        };
      });

      // ✅ FIXED: Reset form after successful submission
      setSubTitle("");
      setSubDesc("");
      setSubtopicImages([]);
      setRecordedVoiceFiles([]);
      setUploadedVoiceFiles([]);
      setTags([]); // ✅ Reset tags
      setTagInput(''); // ✅ Reset tag input

      alert("✅ Subtopic added successfully with images and audio!");
      getAllData(); // Refresh data from server
    } catch (err) {
      console.error("❌ Error adding subtopic:", err);
      alert(`Failed to add subtopic: ${err.message}`);
    }
  };

  const handleEditSubtopic = (unit, index) => {
    const sub = lessonSubtopicsMap[unit][index];
    setSubTitle(sub.title);
    setSubDesc(sub.description);
    setRecordedVoiceFiles(sub.voices || []);
    setUploadedVoiceFiles([]);
    setAnimFiles(sub.animation || []);
    setEditingSubtopicIndex(index);
    setShowExplanationForm(true);
    setShowTestForm(false);
  };

  const handleDeleteSubtopic = (unit, index) => {
    const updatedSubs = [...lessonSubtopicsMap[unit]];
    updatedSubs.splice(index, 1);
    setLessonSubtopicsMap((prev) => ({
      ...prev,
      [unit]: updatedSubs,
    }));
    setSelectedSubtopic(null);
  };

  const resetExplanationForm = () => {
    setShowExplanationForm(false);
    setSubTitle("");
    setSubDesc("");
    setSubtopicImages([]);
    setSubtopicTableData([]);
    setShowSubtopicMatches(false);
    setSubtopicTableRows(1);
    setSubtopicTableCols(1);
    setSubtopicTableEditable(false);
    setRecordedVoiceFiles([]);
    setUploadedVoiceFiles([]);
    setAnimFiles([]);
    setEditingSubtopicIndex(null);
    setEditSelecetedSubUnit("");
    setTags([]);
    setTagInput('');
  };

  const handleSetEditSelecetedSubUnit = (subUnit) => {
    if (!subUnit) return;
    console.log("Editing subUnit:", subUnit);

    // set edit id
    setEditSelecetedSubUnit(subUnit.id || subUnit._id);

    // ✅ CRITICAL: Update lastInsertedSubtopicId for editing
    if (subUnit.id || subUnit._id) {
      const subtopicId = subUnit.id || subUnit._id;
      localStorage.setItem("lastInsertedSubtopicId", subtopicId);
      console.log("✅ Updated lastInsertedSubtopicId for editing subtopic:", subtopicId);
    }

    if (subUnit.tableData && Array.isArray(subUnit.tableData)) {
      setSubtopicTableData(subUnit.tableData);
      setShowSubtopicMatches(true);
      setSubtopicTableRows(subUnit.rows || 1);
      setSubtopicTableCols(subUnit.cols || 1);
      setSubtopicTableEditable(false); // Start in locked mode
    } else {
      setSubtopicTableData([]);
      setShowSubtopicMatches(false);
      setSubtopicTableRows(1);
      setSubtopicTableCols(1);
    }

    setSubTitle(subUnit.unitName || "");

    // ✅ FIXED: Use explanation field for editing form, not customDescription
    // This way we don't accidentally overwrite the customDescription
    setSubDesc(subUnit.explanation || "");

    setTags(subUnit.tags || []);

    // ✅ FIXED: Log customDescription for debugging
    console.log("📝 Editing subtopic with customDescription:", subUnit.customDescription);

    // ✅ FIXED: Properly load existing images
    if (subUnit.imageUrls && Array.isArray(subUnit.imageUrls)) {
      setSubtopicImages([...subUnit.imageUrls]);
    } else {
      setSubtopicImages([]);
    }

    // ✅ FIXED: Properly load existing audio files
    if (subUnit.audioFileId && Array.isArray(subUnit.audioFileId)) {
      setSelectedSubTopicUnitAudio([...subUnit.audioFileId]);
    } else {
      setSelectedSubTopicUnitAudio([]);
    }

    setRecordedVoiceFiles([]);
    setUploadedVoiceFiles([]);

    setShowExplanationForm(true);
  };

  const handleUpdateSubtopic = async () => {
    if (!editSelecetedSubUnit) {
      alert("No subunit selected for update");
      return;
    }

    try {
      console.log("🔄 Starting subtopic update...");

      // ✅ PRESERVE: Get current customDescription BEFORE updating
      const currentCustomDescription = selectedSubTopicUnit?.customDescription || "";
      console.log("📝 Preserving customDescription:", currentCustomDescription);

      // ✅ FIXED: Process images properly
      const imageUrls = [];
      if (subtopicImages && subtopicImages.length > 0) {
        for (const img of subtopicImages) {
          if (img instanceof File) {
            const imageUrl = await uploadFileToBackend(img, "subtopics/images");
            if (imageUrl) imageUrls.push(imageUrl);
          } else if (typeof img === "string" && img.startsWith("http")) {
            imageUrls.push(img);
          }
        }
      }

      // ✅ FIXED: Process audio files
      const audioFileIds = [];
      const allAudios = [...recordedVoiceFiles, ...uploadedVoiceFiles];
      for (const audioFile of allAudios) {
        if (audioFile instanceof File) {
          const audioUrl = await uploadFileToBackend(audioFile, "subtopics/audios");
          if (audioUrl) audioFileIds.push(audioUrl);
        } else if (typeof audioFile === "string" && audioFile.startsWith("http")) {
          audioFileIds.push(audioFile);
        }
      }

      // ✅ CRITICAL FIX: Proper payload structure - KEEP customDescription SEPARATE
      const updatedData = {
        dbname: courseName,
        subjectName: targetSubject,
        standard: standard,
        parentId: editSelecetedSubUnit,
        rootId: firstClicked,
        unitName: subTitle,
        explanation: subDesc, // This is the regular description field
        // ✅ IMPORTANT: Preserve customDescription if it exists
        customDescription: currentCustomDescription, // Don't change this
        // ✅ description field should be EITHER customDescription OR subDesc
        description: currentCustomDescription ? currentCustomDescription : subDesc,
        audioFileId: audioFileIds.length > 0 ? audioFileIds : selectedSubTopicUnitAudio || [],
        imageUrls: imageUrls,
        tags: tags,
        aiVideoUrl: selectedSubTopicUnit?.aiVideoUrl || "",
        tableData: showSubtopicMatches && subtopicTableData.length > 0 ? subtopicTableData : [],
        rows: subtopicTableRows,
        cols: subtopicTableCols,
        showMatches: showSubtopicMatches,
      };

      console.log("✅ Update payload with preserved fields:", {
        customDescription: updatedData.customDescription,
        description: updatedData.description,
        explanation: updatedData.explanation
      });

      const response = await fetch(`${API_BASE_URL}/updateSubsection`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedData),
      });

      const data = await response.json();
      console.log("Update response:", data);

      if (data.status === "updated") {
        alert("✅ Subtopic updated - Custom description preserved!");

        // ✅ FIXED: Update local state with preserved customDescription
        const updatedSubTopicUnit = {
          ...selectedSubTopicUnit,
          unitName: subTitle,
          explanation: subDesc,
          // ✅ Preserve customDescription
          customDescription: currentCustomDescription,
          description: currentCustomDescription ? currentCustomDescription : subDesc,
          imageUrls: imageUrls,
          audioFileId: audioFileIds.length > 0 ? audioFileIds : selectedSubTopicUnitAudio,
          tags: tags,
        };

        // Update selected subtopic in state
        setSelectedSubTopicUnit(updatedSubTopicUnit);

        // Also update in the unitData tree if needed
        const updateUnitInTree = (units) => {
          return units.map(unit => {
            if (unit.id === editSelecetedSubUnit || unit._id === editSelecetedSubUnit) {
              return updatedSubTopicUnit;
            }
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

        getAllData(); // refresh from server
        setEditSelecetedSubUnit("");
        setShowExplanationForm(false);
        setSubtopicImages([]);
      } else {
        alert("Failed to update subtopic");
      }
    } catch (err) {
      console.error("Update error:", err);
      alert("Update request failed. Check console & backend logs.");
    }
  };

  const removeServerAudio = (indexToRemove) => {
    setServerAudioFiles((prev) => prev.filter((_, i) => i !== indexToRemove));
  };

  const addNewSubTopic = async () => {
    //  handleStopRecording()
    if (isRecording) {
      alert("Stop recording first before adding a subtopic.");
      return;
    }

    const allAudioFiles = [...recordedVoiceFiles, ...uploadedVoiceFiles];
    const uploadedUrls = [];
    for (const file of allAudioFiles) {
      console.log("Audio file object:", file);
      const fileName = encodeURIComponent(file.name);
      const fileType = encodeURIComponent(file.type);
      // 🔸 Get presigned PUT URL from backend
      //  const res = await fetch(`https://trilokinnovations-api-prod.trilokinnovations.com/test/api/audio/presigned-url?fileName=${fileName}&fileType=${fileType}`);

      const res = await fetch(
        `${API_BASE_URL}/audio/presigned-url?fileName=${fileName}&fileType=${fileType}`
      );
      const { uploadUrl, fileUrl } = await res.json();
      //console.log(uploadUrl,"    0",fileUrl)
      // 🔸 Upload file to S3
      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type,
        },
        body: file,
      });

      if (uploadRes.ok) {
        uploadedUrls.push(fileUrl);
      } else {
        // console.error("Upload failed for", file.name);
        return;
      }
    }
    let allUrls;
    if (editSelecetedSubUnit === "value") {
      const oldUrls = selectedSubTopicUnit?.audioFileId || [];

      // 🔁 Merge both
      allUrls = [...oldUrls, ...uploadedUrls];
    } else {
      allUrls = [...uploadedUrls];
    }
    const currentdata = {
      dbname: courseName,
      subjectName: targetSubject,
      standard: standard,

      parentId: lastClicked,
      rootId: firstClicked,
      unitName: subTitle,
      explanation: subDesc,
      audioFileId: allUrls,
    };
    //console.log(currentdata)
    const formData = new FormData();
    formData.append(
      "unit",
      new Blob([JSON.stringify(currentdata)], { type: "application/json" })
    );

    // Append all audio files as one field: "audioFiles"
    const url =
      editSelecetedSubUnit === "value"
        ? `${API_BASE_URL}/updateSubsection`
        : `${API_BASE_URL}/addNewSubsection`;
    // ?`https://trilokinnovations-api-prod.trilokinnovations.com/test/updateSubsection`
    // :`https://trilokinnovations-api-prod.trilokinnovations.com/test/addNewSubsection`

    fetch(url, {
      method: "POST",
      credentials: "include",
      body: formData,
    })
      .then((resp) => {
        // console.log("✅ Upload response", resp);
        return resp.json();
      })
      .then((data) => {
        getAllData();
        setSubTitle();
        setSubDesc();
        setEditSelecetedSubUnit("");
        setSelectedSubUnit(null);
        setSelectedUnit(null);
        setSelectedSubTopicUnit(null);
        setSelectedSubTopicUnitAudio([]);
        setShowExplanationForm(false);
        setLastClicked(null);
        setFirstClicked(null);
        setRecordedVoiceFiles([]);
        setUploadedVoiceFiles([]);
        // console.log("✅ Data saved:", data);
        // Reset form
      })
      .catch((err) => {
        console.error("❌ Error saving data", err);
      });
    setSelectedSubTopicUnitAudio([]);
    setRecordedVoiceFiles([]);
    setUploadedVoiceFiles([]);
  };

  const handleOptionImagesChange = (idx, fileList) => {
    const files = Array.from(fileList).slice(0, 4);
    setCurrentQuestion((q) => {
      const options = [...q.options];
      const prev = options[idx] || {};
      options[idx] = {
        ...prev,
        images: files,
        // keep existing descriptions when possible; fill missing with ""
        imageDescriptions: files.map(
          (_, i) => prev.imageDescriptions?.[i] || ""
        ),
      };
      return { ...q, options };
    });
  };

  const handleImageDescChange = (idx, imgIdx, value) => {
    setCurrentQuestion((q) => {
      const options = [...q.options];
      const opt = { ...options[idx] };
      const desc = [...(opt.imageDescriptions || [])];
      desc[imgIdx] = value;
      opt.imageDescriptions = desc;
      options[idx] = opt;
      return { ...q, options };
    });
  };

  const handleDeleteServerAudio = (fileUrl) => {
    fetch(`${API_BASE_URL}/audio/delete-file`, {
      // fetch(`https://trilokinnovations-api-prod.trilokinnovations.com/test/api/audio/delete-file`,{
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        fileUrl: fileUrl,
        // Replace with actual unitId
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        // console.log("✅ Success:", data);
        const updatedAudioIds = selectedSubTopicUnit.audioFileId.filter(
          (id) => id !== fileUrl
        );
        setSelectedSubTopicUnit((prev) => ({
          ...prev,
          audioFileId: updatedAudioIds,
        }));
      })
      .catch((error) => {
        console.error("❌ Error:", error);
      });
  };

  return {
    handleStartRecording,
    handleStopRecording,
    handleSaveImage,
    handleAddSubtopic,
    handleEditSubtopic,
    handleDeleteSubtopic,
    resetExplanationForm,
    handleSetEditSelecetedSubUnit,
    handleUpdateSubtopic,
    removeServerAudio,
    addNewSubTopic,
    handleOptionImagesChange,
    handleImageDescChange,
    handleDeleteServerAudio,
  };
}