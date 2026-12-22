import { useState, useRef, useCallback, useEffect } from 'react';
import { documentService } from '../services/document.service.js';
import { getErrorMessage } from '../services/api.js';

/**
 * Handles debounced autosave, explicit manual save (Ctrl+S),
 * accidental close/navigation protection, and error retry for TipTap documents.
 */
export function useDocumentAutosave({ documentId, canEdit, delay = 1200 }) {
  const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'unsaved' | 'saving' | 'error'
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveError, setSaveError] = useState(null);

  const timerRef = useRef(null);
  const pendingContentRef = useRef(null);
  const isSavingRef = useRef(false);
  const queuedSaveRef = useRef(false);

  const clearPendingTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const executeSave = useCallback(async () => {
    if (!documentId || !canEdit) return true;
    const contentToSave = pendingContentRef.current;
    if (!contentToSave) return true;

    if (isSavingRef.current) {
      queuedSaveRef.current = true;
      return false;
    }

    clearPendingTimer();
    isSavingRef.current = true;
    queuedSaveRef.current = false;
    setSaveStatus('saving');
    setSaveError(null);

    const snapshot = contentToSave;
    pendingContentRef.current = null;

    try {
      const updated = await documentService.update(documentId, { content: snapshot });
      setLastSavedAt(updated.updatedAt || new Date().toISOString());

      if (pendingContentRef.current) {
        setSaveStatus('unsaved');
      } else {
        setSaveStatus('saved');
      }
      return true;
    } catch (err) {
      // Restore snapshot so the user does not lose unsaved edits
      if (!pendingContentRef.current) {
        pendingContentRef.current = snapshot;
      }
      setSaveStatus('error');
      setSaveError(getErrorMessage(err, 'Failed to save changes'));
      return false;
    } finally {
      isSavingRef.current = false;
      if (queuedSaveRef.current && pendingContentRef.current) {
        queuedSaveRef.current = false;
        executeSave();
      }
    }
  }, [documentId, canEdit]);

  const scheduleSave = useCallback(
    (content) => {
      if (!canEdit) return;
      pendingContentRef.current = content;
      setSaveStatus('unsaved');
      setSaveError(null);

      clearPendingTimer();
      timerRef.current = setTimeout(() => {
        executeSave();
      }, delay);
    },
    [canEdit, delay, executeSave]
  );

  const flushSave = useCallback(async () => {
    clearPendingTimer();
    if (!pendingContentRef.current) return true;
    return executeSave();
  }, [executeSave]);

  const hasUnsavedChanges = saveStatus === 'unsaved' || saveStatus === 'saving' || saveStatus === 'error';

  // Browser tab close / refresh protection when unsaved changes exist
  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (hasUnsavedChanges) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    return () => {
      clearPendingTimer();
    };
  }, []);

  return {
    saveStatus,
    saveError,
    lastSavedAt,
    setLastSavedAt,
    hasUnsavedChanges,
    scheduleSave,
    flushSave,
    retrySave: executeSave,
  };
}
