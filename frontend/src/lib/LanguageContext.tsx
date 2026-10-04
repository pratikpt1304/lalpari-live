"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { Language, Translations, translations } from "./translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: Translations;
  formatStopName: (nameOrId: string) => string;
  isSpeaking: boolean;
  speakAnnouncement: (customText?: string) => Promise<void>;
  stopSpeaking: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("lalpari_lang") as Language;
      if (saved === "en" || saved === "mr") {
        setLanguageState(saved);
      }
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("lalpari_lang", lang);
    }
  };

  const toggleLanguage = () => {
    const nextLang: Language = language === "en" ? "mr" : "en";
    setLanguage(nextLang);
  };

  const t = translations[language];

  const formatStopName = (nameOrId: string): string => {
    if (!nameOrId) return "";
    if (t.stops[nameOrId]) return t.stops[nameOrId];
    return nameOrId;
  };

  const stopSpeaking = () => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const speakAnnouncement = async (customText?: string): Promise<void> => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      console.warn("SpeechSynthesis not supported on this device/browser");
      return;
    }

    const textToSpeak = customText || (language === "mr"
      ? "लक्ष द्या प्रवाशी मित्रांनो! संगमनेर ते अमृतवाहिनी कॉलेज लालपरी बस थोड्याच वेळात थांब्यावर पोहोचत आहे. बसमध्ये जागा उपलब्ध आहे."
      : "Attention commuters! LalPari Sangamner to Amrutvahini bus is arriving shortly. Seats are currently available.");

    // Stop existing speech
    window.speechSynthesis.cancel();

    // Play a gentle notification chime before talking
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(783.99, audioCtx.currentTime + 0.15); // G5
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      // AudioContext may be restricted by autoplay policy
    }

    // Small delay for chime
    await new Promise((r) => setTimeout(r, 380));

    const utterance = new SpeechSynthesisUtterance(textToSpeak);

    // Pick best available voice
    const voices = window.speechSynthesis.getVoices();
    if (language === "mr") {
      // Look for Marathi voice first, fallback to Hindi, then en-IN
      const marathiVoice = voices.find((v) => v.lang === "mr-IN" || v.lang.startsWith("mr"));
      const hindiVoice = voices.find((v) => v.lang === "hi-IN" || v.lang.startsWith("hi"));
      const indianVoice = voices.find((v) => v.lang === "en-IN");
      utterance.voice = marathiVoice || hindiVoice || indianVoice || null;
      utterance.lang = marathiVoice ? "mr-IN" : (hindiVoice ? "hi-IN" : "en-IN");
      utterance.rate = 0.95; // Slightly slower for clarity in announcements
      utterance.pitch = 1.05;
    } else {
      const indianVoice = voices.find((v) => v.lang === "en-IN");
      utterance.voice = indianVoice || null;
      utterance.lang = indianVoice ? "en-IN" : "en-US";
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("SpeechSynthesis speak error:", e);
      setIsSpeaking(false);
    }
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        formatStopName,
        isSpeaking,
        speakAnnouncement,
        stopSpeaking,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
