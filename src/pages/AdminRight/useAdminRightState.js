// src/pages/AdminRight/useAdminRightState.js
// Every useState / useRef of the old AdminRight.jsx lives here.
import { useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export default function useAdminRightState() {
  const navigate = useNavigate();
  const [hasCheckedSession, setHasCheckedSession] = useState(false);
  const [hasFetchedData, setHasFetchedData] = useState(false);

  const [currentContext, setCurrentContext] = useState({
    subject: '',
    lesson: '',
    subtopic: '',
    standard: ''
  });

  const [lessonList, setLessonList] = useState([]); // your lessons state
  const [selectedUnit, setSelectedUnit] = useState("");

  const [isUploadingVideo, setIsUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const videoFileInputRef = useRef(null);

  const [movingItem, setMovingItem] = useState(null);
  const [isMoving, setIsMoving] = useState(false);
  const [subtopicTableRows, setSubtopicTableRows] = useState(1);
  const [subtopicTableCols, setSubtopicTableCols] = useState(1);
  const [subtopicTableData, setSubtopicTableData] = useState([]);
  const [showSubtopicMatches, setShowSubtopicMatches] = useState(false);
  const [subtopicTableEditable, setSubtopicTableEditable] = useState(false);
  const [questionTags, setQuestionTags] = useState([]);
  const [questionTagInput, setQuestionTagInput] = useState('');
  const [unitOrder, setUnitOrder] = useState([]);
  const location = useLocation();
  const standards = location.state?.standards || []; // fallback to empty array if undefined

  const { cardId, subjectName, standard, examTitle, courseName } =
    location.state || {};
  const [currentLanguage, setCurrentLanguage] = useState("en"); // "en" or "ta"
  const targetSubject = currentLanguage === 'ta' ? `${subjectName}_ta` : subjectName;
  const keyPrefix = `${examTitle}_${targetSubject}_Std${standard}`;

  const [testTags, setTestTags] = useState([]);
  const [testTagInput, setTestTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const [newUnit, setNewUnit] = useState("");
  const [unitsMap, setUnitsMap] = useState(() => {
    const saved = localStorage.getItem(`admin_unitsMap_${keyPrefix}`);
    return saved ? JSON.parse(saved) : {};
  });
  const [editingLessonIndex, setEditingLessonIndex] = useState(null);
  const [lessonSubtopicsMap, setLessonSubtopicsMap] = useState(() => {
    const saved = localStorage.getItem(`admin_subtopicsMap_${keyPrefix}`);
    return saved ? JSON.parse(saved) : {};
  });

  const [selectedSubTopicUnit, setSelectedSubTopicUnit] = useState();
  const [selectedSubTopicUnitAudio, setSelectedSubTopicUnitAudio] = useState(
    []
  );

  const [serverAudioFiles, setServerAudioFiles] = useState([]);
  const [selectedSubUnit, setSelectedSubUnit] = useState();
  const [editSelecetedSubUnit, setEditSelecetedSubUnit] = useState("");

  const [points, setPoints] = useState(['']);
  const [paragraph, setParagraph] = useState('');
  const [editHeadUnit, setEditHeadUnit] = useState("");
  const [unitData, setUnitData] = useState(null);
  const [expandedUnits, setExpandedUnits] = useState({});
  const [firstClicked, setFirstClicked] = useState(null);
  const [lastClicked, setLastClicked] = useState(null);

  const [editingTestIndex, setEditingTestIndex] = useState(null);
  // ✅ ADD after your existing state declarations
  const [subtopicImages, setSubtopicImages] = useState([]);
  const [oldQuestionForDeletion, setOldQuestionForDeletion] = useState();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [topic, setTopic] = useState("");
  const [selectedSubtopic, setSelectedSubtopic] = useState(null);
  const [editingSubtopicIndex, setEditingSubtopicIndex] = useState(null);
  const [showExplanationForm, setShowExplanationForm] = useState(false);
  const [showTestForm, setShowTestForm] = useState(false);
  const [subTitle, setSubTitle] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [rootId, setRootId] = useState(null);
  const [recordedVoiceFiles, setRecordedVoiceFiles] = useState([]);
  const [uploadedVoiceFiles, setUploadedVoiceFiles] = useState([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef(null);
  const [audio, setAudio] = useState([]);
  const audioChunks = useRef([]);
  const recordingIntervalRef = useRef(null);
  const [animFiles, setAnimFiles] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [lessonTestsMap, setLessonTestsMap] = useState(() => {
    const saved = localStorage.getItem(`admin_testsMap_${keyPrefix}`);
    return saved ? JSON.parse(saved) : {};
  });
  const [selectedTest, setSelectedTest] = useState("");
  const [testName, setTestName] = useState("");
  const [testTimeLimit, setTestTimeLimit] = useState("");
  const [questions, setQuestions] = useState([]);
  const [editingQuestionIndex, setEditingQuestionIndex] = useState(null);
  const [passPercentage, setPassPercentage] = useState("");
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState({
    text: "",
    image: null,
    showImage: false,
    showMatches: false,
    rows: 4,
    cols: 4,
    tableData: [],
    tableEditable: true,
    options: [
      { text: "", image: null },
      { text: "", image: null },
      { text: "", image: null },
      { text: "", image: null },
    ],
    correctIndex: null,
    explanation: "",
    // solutionText:''
  });

  const emptyQuestion = {
    text: "",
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
    rows: 0,
    cols: 0,
    tableData: [],
    showMatches: false,
    tableEditable: false,
    showQuestionInput: false,
    showSolutionInput: false,
    tags: [], // ✅ Make sure this is here
  };

  const [formData, setFormData] = useState({
    topic: "",
    subtopic: "",
    description: "",
    questionsList: [],
  });

  // state
  const [savedItems, setSavedItems] = useState([]);

  const [oldHeadUnitName, setOldHeadUnitName] = useState("");
  const [unitPath, setUnitPath] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  return {
    navigate, location, standards, cardId, subjectName, standard, examTitle, courseName,
    hasCheckedSession, setHasCheckedSession, hasFetchedData, setHasFetchedData,
    currentContext, setCurrentContext, lessonList, setLessonList,
    selectedUnit, setSelectedUnit,
    isUploadingVideo, setIsUploadingVideo, videoUploadProgress, setVideoUploadProgress, videoFileInputRef,
    movingItem, setMovingItem, isMoving, setIsMoving,
    subtopicTableRows, setSubtopicTableRows, subtopicTableCols, setSubtopicTableCols,
    subtopicTableData, setSubtopicTableData, showSubtopicMatches, setShowSubtopicMatches,
    subtopicTableEditable, setSubtopicTableEditable,
    questionTags, setQuestionTags, questionTagInput, setQuestionTagInput,
    unitOrder, setUnitOrder,
    currentLanguage, setCurrentLanguage, targetSubject, keyPrefix,
    testTags, setTestTags, testTagInput, setTestTagInput, tags, setTags, tagInput, setTagInput,
    newUnit, setNewUnit, unitsMap, setUnitsMap, editingLessonIndex, setEditingLessonIndex,
    lessonSubtopicsMap, setLessonSubtopicsMap,
    selectedSubTopicUnit, setSelectedSubTopicUnit,
    selectedSubTopicUnitAudio, setSelectedSubTopicUnitAudio,
    serverAudioFiles, setServerAudioFiles,
    selectedSubUnit, setSelectedSubUnit, editSelecetedSubUnit, setEditSelecetedSubUnit,
    points, setPoints, paragraph, setParagraph, editHeadUnit, setEditHeadUnit,
    unitData, setUnitData, expandedUnits, setExpandedUnits,
    firstClicked, setFirstClicked, lastClicked, setLastClicked,
    editingTestIndex, setEditingTestIndex,
    subtopicImages, setSubtopicImages, oldQuestionForDeletion, setOldQuestionForDeletion,
    loading, setLoading, error, setError, topic, setTopic,
    selectedSubtopic, setSelectedSubtopic, editingSubtopicIndex, setEditingSubtopicIndex,
    showExplanationForm, setShowExplanationForm, showTestForm, setShowTestForm,
    subTitle, setSubTitle, subDesc, setSubDesc, rootId, setRootId,
    recordedVoiceFiles, setRecordedVoiceFiles, uploadedVoiceFiles, setUploadedVoiceFiles,
    isRecording, setIsRecording, recordingTime, setRecordingTime,
    mediaRecorderRef, audio, setAudio, audioChunks, recordingIntervalRef,
    animFiles, setAnimFiles, selectedUnitId, setSelectedUnitId,
    lessonTestsMap, setLessonTestsMap, selectedTest, setSelectedTest,
    testName, setTestName, testTimeLimit, setTestTimeLimit,
    questions, setQuestions, editingQuestionIndex, setEditingQuestionIndex,
    passPercentage, setPassPercentage, selectedLesson, setSelectedLesson,
    currentQuestion, setCurrentQuestion, emptyQuestion,
    formData, setFormData, savedItems, setSavedItems,
    oldHeadUnitName, setOldHeadUnitName, unitPath, setUnitPath,
    toastMessage, setToastMessage,
  };
}