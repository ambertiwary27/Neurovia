import { marketingContent as en } from "./marketing.en";
import { Language } from "@/lib/i18n";

export { en as marketingContent };

type DeepWiden<T> = T extends string
  ? string
  : T extends boolean
  ? boolean
  : T extends number
  ? number
  : T extends readonly (infer U)[]
  ? readonly DeepWiden<U>[]
  : T extends (infer U)[]
  ? DeepWiden<U>[]
  : T extends object
  ? { [K in keyof T]: DeepWiden<T[K]> }
  : T;

export type MarketingContentType = DeepWiden<typeof en>;

export const marketingTranslations: Record<Language, MarketingContentType> = {
  en,
  hi: {
    nav: {
      brand: "Neurovia",
      howItWorks: "यह कैसे काम करता है",
      pricing: "मूल्य",
      contact: "संपर्क",
      signIn: "साइन इन करें",
      getStarted: "शुरू करें",
      skipLink: "सीधे मुख्य सामग्री पर जाएं",
      menuOpen: "मेनू खोलें",
      menuClose: "मेनू बंद करें",
      languageSelect: "भाषा",
    },
    hero: {
      headline: "जब आप साथ होते हैं, तो स्मृति की देखभाल आसान लगती है।",
      subheadline: "दैनिक रिमाइंडर, सौम्य स्मृति अभ्यास और स्थान सुरक्षा — जो परिवार के देखभालकर्ताओं को पूरे विश्वास के साथ देखभाल करने में मदद करते हैं।",
      primaryCta: "शुरू करें",
      secondaryCta: "देखें यह कैसे काम करता है",
      patientScreenAlt: "फोन स्क्रीन जो रोगी के आज के दृश्य को बड़े पानी के रिमाइंडर के साथ दिखाती है",
      caregiverScreenAlt: "लैपटॉप स्क्रीन जो आज के रिमाइंडर की स्थिति के साथ देखभालकर्ता का डैशबोर्ड दिखाती है",
      caption: "वास्तविक उत्पाद स्क्रीन नमूना डेटा के साथ दिखाई गई हैं।",
    },
    reminders: {
      badge: "दैनिक रिमाइंडर",
      headline: "सौम्य रिमाइंडर जो दिन को सही दिशा में रखते हैं।",
      description: "भोजन, पानी और दवाओं के लिए बड़े अक्षर, स्पष्ट बटन और वैकल्पिक बोलकर提醒। जब कोई रिमाइंडर पूरा होता है, तो परिवार के देखभालकर्ता को तुरंत अपडेट दिखाई देता है।",
      action: "रिमाइंडर देखें",
      screenshotAlt: "दवा रिमाइंडर कार्ड जो बड़े पुष्टि बटन के साथ निर्धारित दोपहर की दवा दिखाता है",
    },
    activities: {
      badge: "स्मृति गतिविधियां",
      headline: "कोमल मानसिक अभ्यास, कभी कोई निराशा नहीं।",
      description: "12 मानसिक अभ्यास जो आज की गति के अनुसार अनुकूलित होते हैं। शब्दों की पहचान से लेकर परिचित चित्रों के मिलान तक, कठिनाई अपने आप समायोजित होती है ताकि आपके प्रियजन को सहयोग महसूस हो।",
      action: "गतिविधियां देखें",
      screenshotAlt: "संज्ञानात्मक गतिविधि स्क्रीन जो शांत दृश्य संकेतों के साथ चित्र अभ्यास दिखाती है",
    },
    vault: {
      badge: "पारिवारिक वॉल्ट",
      headline: "अपने प्रियजनों के चेहरे और आवाज़ें, हमेशा पास।",
      description: "बच्चों, पोते-पोतियों और पारिवारिक अवसरों की तस्वीरों को परिजनों की छोटी वॉयस रिकॉर्डिंग के साथ सुरक्षित रखें। जब भ्रम की स्थिति हो, तो एक परिचित आवाज़ तुरंत तसल्ली देती है।",
      action: "वॉल्ट के बारे में जानें",
      screenshotAlt: "पारिवारिक स्मृति कार्ड जो बेटी की तस्वीर और एक-टैप वॉयस संदेश बटन दिखाता है",
    },
    safety: {
      badge: "सुरक्षा और एसओएस",
      headline: "उनकी स्वतंत्रता छीने बिना उनकी सुरक्षा सुनिश्चित करें।",
      description: "घर या मोहल्ले के आसपास एक सुरक्षित क्षेत्र निर्धारित करें। यदि आपके परिजन उस क्षेत्र से बाहर जाते हैं, तो आपको तुरंत चेतावनी मिलती है। एक टैप से आपातकालीन संपर्क को तत्काल एसओएस भेजा जाता है।",
      action: "सुरक्षा सुविधाएं देखें",
      screenshotAlt: "सुरक्षा क्षेत्र मानचित्र स्क्रीन जो सक्रिय सुरक्षित दायरा और आपातकालीन संपर्क दिखाती है",
    },
    careCircle: {
      badge: "देखभाल चक्र",
      headline: "परिवार और डॉक्टरों के लिए एक साझा दृश्य।",
      description: "भाई-बहनों, जीवनसाथी और डॉक्टरों के बीच तालमेल बैठाएं। सत्यापित डॉक्टर परिवार की सहमति से दीर्घकालिक प्रगति सारांश की समीक्षा कर सकते हैं।",
      action: "डॉक्टर सहयोग के बारे में पढ़ें",
      screenshotAlt: "देखभाल चक्र अवलोकन जो जुड़े हुए परिवार के सदस्यों और सत्यापित परामर्श पहुंच को दिखाता है",
    },
    languages: {
      badge: "भाषाएं",
      headline: "हर जगह के परिवारों के लिए उनकी अपनी भाषा में।",
      description: "देखभाल तब स्वाभाविक लगती है जब वह अपनी मातृभाषा में हो। न्यूरोविया 9 भाषाओं में मूल लिपियों और बोलती आवाज़ों का समर्थन करता है।",
      list: en.languages.list,
    },
    pricingSummary: {
      badge: "मूल्य निर्धारण",
      headline: "सरल और पारदर्शी पारिवारिक योजनाएं।",
      description: "मुफ्त बुनियादी स्मृति उपकरणों से शुरू करें या पूर्ण अनुकूलित गतिविधियों और स्वचालित सुरक्षा चेतावनियों का चयन करें। कोई छिपा शुल्क नहीं।",
      plans: [
        {
          id: "lite",
          name: "लाइट (Lite)",
          subtitle: "परिवार की मानसिक शांति",
          priceMonthly: "₹2 / माह",
          priceYearly: "₹3 / वर्ष",
          features: [
            "सभी 10+ अनुकूलित स्मृति गतिविधियां",
            "असीमित पारिवारिक यादों का वॉल्ट",
            "लाइव जीपीएस सुरक्षा क्षेत्र और अलर्ट",
            "3 तक जुड़े परिवार के देखभालकर्ता",
            "9 भारतीय भाषाओं में उपलब्ध",
          ],
          highlight: true,
          recommended: true,
        },
        {
          id: "pro",
          name: "प्रो (Pro)",
          subtitle: "क्लिनिकल विश्लेषण और टेलीहेल्थ",
          priceMonthly: "₹3 / माह",
          priceYearly: "₹4 / वर्ष",
          features: [
            "लाइट योजना की सभी सुविधाएं शामिल",
            "संज्ञानात्मक रुझान विश्लेषण और रिपोर्ट",
            "डॉक्टर के लिए प्रिंटेबल पीडीएफ सारांश",
            "डॉक्टर पोर्टल एकीकरण और वीडियो रूम",
            "देखभालकर्ता बर्नआउट मूल्यांकन",
          ],
          highlight: false,
          recommended: false,
        },
      ],
      cta: "सभी योजनाओं का विवरण देखें",
    },
    dataPrivacy: {
      badge: "डेटा गोपनीयता",
      headline: "आपके परिवार की यादें केवल आपके परिवार की हैं।",
      description: "स्वास्थ्य और स्थान रिकॉर्ड समर्पित क्षेत्रीय डेटाबेस में सुरक्षित रूप से संग्रहीत किए जाते हैं। हम कभी भी व्यक्तिगत डेटा नहीं बेचते और न ही तस्वीरें साझा करते हैं।",
      linkText: "हमारे गोपनीयता सिद्धांत पढ़ें",
    },
    closingBand: {
      headline: "आज ही एक शांत और सुरक्षित देखभाल यात्रा शुरू करें।",
      subheadline: "दो मिनट में अपना पारिवारिक देखभाल स्थान बनाएं। देखने के लिए किसी अग्रिम भुगतान की आवश्यकता नहीं है।",
      primaryCta: "शुरू करें",
    },
    footer: {
      brandDescription: "स्मृति हानि से जूझ रहे लोगों और उनका साथ देने वाले परिवारों के लिए एक शांत स्मृति देखभाल मंच।",
      links: [
        { label: "यह कैसे काम करता है", href: "/overview" },
        { label: "मूल्य", href: "/pricing" },
        { label: "संपर्क", href: "/contact" },
        { label: "गोपनीयता नीति", href: "/privacy" },
        { label: "सेवा की शर्तें", href: "/terms" },
        { label: "रिफंड नीति", href: "/refund-policy" },
      ],
      disclaimer: "न्यूरोविया एक सहायक निगरानी और देखभाल उपकरण है। यह कोई चिकित्सीय निदान प्रदान नहीं करता है और न ही किसी योग्य चिकित्सक के परामर्श का विकल्प है।",
      copyright: "न्यूरोविया। सर्वाधिकार सुरक्षित।",
      cookieNotice: "यह साइट सुरक्षित प्रमाणीकरण और बुनियादी प्राथमिकताओं के लिए आवश्यक कुकीज़ का उपयोग करती है।",
    },
  },
  bn: {
    nav: {
      brand: "Neurovia",
      howItWorks: "এটি কিভাবে কাজ করে",
      pricing: "মূল্য",
      contact: "যোগাযোগ",
      signIn: "সাইন ইন",
      getStarted: "শুরু করুন",
      skipLink: "সরাসরি মূল বিষয়ে যান",
      menuOpen: "মেনু খুলুন",
      menuClose: "মেনু বন্ধ করুন",
      languageSelect: "ভাষা",
    },
    hero: {
      headline: "একসঙ্গে থাকলে স্মৃতির যত্ন সহজ হয়।",
      subheadline: "দৈনিক রিমাইন্ডার, কোমল স্মৃতি অনুশীলন ও অবস্থান সুরক্ষা — যা পরিবারকে আত্মবিশ্বাসের সাথে যত্ন নিতে সাহায্য করে।",
      primaryCta: "শুরু করুন",
      secondaryCta: "কিভাবে কাজ করে দেখুন",
      patientScreenAlt: "রোগীর আজকের স্ক্রিন যাতে বড় হাইড্রেশন রিমাইন্ডার দেখাচ্ছে",
      caregiverScreenAlt: "পরিচর্যাকারীর ড্যাশবোর্ড স্ক্রিন",
      caption: "নমুনা ডেটা সহ বাস্তব প্রোডাক্ট স্ক্রিন দেখানো হয়েছে।",
    },
    reminders: {
      badge: "দৈনিক রিমাইন্ডার",
      headline: "কোমল রিমাইন্ডার যা দিনটিকে সুশৃঙ্খল রাখে।",
      description: "খাবার, জল ও ওষুধের জন্য বড় অক্ষর, স্পষ্ট বোতাম ও ভয়েস প্রম্পট। রিমাইন্ডার নিশ্চিত হলে পরিচর্যাকারী সাথে সাথে তা দেখতে পান।",
      action: "রিমাইন্ডার দেখুন",
      screenshotAlt: "ওষুধ রিমাইন্ডার কার্ড",
    },
    activities: {
      badge: "স্মৃতি ক্রিয়াকলাপ",
      headline: "কোমল মানসিক অনুশীলন, কোনো হতাশা নয়।",
      description: "১২টি মানসিক অনুশীলন যা আজকের গতির সাথে খাপ খায়। প্রিয়জন যেন সবসময় সহযোগিতা অনুভব করেন।",
      action: "অনুশীলন দেখুন",
      screenshotAlt: "মানসিক ক্রিয়াকলাপ স্ক্রিন",
    },
    vault: {
      badge: "পারিবারিক ভল্ট",
      headline: "প্রিয়জনদের চেনা মুখ আর কণ্ঠস্বর, সবসময় কাছে।",
      description: "পরিবারের ছবি ও কণ্ঠস্বরের রেকর্ডিং সুরক্ষিত রাখুন। বিভ্রান্তির মুহূর্তে পরিচিত কণ্ঠস্বর সাথে সাথে সান্ত্বনা দেয়।",
      action: "ভল্ট সম্পর্কে জানুন",
      screenshotAlt: "পারিবারিক মেমরি কার্ড",
    },
    safety: {
      badge: "নিরাপত্তা ও এসওএস",
      headline: "তাদের স্বাধীনতা না কেড়ে তাদের নিরাপত্তা নিশ্চিত করুন।",
      description: "বাড়ির চারপাশে নিরাপদ সীমানা নির্ধারণ করুন। বাইরে গেলে আপনি সতর্কবার্তা পাবেন এবং ১-ট্যাপে এসওএস পাঠানো যাবে।",
      action: "নিরাপত্তা ফিচার দেখুন",
      screenshotAlt: "নিরাপত্তা ম্যাপ স্ক্রিন",
    },
    careCircle: {
      badge: "কেয়ার সার্কেল",
      headline: "পরিবার ও ডাক্তারের জন্য একটি যৌথ প্ল্যাটফর্ম।",
      description: "ভাইবোন ও ডাক্তারদের মধ্যে সমন্বয় করুন। যাচাইকৃত ডাক্তার দীর্ঘমেয়াদী ট্রেন্ড পর্যালোচনা করতে পারেন।",
      action: "ডাক্তার সহযোগিতা পড়ুন",
      screenshotAlt: "কেয়ার সার্কেল ওভারভিউ",
    },
    languages: {
      badge: "ভাষাসমূহ",
      headline: "সবার জন্য তাদের নিজস্ব মাতৃভাষায়।",
      description: "মাতৃভাষায় যত্ন নিলে তা সবচেয়ে আপন মনে হয়। নিউরোভিয়া ৯টি ভাষায় উপলব্ধ।",
      list: en.languages.list,
    },
    pricingSummary: {
      badge: "মূল্য নির্ধারণ",
      headline: "সহজ ও সৎ পারিবারিক প্ল্যান।",
      description: "বিনামূল্যে শুরু করুন অথবা সম্পূর্ণ কগনিটিভ অ্যাক্টিভিটি ও স্বয়ংক্রিয় সুরক্ষা বেছে নিন।",
      plans: [
        {
          id: "lite",
          name: "লাইট (Lite)",
          subtitle: "পরিবারের মানসিক শান্তি",
          priceMonthly: "₹২ / মাস",
          priceYearly: "₹৩ / বছর",
          features: [
            "সকল ১০+ অভিযোজিত স্মৃতি অনুশীলন",
            "সীমাহীন পারিবারিক মেমরি ভল্ট",
            "লাইভ জিপিএস সুরক্ষা জোন ও অ্যালার্ট",
            "৩ জন পর্যন্ত পারিবারিক পরিচর্যাকারী",
            "৯টি ভারতীয় ভাষায় উপলব্ধ",
          ],
          highlight: true,
          recommended: true,
        },
        {
          id: "pro",
          name: "প্রো (Pro)",
          subtitle: "ক্লিনিক্যাল বিশ্লেষণ ও টেলিহেলথ",
          priceMonthly: "₹৩ / মাস",
          priceYearly: "₹৪ / বছর",
          features: [
            "লাইট প্ল্যানের সমস্ত ফিচার অন্তর্ভুক্ত",
            "দীর্ঘমেয়াদী জ্ঞানীয় ট্রেন্ড অন্তর্দৃষ্টি",
            "ডাক্তারের জন্য প্রিন্টযোগ্য পিডিএফ সামারি",
            "ডাক্তার পোর্টাল ইন্টিগ্রেশন ও ভিডিও রুম",
            "পরিচর্যাকারী বার্নআউট মূল্যায়ন",
          ],
          highlight: false,
          recommended: false,
        },
      ],
      cta: "সকল প্ল্যানের বিবরণ দেখুন",
    },
    dataPrivacy: {
      badge: "তথ্য সুরক্ষা",
      headline: "আপনার পরিবারের স্মৃতি কেবল আপনার পরিবারেরই।",
      description: "স্বাস্থ্য ও অবস্থানের রেকর্ড সম্পূর্ণ সুরক্ষিত ডেটাবেসে সংরক্ষিত থাকে। আমরা কখনই ডেটা বিক্রি করি না।",
      linkText: "আমাদের গোপনীয়তার নীতি পড়ুন",
    },
    closingBand: {
      headline: "আজই একটি শান্ত ও নিরাপদ যত্নের যাত্রা শুরু করুন।",
      subheadline: "দুই মিনিটে আপনার পারিবারিক কেয়ার স্পেস তৈরি করুন।",
      primaryCta: "শুরু করুন",
    },
    footer: {
      brandDescription: "স্মৃতিভ্রংশ রোগীদের এবং তাদের পরিবারের জন্য একটি শান্ত ও নির্ভরযোগ্য প্ল্যাটফর্ম।",
      links: [
        { label: "এটি কিভাবে কাজ করে", href: "/overview" },
        { label: "মূল্য", href: "/pricing" },
        { label: "যোগাযোগ", href: "/contact" },
        { label: "গোপনীয়তা নীতি", href: "/privacy" },
        { label: "ব্যবহারের শর্তাবলী", href: "/terms" },
        { label: "ফেরত নীতি", href: "/refund-policy" },
      ],
      disclaimer: "নিউরোভিয়া একটি সহায়ক প্ল্যাটফর্ম। এটি কোনো চিকিৎসা বা বিকল্প প্রেসক্রিপশন প্রদান করে না।",
      copyright: "নিউরোভিয়া। সর্বস্বত্ব সংরক্ষিত।",
      cookieNotice: "এই সাইট প্রয়োজনীয় কুকিজ ব্যবহার করে।",
    },
  },
  ta: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "இது எப்படி வேலை செய்கிறது",
      pricing: "விலை",
      contact: "தொடர்பு",
      signIn: "உள்நுழைக",
      getStarted: "தொடங்குங்கள்",
    },
    hero: {
      ...en.hero,
      headline: "நீங்கள் ஒன்றாக இருக்கும்போது நினைவகப் பராமரிப்பு எளிதாகிறது.",
      subheadline: "எளிய தினசரி நினைவூட்டல்கள், மென்மையான நினைவக பயிற்சிகள் மற்றும் குடும்ப பராமரிப்பாளர்களுக்கான பாதுகாப்பு.",
      primaryCta: "தொடங்குங்கள்",
      secondaryCta: "செயல்பாட்டைப் பார்க்கவும்",
    },
    reminders: {
      ...en.reminders,
      badge: "தினசரி நினைவூட்டல்கள்",
      headline: "நாளை சீராக வைத்திருக்கும் மென்மையான நினைவூட்டல்கள்.",
      action: "நினைவூட்டல்களைப் பார்க்கவும்",
    },
    activities: {
      ...en.activities,
      badge: "நினைவக பயிற்சிகள்",
      headline: "மென்மையான பயிற்சிகள், ஒருபோதும் ஏமாற்றம் தராது.",
      action: "பயிற்சிகளைப் பார்க்கவும்",
    },
    closingBand: {
      ...en.closingBand,
      headline: "இன்றே அமைதியான பராமரிப்புப் பயணத்தைத் தொடங்குங்கள்.",
      primaryCta: "தொடங்குங்கள்",
    },
  },
  mr: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "हे कसे कार्य करते",
      pricing: "दर",
      contact: "संपर्क",
      signIn: "साइन इन",
      getStarted: "सुरू करा",
    },
    hero: {
      ...en.hero,
      headline: "एकत्र असल्यावर स्मृतीची काळजी घेणे सोपे वाटते.",
      subheadline: "दैनंदिन स्मरणपत्रे, सौम्य स्मृती व्यायाम आणि कुटुंबाच्या काळजीवाहकांसाठी सुरक्षितता.",
      primaryCta: "सुरू करा",
      secondaryCta: "कसे कार्य करते ते पहा",
    },
    reminders: {
      ...en.reminders,
      badge: "दैनंदिन स्मरणपत्रे",
      headline: "दिवस सुरळीत ठेवणारी सौम्य स्मरणपत्रे.",
      action: "स्मरणपत्रे एक्सप्लोर करा",
    },
    closingBand: {
      ...en.closingBand,
      headline: "आजच एक शांत काळजी प्रवास सुरू करा.",
      primaryCta: "सुरू करा",
    },
  },
  as: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "ই কেনেকৈ কাম কৰে",
      pricing: "মূল্য",
      contact: "যোগাযোগ",
      signIn: "ছাইন ইন",
      getStarted: "আৰম্ভ কৰক",
    },
    hero: {
      ...en.hero,
      headline: "একে লগে থাকিলে স্মৃতিৰ যত্ন সহজ হয়।",
      subheadline: "দৈনিক সোঁৱৰণি, কোমল স্মৃতিৰ অনুশীলন আৰু পৰিয়ালৰ বাবে সুৰক্ষা।",
      primaryCta: "আৰম্ভ কৰক",
      secondaryCta: "কেনেকৈ কাম কৰে চাওক",
    },
    closingBand: {
      ...en.closingBand,
      headline: "আজিৰ পৰাই এটা শান্ত যত্নৰ যাত্ৰা আৰম্ভ কৰক।",
      primaryCta: "আৰম্ভ কৰক",
    },
  },
  kha: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "Kumno ka treikam",
      pricing: "Dor",
      contact: "Phone",
      signIn: "Sign in",
      getStarted: "Sdang",
    },
    hero: {
      ...en.hero,
      headline: "Jingsumar kaba pynjem ïa ka jingkit haba don ryngkat.",
      subheadline: "Ki jingkynmaw ba man ka sngi bad ka jingshngain na ka bynta ka ïing ka sem.",
      primaryCta: "Sdang",
      secondaryCta: "Peit kumno ka trei",
    },
  },
  mni: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "অসি করম্না থবক তৌবগে",
      pricing: "মল",
      contact: "পাউফাওনবা",
      signIn: "সাইন ইন",
      getStarted: "হৌদোকউ",
    },
    hero: {
      ...en.hero,
      headline: "পুল্লপ লৈবদা নীংশিংবা অনা-লায়েং লাইনা তৌবা ঙম্মি।",
      subheadline: "নোংমগী নীংশিং চেফোংশিং লোয়ননা ইমুংগী ঙাকথোকপা।",
      primaryCta: "হৌদোকউ",
      secondaryCta: "করম্না তৌবগে য়েংবিয়ু",
    },
  },
  nag: {
    ...en,
    nav: {
      ...en.nav,
      howItWorks: "Kene kaam kore",
      pricing: "Daam",
      contact: "Contact",
      signIn: "Sign in",
      getStarted: "Shuru koribi",
    },
    hero: {
      ...en.hero,
      headline: "Logote thakile memory care bhal lage.",
      subheadline: "Daily reminders aru safety apuni laga family nimite.",
      primaryCta: "Shuru koribi",
      secondaryCta: "Sabibi kene kaam kore",
    },
  },
};

export function getMarketingContent(lang?: string): MarketingContentType {
  if (lang && lang in marketingTranslations) {
    return marketingTranslations[lang as Language];
  }
  return en as unknown as MarketingContentType;
}
