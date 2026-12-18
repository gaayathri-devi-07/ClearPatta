import type { ChecklistItem, Flag, Lang, LandClass, Verdict, VoiceBrief } from "../types";

type L = Lang | "en";
type T = Record<L, string>;

export const LANGS: { lang: Lang; bcp47: string; label: string; native: string }[] = [
  { lang: "ta", bcp47: "ta-IN", label: "Tamil", native: "தமிழ்" },
  { lang: "te", bcp47: "te-IN", label: "Telugu", native: "తెలుగు" },
  { lang: "kn", bcp47: "kn-IN", label: "Kannada", native: "ಕನ್ನಡ" },
  { lang: "hi", bcp47: "hi-IN", label: "Hindi", native: "हिन्दी" },
];

const KIND: Record<Exclude<LandClass, "PRIVATE_PATTA">, T> = {
  HRCE_TEMPLE: { ta: "கோயில் நிலம்", te: "దేవాలయ భూమి", kn: "ದೇವಸ್ಥಾನದ ಭೂಮಿ", hi: "मंदिर की ज़मीन", en: "temple endowment land" },
  WATERBODY_BUFFER: { ta: "ஏரி பாதுகாப்பு எல்லை", te: "చెరువు రక్షిత ప్రాంతం", kn: "ಕೆರೆ ರಕ್ಷಿತ ವಲಯ", hi: "तालाब का सुरक्षित क्षेत्र", en: "lake buffer zone" },
  POROMBOKE: { ta: "புறம்போக்கு அரசு நிலம்", te: "ప్రభుత్వ పోరంబోకు భూమి", kn: "ಸರ್ಕಾರಿ ಪೋರಂಬೋಕು ಭೂಮಿ", hi: "सरकारी पोरंबोके ज़मीन", en: "Government poramboke land" },
  ANADEENAM: { ta: "அனாதீனம் அரசு நிலம்", te: "ప్రభుత్వ అనాధీన భూమి", kn: "ಸರ್ಕಾರಿ ಅನಾದೀನ ಭೂಮಿ", hi: "सरकारी अनादीनम ज़मीन", en: "Government anadeenam land" },
  WAKF: { ta: "வக்ஃப் சொத்து", te: "వక్ఫ్ ఆస్తి", kn: "ವಕ್ಫ್ ಆಸ್ತಿ", hi: "वक्फ़ संपत्ति", en: "Wakf property" },
  FOREST: { ta: "காப்புக் காடு", te: "రిజర్వ్ అడవి", kn: "ಮೀಸಲು ಅರಣ್ಯ", hi: "आरक्षित वन", en: "reserve forest" },
};

const INTRO: Record<Verdict, T> = {
  CRITICAL_BLOCKER: {
    ta: "வணக்கம். உங்கள் ஆவணங்களை க்ளியர் பட்டா சரிபார்த்தது. பாதுகாப்பு மதிப்பெண் 100 க்கு {score}. தயவுசெய்து இப்போது கையெழுத்திடவோ கைரேகை வைக்கவோ வேண்டாம்.",
    te: "నమస్కారం. క్లియర్ పట్టా మీ పత్రాలను పరిశీలించింది. భద్రతా స్కోరు 100 కి {score}. దయచేసి ఇప్పుడు సంతకం గానీ వేలిముద్ర గానీ వేయకండి.",
    kn: "ನಮಸ್ಕಾರ. ಕ್ಲಿಯರ್ ಪಟ್ಟಾ ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿದೆ. ಸುರಕ್ಷತಾ ಅಂಕ 100 ರಲ್ಲಿ {score}. ದಯವಿಟ್ಟು ಈಗ ಸಹಿ ಅಥವಾ ಹೆಬ್ಬೆರಳು ಗುರುತು ಹಾಕಬೇಡಿ.",
    hi: "नमस्ते. क्लियर पट्टा ने आपके कागज़ जाँचे हैं. सुरक्षा अंक 100 में से {score} है. कृपया अभी हस्ताक्षर या अंगूठा मत लगाइए.",
    en: "Hello. ClearPatta has checked your documents. Safety score {score} out of 100. Please do not sign or give your thumbprint now.",
  },
  VERIFY_BEFORE_PAYING: {
    ta: "வணக்கம். உங்கள் ஆவணங்களை க்ளியர் பட்டா சரிபார்த்தது. பாதுகாப்பு மதிப்பெண் 100 க்கு {score}. பணம் கொடுக்கும் முன் சில விஷயங்களை உறுதி செய்யுங்கள்.",
    te: "నమస్కారం. క్లియర్ పట్టా మీ పత్రాలను పరిశీలించింది. భద్రతా స్కోరు 100 కి {score}. డబ్బు చెల్లించే ముందు కొన్ని విషయాలు నిర్ధారించుకోండి.",
    kn: "ನಮಸ್ಕಾರ. ಕ್ಲಿಯರ್ ಪಟ್ಟಾ ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿದೆ. ಸುರಕ್ಷತಾ ಅಂಕ 100 ರಲ್ಲಿ {score}. ಹಣ ಕೊಡುವ ಮೊದಲು ಕೆಲವು ವಿಷಯಗಳನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
    hi: "नमस्ते. क्लियर पट्टा ने आपके कागज़ जाँचे हैं. सुरक्षा अंक 100 में से {score} है. पैसे देने से पहले कुछ बातें पक्की कर लीजिए.",
    en: "Hello. ClearPatta has checked your documents. Safety score {score} out of 100. Confirm a few things before you pay.",
  },
  CLEAR_TITLE: {
    ta: "வணக்கம். உங்கள் ஆவணங்களை க்ளியர் பட்டா சரிபார்த்தது. பாதுகாப்பு மதிப்பெண் 100 க்கு {score}. 30 ஆண்டு உரிமைச் சங்கிலி சரியாக உள்ளது.",
    te: "నమస్కారం. క్లియర్ పట్టా మీ పత్రాలను పరిశీలించింది. భద్రతా స్కోరు 100 కి {score}. 30 సంవత్సరాల యాజమాన్య గొలుసు సరిగ్గా ఉంది.",
    kn: "ನಮಸ್ಕಾರ. ಕ್ಲಿಯರ್ ಪಟ್ಟಾ ನಿಮ್ಮ ದಾಖಲೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿದೆ. ಸುರಕ್ಷತಾ ಅಂಕ 100 ರಲ್ಲಿ {score}. 30 ವರ್ಷಗಳ ಮಾಲೀಕತ್ವದ ಸರಪಳಿ ಸರಿಯಾಗಿದೆ.",
    hi: "नमस्ते. क्लियर पट्टा ने आपके कागज़ जाँचे हैं. सुरक्षा अंक 100 में से {score} है. 30 साल की मालिकाना कड़ी सही है.",
    en: "Hello. ClearPatta has checked your documents. Safety score {score} out of 100. The 30-year ownership chain is intact.",
  },
};

const OUTRO: Record<"risk" | "clear", T> = {
  risk: {
    ta: "கீழே உள்ள பட்டியலில் உள்ள ஆவணங்களைக் கேளுங்கள். சந்தேகம் இருந்தால் வழக்கறிஞரை அணுகுங்கள்.",
    te: "కింద ఉన్న జాబితాలోని పత్రాలు అడగండి. సందేహం ఉంటే న్యాయవాదిని సంప్రదించండి.",
    kn: "ಕೆಳಗಿನ ಪಟ್ಟಿಯಲ್ಲಿರುವ ದಾಖಲೆಗಳನ್ನು ಕೇಳಿ. ಸಂದೇಹವಿದ್ದರೆ ವಕೀಲರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
    hi: "नीचे दी गई सूची के कागज़ माँगिए. शक हो तो वकील से सलाह लीजिए.",
    en: "Ask for the documents in the checklist below. If in doubt, consult a lawyer.",
  },
  clear: {
    ta: "நீங்கள் பாதுகாப்பாக முன்னேறலாம்.",
    te: "మీరు సురక్షితంగా ముందుకు వెళ్ళవచ్చు.",
    kn: "ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ಮುಂದುವರಿಯಬಹುದು.",
    hi: "आप सुरक्षित रूप से आगे बढ़ सकते हैं.",
    en: "You can proceed safely.",
  },
};

const FLAG_T: Partial<Record<Flag["code"], (p: Flag["params"]) => T>> = {
  RESTRICTED_LAND: (p) => {
    const k = KIND[p.kind as Exclude<LandClass, "PRIVATE_PATTA">];
    return Number(p.pct) > 0
      ? {
          ta: `சர்வே எண் ${p.survey} இல் ${p.pct} சதவீதம் ${k.ta} ஆகும். இதை தனியாராக விற்கவோ அடமானம் வைக்கவோ முடியாது.`,
          te: `సర్వే నంబర్ ${p.survey} లో ${p.pct} శాతం ${k.te}. దీనిని ప్రైవేటుగా అమ్మడం లేదా తాకట్టు పెట్టడం కుదరదు.`,
          kn: `ಸರ್ವೆ ನಂಬರ್ ${p.survey} ರಲ್ಲಿ ಶೇಕಡಾ ${p.pct} ಭಾಗ ${k.kn}. ಇದನ್ನು ಖಾಸಗಿಯಾಗಿ ಮಾರಲು ಅಥವಾ ಅಡಮಾನ ಇಡಲು ಸಾಧ್ಯವಿಲ್ಲ.`,
          hi: `सर्वे नंबर ${p.survey} का ${p.pct} प्रतिशत हिस्सा ${k.hi} है. इसे निजी तौर पर बेचा या गिरवी नहीं रखा जा सकता.`,
          en: `${p.pct} percent of Survey ${p.survey} is ${k.en}. It cannot be privately sold or mortgaged.`,
        }
      : {
          ta: `சர்வே எண் ${p.survey} ${k.ta} என குறிப்பிடப்பட்டுள்ளது. இதை தனியாராக விற்க முடியாது.`,
          te: `సర్వే నంబర్ ${p.survey} ${k.te} గా పేర్కొనబడింది. దీనిని ప్రైవేటుగా అమ్మడం కుదరదు.`,
          kn: `ಸರ್ವೆ ನಂಬರ್ ${p.survey} ಅನ್ನು ${k.kn} ಎಂದು ಉಲ್ಲೇಖಿಸಲಾಗಿದೆ. ಇದನ್ನು ಖಾಸಗಿಯಾಗಿ ಮಾರಲು ಸಾಧ್ಯವಿಲ್ಲ.`,
          hi: `सर्वे नंबर ${p.survey} को ${k.hi} बताया गया है. इसे निजी तौर पर बेचा नहीं जा सकता.`,
          en: `Survey ${p.survey} is recorded as ${k.en}. It cannot be privately sold.`,
        };
  },
  DISGUISED_GPA_SALE: (p) =>
    Number(p.trigger) === 1
      ? {
          ta: "இந்த கடன் பத்திரத்தில் மறைந்திருக்கும் பொது அதிகார பத்திரம் உள்ளது. ஒரு தவணை தவறினாலும், கடன் கொடுத்தவர் உங்கள் நிலத்தை விற்க முடியும்.",
          te: "ఈ రుణ పత్రంలో దాగి ఉన్న జనరల్ పవర్ ఆఫ్ అటార్నీ ఉంది. ఒక్క వాయిదా తప్పినా, అప్పు ఇచ్చిన వ్యక్తి మీ భూమిని అమ్మగలడు.",
          kn: "ಈ ಸಾಲದ ಪತ್ರದಲ್ಲಿ ಅಡಗಿರುವ ಜನರಲ್ ಪವರ್ ಆಫ್ ಅಟಾರ್ನಿ ಇದೆ. ಒಂದು ಕಂತು ತಪ್ಪಿದರೂ, ಸಾಲ ಕೊಟ್ಟವರು ನಿಮ್ಮ ಭೂಮಿಯನ್ನು ಮಾರಬಹುದು.",
          hi: "इस कर्ज़ के कागज़ में छिपा हुआ आम मुख्तारनामा है. एक किस्त भी चूकी तो कर्ज़ देने वाला आपकी ज़मीन बेच सकता है.",
          en: "This loan paper hides a General Power of Attorney. Even if one instalment is missed, the lender can sell your land.",
        }
      : {
          ta: "இந்த கடன் பத்திரத்தில் மறைந்திருக்கும் பொது அதிகார பத்திரம் உள்ளது. இதன் மூலம் கடன் கொடுத்தவர் உங்கள் நிலத்தை விற்க முடியும்.",
          te: "ఈ రుణ పత్రంలో దాగి ఉన్న జనరల్ పవర్ ఆఫ్ అటార్నీ ఉంది. దీని ద్వారా అప్పు ఇచ్చిన వ్యక్తి మీ భూమిని అమ్మగలడు.",
          kn: "ಈ ಸಾಲದ ಪತ್ರದಲ್ಲಿ ಅಡಗಿರುವ ಜನರಲ್ ಪವರ್ ಆಫ್ ಅಟಾರ್ನಿ ಇದೆ. ಇದರಿಂದ ಸಾಲ ಕೊಟ್ಟವರು ನಿಮ್ಮ ಭೂಮಿಯನ್ನು ಮಾರಬಹುದು.",
          hi: "इस कर्ज़ के कागज़ में छिपा हुआ आम मुख्तारनामा है. इससे कर्ज़ देने वाला आपकी ज़मीन बेच सकता है.",
          en: "This loan paper hides a General Power of Attorney. Through it the lender can sell your land.",
        },
  USURIOUS_INTEREST: (p) => ({
    ta: `வட்டி ஆண்டுக்கு சுமார் ${p.ear} சதவீதம். சட்டப்படி அனுமதிக்கப்பட்ட அளவு ${p.cap} சதவீதம் மட்டுமே.`,
    te: `వడ్డీ సంవత్సరానికి సుమారు ${p.ear} శాతం. చట్టం అనుమతించేది ${p.cap} శాతం మాత్రమే.`,
    kn: `ಬಡ್ಡಿ ವರ್ಷಕ್ಕೆ ಸುಮಾರು ಶೇಕಡಾ ${p.ear}. ಕಾನೂನು ಅನುಮತಿಸುವುದು ಶೇಕಡಾ ${p.cap} ಮಾತ್ರ.`,
    hi: `ब्याज साल का लगभग ${p.ear} प्रतिशत है. कानून सिर्फ़ ${p.cap} प्रतिशत तक की अनुमति देता है.`,
    en: `Interest is about ${p.ear} percent a year. The legal ceiling is only ${p.cap} percent.`,
  }),
  MISSING_COHEIR_RELEASE: (p) => ({
    ta: `விற்பவருக்கு முழு உரிமை இல்லை. ${p.count} வாரிசுகள், ${p.heirs}, விடுதலைப் பத்திரம் பதிவு செய்யவில்லை.`,
    te: `అమ్మే వ్యక్తికి పూర్తి హక్కు లేదు. ${p.count} వారసులు, ${p.heirs}, విడుదల పత్రం నమోదు చేయలేదు.`,
    kn: `ಮಾರಾಟಗಾರರಿಗೆ ಪೂರ್ಣ ಹಕ್ಕಿಲ್ಲ. ${p.count} ವಾರಸುದಾರರು, ${p.heirs}, ಬಿಡುಗಡೆ ಪತ್ರ ನೋಂದಾಯಿಸಿಲ್ಲ.`,
    hi: `बेचने वाले के पास पूरा हक़ नहीं है. ${p.count} वारिसों, ${p.heirs}, ने त्याग पत्र दर्ज नहीं कराया है.`,
    en: `The seller does not hold full title. ${p.count} co-heirs, ${p.heirs}, have not registered release deeds.`,
  }),
  AREA_INFLATION: (p) => ({
    ta: `மொத்தம் ${p.sold} ஏக்கர் விற்கப்படுகிறது, ஆனால் மூலப் பத்திரத்தில் ${p.parent} ஏக்கர் மட்டுமே உள்ளது.`,
    te: `మొత్తం ${p.sold} ఎకరాలు అమ్ముతున్నారు, కానీ మూల పత్రంలో ${p.parent} ఎకరాలు మాత్రమే ఉన్నాయి.`,
    kn: `ಒಟ್ಟು ${p.sold} ಎಕರೆ ಮಾರಲಾಗುತ್ತಿದೆ, ಆದರೆ ಮೂಲ ಪತ್ರದಲ್ಲಿ ${p.parent} ಎಕರೆ ಮಾತ್ರ ಇದೆ.`,
    hi: `कुल ${p.sold} एकड़ बेची जा रही है, लेकिन मूल दस्तावेज़ में सिर्फ़ ${p.parent} एकड़ है.`,
    en: `In total ${p.sold} acres are being sold, but the mother deed has only ${p.parent} acres.`,
  }),
  MUTATION_GAP: (p) => ({
    ta: `பட்டா எண் ${p.patta} இன்னும் பழைய உரிமையாளர் பெயரில் உள்ளது. பெயர் மாற்றம் செய்யப்படவில்லை.`,
    te: `పట్టా నంబర్ ${p.patta} ఇంకా పాత యజమాని పేరుతోనే ఉంది. పేరు మార్పు జరగలేదు.`,
    kn: `ಪಟ್ಟಾ ಸಂಖ್ಯೆ ${p.patta} ಇನ್ನೂ ಹಳೆಯ ಮಾಲೀಕರ ಹೆಸರಿನಲ್ಲಿದೆ. ಹೆಸರು ಬದಲಾವಣೆ ಆಗಿಲ್ಲ.`,
    hi: `पट्टा नंबर ${p.patta} अभी भी पुराने मालिक के नाम पर है. नामांतरण नहीं हुआ है.`,
    en: `Patta number ${p.patta} is still in the previous owner's name. Mutation has not been done.`,
  }),
  CHAIN_BREAK: (p) => ({
    ta: `விற்பவர் ${p.seller} க்கு பதிவு செய்யப்பட்ட உரிமை இணைப்பு இல்லை.`,
    te: `అమ్మే ${p.seller} కి నమోదైన హక్కు లింక్ లేదు.`,
    kn: `ಮಾರಾಟಗಾರ ${p.seller} ಅವರಿಗೆ ನೋಂದಾಯಿತ ಹಕ್ಕಿನ ಕೊಂಡಿ ಇಲ್ಲ.`,
    hi: `बेचने वाले ${p.seller} के पास कोई दर्ज मालिकाना कड़ी नहीं है.`,
    en: `The seller ${p.seller} has no registered link in the ownership chain.`,
  }),
  DOUBLE_SALE: (p) => ({
    ta: `இந்த நிலத்தை ${p.seller} ஏற்கனவே ${p.firstBuyer} க்கு விற்றுவிட்டார். ஒரே நிலம் இரண்டு முறை விற்கப்படுகிறது.`,
    te: `${p.seller} ఈ భూమిని ఇప్పటికే ${p.firstBuyer} కి అమ్మేశారు. ఒకే భూమిని రెండుసార్లు అమ్ముతున్నారు.`,
    kn: `${p.seller} ಈ ಭೂಮಿಯನ್ನು ಈಗಾಗಲೇ ${p.firstBuyer} ಅವರಿಗೆ ಮಾರಿದ್ದಾರೆ. ಒಂದೇ ಭೂಮಿಯನ್ನು ಎರಡು ಬಾರಿ ಮಾರಲಾಗುತ್ತಿದೆ.`,
    hi: `${p.seller} यह ज़मीन पहले ही ${p.firstBuyer} को बेच चुके हैं. एक ही ज़मीन दो बार बेची जा रही है.`,
    en: `${p.seller} has already sold this land to ${p.firstBuyer}. The same land is being sold twice.`,
  }),
  EC_GAP: (p) => ({
    ta: `வில்லங்கச் சான்று ${p.from} முதல் மட்டுமே உள்ளது. ${p.need} முதல் 30 ஆண்டுகளுக்கு புதிய சான்று வாங்குங்கள்.`,
    te: `ఈసీ ${p.from} నుండి మాత్రమే ఉంది. ${p.need} నుండి 30 సంవత్సరాల ఈసీ తీసుకోండి.`,
    kn: `ಋಣಭಾರ ಪ್ರಮಾಣಪತ್ರ ${p.from} ರಿಂದ ಮಾತ್ರ ಇದೆ. ${p.need} ರಿಂದ 30 ವರ್ಷಗಳ ಪ್ರಮಾಣಪತ್ರ ಪಡೆಯಿರಿ.`,
    hi: `भार प्रमाणपत्र सिर्फ़ ${p.from} से है. ${p.need} से 30 साल का प्रमाणपत्र लीजिए.`,
    en: `The encumbrance certificate only starts in ${p.from}. Get one covering 30 years from ${p.need}.`,
  }),
  BOUNDARY_DRIFT: () => ({
    ta: "எல்லை விவரங்கள் மூலப் பத்திரத்துடன் பொருந்தவில்லை.",
    te: "సరిహద్దు వివరాలు మూల పత్రంతో సరిపోలడం లేదు.",
    kn: "ಗಡಿ ವಿವರಗಳು ಮೂಲ ಪತ್ರದೊಂದಿಗೆ ಹೊಂದುತ್ತಿಲ್ಲ.",
    hi: "सीमा का विवरण मूल दस्तावेज़ से मेल नहीं खाता.",
    en: "The boundary description does not match the mother deed.",
  }),
  NOT_VERIFIED: () => ({
    ta: "இந்த நிலம் கோயில், ஏரி அல்லது அரசு நிலமா என்பதை அரசு இணையதளத்தில் உறுதி செய்யுங்கள்.",
    te: "ఈ భూమి దేవాలయ, చెరువు లేదా ప్రభుత్వ భూమి కాదని ప్రభుత్వ వెబ్‌సైట్‌లో నిర్ధారించుకోండి.",
    kn: "ಈ ಭೂಮಿ ದೇವಸ್ಥಾನ, ಕೆರೆ ಅಥವಾ ಸರ್ಕಾರಿ ಭೂಮಿಯಲ್ಲ ಎಂದು ಸರ್ಕಾರಿ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲಿ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
    hi: "सरकारी वेबसाइट पर पक्का कर लीजिए कि यह ज़मीन मंदिर, तालाब या सरकारी ज़मीन नहीं है.",
    en: "Confirm on the Government website that this is not temple, tank or Government land.",
  }),
  FIELD_VERIFY: () => ({
    ta: "பதிவுக்கு முன், நில அளவையாளருடன் எல்லைக் கற்களை நேரில் சரிபாருங்கள்.",
    te: "నమోదుకు ముందు, సర్వేయర్‌తో సరిహద్దు రాళ్లను నేరుగా చూసుకోండి.",
    kn: "ನೋಂದಣಿಗೆ ಮೊದಲು, ಸರ್ವೇಯರ್ ಜೊತೆ ಗಡಿ ಕಲ್ಲುಗಳನ್ನು ನೇರವಾಗಿ ಪರಿಶೀಲಿಸಿ.",
    hi: "रजिस्ट्री से पहले, सर्वेयर के साथ सीमा के पत्थर खुद जाकर देख लीजिए.",
    en: "Before registration, walk the boundary stones with a surveyor.",
  }),
};

const fill = (s: string, score: number) => s.replace("{score}", String(score));

/** Vernacular Voice Counselor agent: calm, jargon-free script per language, most severe first. */
export function buildVoice(verdict: Verdict, score: number, flags: Flag[]): VoiceBrief[] {
  const order = { critical: 0, warn: 1, info: 2 } as const;
  const spoken = [...flags].sort((a, b) => order[a.severity] - order[b.severity]).filter((f) => FLAG_T[f.code]);
  const parts = (l: L) => [
    fill(INTRO[verdict][l], score),
    ...spoken.map((f) => FLAG_T[f.code]!(f.params)[l]),
    OUTRO[verdict === "CLEAR_TITLE" ? "clear" : "risk"][l],
  ];
  const gloss = parts("en").join(" ");
  return LANGS.map(({ lang, bcp47, label }) => ({ lang, bcp47, label, script: parts(lang).join(" "), gloss }));
}

const CHECK: Partial<Record<Flag["code"], (f: Flag) => string[]>> = {
  RESTRICTED_LAND: (f) => [
    `Get the Tahsildar's land-classification certificate and A-Register extract for Survey ${f.params.survey}.`,
    "Ask for written no-objection from HR&CE / WRD for any endowment or tank portion. Without it, do not proceed.",
  ],
  DISGUISED_GPA_SALE: () => [
    "Refuse to sign any Power of Attorney or sale agreement for a loan. Ask for a plain promissory note.",
    "Ask the lender for a signed receipt for every instalment paid.",
  ],
  USURIOUS_INTEREST: (f) => [`Ask for the interest in writing as a yearly simple rate. Anything above ${f.params.cap}% a year is over the legal ceiling.`],
  CHAIN_BREAK: () => ["Ask the seller for the registered deed or legal-heir certificate that gives them title."],
  DOUBLE_SALE: (f) => [
    `Do not pay. ${f.params.firstBuyer} bought this land first; ask the Sub-Registrar for certified copies of both deeds.`,
  ],
  EC_GAP: (f) => [`Get a fresh Encumbrance Certificate from ${f.params.need} to today.`],
  MISSING_COHEIR_RELEASE: (f) => [
    `Get registered Release Deeds from ${f.params.heirs} before paying any advance.`,
    "Get a copy of the legal-heir certificate and match every heir's name.",
  ],
  MUTATION_GAP: (f) => [`Ask the seller to complete Patta transfer (mutation) of Patta ${f.params.patta} before sale, and check its status on the state portal.`],
  AREA_INFLATION: () => ["Order a fresh FMB sub-division sketch and measure what is actually left to sell."],
  BOUNDARY_DRIFT: (f) => [`Ask why the ${f.params.sides} boundary description changed, and match it with the FMB sketch.`],
  NAME_VARIANT: (f) => [`Match the seller's ID document with both spellings: "${f.params.a}" and "${f.params.b}".`],
  NOT_VERIFIED: (f) => [`Check the land classification of Survey ${f.params.survey} in the A-Register / Adangal on the state land-records portal.`],
  FIELD_VERIFY: () => ["Walk the boundary stones with a licensed surveyor before registration."],
};

export function buildChecklist(flags: Flag[]): ChecklistItem[] {
  const items: ChecklistItem[] = [];
  for (const f of flags) for (const text of CHECK[f.code]?.(f) ?? []) items.push({ id: `c${items.length}`, text, flagId: f.id });
  items.push({ id: `c${items.length}`, text: "Get a fresh 30-year Encumbrance Certificate dated within 7 days of registration." });
  return items;
}
