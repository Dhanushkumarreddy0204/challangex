
import { doc, onSnapshot, setDoc, getDoc, increment, updateDoc } from 'firebase/firestore';
import { db } from '../src/lib/firebase';
import { SystemMetrics } from '../types';

const SYSTEM_COL = 'system';
const METRICS_DOC = 'metrics';

export const metricsService = {
  /**
   * Initialize metrics doc if it doesn't exist
   */
  async initMetrics() {
    try {
      const ref = doc(db, SYSTEM_COL, METRICS_DOC);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          totalStudents: 0,
          lastMonthStudents: 0,
          supportedLanguages: 8, // Default configuration
          updatedAt: new Date().toISOString()
        });
      }
    } catch (error) {
      console.warn("Error initializing metrics:", error);
    }
  },

  /**
   * Subscribe to the global system metrics document
   */
  subscribeToSystemMetrics(callback: (metrics: SystemMetrics) => void) {
    const ref = doc(db, SYSTEM_COL, METRICS_DOC);
    return onSnapshot(ref, (doc) => {
      if (doc.exists()) {
        callback(doc.data() as SystemMetrics);
      } else {
        // Fallback if doc missing
        callback({
            totalStudents: 0,
            lastMonthStudents: 0,
            supportedLanguages: 8,
            updatedAt: new Date().toISOString()
        });
      }
    }, (error) => {
      // Gracefully handle permission errors without crashing
      if (error.code === 'permission-denied') {
        console.warn("Metrics subscription: Permission denied. Using fallback data.");
      } else {
        console.error("Error subscribing to system metrics:", error);
      }
      
      // Return fallback data so the UI doesn't break
      callback({
            totalStudents: 0,
            lastMonthStudents: 0,
            supportedLanguages: 8,
            updatedAt: new Date().toISOString()
      });
    });
  },

  /**
   * Increment student count (Called on Registration)
   */
  async incrementStudentCount() {
    const ref = doc(db, SYSTEM_COL, METRICS_DOC);
    try {
        await updateDoc(ref, {
            totalStudents: increment(1),
            updatedAt: new Date().toISOString()
        });
    } catch (error) {
        // If doc doesn't exist or other error, try init then update
        try {
            await this.initMetrics();
            await updateDoc(ref, {
                totalStudents: increment(1)
            });
        } catch (e) {
            console.warn("Failed to increment student count:", e);
        }
    }
  }
};
