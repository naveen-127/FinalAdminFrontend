// src/pages/AdminRight/useTestHandlers.js
// Question add/edit, test save/update/edit/delete/reset
import { API_BASE_URL } from "../../config";
import { uploadFileToBackend } from "./helpers";

export default function useTestHandlers(s, getAllData) {
  const {
    courseName, targetSubject,
    firstClicked, lastClicked,
    selectedUnit, setSelectedUnit,
    testName, setTestName,
    passPercentage, setPassPercentage, setTestTimeLimit,
    testTags, setTestTags, setTestTagInput,
    questions, setQuestions,
    currentQuestion, setCurrentQuestion, emptyQuestion,
    questionTags, setQuestionTags, setQuestionTagInput,
    editingQuestionIndex, setEditingQuestionIndex,
    editingTestIndex, setEditingTestIndex,
    oldQuestionForDeletion, setOldQuestionForDeletion,
    setSelectedTest, setShowTestForm, setShowExplanationForm,
  } = s;

  const handleAddQuestion = () => {
    const hasQuestion =
      (currentQuestion.text && currentQuestion.text.trim() !== "") ||
      currentQuestion.questionImages?.length > 0;
    const hasAtLeastOneOption = currentQuestion.options.some(
      (opt) => (opt.text && opt.text.trim() !== "") || opt.image !== null
    );
    const hasCorrectAnswer =
      currentQuestion.correctIndex !== null &&
      ((currentQuestion.options[currentQuestion.correctIndex]?.text &&
        currentQuestion.options[currentQuestion.correctIndex]?.text.trim() !==
        "") ||
        currentQuestion.options[currentQuestion.correctIndex]?.image !== null);
    const hasExplanation =
      currentQuestion.explanation && currentQuestion.explanation.trim() !== "";

    if (
      !hasQuestion ||
      !hasAtLeastOneOption ||
      !hasCorrectAnswer ||
      !hasExplanation
    ) {
      alert(
        "Please add a question (text and/or image), at least one option (text and/or image), select a valid correct answer, and provide an explanation."
      );
      return;
    }

    console.log("💾 handleAddQuestion - Saving question with:");
    console.log("  - Tags from currentQuestion:", currentQuestion.tags);
    console.log("  - Tags from questionTags state:", questionTags);
    console.log("  - Editing index:", editingQuestionIndex);

    // Determine which tags to use - prioritize questionTags if available
    const tagsToSave = questionTags.length > 0
      ? [...questionTags]
      : (currentQuestion.tags && currentQuestion.tags.length > 0
        ? [...currentQuestion.tags]
        : []);

    if (editingQuestionIndex !== null) {
      // Editing existing question
      const updatedQuestions = [...questions];

      // Create the updated question with ALL currentQuestion data
      const updatedQuestion = {
        ...currentQuestion,
        tags: tagsToSave,
      };

      // Make sure options are properly formatted
      updatedQuestion.options = currentQuestion.options.map((opt, idx) => {
        const fieldName = `option${idx + 1}`;
        const imageFieldName = `option${idx + 1}Image`;

        // Preserve existing option formats
        if (typeof opt === 'object') {
          return opt;
        }
        return opt;
      });

      updatedQuestions[editingQuestionIndex] = updatedQuestion;
      setQuestions(updatedQuestions);
      setEditingQuestionIndex(null);

      console.log("✅ Updated question at index", editingQuestionIndex);
      console.log("📦 Updated question data:", updatedQuestion);
      console.log("📦 Tags saved:", updatedQuestion.tags);
    } else {
      // Adding new question
      const newQuestion = {
        ...currentQuestion,
        tags: tagsToSave,
      };
      setQuestions([...questions, newQuestion]);

      console.log("✅ Added new question with tags:", newQuestion.tags);
    }

    // Reset with tags included
    setCurrentQuestion({
      ...emptyQuestion,
      tags: [], // Reset tags in current question
    });
    setQuestionTags([]); // Reset question tags state
    setQuestionTagInput('');
  };

  const handleEditQuestion = (index) => {
    const q = questions[index];

    console.log("📝 Editing question:", q);
    console.log("🔖 Question tags from question object:", q.tags);

    // Create a clean copy of the question data with ALL fields properly mapped
    const questionData = {
      // 🔹 Question text and image
      text: q.text || q.question || "",
      questionImages: q.questionImages || [],

      // 🔹 Options - handle both string and object formats
      options: [
        {
          text: q.option1 || (q.options?.[0]?.text) || "",
          image: q.option1Image || (q.options?.[0]?.image) || null,
        },
        {
          text: q.option2 || (q.options?.[1]?.text) || "",
          image: q.option2Image || (q.options?.[1]?.image) || null,
        },
        {
          text: q.option3 || (q.options?.[2]?.text) || "",
          image: q.option3Image || (q.options?.[2]?.image) || null,
        },
        {
          text: q.option4 || (q.options?.[3]?.text) || "",
          image: q.option4Image || (q.options?.[3]?.image) || null,
        },
      ],

      // 🔹 Correct answer index
      correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,

      // 🔹 Explanation / solution text and image
      explanation: q.explanation || "",
      solutionImages: q.solutionImages || [],

      // 🔹 Table-related fields
      rows: q.rows || 0,
      cols: q.cols || 0,
      tableData: q.tableData || [],

      // 🔹 Matching / advanced question support
      showMatches: q.showMatches || false,
      tableEditable: q.tableEditable || false,
      showQuestionInput: false,
      showSolutionInput: false,

      // 🔹 CRITICAL FIX: Ensure tags are properly copied
      // Try multiple possible tag field locations
      tags: (() => {
        // Check all possible tag locations
        if (Array.isArray(q.tags) && q.tags.length > 0) {
          return [...q.tags];
        }
        if (Array.isArray(q.questionTags) && q.questionTags.length > 0) {
          return [...q.questionTags];
        }
        if (Array.isArray(q.keywords) && q.keywords.length > 0) {
          return [...q.keywords];
        }
        return [];
      })(),
    };

    console.log("📦 Setting currentQuestion with tags:", questionData.tags);

    // Set current question with the tags
    setCurrentQuestion(questionData);

    // CRITICAL: Set questionTags state for the tag input UI
    setQuestionTags(questionData.tags.length > 0 ? [...questionData.tags] : []);
    setQuestionTagInput('');

    setEditingQuestionIndex(index);
  };

  // Add this function to fetch specific test data
  const fetchTestDetails = async (parentId, testName) => {
    try {
      // You need to create this endpoint in your backend
      const res = await fetch(
        `${API_BASE_URL}/getTest/${parentId}/${testName}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);

      const testData = await res.json();
      return testData;
    } catch (err) {
      console.error("Failed to fetch test details:", err);
      return null;
    }
  };

  // 🔹 Special processor for updates that handles existing URLs properly
  const processQuestion = async (q) => {
    console.log("🔄 Processing question for UPDATE:", q);
    console.log("🔄 Processing question for UPDATE:", q);
    console.log("🔍 Question object keys:", Object.keys(q));
    console.log("🔍 Question tags in processQuestion:", q.tags);
    console.log("🔍 Is tags an array?", Array.isArray(q.tags));

    // ✅ Handle question images
    const questionImageUrls = [];
    if (q.questionImages && q.questionImages.length > 0) {
      for (const img of q.questionImages) {
        if (img instanceof File) {
          const url = await uploadFileToBackend(img, "questions");
          if (url) questionImageUrls.push(url);
        } else if (typeof img === "string" && img.startsWith("http")) {
          questionImageUrls.push(img);
        }
      }
    }

    // ✅ Handle solution images
    const solutionImageUrls = [];
    if (q.solutionImages && q.solutionImages.length > 0) {
      for (const img of q.solutionImages) {
        if (img instanceof File) {
          const url = await uploadFileToBackend(img, "solutions");
          if (url) solutionImageUrls.push(url);
        } else if (typeof img === "string" && img.startsWith("http")) {
          solutionImageUrls.push(img);
        }
      }
    }

    // ✅ Process options
    const processedOptions = [];
    for (let i = 0; i < 4; i++) {
      const opt = q.options?.[i];
      const isString = typeof opt === "string";

      const text = isString ? opt : opt?.text || `Option ${i + 1}`;
      let image = null;

      if (!isString && opt?.image) {
        if (opt.image instanceof File) {
          image = await uploadFileToBackend(opt.image, "options");
        } else if (
          typeof opt.image === "string" &&
          opt.image.startsWith("http")
        ) {
          image = opt.image;
        }
      }

      processedOptions.push({ text, image });
    }

    // ✅ CRITICAL FIX: Include tags from the question
    const processedQuestion = {
      question: q.text || "",
      questionImages: questionImageUrls,
      explanation: q.explanation || "",
      solutionImages: solutionImageUrls,

      option1: processedOptions[0].text,
      option1Image: processedOptions[0].image,
      option2: processedOptions[1].text,
      option2Image: processedOptions[1].image,
      option3: processedOptions[2].text,
      option3Image: processedOptions[2].image,
      option4: processedOptions[3].text,
      option4Image: processedOptions[3].image,

      correctIndex: q.correctIndex || 0,

      // ✅ Include table data
      rows: q.rows || 0,
      cols: q.cols || 0,
      tableData: q.tableData || [],

      // ✅ CRITICAL: Include question tags
      tags: q.tags || [], // This was missing!
    };

    console.log("✅ Processed question with tags:", processedQuestion.tags);
    return processedQuestion;
  };

  const resetTestForm = () => {
    console.log("🔄 Resetting test form");

    setTestName("");
    setPassPercentage("");
    setTestTimeLimit("");
    setQuestions([]);
    setShowExplanationForm(false);
    setShowTestForm(false);
    setTestTags([]);
    setTestTagInput('');

    // Reset current question
    setCurrentQuestion({
      text: "",
      image: null,
      questionImages: [],
      options: [
        { text: "", image: null },
        { text: "", image: null },
        { text: "", image: null },
        { text: "", image: null },
      ],
      correctIndex: null,
      explanation: "",
      solutionImages: [],
      rows: 1,
      cols: 1,
      tableData: [],
      showMatches: false,
      tableEditable: false,
      showQuestionInput: false,
      showSolutionInput: false,
    });

    setQuestionTags([]);
    setQuestionTagInput('');

    // Reset editing states
    setEditingTestIndex(null);
    setOldQuestionForDeletion("");
    setEditingQuestionIndex(null);

    console.log("✅ Test form reset complete");
  };

  // 🔹 Save Test Handler
  const handleSaveTest = async () => {
    if (!selectedUnit)
      return alert("Please select a lesson before saving the test.");
    if (!testName.trim()) return alert("Please enter a test name.");

    const pass = parseInt(passPercentage);
    if (!pass || pass <= 0 || pass > 100)
      return alert("Pass percentage must be between 1 and 100.");
    if (questions.length === 0)
      return alert("Add at least one question before saving the test.");

    try {
      // ✅ Process all questions
      const processedQuestions = [];
      for (const q of questions) {
        const processed = await processQuestion(q);
        processedQuestions.push(processed);

        // Debug log for tags
        console.log("📝 Question tags being saved:", {
          question: q.text?.substring(0, 50),
          tags: q.tags,
          processedTags: processed.tags
        });
      }

      const testDatas = {
        dbname: courseName,
        rootId: firstClicked,
        parentId: lastClicked,
        subjectName: targetSubject,
        testName: testName.trim(),
        unitName: selectedUnit,
        marks: pass,
        questionsList: processedQuestions,
        tags: testTags, // This is for test-level tags
      };

      console.log("🚀 Final Test Data:", JSON.stringify(testDatas, null, 2));

      console.log("🔍 QUESTION TAGS VERIFICATION:");
      testDatas.questionsList.forEach((q, idx) => {
        console.log(`Q${idx + 1}:`, {
          question: q.question?.substring(0, 50),
          tags: q.tags,
          hasTags: Array.isArray(q.tags),
          tagsCount: q.tags?.length || 0
        });
      });

      // Debug: Check if question tags are present
      if (testDatas.questionsList && testDatas.questionsList.length > 0) {
        console.log("🔍 Checking question tags in final payload:");
        testDatas.questionsList.forEach((q, idx) => {
          console.log(`Q${idx + 1} tags:`, q.tags);
        });
      }

      const url =
        editingTestIndex === "value"
          ? `${API_BASE_URL}/updateQuestion/${lastClicked}/${oldQuestionForDeletion}`
          : `${API_BASE_URL}/addQuestion/${lastClicked}`;
      const method = editingTestIndex === "value" ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testDatas),
      });

      if (!res.ok) {
        const errorMsg = await res.text();
        console.error("❌ Backend error:", errorMsg);
        throw new Error(`Failed to save test: ${res.status}`);
      }

      const data = await res.json();
      console.log("✅ Test submitted:", data);

      // Reset UI
      getAllData();
      setSelectedTest(null);
      resetTestForm();
      setCurrentQuestion({
        rows: 1,
        cols: 1,
        tableData: [],
        showMatches: false,
        tableEditable: false,
      });
    } catch (err) {
      console.error("⚠️ Submission failed:", err);
    }
  };

  const handleUpdateTest = async () => {
    console.log("🔍 ========== UPDATE TEST DEBUG INFO ==========");

    // Validation
    if (!selectedUnit) {
      alert("Please select a lesson before updating the test.");
      return;
    }

    if (!testName.trim()) {
      alert("Please enter a test name.");
      return;
    }

    if (!oldQuestionForDeletion) {
      alert("Cannot update test: Original test name not found.");
      return;
    }

    const pass = parseInt(passPercentage);
    if (!pass || pass <= 0 || pass > 100) {
      alert("Pass percentage must be between 1 and 100.");
      return;
    }

    if (!questions || questions.length === 0) {
      alert("Add at least one question before updating.");
      return;
    }

    try {
      console.log("🔄 Processing questions for upload...");

      // 🔹 Process all questions
      const processedQuestions = [];
      for (const q of questions) {
        const processed = await processQuestion(q);
        processedQuestions.push(processed);
      }

      // 🔹 ADDED: COMPLETE DEBUG SECTION - Check ALL data before final payload
      console.log(
        "🔍 ========== COMPLETE PROCESSED QUESTIONS DEBUG =========="
      );
      console.log("Total questions processed:", processedQuestions.length);

      processedQuestions.forEach((question, index) => {
        console.log(`\n📋 QUESTION ${index + 1} FULL DATA:`);
        console.log(JSON.stringify(question, null, 2));
      });

      // Check specific fields you're concerned about
      console.log("\n🔍 SPECIFIC FIELDS CHECK:");
      processedQuestions.forEach((q, index) => {
        console.log(`Q${index + 1} - Explanation: "${q.explanation}"`);
        console.log(`Q${index + 1} - Correct Index: ${q.correctIndex}`);
        console.log(`Q${index + 1} - Option 2: "${q.option2}"`);
        console.log(
          `Q${index + 1} - All Options: 1:"${q.option1}", 2:"${q.option2
          }", 3:"${q.option3}", 4:"${q.option4}"`
        );
      });
      console.log("🔍 =======================================================");

      console.log("✅ Processed questions:", processedQuestions);

      console.log("🔍 QUESTION TAGS VERIFICATION IN UPDATE:");
      processedQuestions.forEach((q, idx) => {
        console.log(`Q${idx + 1}:`, {
          question: q.question?.substring(0, 50),
          tags: q.tags,
          hasTags: Array.isArray(q.tags),
          tagsCount: q.tags?.length || 0,
          isTagsArray: Array.isArray(q.tags)
        });
      });

      // 🔹 Prepare payload with ALL required fields
      const testData = {
        dbname: courseName,
        rootId: firstClicked,
        parentId: lastClicked,
        subjectName: targetSubject,
        testName: testName.trim(),
        unitName: selectedUnit,
        marks: pass,
        questionsList: processedQuestions,
        tags: testTags,
      };

      // console.log("🔍 Current explanation value:", formState.explanation);

      console.log(
        "🚀 Final Update Payload:",
        JSON.stringify(testData, null, 2)
      );

      // ✅ FIX: Use the correct API_BASE_URL and ensure proper encoding
      const encodedOldTestName = encodeURIComponent(oldQuestionForDeletion);
      const url = `${API_BASE_URL}/updateQuestion/${lastClicked}/${encodedOldTestName}`;

      console.log("📡 Making PUT request to:", url);

      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testData),
      });

      console.log("📨 Response Status:", res.status);

      if (!res.ok) {
        const errorMsg = await res.text();
        console.error("❌ Backend error response:", errorMsg);
        throw new Error(`Failed to update test: ${res.status} - ${errorMsg}`);
      }

      const data = await res.json();
      console.log("✅ Test updated successfully:", data);

      // ✅ CRITICAL: Create updated test object with the processed data
      const updatedTest = {
        testName: testName.trim(),
        name: testName.trim(),
        marks: pass,
        passPercentage: pass,
        questionsList: processedQuestions,
        questions: processedQuestions,
        unitName: selectedUnit,
      };

      // ✅ Update selectedTest with the new data immediately
      setSelectedTest(updatedTest);
      console.log("✅ Immediately updated selectedTest:", updatedTest);

      // ✅ Refresh all data from server
      await getAllData();

      // ✅ Reset form and states
      resetTestForm();
      setEditingTestIndex(null);
      setOldQuestionForDeletion("");

      alert("✅ Test updated successfully!");
    } catch (err) {
      console.error("⚠️ Update failed:", err);
      alert(`Failed to update test: ${err.message}`);
    }
  };

const handleEditTest = async (test, startIndex = 0) => {
    if (!test) return;

    console.log("🎯 Starting edit mode for test:", test.testName || test.name);

    // ✅ 1. Set editing state
    setEditingTestIndex("editing");

    // ✅ 2. CRITICAL: Set the old test name for the update API call
    const oldTestName = test.testName || test.name;
    setOldQuestionForDeletion(oldTestName);

    // ✅ 3. Set the selected unit from the test data
    if (test.unitName) {
      setSelectedUnit(test.unitName);
    }

    // ✅ 4. Show form
    setShowTestForm(true);
    setShowExplanationForm(false);

    // ✅ 5. Load test-level fields
    setTestName(test.name || test.testName || "");
    setPassPercentage(test.passPercentage || test.marks || "");
    setTestTags(test.tags || []);

    // ✅ 6. Use the existing test data directly (no refresh needed)
    console.log("✅ Using existing test data for editing:", test);

    // ✅ 7. Extract questions - IMPROVED handling
    const questionArray = test.questionsList || test.questions || [];

    if (Array.isArray(questionArray) && questionArray.length > 0) {
      const formattedQuestions = questionArray.map((q, index) => {
        // Ensure we have a proper question object with all required fields
        const question = {
          id: q.id || q._id || `q-${index}`, // ✅ FIX: Handle both id and _id
          text: q.question || q.text || "",
          questionImages: Array.isArray(q.questionImages)
            ? q.questionImages
            : [],
          options: [
            {
              text: q.option1 || "",
              image: q.option1Image || null,
            },
            {
              text: q.option2 || "",
              image: q.option2Image || null,
            },
            {
              text: q.option3 || "",
              image: q.option3Image || null,
            },
            {
              text: q.option4 || "",
              image: q.option4Image || null,
            },
          ],
          correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,
          explanation: q.explanation || "",
          solutionImages: Array.isArray(q.solutionImages)
            ? q.solutionImages
            : [],
          rows: q.rows || 0,
          cols: q.cols || 0,
          tableData: Array.isArray(q.tableData) ? q.tableData : [],
          showMatches: Array.isArray(q.tableData) && q.tableData.length > 0,
          tableEditable: false,
          tags: q.tags || [],
        };

        console.log(`✅ Loaded question ${index}:`, question);
        return question;
      });

      setQuestions(formattedQuestions);

      // Set first question as current for editing
         // Open the question the user clicked (default: first)
      if (formattedQuestions.length > 0) {
        const safeIndex =
          startIndex >= 0 && startIndex < formattedQuestions.length ? startIndex : 0;
        setCurrentQuestion(formattedQuestions[safeIndex]);
        setEditingQuestionIndex(safeIndex);
      }

      console.log("✅ All questions loaded for editing:", formattedQuestions);
    } else {
      console.warn("⚠️ No questions found in test");
      setQuestions([]);
    }

    console.log("✅ Edit mode activated:", {
      oldTestName: oldTestName,
      selectedUnit: test.unitName || selectedUnit,
      questionsCount: questionArray.length,
    });
  };

  const handleDeleteTest = async (test) => {
    if (!test) {
      alert("No test selected for deletion.");
      return;
    }

    const testNameToDelete = test.testName || test.name;
    if (!testNameToDelete) {
      alert("Cannot delete test: Test name not found.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete the test "${testNameToDelete}"?`
    );
    if (!confirmed) return;

    try {
      console.log("🗑️ Deleting test:", testNameToDelete);

      // 🔥 FIXED: Use correct payload structure for WrapperMCQTest
      const deleteData = {
        dbname: courseName,
        parentId: lastClicked,
        rootId: firstClicked,
        subjectName: targetSubject,
        testName: testNameToDelete,
      };

      console.log("🗑️ Delete payload:", deleteData);

      // 🔥 FIXED: Use correct endpoint
      const url = `${API_BASE_URL}/deleteQuestion/${lastClicked}`;

      const res = await fetch(url, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(deleteData),
      });

      if (!res.ok) {
        const errorMsg = await res.text();
        throw new Error(`Delete failed: ${res.status} - ${errorMsg}`);
      }

      const data = await res.json();
      console.log("✅ Test deleted successfully:", data);

      // Refresh data and reset UI
      getAllData();
      setSelectedTest(null);
      resetTestForm();

      alert("✅ Test deleted successfully!");
    } catch (err) {
      console.error("❌ Delete failed:", err);
      alert(`Failed to delete test: ${err.message}`);
    }
  };
  // 🔹 Delete ONE question from a test
  const handleDeleteQuestion = async (test, questionIndex) => {
    if (!test) return;

    const list = test.questionsList || test.questions || [];
    const target = list[questionIndex];
    if (!target) {
      alert("Question not found.");
      return;
    }

    const testNameToUpdate = test.testName || test.name;
    if (!testNameToUpdate) {
      alert("Test name not found.");
      return;
    }
    if (!lastClicked || !firstClicked) {
      alert("Please click the lesson in the left list once more, then try again.");
      return;
    }

    const snippet = (target.question || target.text || "").slice(0, 90);
    const confirmed = window.confirm(
      `Delete Q${questionIndex + 1} from "${testNameToUpdate}"?\n\n"${snippet}..."\n\nThis cannot be undone.`
    );
    if (!confirmed) return;

    try {
      // keep every other question exactly as stored
      const remaining = list
        .filter((_, i) => i !== questionIndex)
        .map((q) => ({
          question: q.question || q.text || "",
          questionImages: Array.isArray(q.questionImages) ? q.questionImages : [],
          explanation: q.explanation || "",
          solutionImages: Array.isArray(q.solutionImages) ? q.solutionImages : [],
          option1: q.option1 || "",
          option1Image: q.option1Image || null,
          option2: q.option2 || "",
          option2Image: q.option2Image || null,
          option3: q.option3 || "",
          option3Image: q.option3Image || null,
          option4: q.option4 || "",
          option4Image: q.option4Image || null,
          correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : 0,
          rows: q.rows || 0,
          cols: q.cols || 0,
          tableData: Array.isArray(q.tableData) ? q.tableData : [],
          tags: Array.isArray(q.tags) ? q.tags : [],
        }));

      const testData = {
        dbname: courseName,
        rootId: firstClicked,
        parentId: lastClicked,
        subjectName: targetSubject,
        testName: testNameToUpdate,
        unitName: test.unitName || selectedUnit,
        marks: parseInt(test.marks || test.passPercentage) || 100,
        questionsList: remaining,
        tags: Array.isArray(test.tags) ? test.tags : [],
      };

      const url = `${API_BASE_URL}/updateQuestion/${lastClicked}/${encodeURIComponent(testNameToUpdate)}`;

      const res = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testData),
      });

      if (!res.ok) {
        const errorMsg = await res.text();
        throw new Error(`${res.status} - ${errorMsg}`);
      }

      // show the new list right away
      setSelectedTest({
        ...test,
        questionsList: remaining,
        questions: remaining,
      });

      await getAllData();
      alert(`✅ Q${questionIndex + 1} deleted. ${remaining.length} questions left.`);
    } catch (err) {
      console.error("❌ Delete question failed:", err);
      alert(`Failed to delete question: ${err.message}`);
    }
  };
  const changeTestToFrontend = (realTest) => {
    console.log("🔄 Converting real test to frontend format:", realTest);

    // Use the actual structure from your database
    const test = {
      name: realTest.testName,
      testName: realTest.testName,
      marks: realTest.marks,
      passPercentage: realTest.marks,
      questionsList: realTest.questionsList || [], // Use questionsList directly
      questions: realTest.questionsList || [], // Also set questions for compatibility
      tags: realTest.tags || [],
    };

    console.log("✅ Converted test:", test);
    setSelectedTest(test);
    setShowTestForm(false);
    setShowExplanationForm(false);
  };

  return {
    handleAddQuestion,
    handleEditQuestion,
    fetchTestDetails,
    processQuestion,
    resetTestForm,
    handleSaveTest,
    handleUpdateTest,
    handleEditTest,
    handleDeleteTest,
        handleDeleteQuestion, 
    changeTestToFrontend,
  };
}