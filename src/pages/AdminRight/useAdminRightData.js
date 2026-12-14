// src/pages/AdminRight/useAdminRightData.js
// getAllData + session check + "return from AI page" effects
import { useEffect } from "react";
import { API_BASE_URL } from "../../config";
import { findRootOfUnit } from "./helpers";

export default function useAdminRightData(s) {
  const {
    navigate,
    hasCheckedSession, setHasCheckedSession,
    hasFetchedData, setHasFetchedData,
    subjectName, courseName, standard, currentLanguage, setCurrentLanguage,
    unitData, setUnitData,
    lessonList, setSelectedLesson,
    toastMessage, setToastMessage,
    setSelectedSubTopicUnit, setSelectedSubUnit,
    setFirstClicked, setLastClicked,
    setSelectedUnit, setSelectedTest, setEditSelecetedSubUnit,
    setShowExplanationForm, setShowTestForm,
  } = s;

  const getAllData = (lang = currentLanguage) => {
    return new Promise((resolve, reject) => {
      const start = performance.now();

      // List of subjects that don't require standard
      const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas', 'JEE Previous Questions', 'Previous Questions'];

      const activeSubject = lang === 'ta' ? `${subjectName}_ta` : subjectName;

      // Check if this is a special subject
      const isSpecialSubject = subjectsWithoutStandard.includes(subjectName);

      console.log("🔍 getAllData - Subject Analysis:", {
        subjectName: activeSubject,
        isSpecialSubject,
        standard,
        courseName
      });

      let apiUrl;
      if (isSpecialSubject) {
        // For special subjects: Don't send standard parameter
        apiUrl = `${API_BASE_URL}/getAllUnitsWithoutStandard/${courseName}/${activeSubject}`;
      } else {
        // For normal subjects: Include standard
        apiUrl = `${API_BASE_URL}/getAllUnits/${courseName}/${activeSubject}/${standard}`;
      }

      fetch(apiUrl, {
        method: "GET",
        credentials: "include",
      })
        .then((resp) => {
          if (!resp.ok) {
            throw new Error(`HTTP error! status: ${resp.status}`);
          }
          return resp.json();
        })
        .then((data) => {
          const end1 = performance.now();
          console.log(`✅ Data fetched in ${end1 - start} ms`);

          let processedData = data;

          if (isSpecialSubject) {
            console.log("🎯 Processing special subject data structure to match original subjects");

            processedData = data.map(unit => ({
              ...unit,
              id: unit.id || unit._id,
              isLesson: true, // Ensure isLesson is true for all special subject units
              standard: "special",
              units: unit.units || [],
              test: unit.test || [],
              imageUrls: unit.imageUrls || [],
              audioFileId: unit.audioFileId || [],
              tags: unit.tags || []
            }));
          } else {
            // Ensure ID consistency for normal subjects too
            processedData = data.map(unit => ({
              ...unit,
              id: unit.id || unit._id,
              isLesson: true // Ensure isLesson is true for normal subjects too
            }));
          }

          setUnitData(processedData);
          resolve(processedData); // Resolve with the data
        })
        .catch((err) => {
          console.error("❌ Session check failed:", err);
          reject(err);
        });
    });
  };

  const handleLanguageChange = (lang) => {
    setCurrentLanguage(lang);

    // clear anything selected from the previous language
    setSelectedSubTopicUnit(null);
    setSelectedSubUnit(null);
    setSelectedUnit("");
    setSelectedTest(null);
    setEditSelecetedSubUnit("");
    setShowExplanationForm(false);
    setShowTestForm(false);
    setFirstClicked(null);
    setLastClicked(null);

    getAllData(lang);
  };

  // FIXED: Add these state variables and useEffect with proper dependencies
  useEffect(() => {
    if (hasCheckedSession) return;

    let isMounted = true;
    const controller = new AbortController();

    console.log("API Base URL:", API_BASE_URL);
    fetch(`${API_BASE_URL}/checkSession`, {
      method: "GET",
      credentials: "include",
      signal: controller.signal
    })
      .then((resp) => resp.json())
      .then((data) => {
        if (!isMounted) return;

        if (data.status === "failed") {
          navigate("/signin");
          return;
        }
        if (data.status === "pass" && !hasFetchedData) {
          getAllData();
          setHasFetchedData(true);
        }
        setHasCheckedSession(true);
      })
      .catch((err) => {
        if (isMounted && err.name !== 'AbortError') {
          console.log("Session check failed:", err);
        }
      });

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [navigate, hasCheckedSession, hasFetchedData]);


  useEffect(() => {
    const aiSaved = localStorage.getItem("generatedAIVideoUrl");
    if (aiSaved) {
      console.log("🔁 Detected new AI content — refreshing data...");
      localStorage.removeItem("generatedAIVideoUrl");
      getAllData();
    }
  }, []);

  useEffect(() => {
    const openLessonId = localStorage.getItem("openLessonId");
    if (openLessonId && lessonList.length > 0) {
      const lesson = lessonList.find((l) => l.id === openLessonId);
      if (lesson) setSelectedLesson(lesson); // your existing selected lesson state
      localStorage.removeItem("openLessonId");
    }
  }, [lessonList]);

  // Add this useEffect to detect return from AI page and refresh data
  useEffect(() => {
    const checkForReturnFromAI = () => {
      const params = new URLSearchParams(window.location.search);

      // Check if we're returning from AI video generation
      const saved = params.get("saved") === "true";
      const videoUrl = params.get("videoUrl");
      const subtopicId = params.get("subtopicId");
      const s3Path = params.get("s3Path");
      const timestamp = params.get("timestamp");

      if (saved && subtopicId) {
        console.log("🎬 Detected return from AI page - refreshing data...", {
          subtopicId,
          videoUrl,
          s3Path,
          timestamp
        });

        // Show success message
        setToastMessage("✅ AI Video saved successfully! Refreshing data...");

        // Clear URL parameters to prevent repeated refreshes
        window.history.replaceState({}, document.title, "/adminright");

        // Refresh all data from server
        getAllData().then((refreshedData) => {
          console.log("✅ Data refreshed successfully");

          // Try to find and select the subtopic that was updated
          if (subtopicId && refreshedData) {
            setTimeout(() => {
              const findAndSelectSubtopic = (units) => {
                for (const unit of units) {
                  if (unit.id === subtopicId || unit._id === subtopicId) {
                    setSelectedSubTopicUnit(unit);
                    setSelectedSubUnit(unit);
                    const rootId = findRootOfUnit(unit.id, refreshedData);
                    setFirstClicked(rootId);
                    setLastClicked(unit.id);
                    return true;
                  }
                  if (unit.units) {
                    if (findAndSelectSubtopic(unit.units)) return true;
                  }
                }
                return false;
              };

              findAndSelectSubtopic(refreshedData);

              // Show success message with path info
              if (s3Path) {
                setToastMessage(`✅ Video saved to: ${s3Path}`);
              } else {
                setToastMessage("✅ AI Video saved successfully!");
              }
            }, 500);
          }
        });
      }
    };

    checkForReturnFromAI();
  }, []); // Run once on mount

  // Replace your existing URL parameter useEffect with this enhanced version
  useEffect(() => {
    // Check for URL parameters when component mounts
    const urlParams = new URLSearchParams(window.location.search);

    const videoSaved = urlParams.get("saved") === "true";
    const videoGenerated = urlParams.get("videoGenerated") === "true";
    const subtopicId = urlParams.get("subtopicId");
    const subjectNameParam = urlParams.get("subjectName");
    const dbname = urlParams.get("dbname");
    const s3Path = urlParams.get("s3Path");
    const standard = urlParams.get("standard");
    const lesson = urlParams.get("lesson");
    const topic = urlParams.get("topic");

    if ((videoSaved || videoGenerated) && subtopicId) {
      console.log("🎬 Video operation detected for subtopic:", subtopicId);

      // Only show toast if we're not already showing one
      if (!toastMessage) {
        if (s3Path) {
          setToastMessage(`✅ AI Video saved to: ${s3Path}`);
        } else {
          setToastMessage(videoSaved ? "✅ AI Video saved successfully!" : "🎬 AI Video generated!");
        }
      }

      // Refresh the data to show the new video
      getAllData().then((refreshedData) => {
        console.log("✅ Data refreshed after video operation");

        // If we have the subtopicId, try to find and select it
        if (subtopicId && refreshedData) {
          setTimeout(() => {
            const findAndSelectSubtopic = (units) => {
              for (const unit of units) {
                if (unit.id === subtopicId || unit._id === subtopicId) {
                  setSelectedSubTopicUnit(unit);
                  setSelectedSubUnit(unit);
                  const rootId = findRootOfUnit(unit.id, refreshedData);
                  setFirstClicked(rootId);
                  setLastClicked(unit.id);
                  return true;
                }
                if (unit.units) {
                  if (findAndSelectSubtopic(unit.units)) return true;
                }
              }
              return false;
            };

            findAndSelectSubtopic(refreshedData);
          }, 500);
        }
      });

      // Clean up URL after a short delay
      setTimeout(() => {
        window.history.replaceState({}, document.title, "/adminright");
      }, 100);
    }
  }, [unitData]); // Add unitData as dependency

  return { getAllData, handleLanguageChange };
}