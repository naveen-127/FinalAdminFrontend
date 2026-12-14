// src/pages/AdminRight/useMoveHandlers.js
// Move lesson / subtopic / test up or down
import { API_BASE_URL } from "../../config";
import { findParentUnit, findUnitById, findTestInUnitData } from "./helpers";

export default function useMoveHandlers(s, getAllData) {
  const {
    courseName, subjectName, targetSubject, standard,
    unitData, firstClicked, lastClicked,
    setIsMoving, setMovingItem,
    selectedSubUnit, setSelectedSubUnit, setSelectedSubTopicUnit,
    selectedTest, setSelectedTest,
  } = s;

  // Move lesson up/down - Updated for root-level units
  const handleMoveLesson = async (lesson, direction) => {
    if (!lesson || !lesson.id) {
      alert("No lesson selected for moving");
      return;
    }

    setIsMoving(true);
    setMovingItem(lesson);

    try {
      // Check if this is a special subject
      const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas', 'JEE Previous Questions', 'Previous Questions'];
      const isSpecialSubject = subjectsWithoutStandard.includes(subjectName);

      console.log("🎯 Moving lesson:", {
        lessonId: lesson.id,
        lessonName: lesson.unitName,
        isSpecialSubject,
        subjectName,
        courseName
      });

      // Determine if this is a root-level unit
      const isRootLevel = unitData.some(unit => unit.id === lesson.id);

      console.log("📊 Lesson type:", isRootLevel ? "ROOT LEVEL" : "NESTED");
      console.log("📊 All unit data:", unitData.map(u => ({
        id: u.id,
        name: u.unitName,
        isRoot: true,
        childCount: u.units?.length || 0
      })));

      let moveData;
      let url;

      if (isSpecialSubject) {
        // For special subjects, use the special endpoint
        url = `${API_BASE_URL}/moveSpecialSubjectLesson/${direction}`;
        moveData = {
          dbname: courseName,
          subjectName: targetSubject,
          parentId: lesson.id,
          rootId: lesson.id,
          unitName: lesson.unitName,
          explanation: lesson.explanation || "",
          imageUrls: lesson.imageUrls || [],
          audioFileId: lesson.audioFileId || [],
          tags: lesson.tags || [],
          aiVideoUrl: lesson.aiVideoUrl || "",
          isSpecialSubject: true
        };
      } else {
        if (isRootLevel) {
          // This is a root-level unit - use the new root unit endpoint
          console.log("📁 Moving root-level unit with new endpoint");
          url = `${API_BASE_URL}/moveRootUnit/${direction}`;
          moveData = {
            dbname: courseName,
            subjectName: targetSubject,
            unitId: lesson.id,
            unitName: lesson.unitName,
            standard: lesson.standard || standard
          };
        } else {
          // This is a nested unit - find its parent
          const parentInfo = findParentUnit(unitData, lesson.id);

          if (!parentInfo) {
            console.error("❌ Could not find parent for nested lesson:", lesson);
            alert("Could not find the parent unit for this lesson. Please refresh and try again.");
            setIsMoving(false);
            setMovingItem(null);
            return;
          }

          console.log("📁 Found parent:", parentInfo);
          url = `${API_BASE_URL}/moveUnit/${direction}`;
          moveData = {
            dbname: courseName,
            subjectName: targetSubject,
            parentId: lesson.id,
            rootId: parentInfo.rootId,
            unitName: lesson.unitName,
            explanation: lesson.explanation || "",
            imageUrls: lesson.imageUrls || [],
            audioFileId: lesson.audioFileId || [],
            tags: lesson.tags || [],
            aiVideoUrl: lesson.aiVideoUrl || "",
            standard: lesson.standard || standard
          };
        }
      }

      console.log("🔄 Moving lesson data:", JSON.stringify(moveData, null, 2));
      console.log("📡 Using URL:", url);

      const response = await fetch(url, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(moveData)
      });

      const data = await response.json();
      console.log("Move lesson response:", data);

      if (data.status === "success") {
        alert(`✅ Lesson moved ${direction} successfully`);
        await getAllData();
      } else {
        alert(`Failed to move lesson: ${data.message || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error moving lesson:", error);
      alert("Error moving lesson. Please try again.");
    } finally {
      setIsMoving(false);
      setMovingItem(null);
    }
  };

  // Move subtopic up/down
  const handleMoveSubtopic = async (subUnit, direction) => {
    if (!subUnit || !subUnit.id) {
      alert("No subtopic selected for moving");
      return;
    }

    if (!firstClicked) {
      alert("Cannot move subtopic: Missing root reference");
      return;
    }

    setIsMoving(true);
    setMovingItem(subUnit);

    try {
      const moveData = {
        dbname: courseName,
        subjectName: targetSubject,
        parentId: subUnit.id, // The ID of the unit to move
        rootId: firstClicked, // The root ID
        unitName: subUnit.unitName,
        explanation: subUnit.explanation || "",
        imageUrls: subUnit.imageUrls || [],
        audioFileId: subUnit.audioFileId || [],
        tags: subUnit.tags || [],
        aiVideoUrl: subUnit.aiVideoUrl || ""
      };

      console.log("🔄 Moving subtopic data:", moveData);

      const response = await fetch(`${API_BASE_URL}/moveUnit/${direction}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(moveData)
      });

      const data = await response.json();
      console.log("Move response:", data);

      if (data.status === "success") {
        alert(`✅ Subtopic moved ${direction} successfully`);

        // Refresh all data
        getAllData();

        // Reselect the unit if it was selected
        if (selectedSubUnit && selectedSubUnit.id === subUnit.id) {
          // Wait a bit for data refresh
          setTimeout(() => {
            const updatedUnit = findUnitById(unitData, subUnit.id);
            if (updatedUnit) {
              setSelectedSubUnit(updatedUnit);
              setSelectedSubTopicUnit(updatedUnit);
            }
          }, 500);
        }
      } else {
        alert(`Failed to move subtopic: ${data.message || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error moving subtopic:", error);
      alert("Error moving subtopic. Please try again.");
    } finally {
      setIsMoving(false);
      setMovingItem(null);
    }
  };

  // Move test up/down
  const handleMoveTest = async (test, direction) => {
    if (!test || !test.testName) {
      alert("No test selected for moving");
      return;
    }

    if (!firstClicked || !lastClicked) {
      alert("Cannot move test: Missing parent/root references");
      return;
    }

    setIsMoving(true);
    setMovingItem(test);

    try {
      const params = new URLSearchParams({
        rootId: firstClicked,
        parentId: lastClicked,
        testName: test.testName || test.name,
        dbname: courseName,
        subjectName: targetSubject
      });

      const response = await fetch(`${API_BASE_URL}/moveTest/${direction}?${params}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" }
      });

      const data = await response.json();
      console.log("Move test response:", data);

      if (data.status === "success") {
        alert(`✅ Test moved ${direction} successfully`);

        // Refresh all data
        getAllData();

        // Reselect the test if it was selected
        if (selectedTest && selectedTest.testName === test.testName) {
          setTimeout(() => {
            const updatedTest = findTestInUnitData(unitData, test.testName || test.name);
            if (updatedTest) {
              setSelectedTest(updatedTest);
            }
          }, 500);
        }
      } else {
        alert(`Failed to move test: ${data.message || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error moving test:", error);
      alert("Error moving test. Please try again.");
    } finally {
      setIsMoving(false);
      setMovingItem(null);
    }
  };

  return { handleMoveLesson, handleMoveSubtopic, handleMoveTest };
}