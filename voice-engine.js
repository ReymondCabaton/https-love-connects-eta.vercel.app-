// assets/js/voice-engine.js
(function () {
  let activeAudioPlayer = null;
  let availableVoices = [];

  function loadSystemVoices() {
    if ("speechSynthesis" in window) {
      availableVoices = window.speechSynthesis.getVoices();
    }
  }

  loadSystemVoices();
  if ("speechSynthesis" in window && window.speechSynthesis.onvoiceschanged !== undefined) {
    window.speechSynthesis.onvoiceschanged = loadSystemVoices;
  }

  function stopAllVoicePlayback() {
    if (activeAudioPlayer) {
      activeAudioPlayer.pause();
      activeAudioPlayer.currentTime = 0;
      activeAudioPlayer = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function pickBestVoice(gender) {
    if (!availableVoices.length) loadSystemVoices();
    const englishVoices = availableVoices.filter(
      v => v.lang && v.lang.toLowerCase().startsWith("en")
    );
    const pool = englishVoices.length ? englishVoices : availableVoices;

    if (gender === "female") {
      return (
        pool.find(v =>
          /female|samantha|victoria|zira|aria|jenny|google us english/i.test(v.name)
        ) ||
        pool[0] ||
        null
      );
    }
    return (
      pool.find(v =>
        /male|daniel|david|alex|guy|christopher|google uk english male/i.test(v.name)
      ) ||
      pool[0] ||
      null
    );
  }

  function speakWithAI(voiceConfig, fallbackQuote, onEndCallback) {
    if (!("speechSynthesis" in window)) {
      setTimeout(onEndCallback, 2500);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(
      voiceConfig.voiceScript || fallbackQuote
    );
    const chosenVoice = pickBestVoice(voiceConfig.gender);
    if (chosenVoice) utterance.voice = chosenVoice;
    utterance.pitch = voiceConfig.voicePitch || 1.0;
    utterance.rate = voiceConfig.voiceRate || 1.0;

    utterance.onend = onEndCallback;
    utterance.onerror = onEndCallback;
    window.speechSynthesis.speak(utterance);
  }

  function playProfileVoice(profile, onEndCallback) {
    stopAllVoicePlayback();

    const voiceConfig =
      (window.CUPID_VOICES && window.CUPID_VOICES[profile.id]) || profile;

    if (voiceConfig.audioSrc) {
      activeAudioPlayer = new Audio(voiceConfig.audioSrc);
      activeAudioPlayer.onended = onEndCallback;
      activeAudioPlayer.onerror = () =>
        speakWithAI(voiceConfig, profile.quote, onEndCallback);
      activeAudioPlayer.play().catch(() => {
        speakWithAI(voiceConfig, profile.quote, onEndCallback);
      });
      return;
    }

    speakWithAI(voiceConfig, profile.quote, onEndCallback);
  }

  window.CupidVoiceEngine = {
    playProfileVoice,
    stopAllVoicePlayback
  };
})();
