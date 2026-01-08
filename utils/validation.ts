
/**
 * Global Code Validation Rules
 * 
 * Rules:
 * 1. Code cannot be empty or just whitespace.
 * 2. NO checks on character count (short solutions are valid).
 * 3. NO checks on line count.
 */
export const validateEditorContent = (content: string): { isValid: boolean; error: string | null } => {
  if (!content || content.trim().length === 0) {
    return { 
      isValid: false, 
      error: "Code cannot be empty. Please write a solution before running." 
    };
  }
  
  // Explicitly allowing short code (e.g., "return 1;")
  // No length restrictions applied here.
  
  return { isValid: true, error: null };
};
