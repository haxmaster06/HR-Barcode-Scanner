'use client';

import { useState, useEffect } from 'react';
import { saveFileDraft, getFileDraft, clearAllFileDrafts } from '@/lib/fileDraftDb';

export function useMultiStepForm(steps: number, storageKey: string = 'hbm_applicant_form') {
  const [currentStep, setCurrentStep] = useState(1);
  const [highestStep, setHighestStep] = useState(1);
  const [formData, setFormData] = useState<any>({});
  const [direction, setDirection] = useState(0); // For animations: 1 for next, -1 for back
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage and IndexedDB on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(storageKey);
      let initialForm = {};
      let initialStep = 1;
      let initialHighest = 1;

      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.formData) initialForm = parsed.formData;
          if (parsed.currentStep && parsed.currentStep <= steps) {
            initialStep = parsed.currentStep;
            initialHighest = parsed.highestStep || parsed.currentStep;
          }
        } catch (e) {
          console.error("Failed to parse localized form data", e);
        }
      }

      // Hydrate files from IndexedDB asynchronously
      const hydrateFiles = async () => {
        const fileFields = ['photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_transcript', 'document_portfolio'];
        const hydratedFiles: any = {};

        // Load single file fields
        for (const field of fileFields) {
          const file = await getFileDraft(`${storageKey}_file_${field}`);
          if (file) {
            hydratedFiles[field] = file;
          }
        }

        // Load certificates (multiple)
        const certCountKey = `${storageKey}_sertifikat_count`;
        const certCountStr = localStorage.getItem(certCountKey);
        if (certCountStr) {
          const count = parseInt(certCountStr, 10);
          const certs: File[] = [];
          for (let i = 0; i < count; i++) {
            const file = await getFileDraft(`${storageKey}_sertifikat_${i}`);
            if (file) {
              certs.push(file);
            }
          }
          if (certs.length > 0) {
            hydratedFiles.document_sertifikat = certs;
          }
        }

        // Load dynamic question files
        const dynamicKeysKey = `${storageKey}_dynamic_files_keys`;
        const dynamicKeysStr = localStorage.getItem(dynamicKeysKey);
        if (dynamicKeysStr) {
          try {
            const keys = JSON.parse(dynamicKeysStr);
            const dynamicFiles: Record<string, File> = {};
            for (const qId of keys) {
              const file = await getFileDraft(`${storageKey}_dynamic_file_${qId}`);
              if (file) {
                dynamicFiles[qId] = file;
              }
            }
            if (Object.keys(dynamicFiles).length > 0) {
              hydratedFiles.files = dynamicFiles;
            }
          } catch (e) {
            console.error("Failed to parse dynamic keys", e);
          }
        }

        // Merge loaded files with text formData and update state
        setFormData((prev: any) => {
          // Filter out any empty objects {} that might have been saved to localStorage due to JSON.stringify of File objects!
          const cleanedPrev = { ...prev };
          const allFileKeys = [...fileFields, 'document_sertifikat', 'files'];
          allFileKeys.forEach(k => {
            if (cleanedPrev[k] && typeof cleanedPrev[k] === 'object' && !(cleanedPrev[k] instanceof File) && !Array.isArray(cleanedPrev[k])) {
              delete cleanedPrev[k];
            }
          });

          return {
            ...cleanedPrev,
            ...hydratedFiles
          };
        });
      };

      setFormData(initialForm);
      setCurrentStep(initialStep);
      setHighestStep(initialHighest);

      hydrateFiles().finally(() => {
        setIsLoaded(true);
      });
    }
  }, [storageKey, steps]);

  // Update highestStep when currentStep changes
  useEffect(() => {
    if (currentStep > highestStep) {
      setHighestStep(currentStep);
    }
  }, [currentStep, highestStep]);

  // Save to local storage whenever text data changes (files are stripped)
  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined') {
      const dataToSave = { ...formData };
      
      // Exclude files from being saved to localStorage because they cannot be serialized and exceed quotas
      const fileFields = ['photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_transcript', 'document_portfolio', 'document_sertifikat', 'files'];
      fileFields.forEach(field => {
        delete dataToSave[field];
      });

      localStorage.setItem(storageKey, JSON.stringify({
        formData: dataToSave,
        currentStep,
        highestStep: Math.max(highestStep, currentStep)
      }));
    }
  }, [formData, currentStep, highestStep, isLoaded, storageKey]);

  // Save files to IndexedDB asynchronously whenever formData changes
  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined') {
      const persistFiles = async () => {
        const fileFields = ['photo_ktp', 'photo_self', 'document_cv', 'document_ijazah', 'document_transcript', 'document_portfolio'];
        
        // Persist single file fields
        for (const field of fileFields) {
          const file = formData[field];
          if (file instanceof File) {
            await saveFileDraft(`${storageKey}_file_${field}`, file);
          } else if (!file) {
            await saveFileDraft(`${storageKey}_file_${field}`, null);
          }
        }

        // Persist multiple certificates
        const certs = formData.document_sertifikat;
        if (Array.isArray(certs)) {
          localStorage.setItem(`${storageKey}_sertifikat_count`, String(certs.length));
          for (let i = 0; i < certs.length; i++) {
            const file = certs[i];
            if (file instanceof File) {
              await saveFileDraft(`${storageKey}_sertifikat_${i}`, file);
            }
          }
          // Delete any extra certificates index entries from previous larger lists
          const previousCountStr = localStorage.getItem(`${storageKey}_sertifikat_prev_count`);
          const prevCount = previousCountStr ? parseInt(previousCountStr, 10) : 0;
          if (prevCount > certs.length) {
            for (let i = certs.length; i < prevCount; i++) {
              await saveFileDraft(`${storageKey}_sertifikat_${i}`, null);
            }
          }
          localStorage.setItem(`${storageKey}_sertifikat_prev_count`, String(certs.length));
        } else {
          localStorage.removeItem(`${storageKey}_sertifikat_count`);
          localStorage.removeItem(`${storageKey}_sertifikat_prev_count`);
          // Clear any cert indexes
          for (let i = 0; i < 50; i++) { // Clear up to 50 index slots
            await saveFileDraft(`${storageKey}_sertifikat_${i}`, null);
          }
        }

        // Persist dynamic files
        const dynamicFiles = formData.files;
        if (dynamicFiles && typeof dynamicFiles === 'object') {
          const keys = Object.keys(dynamicFiles);
          localStorage.setItem(`${storageKey}_dynamic_files_keys`, JSON.stringify(keys));
          for (const qId of keys) {
            const file = dynamicFiles[qId];
            if (file instanceof File) {
              await saveFileDraft(`${storageKey}_dynamic_file_${qId}`, file);
            } else if (!file) {
              await saveFileDraft(`${storageKey}_dynamic_file_${qId}`, null);
            }
          }
          // Cleanup keys that were deleted
          const prevKeysStr = localStorage.getItem(`${storageKey}_dynamic_files_prev_keys`);
          if (prevKeysStr) {
            try {
              const prevKeys = JSON.parse(prevKeysStr);
              const deletedKeys = prevKeys.filter((k: string) => !keys.includes(k));
              for (const qId of deletedKeys) {
                await saveFileDraft(`${storageKey}_dynamic_file_${qId}`, null);
              }
            } catch (e) {
              console.error(e);
            }
          }
          localStorage.setItem(`${storageKey}_dynamic_files_prev_keys`, JSON.stringify(keys));
        } else {
          localStorage.removeItem(`${storageKey}_dynamic_files_keys`);
          localStorage.removeItem(`${storageKey}_dynamic_files_prev_keys`);
        }
      };

      persistFiles();
    }
  }, [formData, isLoaded, storageKey]);

  const nextStep = () => {
    if (currentStep < steps) {
      setDirection(1);
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setDirection(-1);
      setCurrentStep((prev) => prev - 1);
    }
  };

  const updateFormData = (data: any) => {
    setFormData((prev: any) => ({ ...prev, ...data }));
  };

  const clearStorage = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(`${storageKey}_sertifikat_count`);
      localStorage.removeItem(`${storageKey}_sertifikat_prev_count`);
      localStorage.removeItem(`${storageKey}_dynamic_files_keys`);
      localStorage.removeItem(`${storageKey}_dynamic_files_prev_keys`);
      clearAllFileDrafts(storageKey);
    }
  };

  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === steps;

  return {
    currentStep,
    highestStep,
    setCurrentStep,
    formData,
    updateFormData,
    nextStep,
    prevStep,
    isFirstStep,
    isLastStep,
    direction,
    clearStorage,
    isLoaded
  };
}
