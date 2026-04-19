'use client';

import { useState, useEffect } from 'react';

export function useMultiStepForm(steps: number, storageKey: string = 'hbm_applicant_form') {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState<any>({});
  const [direction, setDirection] = useState(0); // For animations: 1 for next, -1 for back
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage on initial mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed.formData) setFormData(parsed.formData);
          if (parsed.currentStep && parsed.currentStep <= steps) setCurrentStep(parsed.currentStep);
        } catch (e) {
          console.error("Failed to parse localized form data", e);
        }
      }
      setIsLoaded(true);
    }
  }, [storageKey, steps]);

  // Save to local storage whenever data changes
  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined') {
      // Exclude files from being saved to localStorage because they cannot be serialized and exceed quotas
      const dataToSave = { ...formData };
      delete dataToSave.files;
      delete dataToSave.photo_ktp;
      delete dataToSave.photo_self;
      delete dataToSave.document_cv;
      delete dataToSave.document_ijazah;
      delete dataToSave.document_sertifikat;
      
      localStorage.setItem(storageKey, JSON.stringify({
        formData: dataToSave,
        currentStep
      }));
    }
  }, [formData, currentStep, isLoaded, storageKey]);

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
    }
  };

  const isFirstStep = currentStep === 1;
  const isLastStep = currentStep === steps;

  return {
    currentStep,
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
