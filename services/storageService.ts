
import { ref, uploadBytesResumable, getDownloadURL, getBytes, UploadTaskSnapshot, StorageError } from 'firebase/storage';
import { storage } from '../src/lib/firebase';
import { CONFIG } from '../config';

export const storageService = {
  /**
   * Uploads a submission file to Firebase Storage with real-time progress.
   * Path: submissions/{contestId}/{studentId}/{timestamp}_{fileName}
   */
  uploadSubmissionFile(
    file: File, 
    userId: string, 
    contestId: string,
    onProgress?: (progress: number) => void
  ): Promise<{ url: string; fileName: string; size: number; mimeType: string; fullPath: string }> {
    
    return new Promise((resolve, reject) => {
      // 1. Validation
      const MAX_MB = CONFIG.STORAGE.MAX_UPLOAD_SIZE_MB || 10;
      if (file.size > MAX_MB * 1024 * 1024) {
        return reject(new Error(`File too large. Max size is ${MAX_MB}MB.`));
      }

      if (!userId || !contestId) {
        console.error("Upload failed: Missing ID", { userId, contestId });
        return reject(new Error("System Error: Missing user or contest ID for upload path."));
      }

      // 2. Prepare Storage Reference
      const timestamp = Date.now();
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_'); 
      const storagePath = `submissions/${contestId}/${userId}/${timestamp}_${safeName}`;
      
      console.log(`[Storage] Initializing SDK upload to: ${storagePath}`);
      
      const storageRef = ref(storage, storagePath);

      // 3. Initiate Resumable Upload
      const uploadTask = uploadBytesResumable(storageRef, file, {
        customMetadata: {
          studentId: userId,
          contestId: contestId,
          originalName: file.name
        },
        contentType: file.type || 'application/octet-stream'
      });

      // 4. Attach Listeners
      uploadTask.on('state_changed', 
        (snapshot: UploadTaskSnapshot) => {
          const progress = snapshot.totalBytes > 0 
            ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100 
            : 0;
          
          if (onProgress) onProgress(progress);
        }, 
        (error: StorageError) => {
          console.error("[Storage] SDK Upload Error:", error);
          let message = "Upload failed.";
          switch (error.code) {
            case 'storage/unauthorized':
              message = "Permission denied. Please ensure you are logged in.";
              break;
            case 'storage/canceled':
              message = "Upload canceled by user.";
              break;
            case 'storage/quota-exceeded':
              message = "Storage quota exceeded.";
              break;
            default:
              message = `Upload Error: ${error.message}`;
          }
          reject(new Error(message));
        }, 
        async () => {
          // 5. Finalize & Get URL
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            console.log("[Storage] SDK Upload Success:", url);
            resolve({
              url,
              fileName: file.name,
              size: file.size,
              mimeType: file.type,
              fullPath: storagePath
            });
          } catch (e: any) {
            console.error("[Storage] Failed to get download URL:", e);
            reject(new Error("Upload finished, but verification failed."));
          }
        }
      );
    });
  },

  /**
   * Downloads file bytes directly using SDK (No fetch/XHR involved)
   * Used for Admin Re-evaluation
   */
  async downloadFileBytes(storagePath: string): Promise<ArrayBuffer> {
      try {
          const storageRef = ref(storage, storagePath);
          return await getBytes(storageRef);
      } catch (error) {
          console.error("SDK Download Failed:", error);
          throw new Error("Failed to download file from secure storage.");
      }
  }
};
