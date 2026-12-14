// src/pages/AdminRight/useAdminRightEffects.js
// All the "housekeeping" useEffect blocks of the old AdminRight.jsx
import { useEffect } from "react";
import { findUnitById } from "./helpers";

export default function useAdminRightEffects(s) {
  const {
    subjectName, selectedUnit, selectedSubTopicUnit, selectedSubUnit, standard,
    setCurrentContext,
    unitData, setSelectedSubTopicUnit, setSelectedSubTopicUnitAudio,
    editingQuestionIndex, questions, setQuestions, setQuestionTags, setCurrentQuestion,
    questionTags, currentQuestion,
    unitsMap, lessonSubtopicsMap, lessonTestsMap, keyPrefix,
    setServerAudioFiles,
    setToastMessage,
  } = s;

  const updateCurrentContext = () => {
    const context = {
      subject: subjectName || '',
      lesson: selectedUnit || '',
      subtopic: selectedSubTopicUnit?.unitName || selectedSubUnit?.unitName || '',
      standard: standard || ''
    };
    setCurrentContext(context);
    console.log("📋 Updated context for tags:", context);
  };

  useEffect(() => {
    updateCurrentContext();
  }, [subjectName, selectedUnit, selectedSubTopicUnit, selectedSubUnit, standard]);

  useEffect(() => {
    if (selectedSubTopicUnit?.audioFileId) {
      setServerAudioFiles(selectedSubTopicUnit.audioFileId);
    }
  }, [selectedSubTopicUnit]);

  useEffect(() => {
    if (unitData && selectedSubTopicUnit) {
      const activeId = selectedSubTopicUnit.id || selectedSubTopicUnit._id;
      if (activeId) {
        const updatedUnit = findUnitById(unitData, activeId);
        if (updatedUnit) {
          setSelectedSubTopicUnit(updatedUnit);
          if (updatedUnit.audioFileId) {
            setSelectedSubTopicUnitAudio([...updatedUnit.audioFileId]);
          }
        }
      }
    }
  }, [unitData]);

  // Add this near your other useEffects
  useEffect(() => {
    // When editingQuestionIndex changes, update questionTags from currentQuestion
    if (editingQuestionIndex !== null && questions[editingQuestionIndex]) {
      const question = questions[editingQuestionIndex];
      const tags = question.tags || question.questionTags || [];

      if (Array.isArray(tags) && tags.length > 0) {
        setQuestionTags([...tags]);

        // Also update currentQuestion if needed
        setCurrentQuestion(prev => ({
          ...prev,
          tags: [...tags]
        }));
      }
    }
  }, [editingQuestionIndex]);

  // Keep questionTags and currentQuestion.tags in sync
  useEffect(() => {
    // Only update if they're different to avoid loops
    if (JSON.stringify(questionTags) !== JSON.stringify(currentQuestion.tags)) {
      setCurrentQuestion(prev => ({
        ...prev,
        tags: questionTags.length > 0 ? [...questionTags] : []
      }));
    }
  }, [questionTags]);


  useEffect(() => {
    console.log("🔍 currentQuestion updated:", {
      text: currentQuestion.text?.substring(0, 20),
      tags: currentQuestion.tags,
      hasTagsProperty: 'tags' in currentQuestion
    });
  }, [currentQuestion]);

  // Add this useEffect to monitor questions changes
  useEffect(() => {
    console.log("📚 questions array updated:", {
      count: questions.length,
      tagsInQuestions: questions.map(q => q.tags || 'no tags')
    });
  }, [questions]);

  // Add this effect somewhere in your component
  useEffect(() => {
    if (editingQuestionIndex !== null && questions[editingQuestionIndex]) {
      // Update the specific question in the questions array when currentQuestion changes
      const updatedQuestions = [...questions];
      updatedQuestions[editingQuestionIndex] = {
        ...updatedQuestions[editingQuestionIndex],
        ...currentQuestion
      };
      setQuestions(updatedQuestions);
    }
  }, [currentQuestion, editingQuestionIndex]);

  useEffect(() => {
    localStorage.setItem(
      `admin_unitsMap_${keyPrefix}`,
      JSON.stringify(unitsMap)
    );
    localStorage.removeItem(`admin_unitsMap_${keyPrefix}`);
  }, [unitsMap]);

  useEffect(() => {
    localStorage.setItem(
      `admin_subtopicsMap_${keyPrefix}`,
      JSON.stringify(lessonSubtopicsMap)
    );
    localStorage.removeItem(`admin_subtopicsMap_${keyPrefix}`);
  }, [lessonSubtopicsMap]);

  useEffect(() => {
    localStorage.setItem(
      `admin_testsMap_${keyPrefix}`,
      JSON.stringify(lessonTestsMap)
    );
    localStorage.removeItem(`admin_testsMap_${keyPrefix}`);
  }, [lessonTestsMap]);

  // Scroll the selected item into view in the left list
  useEffect(() => {
    const id = selectedSubTopicUnit?.id || selectedSubTopicUnit?._id;
    if (!id) return;

    const t = setTimeout(() => {
      const el = document.querySelector(`[data-unit-id="${id}"]`);
      if (el) {
        el.scrollIntoView({
          block: "nearest",
          behavior: "smooth"
        });
      }
    }, 100);

    return () => clearTimeout(t);
  }, [selectedSubTopicUnit?.id, selectedSubTopicUnit?._id]);

  //update fetch for delete audio

  useEffect(() => {
    if (selectedSubTopicUnit?.audioFileId) {
      setServerAudioFiles(selectedSubTopicUnit.audioFileId);
    }
  }, [selectedSubTopicUnit]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // Case 1: Saved flag
    if (params.get("saved") === "true") {
      setToastMessage("✅ Video downloaded!");
    }

    // Case 2: Message string (optional if you pass messages)
    if (params.get("message")) {
      setToastMessage(params.get("message"));
    }

    // Auto-hide after 4s
    if (params.get("saved") === "true" || params.get("message")) {
      setTimeout(() => setToastMessage(""), 4000);
    }
  }, []);

  return { updateCurrentContext };
}