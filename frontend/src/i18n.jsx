import { createContext, useContext, useEffect, useState } from "react";

const DICT = {
  en: {
    dashboard: "Dashboard", market: "Mandi Prices", marketplace: "Marketplace", logistics: "Transport & Storage",
    farmerDashboard: "Farmer dashboard", buyerDashboard: "Buyer dashboard",
    yourHarvest: "Your harvest", crop: "Crop", quantity: "Quantity (quintal)", harvestDate: "Harvest date",
    expectedPrice: "Expected price ₹/quintal (optional)", askAi: "Sell, store or move?", listForBuyers: "List for buyers",
    aiRecommendation: "AI recommendation", aiEmpty: "Enter your harvest details and tap “Sell, store or move?”.",
    analysing: "Analysing mandi prices, perishability and logistics…",
    confidence: "Confidence", bestPrice: "Best price", netIncome: "Est. net income", marketLabel: "Market", partner: "Partner",
    risk: "Risk", prices: "Prices",
    expectedIncome: "Expected income", calculate: "Calculate", grossIncome: "Gross income", transport: "Transport",
    storage: "Storage", commission: "Mandi commission", spoilage: "Spoilage", netIncomeTotal: "Net income",
    myListings: "My listings", noListings: "No listings yet.", offersReceived: "Buyer offers received",
    offersSent: "Offers I sent", nothingYet: "Nothing here yet.", accept: "Accept", reject: "Reject",
    alerts: "Alerts", noAlerts: "No alerts yet.", nearbyDemand: "Nearby demand", demandMap: "Demand map",
    priceWatch: "Price alerts", targetPrice: "Alert me above ₹/quintal", addWatch: "Create alert",
    watching: "Watching", noWatches: "No price alerts yet.",
    bookings: "My bookings", noBookings: "No bookings yet.", book: "Book", bookingCode: "Code",
    cancel: "Cancel", confirmBooking: "Confirm booking", days: "Days", distanceKm: "Distance (km)",
    availableTransport: "Available transport", storageWithCapacity: "Storage with free capacity",
    matched: "Matched to your quantity and distance.",
    mandiPrices: "Mandi Prices", source: "Source", perQuintal: "₹ per quintal", state: "State",
    topMarkets: "Top markets for", fetching: "Fetching live prices…", best: "Best", range: "Range",
    insights: "Market insights", spread: "Mandi price spread", intraSpread: "Within-mandi spread",
    signal: "Hoarding signal", marketsCovered: "Markets covered",
    produceMarketplace: "Produce marketplace", openListings: "open listings from farmers.",
    sendOffer: "Send offer", price: "Price ₹ per quintal", message: "Message",
    logout: "Logout", language: "Language",
  },
  hi: {
    dashboard: "डैशबोर्ड", market: "मंडी भाव", marketplace: "बाज़ार", logistics: "परिवहन और भंडारण",
    farmerDashboard: "किसान डैशबोर्ड", buyerDashboard: "खरीदार डैशबोर्ड",
    yourHarvest: "आपकी फसल", crop: "फसल", quantity: "मात्रा (क्विंटल)", harvestDate: "कटाई की तारीख",
    expectedPrice: "अपेक्षित भाव ₹/क्विंटल (वैकल्पिक)", askAi: "बेचें, रखें या भेजें?", listForBuyers: "खरीदारों के लिए सूचीबद्ध करें",
    aiRecommendation: "एआई सलाह", aiEmpty: "फसल की जानकारी भरें और “बेचें, रखें या भेजें?” दबाएँ।",
    analysing: "मंडी भाव, खराब होने की दर और परिवहन का विश्लेषण…",
    confidence: "विश्वास", bestPrice: "सर्वोत्तम भाव", netIncome: "अनुमानित शुद्ध आय", marketLabel: "मंडी", partner: "साझेदार",
    risk: "जोखिम", prices: "भाव स्रोत",
    expectedIncome: "अनुमानित आय", calculate: "गणना करें", grossIncome: "कुल आय", transport: "परिवहन",
    storage: "भंडारण", commission: "मंडी कमीशन", spoilage: "खराबी", netIncomeTotal: "शुद्ध आय",
    myListings: "मेरी सूचियाँ", noListings: "अभी कोई सूची नहीं।", offersReceived: "खरीदारों के प्रस्ताव",
    offersSent: "मेरे भेजे प्रस्ताव", nothingYet: "अभी कुछ नहीं।", accept: "स्वीकार", reject: "अस्वीकार",
    alerts: "सूचनाएँ", noAlerts: "अभी कोई सूचना नहीं।", nearbyDemand: "आसपास की मांग", demandMap: "मांग नक्शा",
    priceWatch: "भाव अलर्ट", targetPrice: "इससे ऊपर सूचित करें ₹/क्विंटल", addWatch: "अलर्ट बनाएँ",
    watching: "निगरानी", noWatches: "अभी कोई भाव अलर्ट नहीं।",
    bookings: "मेरी बुकिंग", noBookings: "अभी कोई बुकिंग नहीं।", book: "बुक करें", bookingCode: "कोड",
    cancel: "रद्द करें", confirmBooking: "बुकिंग पक्की करें", days: "दिन", distanceKm: "दूरी (किमी)",
    availableTransport: "उपलब्ध परिवहन", storageWithCapacity: "खाली जगह वाले भंडार",
    matched: "आपकी मात्रा और दूरी के अनुसार।",
    mandiPrices: "मंडी भाव", source: "स्रोत", perQuintal: "₹ प्रति क्विंटल", state: "राज्य",
    topMarkets: "सर्वोत्तम मंडियाँ –", fetching: "ताज़ा भाव लाए जा रहे हैं…", best: "सर्वोत्तम", range: "सीमा",
    insights: "बाज़ार विश्लेषण", spread: "मंडियों के बीच अंतर", intraSpread: "एक मंडी में अंतर",
    signal: "जमाखोरी संकेत", marketsCovered: "शामिल मंडियाँ",
    produceMarketplace: "उपज बाज़ार", openListings: "किसानों की खुली सूचियाँ।",
    sendOffer: "प्रस्ताव भेजें", price: "भाव ₹ प्रति क्विंटल", message: "संदेश",
    logout: "लॉग आउट", language: "भाषा",
  },
  mr: {
    dashboard: "डॅशबोर्ड", market: "बाजारभाव", marketplace: "बाजारपेठ", logistics: "वाहतूक व साठवण",
    farmerDashboard: "शेतकरी डॅशबोर्ड", buyerDashboard: "खरेदीदार डॅशबोर्ड",
    yourHarvest: "तुमचे पीक", crop: "पीक", quantity: "प्रमाण (क्विंटल)", harvestDate: "काढणीची तारीख",
    expectedPrice: "अपेक्षित दर ₹/क्विंटल (ऐच्छिक)", askAi: "विकावे, साठवावे की पाठवावे?", listForBuyers: "खरेदीदारांसाठी नोंदवा",
    aiRecommendation: "एआय शिफारस", aiEmpty: "पिकाची माहिती भरा आणि “विकावे, साठवावे की पाठवावे?” दाबा.",
    analysing: "बाजारभाव, नाशवंतपणा आणि वाहतुकीचे विश्लेषण…",
    confidence: "विश्वास", bestPrice: "सर्वोत्तम दर", netIncome: "अंदाजे निव्वळ उत्पन्न", marketLabel: "बाजार", partner: "भागीदार",
    risk: "धोका", prices: "दर स्रोत",
    expectedIncome: "अपेक्षित उत्पन्न", calculate: "गणना करा", grossIncome: "एकूण उत्पन्न", transport: "वाहतूक",
    storage: "साठवण", commission: "बाजार कमिशन", spoilage: "नासाडी", netIncomeTotal: "निव्वळ उत्पन्न",
    myListings: "माझ्या नोंदी", noListings: "अजून नोंद नाही.", offersReceived: "खरेदीदारांचे प्रस्ताव",
    offersSent: "मी पाठवलेले प्रस्ताव", nothingYet: "अजून काही नाही.", accept: "स्वीकारा", reject: "नाकारा",
    alerts: "सूचना", noAlerts: "अजून सूचना नाही.", nearbyDemand: "जवळील मागणी", demandMap: "मागणी नकाशा",
    priceWatch: "दर सूचना", targetPrice: "यापेक्षा जास्त झाल्यास कळवा ₹/क्विंटल", addWatch: "सूचना तयार करा",
    watching: "लक्ष", noWatches: "अजून दर सूचना नाही.",
    bookings: "माझे बुकिंग", noBookings: "अजून बुकिंग नाही.", book: "बुक करा", bookingCode: "कोड",
    cancel: "रद्द करा", confirmBooking: "बुकिंग निश्चित करा", days: "दिवस", distanceKm: "अंतर (किमी)",
    availableTransport: "उपलब्ध वाहतूक", storageWithCapacity: "जागा शिल्लक असलेली साठवण",
    matched: "तुमच्या प्रमाण व अंतरानुसार.",
    mandiPrices: "बाजारभाव", source: "स्रोत", perQuintal: "₹ प्रति क्विंटल", state: "राज्य",
    topMarkets: "सर्वोत्तम बाजार –", fetching: "ताजे दर आणत आहोत…", best: "सर्वोत्तम", range: "श्रेणी",
    insights: "बाजार विश्लेषण", spread: "बाजारांमधील फरक", intraSpread: "एका बाजारातील फरक",
    signal: "साठेबाजी संकेत", marketsCovered: "समाविष्ट बाजार",
    produceMarketplace: "शेतमाल बाजारपेठ", openListings: "शेतकऱ्यांच्या खुल्या नोंदी.",
    sendOffer: "प्रस्ताव पाठवा", price: "दर ₹ प्रति क्विंटल", message: "संदेश",
    logout: "बाहेर पडा", language: "भाषा",
  },
};

export const LANGS = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
];

const I18nContext = createContext(null);

export const I18nProvider = ({ children }) => {
  const [lang, setLang] = useState(() => localStorage.getItem("agrilink_lang") || "en");
  useEffect(() => { localStorage.setItem("agrilink_lang", lang); }, [lang]);
  const t = (key) => DICT[lang][key] ?? DICT.en[key] ?? key;
  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
