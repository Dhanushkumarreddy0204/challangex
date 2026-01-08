
/**
 * Global Configuration Object
 * 
 * Uses Real Firebase Configuration.
 * Storage Bucket set to: mycontest-d69e9.appspot.com
 */

const getEnv = (key: string, defaultValue: any) => {
  try {
    if (typeof import.meta !== "undefined" && (import.meta as any).env && (import.meta as any).env[key]) {
      return (import.meta as any).env[key];
    }
    if (typeof process !== "undefined" && process.env && process.env[key]) {
      return process.env[key];
    }
  } catch (e) {}
  return defaultValue;
};

// Helper to clean bucket name (remove gs:// prefix if present)
const cleanBucket = (bucket: string) => {
  return bucket.replace(/^gs:\/\//, '').replace(/\/$/, '');
};

export const CONFIG = {
  // --------------------------------------------------------------
  // FIREBASE CONFIGURATION
  // --------------------------------------------------------------
  FIREBASE: {
    API_KEY: getEnv("REACT_APP_FIREBASE_API_KEY", "AIzaSyDvlOpisPT8G8EkxvjX0oxec3lgBV3IWv0"),
    AUTH_DOMAIN: getEnv("REACT_APP_FIREBASE_AUTH_DOMAIN", "mycontest-d69e9.firebaseapp.com"),
    PROJECT_ID: getEnv("REACT_APP_FIREBASE_PROJECT_ID", "mycontest-d69e9"),
    // CRITICAL: Clean bucket name to prevent SDK errors
    STORAGE_BUCKET: cleanBucket(getEnv("REACT_APP_FIREBASE_STORAGE_BUCKET", "mycontest-d69e9.appspot.com")), 
    MESSAGING_SENDER_ID: getEnv("REACT_APP_FIREBASE_MESSAGING_SENDER_ID", "980600739534"),
    APP_ID: getEnv("REACT_APP_FIREBASE_APP_ID", "1:980600739534:web:b8134d0d0869f8297b629f"),
    MEASUREMENT_ID: getEnv("REACT_APP_FIREBASE_MEASUREMENT_ID", "G-7WQ27XV02R"),
  },

  // --------------------------------------------------------------
  // AI CONFIGURATION (GEMINI)
  // --------------------------------------------------------------
  GEMINI: {
    API_KEY: getEnv("REACT_APP_GEMINI_API_KEY", "AIzaSyCKNVQV_X03ctOv1Ym2gMUq7_JlA3liSNE"),
  },

  // --------------------------------------------------------------
  // STORAGE
  // --------------------------------------------------------------
  STORAGE: {
    // REMOVED BASE_URL to enforce SDK usage
    MAX_UPLOAD_SIZE_MB: 10,
    ALLOWED_FILE_TYPES: ["image/jpeg", "image/png", "application/pdf", "application/zip", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  },

  // --------------------------------------------------------------
  // APP SETTINGS
  // --------------------------------------------------------------
  APP_SETTINGS: {
    ENV: getEnv("NODE_ENV", "development"),
    ENABLE_DARK_MODE: true,
    ENABLE_BETA_FEATURES: false,
    VERSION: "1.2.0",
    CONTACT_EMAIL: "support@challengex.com",
  }
};

Object.freeze(CONFIG);
