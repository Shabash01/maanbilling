import React, { useEffect, useRef, useState } from 'react';
import './FridayAssistant.css';

const PROFILE_KEY = 'fridayVoiceProfiles';
const PEOPLE_KEY = 'fridayPeople';
const VOICE_ID_KEY = 'fridayVoiceIdEnabled';
const LANGUAGE_KEY = 'fridayLanguage';

const TAMIL_MESSAGES = {
  'Friday is ready. Click the microphone or type a command.': 'Friday தயார். மைக் பொத்தானை அழுத்தவும் அல்லது கட்டளையை টাইப் செய்யவும்.',
  'What is the customer name?': 'வாடிக்கையாளரின் பெயர் என்ன?',
  'What is the 10 digit phone number? Say skip if there is none.': 'பத்து இலக்க தொலைபேசி எண்ணைச் சொல்லுங்கள். இல்லையெனில் தவிர் என்று சொல்லுங்கள்.',
  'Which vehicle type? Choose from:': 'எந்த வாகனம்? இதில் ஒன்றைத் தேர்ந்தெடுக்கவும்:',
  'What is the license plate? Say skip if there is none.': 'வாகனப் பதிவு எண்ணைச் சொல்லுங்கள். இல்லையெனில் தவிர் என்று சொல்லுங்கள்.',
  'Which service? Choose from:': 'எந்த சேவை? இதில் ஒன்றைத் தேர்ந்தெடுக்கவும்:',
  'Would you like to add another service? Say yes or no.': 'மற்றொரு சேவையைச் சேர்க்க விரும்புகிறீர்களா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.',
  'Which employee? Choose from:': 'எந்த பணியாளர்? இதில் ஒருவரைத் தேர்ந்தெடுக்கவும்:',
  'How much are the tips? Say skip for zero.': 'டிப்ஸ் எவ்வளவு? பூஜ்யமாக இருந்தால் தவிர் என்று சொல்லுங்கள்.',
  'How much is the additional charge? Say skip for zero.': 'கூடுதல் கட்டணம் எவ்வளவு? பூஜ்யமாக இருந்தால் தவிர் என்று சொல்லுங்கள்.',
  'How much is the discount? Say skip for zero.': 'தள்ளுபடி எவ்வளவு? பூஜ்யமாக இருந்தால் தவிர் என்று சொல்லுங்கள்.',
  'No services are configured for this vehicle. Please ask an administrator to configure a service, then say cancel.': 'இந்த வாகனத்திற்கு சேவைகள் அமைக்கப்படவில்லை. நிர்வாகியிடம் சேவையை அமைக்கச் சொல்லுங்கள். பின்னர் ரத்து செய் என்று சொல்லுங்கள்.',
  'I could not open the service form. Please try again.': 'சேவைப் படிவத்தைத் திறக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
  'Please say the customer name.': 'வாடிக்கையாளரின் பெயரைச் சொல்லுங்கள்.',
  'Please say yes to add a service, or no to continue.': 'சேவையைச் சேர்க்க ஆம் அல்லது தொடர இல்லை என்று சொல்லுங்கள்.',
  'Cancelled. I have not created or sent anything.': 'ரத்து செய்யப்பட்டது. எந்த பில்லும் உருவாக்கப்படவில்லை அல்லது அனுப்பப்படவில்லை.',
  'The bill was saved.': 'பில் சேமிக்கப்பட்டது.',
  'The bill was not saved. Check the form and try again, or say cancel.': 'பில் சேமிக்கப்படவில்லை. படிவத்தைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும் அல்லது ரத்து செய் என்று சொல்லுங்கள்.',
  'I will not save the bill without confirmation. Say confirm bill or cancel.': 'உங்கள் உறுதிப்படுத்தல் இல்லாமல் பில் சேமிக்கப்படாது. பில் உறுதி செய் அல்லது ரத்து செய் என்று சொல்லுங்கள்.',
  'There is no current invoice to print.': 'அச்சிட தற்போதைய பில் இல்லை.',
  'There is no current invoice to download.': 'பதிவிறக்க தற்போதைய பில் இல்லை.',
  'There is no current invoice to send.': 'அனுப்ப தற்போதைய பில் இல்லை.',
  'Opening the print dialog.': 'அச்சிடும் சாளரத்தைத் திறக்கிறேன்.',
  'The invoice download was requested.': 'பில் பதிவிறக்கம் தொடங்கப்பட்டது.',
  'I could not open the current invoice.': 'தற்போதைய பில்லைத் திறக்க முடியவில்லை.',
  'I could not download the current invoice.': 'தற்போதைய பில்லைப் பதிவிறக்க முடியவில்லை.',
  'Cancelled. Nothing was sent.': 'ரத்து செய்யப்பட்டது. எதுவும் அனுப்பப்படவில்லை.',
  'Cancel': 'ரத்து செய்',
  'I could not recognize that command. Say create bill, print invoice, download invoice, send invoice, or help.': 'கட்டளையைப் புரிந்துகொள்ள முடியவில்லை. பில் உருவாக்கு, பில் அச்சிடு, பில் பதிவிறக்கு, பில் அனுப்பு அல்லது உதவி என்று சொல்லுங்கள்.',
  'I could not capture a voice sample. Check microphone permission and try again.': 'குரல் மாதிரியைப் பதிவு செய்ய முடியவில்லை. மைக் அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
  'Hello! I do not recognize this voice yet. What is your name?': 'வணக்கம்! இந்தக் குரலை இன்னும் அடையாளம் காணவில்லை. உங்கள் பெயர் என்ன?',
  'Please tell me your name.': 'உங்கள் பெயரைச் சொல்லுங்கள்.',
  'Local voice matching is enabled. Voice samples stay in this browser. Enroll your voice to begin.': 'இந்த உலாவியில் மட்டும் குரல் அடையாளம் செயல்படுத்தப்பட்டது. தொடங்க உங்கள் குரலைப் பதிவு செய்யுங்கள்.',
  'Please say a short sentence to enroll your voice.': 'உங்கள் குரலைப் பதிவு செய்ய ஒரு குறுகிய வாக்கியத்தைச் சொல்லுங்கள்.',
  'Delete voice profiles': 'குரல் பதிவுகளை நீக்கு',
  'Enroll my voice': 'என் குரலைப் பதிவு செய்',
  'Voice recognition & people list': 'குரல் அடையாளம் மற்றும் நபர்கள் பட்டியல்',
  'Talk': 'பேசு',
  'Listening…': 'கேட்கிறேன்…',
  'Run': 'செயல்படுத்து',
  'Type a command': 'கட்டளையை உள்ளிடவும்',
  'Please say a valid amount, or say skip.': 'சரியான தொகையைச் சொல்லுங்கள் அல்லது தவிர் என்று சொல்லுங்கள்.',
  'Please say a numeric amount, or say skip.': 'எண் தொகையைச் சொல்லுங்கள் அல்லது தவிர் என்று சொல்லுங்கள்.',
  'Phone numbers must have 10 digits, or say skip.': 'தொலைபேசி எண் பத்து இலக்கமாக இருக்க வேண்டும் அல்லது தவிர் என்று சொல்லுங்கள்.',
  'I could not match that vehicle type. Please say one of the listed types.': 'அந்த வாகன வகையைப் பொருத்த முடியவில்லை. பட்டியலில் உள்ள வகையைச் சொல்லுங்கள்.',
  'I could not match that service. Please say its name again.': 'அந்த சேவையைப் பொருத்த முடியவில்லை. அதன் பெயரை மீண்டும் சொல்லுங்கள்.',
  'I could not match that employee. Please say their name again.': 'அந்த பணியாளரைப் பொருத்த முடியவில்லை. பெயரை மீண்டும் சொல்லுங்கள்.',
  'I could not use that value. Please try again.': 'அந்த மதிப்பைப் பயன்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
};

function averageFeatures(frames) {
  if (!frames.length) return null;
  const size = frames[0].length;
  const average = Array(size).fill(0);
  frames.forEach(frame => frame.forEach((value, index) => {
    average[index] += value / frames.length;
  }));
  const magnitude = Math.sqrt(average.reduce((sum, value) => sum + value * value, 0));
  return magnitude ? average.map(value => value / magnitude) : null;
}

function compareFeatures(first, second) {
  if (!first || !second || first.length !== second.length) return 0;
  return first.reduce((sum, value, index) => sum + value * second[index], 0);
}

async function beginVoiceCapture() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    stream.getTracks().forEach(track => track.stop());
    throw new Error('On-device voice matching is not supported by this browser.');
  }

  const context = new AudioContextClass();
  const analyser = context.createAnalyser();
  analyser.fftSize = 1024;
  context.createMediaStreamSource(stream).connect(analyser);
  const spectrum = new Uint8Array(analyser.frequencyBinCount);
  const frames = [];
  const interval = window.setInterval(() => {
    analyser.getByteFrequencyData(spectrum);
    const bands = Array(32).fill(0);
    for (let index = 0; index < spectrum.length; index += 1) {
      const band = Math.min(31, Math.floor((index / spectrum.length) * 32));
      bands[band] += spectrum[index] / 255;
    }
    const total = bands.reduce((sum, value) => sum + value, 0);
    if (total > 0.35) frames.push(bands.map(value => value / total));
  }, 80);

  return {
    snapshot: () => {
      const sample = averageFeatures(frames);
      frames.length = 0;
      return sample;
    },
    stop: async () => {
      window.clearInterval(interval);
      stream.getTracks().forEach(track => track.stop());
      await context.close();
    }
  };
}

function FridayAssistant({ user, billingApi, invoiceApi }) {
  const [language, setLanguage] = useState(() => localStorage.getItem(LANGUAGE_KEY) || 'en');
  const [voiceIdEnabled, setVoiceIdEnabled] = useState(
    () => localStorage.getItem(VOICE_ID_KEY) === 'true'
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [profiles, setProfiles] = useState(() => JSON.parse(localStorage.getItem(PROFILE_KEY) || '[]'));
  const [people, setPeople] = useState(() => JSON.parse(localStorage.getItem(PEOPLE_KEY) || '[]'));
  const [command, setCommand] = useState('');
  const [transcript, setTranscript] = useState('');
  const [status, setStatus] = useState(() => localStorage.getItem(LANGUAGE_KEY) === 'ta'
    ? TAMIL_MESSAGES['Friday is ready. Click the microphone or type a command.']
    : 'Friday is ready. Click the microphone or type a command.');
  const [awaitingName, setAwaitingName] = useState(false);
  const [pendingName, setPendingName] = useState('');
  const [pendingVoice, setPendingVoice] = useState(null);
  const [enrollingCurrentUser, setEnrollingCurrentUser] = useState(false);
  const [billStage, setBillStage] = useState('');
  const [billData, setBillData] = useState({});
  const [billOptions, setBillOptions] = useState({ vehicles: [], services: [], employees: [] });
  const [pendingAction, setPendingAction] = useState('');
  const [pendingBillOptions, setPendingBillOptions] = useState(null);
  const [sendAfterBill, setSendAfterBill] = useState(false);
  const [isAlwaysListening, setIsAlwaysListening] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const panelRef = useRef(null);
  const dragOffsetRef = useRef(null);
  const recognitionRef = useRef(null);
  const stopCaptureRef = useRef(null);
  const listeningRef = useRef(false);
  const awakeRef = useRef(false);
  const speakingRef = useRef(false);
  const wakeTimerRef = useRef(null);
  const restartRecognitionRef = useRef(null);
  const continuousHandlerRef = useRef(null);
  const languageRef = useRef(language);
  const handlerQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem(PEOPLE_KEY, JSON.stringify(people));
  }, [people]);

  useEffect(() => () => {
    recognitionRef.current?.stop();
    stopCaptureRef.current?.stop();
    window.clearTimeout(wakeTimerRef.current);
  }, []);

  useEffect(() => {
    if (!isDragging) return undefined;
    const handlePointerMove = event => {
      if (!dragOffsetRef.current) return;
      const panel = panelRef.current;
      const width = panel?.offsetWidth || 360;
      const height = panel?.offsetHeight || 420;
      const left = Math.max(0, Math.min(window.innerWidth - width, event.clientX - dragOffsetRef.current.x));
      const top = Math.max(0, Math.min(window.innerHeight - height, event.clientY - dragOffsetRef.current.y));
      setPanelPosition({ left, top });
    };
    const handlePointerUp = () => {
      dragOffsetRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDragging]);

  const startPanelDrag = event => {
    if (event.button !== 0 || event.target.closest('button')) return;
    const rect = panelRef.current.getBoundingClientRect();
    dragOffsetRef.current = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    setPanelPosition({ left: rect.left, top: rect.top });
    setIsDragging(true);
    event.preventDefault();
  };

  const speak = (message) => {
    const activeLanguage = languageRef.current;
    const localized = activeLanguage === 'ta' ? (TAMIL_MESSAGES[message] || message) : message;
    setStatus(localized);
    if (!('speechSynthesis' in window)) return;
    const localVoice = window.speechSynthesis.getVoices().find(voice =>
      voice.localService && voice.lang.toLocaleLowerCase().startsWith(activeLanguage === 'ta' ? 'ta' : 'en')
    );
    if (!localVoice) {
      setStatus(`${localized} (${activeLanguage === 'ta' ? 'இந்த சாதனத்தில் உள்ளூர் தமிழ் குரல் இல்லை; மேலுள்ள செய்தியைப் படிக்கவும்.' : 'No local English speech voice is available; read the message above.'})`);
      speakingRef.current = false;
      if (listeningRef.current) restartRecognitionRef.current?.();
      return;
    }
    speakingRef.current = true;
    recognitionRef.current?.stop();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(localized);
    utterance.lang = activeLanguage === 'ta' ? 'ta-IN' : 'en-IN';
    utterance.voice = localVoice;
    utterance.onend = () => {
      speakingRef.current = false;
      if (listeningRef.current) restartRecognitionRef.current?.();
    };
    utterance.onerror = () => {
      speakingRef.current = false;
      if (listeningRef.current) restartRecognitionRef.current?.();
    };
    window.speechSynthesis.speak(utterance);
  };

  const normalized = value => value.toLocaleLowerCase().replace(/[^\p{L}\p{M}\p{N}\s.]/gu, ' ').replace(/\s+/g, ' ').trim();

  const setAssistantLanguage = value => {
    setLanguage(value);
    languageRef.current = value;
    localStorage.setItem(LANGUAGE_KEY, value);
    if (recognitionRef.current && listeningRef.current) recognitionRef.current.stop();
    const message = value === 'ta' ? 'வணக்கம்! இனி தமிழில் பேசுகிறேன்.' : 'Hello! I will speak English now.';
    setStatus(message);
    if ('speechSynthesis' in window) {
      const localVoice = window.speechSynthesis.getVoices().find(voice =>
        voice.localService && voice.lang.toLocaleLowerCase().startsWith(value === 'ta' ? 'ta' : 'en')
      );
      if (localVoice) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.lang = value === 'ta' ? 'ta-IN' : 'en-IN';
        utterance.voice = localVoice;
        window.speechSynthesis.speak(utterance);
      } else {
        setStatus(`${message} (${value === 'ta' ? 'தமிழ்' : 'English'} local voice is not installed; read the message above.)`);
      }
    }
  };

  const askBillStage = async (stage, currentBillData = billData) => {
    let options = billOptions;
    if (stage === 'service') {
      await new Promise(resolve => setTimeout(resolve, 120));
      options = billingApi.getOptions?.() || options;
      setBillOptions(options);
    }
    if (stage === 'service' && !options.services.length) {
      setBillStage(stage);
      speak(languageRef.current === 'ta'
        ? 'இந்த வாகனத்திற்கு சேவைகள் அமைக்கப்படவில்லை. நிர்வாகியிடம் சேவையை அமைக்கச் சொல்லுங்கள். பின்னர் ரத்து செய் என்று சொல்லுங்கள்.'
        : 'No services are configured for this vehicle. Please ask an administrator to configure a service, then say cancel.');
      return;
    }
    const questions = languageRef.current === 'ta' ? {
      customer: 'Customer Name என்ன?',
      phone: 'Phone Number சொல்லுங்கள். 10 digits இருக்க வேண்டும்; இல்லையெனில் skip சொல்லுங்கள்.',
      vehicle: `Vehicle Type எது? ${options.vehicles.map(item => item.name).join(', ')} இவற்றில் சொல்லுங்கள்.`,
      license: 'License Plate என்ன? இல்லையெனில் skip சொல்லுங்கள்.',
      service: `எந்த Service வேண்டும்? ${options.services.map(item => item.name).join(', ')} இவற்றில் சொல்லுங்கள்.`,
      moreServices: 'Another service add பண்ணலாமா? yes அல்லது no சொல்லுங்கள்.',
      employee: `எந்த Employee? ${options.employees.map(item => item.name).join(', ')} இவற்றில் சொல்லுங்கள்.`,
      tips: 'Tips amount எவ்வளவு? இல்லையெனில் skip சொல்லுங்கள்.',
      additionalCharge: 'Additional Charge எவ்வளவு? இல்லையெனில் skip சொல்லுங்கள்.',
      discount: 'Discount எவ்வளவு? இல்லையெனில் skip சொல்லுங்கள்.',
      confirm: `${currentBillData.customerName || ''}, ${currentBillData.vehicle || ''}, ${currentBillData.service || ''}, Employee ${currentBillData.employee || ''}. Bill save பண்ண “confirm bill” சொல்லுங்கள்; இல்லையெனில் “cancel” சொல்லுங்கள்.`
    } : {
      customer: 'What is the customer name?',
      phone: 'What is the 10 digit phone number? Say skip if there is none.',
      vehicle: `Which vehicle type? Choose from: ${options.vehicles.map(item => item.name).join(', ')}.`,
      license: 'What is the license plate? Say skip if there is none.',
      service: `Which service? Choose from: ${options.services.map(item => item.name).join(', ')}.`,
      moreServices: 'Would you like to add another service? Say yes or no.',
      employee: `Which employee? Choose from: ${options.employees.map(item => item.name).join(', ')}.`,
      tips: 'How much are the tips? Say skip for zero.',
      additionalCharge: 'How much is the additional charge? Say skip for zero.',
      discount: 'How much is the discount? Say skip for zero.',
      confirm: `Please confirm this bill: ${currentBillData.customerName || ''}, ${currentBillData.vehicle || ''}, ${currentBillData.service || ''}, employee ${currentBillData.employee || ''}. Say confirm bill to save, or cancel.`
    };
    setBillStage(stage);
    speak(questions[stage]);
  };

  const beginBill = async () => {
    const options = await billingApi.startBill();
    if (!options) {
      speak('I could not open the service form. Please try again.');
      return;
    }
    setBillOptions(options);
    setBillData({});
    if (options.requiresClear) {
      setPendingBillOptions(options);
      setPendingAction('replace-draft');
      speak(languageRef.current === 'ta'
        ? 'ஏற்கனவே ஒரு பில் வரைவு உள்ளது. அதை நீக்கி புதிய பில் தொடங்க உறுதி செய் என்று சொல்லுங்கள். வரைவை வைத்திருக்க ரத்து செய் என்று சொல்லுங்கள்.'
        : 'There is already a saved bill draft. Say confirm to clear it and start a new bill, or cancel to keep the draft.');
      return;
    }
    await askBillStage('customer', {});
  };

  const skipField = async (stage) => {
    const mapping = { phone: 'phone', license: 'license', tips: 'tips', additionalCharge: 'additionalCharge', discount: 'discount' };
    if (mapping[stage]) await billingApi.setField(mapping[stage], '');
    const next = {
      phone: 'vehicle',
      license: 'service',
      tips: 'additionalCharge',
      additionalCharge: 'discount',
      discount: 'confirm'
    };
    await askBillStage(next[stage]);
  };

  const handleBillResponse = async (text) => {
    const value = text.trim();
    const simple = normalized(value);
    if (['cancel', 'cancel bill', 'stop', 'ரத்து செய்', 'ரத்து', 'வேண்டாம்'].includes(simple)) {
      setBillStage('');
      setBillData({});
      setPendingAction('');
      speak('Cancelled. I have not created or sent anything.');
      return;
    }

    if (billStage === 'confirm') {
      if (['confirm', 'confirm bill', 'yes', 'save bill', 'create bill', 'உறுதி செய்', 'பில் உறுதி செய்', 'ஆம்', 'சேமி'].includes(simple)) {
        const saved = await billingApi.generateBill();
        if (saved) {
          setBillStage('');
          if (sendAfterBill) {
            setSendAfterBill(false);
            setPendingAction('send');
            speak(languageRef.current === 'ta'
              ? 'பில் சேமிக்கப்பட்டது. இப்போது வாடிக்கையாளருக்கு அனுப்ப அனுமதிக்கிறீர்களா? ஆம் அல்லது ரத்து செய் என்று சொல்லுங்கள்.'
              : 'The bill was saved. Do you authorize sending it to the customer now? Say yes or cancel.');
          } else {
            speak('The bill was saved.');
          }
        } else {
          speak('The bill was not saved. Check the form and try again, or say cancel.');
        }
      } else {
        speak(languageRef.current === 'ta'
          ? 'உறுதிப்படுத்தாமல் பில் சேமிக்கப்படாது. பில் உறுதி செய் அல்லது ரத்து செய் என்று சொல்லுங்கள்.'
          : 'I will not save the bill without confirmation. Say confirm bill or cancel.');
      }
      return;
    }

    if (billStage === 'moreServices') {
      if (['yes', 'add another', 'another service', 'ஆம்', 'சேர்க்கவும்'].includes(simple)) await askBillStage('service');
      else if (['no', 'done', 'no more', 'இல்லை', 'போதும்'].includes(simple)) await askBillStage('employee');
      else speak(languageRef.current === 'ta'
        ? 'சேவையைச் சேர்க்க ஆம் அல்லது தொடர இல்லை என்று சொல்லுங்கள்.'
        : 'Please say yes to add a service, or no to continue.');
      return;
    }

    const optional = ['phone', 'license', 'tips', 'additionalCharge', 'discount'];
    if (optional.includes(billStage) && ['skip', 'none', 'no', 'zero', 'தவிர்', 'இல்லை', 'வேண்டாம்', 'பூஜ்யம்'].includes(simple)) {
      await skipField(billStage);
      return;
    }

    const fields = {
      customer: ['customerName', 'phone'],
      phone: ['phone', 'vehicle'],
      vehicle: ['vehicle', 'license'],
      license: ['license', 'service'],
      service: ['service', 'moreServices'],
      employee: ['employee', 'tips'],
      tips: ['tips', 'additionalCharge'],
      additionalCharge: ['additionalCharge', 'discount'],
      discount: ['discount', 'confirm']
    };
    const field = fields[billStage]?.[0];
    if (!field) return;
    if (billStage === 'customer' && !value) {
      speak('Please say the customer name.');
      return;
    }
    const result = await billingApi.setField(field, value);
    if (!result?.success) {
      speak(result?.error || 'I could not use that value. Please try again.');
      return;
    }

    const labels = {
      customer: 'customerName',
      phone: 'phone',
      vehicle: 'vehicle',
      license: 'license',
      service: 'service',
      employee: 'employee',
      tips: 'tips',
      additionalCharge: 'additionalCharge',
      discount: 'discount'
    };
    const updatedBillData = { ...billData, [labels[billStage]]: result.value || value };
    setBillData(updatedBillData);
    await askBillStage(fields[billStage][1], updatedBillData);
  };

  const getFriendlyReply = (simple) => {
    const tamil = languageRef.current === 'ta';
    const includesAny = (...phrases) => phrases.some(phrase => simple.includes(normalized(phrase)));

    if (/^(hi|hello|hey|good morning|good afternoon|good evening|வணக்கம்|ஹாய்|ஹலோ)(?:\s|$)/u.test(simple)) {
      return tamil
        ? 'வணக்கம்! 😊 சொல்லுங்கள், என்ன help வேண்டும்?'
        : 'Hi there! 😊 What can I help you with?';
    }

    if (includesAny('how are you', 'how are things', 'எப்படி இருக்க', 'நலமா')) {
      return tamil
        ? 'நான் நல்லா இருக்கேன், thanks! உங்களுக்கு என்ன உதவி வேண்டும்?'
        : 'I’m doing well, thanks for asking! What can I help you with?';
    }

    if (includesAny('who are you', 'your name', 'நீ யார்', 'உன் பெயர்')) {
      return tamil
        ? 'நான் Friday, உங்கள் friendly billing assistant. Bill details fill செய்யவும், print, download, send செய்யவும் help பண்ணுவேன்.'
        : 'I’m Friday, your friendly billing assistant. I can help fill out a bill, then print, download, or send it when you ask.';
    }

    if (includesAny('thank you', 'thanks', 'நன்றி', 'ரொம்ப நன்றி')) {
      return tamil
        ? 'சந்தோஷம்! 😊 இன்னும் ஏதாவது help வேண்டுமா?'
        : 'You’re very welcome! 😊 Anything else I can help with?';
    }

    if (includesAny('good job', 'well done', 'நல்லா செய்த', 'சூப்பர்')) {
      return tamil
        ? 'ரொம்ப thanks! 😊 உங்களுக்கு உதவியது சந்தோஷம்.'
        : 'Thanks! 😊 I’m glad I could help.';
    }

    if (includesAny('tell me a joke', 'make me laugh', 'ஒரு ஜோக்', 'ஜோக் சொல்லு')) {
      return tamil
        ? 'ஒரு car wash-க்கு ஏன் promotion கிடைத்தது? அது எல்லா வேலைகளையும் clean-ஆ முடித்தது! 😄'
        : 'Why did the car wash get promoted? It always made a clean finish! 😄';
    }

    if (includesAny('what time', 'current time', 'இப்போது நேரம்', 'மணி என்ன')) {
      const time = new Intl.DateTimeFormat(tamil ? 'ta-IN' : 'en-IN', {
        hour: 'numeric',
        minute: '2-digit'
      }).format(new Date());
      return tamil ? `இப்போது ${time}. வேறு ஏதாவது help வேண்டுமா?` : `It’s ${time}. Need anything else?`;
    }

    if (includesAny('what date', 'today date', 'what day', 'இன்று என்ன தேதி', 'இன்று என்ன கிழமை')) {
      const date = new Intl.DateTimeFormat(tamil ? 'ta-IN' : 'en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(new Date());
      return tamil ? `இன்று ${date}.` : `Today is ${date}.`;
    }

    if (includesAny('weather', 'வானிலை')) {
      return tamil
        ? 'என்னிடம் live weather தகவல் இல்லை. Weather app-ஐப் பார்த்தால் current தகவல் கிடைக்கும். வேறு ஏதாவது help வேண்டுமா?'
        : 'I can’t check live weather from here. A weather app will have the current forecast. Can I help with anything else?';
    }

    if (includesAny('help me', 'can you help', 'எனக்கு உதவி', 'உதவி வேண்டும்')) {
      return tamil
        ? 'கண்டிப்பா! Customer details சொல்லுங்கள், bill உருவாக்க வழிகாட்டுகிறேன். இல்லையெனில் current bill-ஐ print, download அல்லது send செய்யச் சொல்லலாம்.'
        : 'Of course! Tell me the customer details and I’ll guide you through a bill. Or ask me to print, download, or send the current invoice.';
    }

    return null;
  };

  const runCommand = async (text) => {
    const simple = normalized(text);
    if (awaitingName) {
      const name = text.trim().replace(/[.!?]+$/, '');
      if (!name) {
        speak('Please tell me your name.');
        return;
      }
      setPendingName(name);
      setAwaitingName(false);
      setPeople(current => current.some(person => normalized(person.name) === normalized(name))
        ? current
        : [...current, { name, addedAt: new Date().toISOString() }]);
      speak(languageRef.current === 'ta'
        ? `உங்களைச் சந்தித்ததில் மகிழ்ச்சி, ${name}. உங்கள் பெயரை இந்த உலாவியில் சேர்த்துவிட்டேன். குரல் பதிவுக்கு உங்கள் சம்மதம் இருந்தால், குரல் பதிவைச் சேமிக்கவும்.`
        : `Nice to meet you, ${name}. I added your name locally. If you agree to voice matching, use the Save voice profile button.`);
      return;
    }

    const friendlyReply = getFriendlyReply(simple);
    if (friendlyReply) {
      speak(friendlyReply);
      if (billStage) {
        window.setTimeout(() => {
          if (billStage) askBillStage(billStage);
        }, 2500);
      }
      return;
    }

    if (billStage) {
      await handleBillResponse(text);
      return;
    }

    if (pendingAction === 'replace-draft') {
      if (['confirm', 'yes', 'clear draft', 'replace draft', 'உறுதி செய்', 'ஆம்'].includes(simple)) {
        billingApi.clearDraft();
        setPendingAction('');
        setBillData({});
        setBillOptions(pendingBillOptions || { vehicles: [], services: [], employees: [] });
        setPendingBillOptions(null);
        await askBillStage('customer', {});
      } else {
        setPendingAction('');
        setPendingBillOptions(null);
        speak(languageRef.current === 'ta' ? 'ரத்து செய்யப்பட்டது. உங்கள் வரைவு பாதுகாக்கப்பட்டது.' : 'Cancelled. Your saved draft was kept.');
      }
      return;
    }

    if (pendingAction === 'send') {
      if (['confirm', 'yes', 'open send options', 'உறுதி செய்', 'ஆம்'].includes(simple)) {
        const opened = await invoiceApi.openSendDialog();
        setPendingAction('');
        speak(opened
          ? (languageRef.current === 'ta'
            ? 'அனுப்பும் விருப்பங்கள் திறக்கப்பட்டுள்ளன. முறையைத் தேர்ந்தெடுத்து சாளரத்தில் அனுப்புவதை உறுதிப்படுத்தவும்.'
            : 'Send options are open. Choose the method and confirm the send in the dialog.')
          : (languageRef.current === 'ta' ? 'தற்போதைய பில்லைத் திறக்க முடியவில்லை.' : 'I could not open the current invoice.'));
      } else {
        setPendingAction('');
        speak(languageRef.current === 'ta' ? 'ரத்து செய்யப்பட்டது. எதுவும் அனுப்பப்படவில்லை.' : 'Cancelled. Nothing was sent.');
      }
      return;
    }

    if (['உருவாக்கு', 'பில் உருவாக்கு', 'புதிய பில்', 'பில் தயார் செய்'].some(term => simple.includes(term)) ||
      /\b(?:create|make|prepare|generate|new)\s+(?:a\s+)?(?:bill|invoice)\b/.test(simple)) {
      setSendAfterBill(/\b(send|sent)\b/.test(simple) || simple.includes('அனுப்பு'));
      await beginBill();
    } else if ((simple.includes('print') && simple.includes('invoice')) || simple.includes('பில் அச்சிடு') || simple.includes('அச்சிடு')) {
      if (!invoiceApi.hasInvoice) speak('There is no current invoice to print.');
      else if (await invoiceApi.print()) speak('Opening the print dialog.');
      else speak('I could not open the current invoice.');
    } else if (((simple.includes('download') || simple.includes('save')) && simple.includes('invoice')) || simple.includes('பில் பதிவிறக்கு') || simple.includes('பதிவிறக்கு')) {
      if (!invoiceApi.hasInvoice) speak('There is no current invoice to download.');
      else if (await invoiceApi.download()) speak('The invoice download was requested.');
      else speak('I could not download the current invoice.');
    } else if ((simple.includes('send') && simple.includes('invoice')) || simple.includes('பில் அனுப்பு') || simple.includes('அனுப்பு')) {
      if (!invoiceApi.hasInvoice) speak('There is no current invoice to send.');
      else {
        setPendingAction('send');
        speak(languageRef.current === 'ta'
          ? 'தற்போதைய பில்லுக்கான அனுப்பும் விருப்பங்களைத் திறக்கவா? உறுதி செய் அல்லது ரத்து செய் என்று சொல்லுங்கள்.'
          : 'Do you want me to open the send options for the current invoice? Say confirm or cancel.');
      }
    } else if (simple === 'help' || simple.includes('what can you do') || simple.includes('உதவி')) {
      speak(languageRef.current === 'ta'
        ? 'கண்டிப்பா! Customer details சொல்லுங்கள், bill உருவாக்க வழிகாட்டுகிறேன். Current bill-ஐ print அல்லது download செய்யலாம்; send செய்யும் முன் உங்கள் permission கேட்பேன்.'
        : 'I can guide you through creating a bill, or print, download, or open send options for the current invoice. I only perform actions you request.');
    } else if (simple.includes('cancel') || simple.includes('ரத்து')) {
      setPendingAction('');
      speak('Cancelled. No action was taken.');
    } else {
      speak(languageRef.current === 'ta'
        ? 'அதை முழுசா புரிஞ்சுக்கல, sorry! “bill create பண்ணு”, “print invoice”, “download invoice”, “send invoice” அல்லது “help” என்று சொல்லிப் பாருங்கள்.'
        : 'Sorry, I didn’t quite catch that. Try “create a bill,” “print invoice,” “download invoice,” “send invoice,” or “help.”');
    }
  };

  const handleTranscript = async (text, features, typed = false) => {
    setTranscript(text);
    const detectedLanguage = /[\u0B80-\u0BFF]/.test(text) ? 'ta' : 'en';
    if (languageRef.current !== detectedLanguage) {
      languageRef.current = detectedLanguage;
      setLanguage(detectedLanguage);
      localStorage.setItem(LANGUAGE_KEY, detectedLanguage);
      if (recognitionRef.current && listeningRef.current) recognitionRef.current.stop();
    }

    let commandText = text;
    const normalizedText = normalized(text);
    const wake = normalizedText.match(/^(?:(?:hey|hi|hello|ok|okay|ஹேய்|ஹாய்|வணக்கம்)\s+)?(?:friday|firday|ஃப்ரைடே|பிரைடே)(?:\s+|$)/u);
    if (wake && typed) {
      commandText = normalizedText.slice(wake[0].length).trim();
      if (!commandText) {
        speak(languageRef.current === 'ta' ? 'Hi! சொல்லுங்கள், எப்படி help பண்ணட்டும்?' : 'Hi! How can I help?');
        return;
      }
    } else if (!typed) {
      if (wake) {
        awakeRef.current = true;
        window.clearTimeout(wakeTimerRef.current);
        wakeTimerRef.current = window.setTimeout(() => {
          awakeRef.current = false;
        }, 120000);
        commandText = normalizedText.slice(wake[0].length).trim();
        if (!commandText) {
          speak(languageRef.current === 'ta' ? 'Hi! சொல்லுங்கள், எப்படி help பண்ணட்டும்?' : 'Hi! How can I help?');
          return;
        }
      } else if (!awakeRef.current) {
        return;
      } else {
        window.clearTimeout(wakeTimerRef.current);
        wakeTimerRef.current = window.setTimeout(() => {
          awakeRef.current = false;
        }, 120000);
      }
    }

    if (enrollingCurrentUser) {
      if (!features) {
        speak(languageRef.current === 'ta'
          ? 'குரல் மாதிரியைப் பதிவு செய்ய முடியவில்லை. மைக் அனுமதியைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
          : 'I could not capture a voice sample. Check microphone permission and try again.');
        setEnrollingCurrentUser(false);
        return;
      }
      setProfiles(current => [
        ...current.filter(profile => normalized(profile.name) !== normalized(user.name)),
        { id: `voice_${Date.now()}`, name: user.name, features, createdAt: new Date().toISOString() }
      ]);
      setEnrollingCurrentUser(false);
      speak(languageRef.current === 'ta'
        ? `${user.name} அவர்களின் குரல் பதிவு இந்த உலாவியில் சேமிக்கப்பட்டது. இது பாதுகாப்பு அங்கீகாரம் அல்ல.`
        : `Voice profile saved in this browser for ${user.name}. This is a convenience match, not account security.`);
      return;
    }

    if (voiceIdEnabled && features && !awaitingName) {
      const bestMatch = profiles
        .map(profile => ({ profile, score: compareFeatures(features, profile.features) }))
        .sort((a, b) => b.score - a.score)[0];
      if (!bestMatch || bestMatch.score < 0.94) {
        setPendingVoice(features);
        setAwaitingName(true);
        speak(languageRef.current === 'ta'
          ? 'வணக்கம்! இந்தக் குரலை இன்னும் அடையாளம் காணவில்லை. உங்கள் பெயர் என்ன?'
          : 'Hello! I do not recognize this voice yet. What is your name?');
        return;
      }
      setStatus(languageRef.current === 'ta'
        ? `${bestMatch.profile.name} அவர்களை Friday அடையாளம் கண்டது.`
        : `Friday recognized ${bestMatch.profile.name}.`);
    }
    await runCommand(commandText);
  };

  continuousHandlerRef.current = (text, features) => {
    handlerQueueRef.current = handlerQueueRef.current
      .then(() => handleTranscript(text, features))
      .catch(error => {
        console.error('Friday voice command failed:', error);
        speak(languageRef.current === 'ta' ? 'கட்டளையைச் செயல்படுத்த முடியவில்லை. மீண்டும் சொல்லுங்கள்.' : 'I could not process that command. Please try again.');
      });
  };

  const startAlwaysListening = async () => {
    if (listeningRef.current) {
      listeningRef.current = false;
      setIsAlwaysListening(false);
      awakeRef.current = false;
      window.clearTimeout(wakeTimerRef.current);
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      if (stopCaptureRef.current) {
        await stopCaptureRef.current.stop();
        stopCaptureRef.current = null;
      }
      setStatus(languageRef.current === 'ta' ? 'Friday கேட்பதை நிறுத்தியது.' : 'Friday stopped listening.');
      return;
    }

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      speak(languageRef.current === 'ta'
        ? 'இந்த உலாவியில் குரல் கட்டளை ஆதரிக்கப்படவில்லை. கட்டளையைத் தட்டச்சு செய்யலாம்.'
        : 'Voice commands are not supported in this browser. You can type a command instead.');
      return;
    }

    setTranscript('');
    listeningRef.current = true;
    setIsAlwaysListening(true);

    try {
      if (voiceIdEnabled) {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone capture is not supported in this browser.');
        stopCaptureRef.current = await beginVoiceCapture();
      }
      const startRecognition = async () => {
        if (!listeningRef.current || speakingRef.current) return;
        const recognition = new Recognition();
        recognitionRef.current = recognition;
        if (!('processLocally' in recognition)) {
          throw new Error('This browser does not support local-only speech recognition.');
        }
        recognition.processLocally = true;
        recognition.lang = languageRef.current === 'ta' ? 'ta-IN' : 'en-IN';
        if (typeof Recognition.available === 'function' && typeof Recognition.install === 'function') {
          const availability = await Recognition.available({ langs: [recognition.lang], processLocally: true });
          if (availability === 'unavailable') {
            throw new Error(languageRef.current === 'ta'
              ? 'இந்த உலாவியில் உள்ளூர் தமிழ் பேச்சு அங்கீகாரம் கிடைக்கவில்லை.'
              : 'Local English speech recognition is unavailable in this browser.');
          }
          if (availability === 'downloadable' || availability === 'downloading') {
            setStatus(languageRef.current === 'ta' ? 'உள்ளூர் தமிழ் மொழி தொகுப்பைத் தயாரிக்கிறேன்…' : 'Preparing the local language pack…');
            const installed = await Recognition.install({ langs: [recognition.lang] });
            if (!installed) throw new Error('Unable to prepare the local speech language pack.');
          }
        }
        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.onresult = event => {
          for (let index = event.resultIndex; index < event.results.length; index += 1) {
            const result = event.results[index];
            if (!result.isFinal) continue;
            const text = result[0]?.transcript?.trim();
            if (text) {
              const features = stopCaptureRef.current?.snapshot() || null;
              continuousHandlerRef.current?.(text, features);
            }
          }
        };
        recognition.onerror = event => {
          if (event.error === 'no-speech' || event.error === 'aborted') return;
          setStatus(languageRef.current === 'ta'
            ? `குரல் உள்ளீடு பிழை: ${event.error}. மைக் அனுமதியைச் சரிபார்க்கவும்.`
            : `Voice input error: ${event.error}. Check microphone permission.`);
          if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(event.error)) {
            listeningRef.current = false;
            setIsAlwaysListening(false);
          }
        };
        recognition.onend = () => {
          if (recognitionRef.current === recognition) recognitionRef.current = null;
          if (listeningRef.current && !speakingRef.current) {
            window.setTimeout(() => startRecognition().catch(error => {
              listeningRef.current = false;
              setIsAlwaysListening(false);
              setStatus(error.message);
            }), 400);
          }
        };
        recognition.start();
      };
      restartRecognitionRef.current = () => {
        if (!recognitionRef.current && listeningRef.current && !speakingRef.current) {
          startRecognition().catch(error => {
            listeningRef.current = false;
            setIsAlwaysListening(false);
            setStatus(error.message);
          });
        }
      };
      await startRecognition();
      setStatus(languageRef.current === 'ta'
        ? 'Friday இப்போது எப்போதும் கேட்கிறது. “Hey Friday” என்று அழைக்கவும்.'
        : 'Friday is listening. Say “Hey Friday” to get started.');
    } catch (error) {
      listeningRef.current = false;
      setIsAlwaysListening(false);
      recognitionRef.current?.stop();
      if (stopCaptureRef.current) await stopCaptureRef.current.stop();
      stopCaptureRef.current = null;
      setStatus(error.message || 'Unable to start local voice recognition.');
    }
  };

  const enableVoiceId = () => {
    if (!consentChecked) return;
    localStorage.setItem(VOICE_ID_KEY, 'true');
    setVoiceIdEnabled(true);
    setConsentChecked(false);
    speak('Local voice matching is enabled. Voice samples stay in this browser. Enroll your voice to begin.');
  };

  const savePendingVoice = () => {
    if (!pendingName || !pendingVoice) return;
    setProfiles(current => [
      ...current.filter(profile => normalized(profile.name) !== normalized(pendingName)),
      { id: `voice_${Date.now()}`, name: pendingName, features: pendingVoice, createdAt: new Date().toISOString() }
    ]);
    setPendingName('');
    setPendingVoice(null);
    speak('Voice profile saved locally. Friday can try to recognize this person in this browser.');
  };

  const forgetVoiceProfiles = () => {
    setProfiles([]);
    localStorage.removeItem(PROFILE_KEY);
    speak('Saved voice profiles were deleted from this browser.');
  };

  const submitTextCommand = async event => {
    event.preventDefault();
    const value = command.trim();
    if (!value) return;
    setCommand('');
    await handleTranscript(value, null, true);
  };

  return (
    <>
      {!isOpen ? (
        <button
          type="button"
          className="friday-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open Friday assistant"
          title="Open Friday"
        >
          <img src={`${import.meta.env.BASE_URL}Cartoon%20Style%20Robot.jpg`} alt="" />
          {isAlwaysListening && <span className="friday-listening-indicator" />}
        </button>
      ) : (
        <section
          ref={panelRef}
          className={`friday-assistant ${isDragging ? 'is-dragging' : ''}`}
          style={panelPosition ? { ...panelPosition, right: 'auto', bottom: 'auto' } : undefined}
          aria-label="Friday voice assistant"
        >
          <header className="friday-header">
            <div className="friday-drag-handle" onPointerDown={startPanelDrag}>
              <strong>Friday</strong>
              <span>{language === 'ta' ? 'குரல் உதவியாளர்' : 'Voice assistant'}</span>
            </div>
            <button type="button" className="friday-close" onClick={() => setIsOpen(false)} aria-label="Close Friday assistant">×</button>
          </header>

          <div className="friday-controls">
            <label className="friday-language">
              <span>{language === 'ta' ? 'மொழி' : 'Language'}</span>
              <select value={language} onChange={event => setAssistantLanguage(event.target.value)} aria-label="Friday language">
                <option value="en">English</option>
                <option value="ta">தமிழ்</option>
              </select>
            </label>
            <button type="button" onClick={startAlwaysListening} aria-label={isAlwaysListening ? 'Pause Friday listening' : 'Start Friday always listening'}>
              {isAlwaysListening
                ? (language === 'ta' ? '⏸ கேட்பதை நிறுத்து' : '⏸ Pause')
                : (language === 'ta' ? '🎙 தொடர்ந்து கேள்' : '🎙 Start always listening')}
            </button>
          </div>

          <p className="friday-status" aria-live="polite">{status}</p>
          {transcript && <p className="friday-transcript">Heard: “{transcript}”</p>}

          <form className="friday-command-form" onSubmit={submitTextCommand}>
            <input value={command} onChange={event => setCommand(event.target.value)} placeholder={language === 'ta' ? 'கட்டளையை உள்ளிடவும்' : 'Type a command'} aria-label="Type a command for Friday" />
            <button type="submit">{language === 'ta' ? 'செயல்படுத்து' : 'Run'}</button>
          </form>

          <details className="friday-privacy" open={Boolean(pendingVoice)}>
            <summary>{language === 'ta' ? 'குரல் அடையாளம் மற்றும் நபர்கள் பட்டியல்' : 'Voice recognition & people list'}</summary>
            <p>{language === 'ta'
              ? 'எப்போதும் கேட்க, மைக் பொத்தானை அழுத்தி அனுமதி வழங்கவும். “Hey Friday” என்று அழைத்த பிறகே கட்டளைகளைச் செயல்படுத்தும். குரல் பொருத்தம் விருப்பத் தேர்வு; குரல் பதிவுகள் இந்த உலாவியிலேயே இருக்கும்.'
              : 'To keep listening, start the microphone and grant browser permission. Friday only acts after hearing its wake name. Voice matching is optional and its profiles stay in this browser.'}</p>
            {!voiceIdEnabled ? (
              <div className="friday-consent">
                <label>
                  <input type="checkbox" checked={consentChecked} onChange={event => setConsentChecked(event.target.checked)} />
                  {language === 'ta' ? 'இந்த உலாவியில் மட்டும் குரல் பதிவுகளைச் சேமிக்கவும் ஒப்பிடவும் சம்மதிக்கிறேன்.' : 'I consent to saving and comparing voice profiles locally in this browser.'}
                </label>
                <button type="button" onClick={enableVoiceId} disabled={!consentChecked}>
                  {language === 'ta' ? 'உள்ளூர் குரல் அடையாளத்தை இயக்கு' : 'Enable local voice matching'}
                </button>
              </div>
            ) : (
              <div className="friday-voice-actions">
                <button type="button" onClick={() => { setEnrollingCurrentUser(true); speak(languageRef.current === 'ta' ? 'குரல் பதிவுக்கு ஒரு குறுகிய வாக்கியத்தைச் சொல்லுங்கள்.' : 'Please say a short sentence to enroll your voice.'); }}>
                  {language === 'ta' ? 'என் குரலைப் பதிவு செய்' : 'Enroll my voice'}
                </button>
                <button type="button" onClick={forgetVoiceProfiles}>{language === 'ta' ? 'குரல் பதிவுகளை நீக்கு' : 'Delete voice profiles'}</button>
              </div>
            )}
            {pendingName && pendingVoice && (
              <div className="friday-pending-person">
                <p>{language === 'ta' ? `${pendingName} அவர்களின் குரல் பதிவைச் சேமிக்கவா? அவர்களின் சம்மதம் அவசியம்.` : `Add ${pendingName}'s voice profile? Save only with that person's consent.`}</p>
                <button type="button" onClick={savePendingVoice}>{language === 'ta' ? 'குரல் பதிவைச் சேமி' : 'Save voice profile'}</button>
                <button type="button" onClick={() => { setPendingVoice(null); setPendingName(''); }}>{language === 'ta' ? 'சேமிக்க வேண்டாம்' : "Don't save voice"}</button>
              </div>
            )}
            <p className="friday-people-list">
              {language === 'ta' ? 'இந்த உலாவியில் உள்ளவர்கள்: ' : 'People on this browser: '}
              {people.length ? people.map(person => person.name).join(', ') : (language === 'ta' ? 'யாரும் இல்லை' : 'none yet')}.
            </p>
          </details>
        </section>
      )}
    </>
  );
}

export default FridayAssistant;
