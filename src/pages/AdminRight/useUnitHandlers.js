// src/pages/AdminRight/useUnitHandlers.js
// Lesson (head unit) add / edit / delete, unit click, expand, delete subtopic
import { API_BASE_URL } from "../../config";
import { findRootOfUnit } from "./helpers";

export default function useUnitHandlers(s, getAllData) {
  const {
    courseName, subjectName, targetSubject, standard, standards,
    newUnit, setNewUnit,
    editingLessonIndex, setEditingLessonIndex,
    oldHeadUnitName, setOldHeadUnitName,
    editHeadUnit, setEditHeadUnit,
    unitsMap, setUnitsMap, setLessonSubtopicsMap,
    selectedUnit, setSelectedUnit,
    setSelectedSubtopic, setSelectedTest,
    firstClicked, setFirstClicked, setLastClicked,
    unitData,
    selectedSubTopicUnitAudio, setSelectedSubTopicUnitAudio,
    setRecordedVoiceFiles, setUploadedVoiceFiles,
    setSelectedSubTopicUnit, setSelectedSubUnit,
    setUnitPath, setExpandedUnits,
    setEditSelecetedSubUnit, setShowExplanationForm,
  } = s;

  // NOTE: the old file used `selectedStandard` here without declaring it.
  const selectedStandard = standard;

  const handleAddUnit = () => {
    // Check if this is a special subject
    const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas'];
    const isSpecialSubject = subjectsWithoutStandard.includes(subjectName);

    console.log("🔍 handleAddUnit:", {
      newUnit,
      isSpecialSubject,
      subjectName,
      standard,
      editingLessonIndex
    });

    if (editingLessonIndex !== null) {
      // Edit mode
      fetch(`${API_BASE_URL}/updateHeadUnit/${newUnit}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dbname: courseName,
          subjectName: targetSubject,
          unit: {
            unitName: oldHeadUnitName,
            standard: isSpecialSubject ? null : standard, // Null for special subjects
          },
        }),
      })
        .then((resp) => resp.json())
        .then((resp) => {
          console.log("edit new unit resp", resp);
          if (resp.status === "pass") {
            getAllData();
            setNewUnit("");
            setOldHeadUnitName("");
            setEditingLessonIndex(null);
          }
        })
        .catch((err) => {
          console.log("new unit fetch error", err);
        });
    } else {
      // Add new unit
      const payload = {
        dbname: courseName,
        subjectName: targetSubject,
        unit: {
          unitName: newUnit,
          // Only include standard for non-special subjects
          ...(!isSpecialSubject && { standard: standard })
        },
      };

      console.log("📤 Add unit payload:", payload);

      fetch(`${API_BASE_URL}/addNewHeadUnit`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then((resp) => resp.json())
        .then((resp) => {
          console.log("add new unit resp", resp);
          if (resp.status === "pass") {
            getAllData();
            setNewUnit("");
            setEditingLessonIndex(null);
          }
        })
        .catch((err) => {
          console.log("new unit fetch error", err);
        });
    }
  };

  const handleEditLesson = (index) => {
    const key = standards.length > 0 ? selectedStandard : "default";
    const unitToEdit = unitsMap[key]?.[index] || "";
    setOldHeadUnitName(unitToEdit);
    setNewUnit(unitToEdit);
    setEditingLessonIndex(index);
  };

  const handleDeleteLesson = (index) => {
    const key = standards.length > 0 ? selectedStandard : "default";

    const unitToEdit = unitsMap[key]?.[index] || "";
    setOldHeadUnitName(unitToEdit);
    // console.log(unitToEdit)
    fetch(`${API_BASE_URL}/deleteHeadUnit`, {
      // fetch(`https://trilokinnovations-api-prod.trilokinnovations.com/test/addNewUnit/${subjectName}`,{
      //  fetch(`https://test-padmasiniAdmin-api.trilokinnovations.com/addNewUnit/${subjectName}`,{
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbname: courseName,
        subjectName: targetSubject,
        unit: {
          unitName: unitToEdit,
          standard: standard,
        },
      }),
    })
      .then((resp) => resp.json())
      .then((resp) => {
        // console.log("add new unit resp",resp)
        if (resp.status === "pass") {
          setUnitsMap((prev) => {
            const updated = { ...prev };
            updated[key] = [...(updated[key] || [])];
            const deletedUnit = updated[key][index];
            updated[key].splice(index, 1);
            // console.log(deletedUnit)
            // Remove associated subtopics
            setLessonSubtopicsMap((prevSubtopics) => {
              const copy = { ...prevSubtopics };
              delete copy[deletedUnit];
              return copy;
            });

            return updated;
          });
          getAllData();
          if (editingLessonIndex === index) {
            setNewUnit("");
            setEditingLessonIndex(null);
            setOldHeadUnitName("");
          }
        }
      })
      .catch((err) => {
        console.log("new unit fetch error", err);
      });
  };

  const handleAddheadUnit = async () => {
    if (!newUnit) return;

    const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas'];
    const isSpecialSubject = subjectsWithoutStandard.includes(subjectName);

    const isEditing = editHeadUnit === "value";
    const url = isEditing
      ? `${API_BASE_URL}/updateHeadUnit/${newUnit}`
      : `${API_BASE_URL}/addNewHeadUnit`;
    const method = isEditing ? "PUT" : "POST";

    const payload = {
      dbname: courseName,
      subjectName: targetSubject,
      unit: {
        unitName: isEditing ? oldHeadUnitName : newUnit,
        // ✅ Only send standard if it's NOT a special subject
        ...(!isSpecialSubject && { standard: standard })
      },
    };

    try {
      const resp = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await resp.json();
      if (data.status === "pass") {
        getAllData();
      }
    } catch (err) {
      console.error("new unit fetch error", err);
    } finally {
      setNewUnit("");
      setOldHeadUnitName("");
      setEditingLessonIndex(null);
      setEditHeadUnit("");
    }
  };

  const handleEditHeadLesson = (unitName) => {
    // For special subjects, we don't need to worry about standard
    setNewUnit(unitName);
    setOldHeadUnitName(unitName);
    setEditHeadUnit("value");
  };

  const handleDeleteHeadLesson = (unitName) => {
    const confirmed = window.confirm(
      "Are you sure You want to Delete this whole unit"
    );
    if (!confirmed) return;

    // Determine if this is a special subject
    const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas'];
    const isSpecialSubject = subjectsWithoutStandard.includes(subjectName);

    const payload = {
      dbname: courseName,
      subjectName: targetSubject,
      unit: {
        unitName: unitName,
        // Only include standard for non-special subjects
        ...(!isSpecialSubject && { standard: standard })
      },
    };

    console.log("🗑️ Deleting unit with payload:", payload);

    fetch(`${API_BASE_URL}/deleteHeadUnit`, {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then((resp) => resp.json())
      .then((resp) => {
        console.log("🗑️ Delete response:", resp);
        if (resp.status === "pass") {
          getAllData();
          setSelectedUnit(null);
        }
      })
      .catch((err) => {
        console.log("new unit fetch error", err);
      });
  };

  const handleDeleteSubtopicReal = (subUnit) => {
    if (!subUnit) return alert("No subunit selected");
    const confirmed = window.confirm(
      "Are you sure you want to delete this subtopic?"
    );
    if (!confirmed) return;

    const currentdata = {
      dbname: courseName,
      subjectName: targetSubject,
      standard: standard,
      parentId: subUnit.id, // ✅ real subunit id
      rootId: firstClicked, // ✅ root id
      unitName: subUnit.unitName,
      explanation: subUnit.explanation || "",
    };

    fetch(`${API_BASE_URL}/deleteUnit`, {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(currentdata),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "deleted") {
          alert("Subunit deleted successfully!");
          getAllData();
          setEditSelecetedSubUnit("");
          setSelectedSubUnit(null);
          setSelectedUnit(null);
          setSelectedSubTopicUnit(null);
          setSelectedSubTopicUnitAudio([]);
          setShowExplanationForm(false);
          setLastClicked(null);
          setFirstClicked(null);
        } else {
          alert("Failed to delete subunit.");
        }
      })
      .catch((err) => console.error("Delete error:", err));
  };

  const unitSelection = (unit, path) => {
    //console.log("Unit Path:", path); // use directly
    setSelectedUnit(path); // optional if needed elsewhere
    setSelectedSubtopic(null);
    setSelectedTest(null);
  };

  const toggleExpand = (id) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const fetchUnitCustomDescription = async (unitId) => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/getUnitCustomDescription/${unitId}?subjectName=${encodeURIComponent(targetSubject)}&dbname=${encodeURIComponent(courseName)}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("📥 Custom description response:", data);
        return data;
      }
      return null;
    } catch (error) {
      console.error("❌ Error fetching custom description:", error);
      return null;
    }
  };

  const handleUnitClick = (unit, path) => {
    console.log("📌 Unit clicked:", unit.unitName);
    console.log("📌 Full unit data:", unit);

    if (!selectedSubTopicUnitAudio) {
      console.log("no audio file bro");
    }
    setSelectedSubTopicUnitAudio([]);
    setRecordedVoiceFiles([]);
    setUploadedVoiceFiles([]);

    setSelectedSubTopicUnit(unit);

    const unitId = unit.id || unit._id;
    const rootId = findRootOfUnit(unitId, unitData);
    setFirstClicked(rootId);

    setLastClicked(unitId);

    console.log("🎯 Setting IDs:", {
      rootId: rootId,
      lastClicked: unitId,
      unitName: unit.unitName
    });

    // ✅ CRITICAL FIX: Update the lastInsertedSubtopicId for existing subtopic
    if (unitId) {
      localStorage.setItem("lastInsertedSubtopicId", unitId);
      console.log("✅ Updated lastInsertedSubtopicId for existing subtopic:", unitId);
    }

    toggleExpand(path);
    unitSelection(unit, path);
    setUnitPath(path);

    if (!unit.standard) setSelectedSubUnit(unit);

    const newAudioIds = Array.isArray(unit.audioFileId)
      ? unit.audioFileId
      : unit.audioFileId
        ? [unit.audioFileId]
        : [];

    setTimeout(() => {
      setSelectedSubTopicUnitAudio(newAudioIds);
      console.log("✅ Updated audio to:", newAudioIds);
    }, 0);
  };

  const currentUnits =
    standards.length > 0
      ? unitsMap[selectedStandard] || []
      : unitsMap.default || [];

  return {
    handleAddUnit,
    handleEditLesson,
    handleDeleteLesson,
    handleAddheadUnit,
    handleEditHeadLesson,
    handleDeleteHeadLesson,
    handleDeleteSubtopicReal,
    unitSelection,
    toggleExpand,
    fetchUnitCustomDescription,
    handleUnitClick,
    currentUnits,
  };
}