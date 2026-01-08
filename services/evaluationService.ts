
import { GoogleGenAI, Type } from "@google/genai";
import { AiEvaluation, Verdict, EvaluationStatus, Submission } from "../types";
import { CONFIG } from '../config';

const apiKey = CONFIG.GEMINI.API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

export const evaluationService = {
  calculateRankings(submissions: Submission[]): Submission[] {
    const userMap = new Map<string, { userName: string, totalScore: number, lastSubmitTime: number, submissions: Submission[] }>();

    submissions.forEach(sub => {
        if (!userMap.has(sub.userId)) {
            userMap.set(sub.userId, { 
                userName: sub.userName, 
                totalScore: 0, 
                lastSubmitTime: 0,
                submissions: [] 
            });
        }
        const userStats = userMap.get(sub.userId)!;
        userStats.totalScore += (sub.score || 0);
        userStats.submissions.push(sub);
        
        const subTime = new Date(sub.submittedAt).getTime();
        if (subTime > userStats.lastSubmitTime) {
            userStats.lastSubmitTime = subTime;
        }
    });

    const rankedUsers = Array.from(userMap.values()).sort((a, b) => {
        if (b.totalScore !== a.totalScore) {
            return b.totalScore - a.totalScore;
        }
        return a.lastSubmitTime - b.lastSubmitTime;
    });

    const resultSubmissions: Submission[] = [];
    
    rankedUsers.forEach((userStat, index) => {
        const rank = index + 1;
        userStat.submissions.forEach(sub => {
            resultSubmissions.push({
                ...sub,
                rank: rank
            });
        });
    });

    return resultSubmissions;
  },

  async evaluateSubmission(
    code: string, 
    language: string, 
    problemTitle: string,
    problemStatement: string,
    testCases: any[] = [] 
  ): Promise<AiEvaluation> {
    const prompt = `
      You are a strict but helpful technical mentor. Evaluate this code solution.
      
      Problem: ${problemTitle}
      Description: ${problemStatement}
      Language: ${language}
      
      Student Code:
      ${code}
      
      Test Cases (if applicable): ${JSON.stringify(testCases)}
      
      Evaluate based on:
      1. Correctness (logic, output).
      2. Syntax/Compilation.
      3. Best Practices (clean code).

      Output JSON format:
      {
        "isCorrect": boolean,
        "score": number (0-100),
        "feedback": "General summary sentence.",
        "verdict": "Accepted" | "Wrong Answer" | "Compilation Error",
        "confidence": "High" | "Medium" | "Low",
        "details": {
            "correctAnswer": "The ideal code snippet or concept explanation",
            "misconception": "Why the student's approach is wrong (technical reason)",
            "improvementTip": "A specific tip to fix this or improve quality"
        }
      }
    `;
    return this.callGemini(prompt, "gemini-3-flash-preview");
  },

  /**
   * New: Evaluate Assignment
   */
  async evaluateAssignment(
      content: string, 
      type: 'TEXT' | 'REPO',
      scenario: string,
      requirements: string[]
  ): Promise<AiEvaluation> {
      const prompt = `
        Evaluate this student assignment submission.
        
        Scenario: ${scenario}
        Requirements:
        ${requirements.map(r => `- ${r}`).join('\n')}
        
        Submission Type: ${type}
        Submission Content: ${content}
        
        If it is a REPO link, perform a shallow check on the URL validity and context. 
        If it is TEXT, evaluate the logic and completeness.

        Output JSON:
        {
            "isCorrect": boolean,
            "score": number (0-100),
            "feedback": "Comprehensive feedback summary.",
            "verdict": "Accepted" | "Needs Review",
            "confidence": "High",
            "details": {
                "correctAnswer": "Overview of the optimal approach.",
                "misconception": "Any missed requirements or logical errors.",
                "improvementTip": "How to get a higher score next time.",
                "strengths": ["Strength 1", "Strength 2"],
                "areasForImprovement": ["Area 1", "Area 2"]
            }
        }
      `;
      return this.callGemini(prompt, "gemini-3-pro-preview");
  },

  async evaluateRepositorySubmission(repoLink: string, requirements: string): Promise<AiEvaluation> {
      const prompt = `
        Evaluate this project submission URL: ${repoLink}
        Requirements: ${requirements}
        
        Output JSON:
        {
            "isCorrect": false,
            "score": 0,
            "feedback": "Preliminary URL check.",
            "verdict": "Needs Review",
            "confidence": "Medium",
            "details": {
                "correctAnswer": "N/A",
                "misconception": "Pending manual review",
                "improvementTip": "Ensure the repository is public and contains a README."
            }
        }
      `;
      return this.callGemini(prompt, "gemini-3-flash-preview");
  },

  async evaluateWritingSubmission(content: string, requirements: string): Promise<AiEvaluation> {
      const prompt = `
        Evaluate this written response.
        Requirements: ${requirements}
        Content: ${content}

        Output JSON:
        {
            "isCorrect": boolean,
            "score": number,
            "feedback": "Critique of the writing.",
            "verdict": "Accepted" | "Needs Review",
            "confidence": "High",
            "details": {
                "correctAnswer": "Key points that should have been covered",
                "misconception": "Logical fallacies or missing concepts",
                "improvementTip": "How to strengthen the argument"
            }
        }
      `;
      return this.callGemini(prompt, "gemini-3-pro-preview");
  },

  async callGemini(prompt: string, model: string): Promise<AiEvaluation> {
      if (!ai) {
          console.warn("Gemini AI Client not initialized (Missing API Key). Returning mock response.");
          return this.getErrorResponse();
      }

      try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                isCorrect: { type: Type.BOOLEAN },
                score: { type: Type.INTEGER },
                verdict: { type: Type.STRING },
                feedback: { type: Type.STRING },
                confidence: { type: Type.STRING },
                details: {
                    type: Type.OBJECT,
                    properties: {
                        correctAnswer: { type: Type.STRING },
                        misconception: { type: Type.STRING },
                        improvementTip: { type: Type.STRING },
                        strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                        areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } }
                    },
                    required: ["correctAnswer", "misconception", "improvementTip"]
                }
                },
                required: ["isCorrect", "score", "verdict", "feedback", "confidence", "details"]
            }
            }
        });

        const result = JSON.parse(response.text || '{}');
        return this.mapResponse(result);
      } catch (error) {
          console.error("AI Gen Error:", error);
          return this.getErrorResponse();
      }
  },

  mapResponse(result: any): AiEvaluation {
      let finalVerdict: Verdict = result.verdict as Verdict;
      if (!['Accepted', 'Wrong Answer', 'Compilation Error', 'Needs Review'].includes(finalVerdict)) {
          finalVerdict = result.isCorrect ? 'Accepted' : 'Wrong Answer';
      }

      let status: EvaluationStatus = result.isCorrect ? 'CORRECT' : 'WRONG';
      if (finalVerdict === 'Needs Review') status = 'NEEDS_REVIEW';

      return {
        isCorrect: !!result.isCorrect,
        score: result.score || 0,
        suggestedVerdict: finalVerdict,
        status: status,
        feedback: result.feedback || "Evaluation complete.",
        reason: result.details?.misconception || "AI Analysis performed.",
        confidence: result.confidence || "Medium",
        evaluatedAt: new Date().toISOString(),
        details: result.details
      };
  },

  getErrorResponse(): AiEvaluation {
      return {
        isCorrect: false,
        score: 0,
        suggestedVerdict: 'Needs Review',
        status: 'NEEDS_REVIEW',
        feedback: "Automated evaluation temporarily unavailable. Submission saved.",
        reason: "AI Service Interruption",
        confidence: "Low",
        evaluatedAt: new Date().toISOString(),
        details: {
            correctAnswer: "Contact Support",
            misconception: "System Error or Missing Config",
            improvementTip: "Please try submitting again later."
        }
      };
  }
};
