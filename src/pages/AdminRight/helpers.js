// src/pages/AdminRight/helpers.js
// Pure helper functions (no React state) used by AdminRight
import { API_BASE_URL } from "../../config";

// Enhanced helper function to find parent unit
export const findParentUnit = (units, targetId, rootId = null) => {
  for (const unit of units) {
    // Check if this unit has the target in its direct children
    if (unit.units && Array.isArray(unit.units)) {
      // Log what we're checking for debugging
      console.log(`🔍 Checking unit ${unit.unitName} (${unit.id}) for child ${targetId}`);

      const hasTarget = unit.units.some(child => {
        const match = child.id === targetId;
        if (match) console.log(`✅ Found target in unit ${unit.unitName}`);
        return match;
      });

      if (hasTarget) {
        return {
          parentUnit: unit,
          parentId: unit.id,
          rootId: unit.id  // For direct children, root is the parent
        };
      }
    }

    // Check deeper nesting if this unit has children
    if (unit.units && unit.units.length > 0) {
      const found = findParentUnit(unit.units, targetId, unit.id);
      if (found) {
        return {
          ...found,
          rootId: unit.id // The root is the top-level unit
        };
      }
    }
  }
  return null;
};

// Small helper (the original code called findParentId but never defined it)
export const findParentId = (units, targetId) => {
  const info = findParentUnit(units || [], targetId);
  return info ? info.parentId : null;
};

// Alternative search that looks at all levels
export const findAlternativeParent = (units, targetId) => {
  // First, check if target is a root unit
  const isRoot = units.some(u => u.id === targetId);
  if (isRoot) {
    return {
      rootId: targetId,
      parentId: targetId
    };
  }

  // Search through all nested units
  const searchNested = (items, parentId = null) => {
    for (const item of items) {
      if (item.id === targetId) {
        return { rootId: parentId || item.id, parentId: item.id };
      }
      if (item.units && item.units.length > 0) {
        const found = searchNested(item.units, parentId || item.id);
        if (found) return found;
      }
    }
    return null;
  };

  return searchNested(units);
};

// Helper function to find unit by ID
export const findUnitById = (units, id) => {
  if (!units || !Array.isArray(units)) return null;

  for (const unit of units) {
    if (unit.id === id || unit._id === id) {
      return unit;
    }

    if (unit.units && unit.units.length > 0) {
      const found = findUnitById(unit.units, id);
      if (found) return found;
    }
  }

  return null;
};

export const findTestInChildUnits = (units, testName) => {
  for (const unit of units) {
    if (unit.test && Array.isArray(unit.test)) {
      const foundTest = unit.test.find((t) => t.testName === testName);
      if (foundTest) return foundTest;
    }

    if (unit.units && Array.isArray(unit.units)) {
      const foundInChild = findTestInChildUnits(unit.units, testName);
      if (foundInChild) return foundInChild;
    }
  }
  return null;
};

// Helper function to find test in unit data
export const findTestInUnitData = (unitData, testName) => {
  if (!unitData || !Array.isArray(unitData)) return null;

  for (const unit of unitData) {
    // Check current unit's tests
    if (unit.test && Array.isArray(unit.test)) {
      const foundTest = unit.test.find((t) => t.testName === testName);
      if (foundTest) return foundTest;
    }

    // Check child units recursively
    if (unit.units && Array.isArray(unit.units)) {
      const foundInChild = findTestInChildUnits(unit.units, testName);
      if (foundInChild) return foundInChild;
    }
  }
  return null;
};

export const generateTable = (rows, cols) => {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => "")
  );
};

// Safe URL helper functions
export const getSafeImageUrl = (image) => {
  if (!image) return null;
  if (typeof image === "string") return image;
  if (image instanceof File || image instanceof Blob) {
    try {
      return URL.createObjectURL(image);
    } catch (error) {
      console.warn("Failed to create image object URL:", error);
      return null;
    }
  }
  return null;
};

export const getSafeAudioUrl = (audioFile) => {
  if (!audioFile) return null;
  if (typeof audioFile === "string") return audioFile;
  if (audioFile instanceof File || audioFile instanceof Blob) {
    try {
      return URL.createObjectURL(audioFile);
    } catch (error) {
      console.warn("Failed to create audio object URL:", error);
      return null;
    }
  }
  return null;
};

// Helper function to find lesson name by ID
export const findLessonNameById = (units, targetId) => {
  if (!units || !Array.isArray(units)) return null;

  for (const unit of units) {
    // Check if this is the target unit itself
    if (unit.id === targetId || unit._id === targetId) {
      return unit.unitName;
    }

    // Check if this unit contains the target as a child
    if (unit.units && Array.isArray(unit.units)) {
      // First check if any direct child has this ID
      for (const child of unit.units) {
        if (child.id === targetId || child._id === targetId) {
          return unit.unitName; // Return the parent (lesson) name
        }
      }

      // Recursively search deeper in nested children
      const found = findLessonNameById(unit.units, targetId);
      if (found) {
        // If found in deeper nested structure, still return the top-level lesson name
        // Check if this unit is a top-level lesson (has standard or is at root level)
        if (unit.standard || unit.isLesson || unit.unitLevel === 0) {
          return unit.unitName;
        }
        return found;
      }
    }
  }

  return null;
};

// Helper function to find the full path of a subtopic
export const findSubtopicPath = (units, targetId, currentPath = []) => {
  if (!units || !Array.isArray(units)) return null;

  for (const unit of units) {
    const newPath = [...currentPath, unit.unitName];

    // Check if this is the target
    if (unit.id === targetId || unit._id === targetId) {
      return newPath.join(' > ');
    }

    // Search in children
    if (unit.units && Array.isArray(unit.units)) {
      const found = findSubtopicPath(unit.units, targetId, newPath);
      if (found) return found;
    }
  }

  return null;
};

// Helper function to find the parent lesson of a subtopic
export const findParentLesson = (units, targetId) => {
  if (!units || !Array.isArray(units)) return null;

  for (const unit of units) {
    // Check if this unit contains the target as a direct child
    if (unit.units && Array.isArray(unit.units)) {
      for (const child of unit.units) {
        if (child.id === targetId || child._id === targetId) {
          return unit.unitName;
        }
      }

      // Recursively search in deeper children
      const found = findParentLesson(unit.units, targetId);
      if (found) return found;
    }
  }

  return null;
};

// Helper function to get standard from unit
// (subjectName and standard were component variables in the old file, so they are parameters now)
export const getUnitStandard = (unit, subjectName, standard) => {
  if (!unit) return null;

  // Check if unit has standard directly
  if (unit.standard) return unit.standard;

  // Check if it's a special subject
  const subjectsWithoutStandard = ['NEET Previous Questions', 'Formulas', 'JEE Previous Questions', 'Previous Questions'];
  if (subjectsWithoutStandard.includes(subjectName)) {
    return 'special';
  }

  // Return the prop standard as fallback
  return standard;
};

// Helper function to sanitize strings for URL/S3 path
export const sanitizeForPath = (str) => {
  if (!str) return 'unnamed';
  return str
    .replace(/[^a-zA-Z0-9\-_\s]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .substring(0, 50);
};

export const findRootOfUnit = (targetId, units, parentId = null) => {
  for (let unit of units) {
    if (unit.id === targetId) {
      return parentId ?? unit.id; // Return parent if exists, else self (root)
    }
    if (unit.units) {
      const result = findRootOfUnit(
        targetId,
        unit.units,
        parentId ?? unit.id
      );
      if (result) {
        // setKnowUnit(unit.unitName)
        return result;
      }
    }
  }
  return null;
};

// -----------------------------
// Recursive frontend tree update
// -----------------------------
export const updateSubtopicTree = (subtopics, parentId, newChild) => {
  return subtopics.map((sub) => {
    if (sub.id === parentId) {
      return { ...sub, children: [...(sub.children || []), newChild] };
    } else if (sub.children && sub.children.length > 0) {
      return {
        ...sub,
        children: updateSubtopicTree(sub.children, parentId, newChild),
      };
    } else {
      return sub;
    }
  });
};

export const updateTestsInSubtopicTree = (
  subtopics,
  targetTitle,
  newTest,
  isEdit = false,
  indexToEdit = null
) => {
  return subtopics.map((sub) => {
    if (sub.title === targetTitle) {
      const updatedTests = [...(sub.tests || [])];
      if (isEdit && indexToEdit !== null) {
        updatedTests[indexToEdit] = newTest;
      } else {
        updatedTests.push(newTest);
      }
      return { ...sub, tests: updatedTests };
    } else if (sub.children && sub.children.length > 0) {
      return {
        ...sub,
        children: updateTestsInSubtopicTree(
          sub.children,
          targetTitle,
          newTest,
          isEdit,
          indexToEdit
        ),
      };
    }
    return sub;
  });
};

// -----------------------------
// 🟩 API Base URL
// -----------------------------
const API_BASE_URL3 = `${API_BASE_URL}`;

// -----------------------------
// Upload helper function
// -----------------------------
export const uploadFileToBackend1 = async (file, folderName = "uploads") => {
  if (!file) return null;

  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folderName", folderName);

    const res = await fetch(`${API_BASE_URL3}/image/upload`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("❌ Upload failed:", errorText);
      return null;
    }

    const data = await res.json();
    console.log("✅ File uploaded:", data.fileUrl);
    return data.fileUrl;
  } catch (err) {
    console.error("❌ Upload error:", err);
    return null;
  }
};

const API_BASE_URL2 = `${API_BASE_URL}`;

// 🔹 Upload file via backend (no CORS issues)
export const uploadFileToBackend = async (file, folderName = "uploads") => {
  if (!file) return null;

  const formData = new FormData();
  formData.append("file", file);
  formData.append("folderName", folderName);

  try {
    const res = await fetch(`${API_BASE_URL2}/image/upload`, {
      method: "POST",
      body: formData,
      // Remove credentials if not needed for file upload
      // credentials: 'include'
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("❌ Upload failed:", errorText);
      return null;
    }

    const data = await res.json();
    console.log("✅ File uploaded:", data.fileUrl);
    return data.fileUrl;
  } catch (err) {
    console.error("❌ Upload error:", err);
    return null;
  }
};