
import { collection, doc, setDoc, deleteDoc, onSnapshot, query, where, orderBy, QuerySnapshot, DocumentData } from 'firebase/firestore';
import { db } from '../src/lib/firebase';
import { LanguageConfig } from '../types';

const COLLECTION = 'languages';

export const languageService = {
  /**
   * Subscribe to all languages (Admin view)
   */
  subscribeToAllLanguages(callback: (langs: LanguageConfig[]) => void) {
    const q = query(collection(db, COLLECTION), orderBy('name'));
    return onSnapshot(q, 
      (snapshot: QuerySnapshot<DocumentData>) => {
        const langs = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as LanguageConfig));
        callback(langs);
      },
      (error) => {
        console.warn("SubscribeAllLanguages error:", error.message);
        // Fallback to empty list
        callback([]);
      }
    );
  },

  /**
   * Subscribe to only enabled languages (Student/Wizard view)
   */
  subscribeToEnabledLanguages(callback: (langs: LanguageConfig[]) => void) {
    // Firestore requires a composite index for where() + orderBy() on different fields.
    // Client-side sorting is used to avoid index requirements.
    const q = query(collection(db, COLLECTION), where('isEnabled', '==', true));
    return onSnapshot(q, 
      (snapshot: QuerySnapshot<DocumentData>) => {
        const langs = snapshot.docs.map(d => ({ id: d.id, ...d.data() as any } as LanguageConfig));
        // Client-side sort
        langs.sort((a, b) => a.name.localeCompare(b.name));
        callback(langs);
      },
      (error) => {
        // Gracefully handle permission errors or cancellations
        console.warn("SubscribeEnabledLanguages error:", error.message);
        callback([]);
      }
    );
  },
  
  /**
   * Create or Update a language
   */
  async saveLanguage(lang: Partial<LanguageConfig>) {
    const docId = lang.id || doc(collection(db, COLLECTION)).id;
    await setDoc(doc(db, COLLECTION, docId), {
      ...lang,
      id: docId,
      // Default to enabled if not specified on creation
      isEnabled: lang.isEnabled ?? true
    }, { merge: true });
  },

  /**
   * Toggle enabled status
   */
  async toggleLanguageStatus(id: string, isEnabled: boolean) {
    await setDoc(doc(db, COLLECTION, id), { isEnabled }, { merge: true });
  },

  /**
   * Delete language (optional, usually prefer disabling)
   */
  async deleteLanguage(id: string) {
      await deleteDoc(doc(db, COLLECTION, id));
  }
};
