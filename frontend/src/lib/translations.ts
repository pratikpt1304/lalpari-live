export type Language = "en" | "mr";

export interface Translations {
  // Navigation
  nav_live: string;
  nav_driver: string;
  nav_depot: string;
  nav_login: string;
  nav_logout: string;
  nav_brand_tag: string;

  // Common
  lang_label: string;
  switch_lang_btn: string;
  loading: string;
  active: string;
  idle: string;
  mins: string;
  min: string;
  kmh: string;

  // Stops translations map
  stops: Record<string, string>;

  // Commuter Live Page (/live)
  live_hero_title: string;
  live_corridor_label: string;
  live_select_stop_label: string;
  live_now_arriving: string;
  live_arriving_in: string;
  live_voice_alert_btn: string;
  live_voice_speaking: string;
  live_voice_announcement_template: (busId: string, stopName: string, mins: number, crowdStatus: string) => string;
  live_crowd_badge_title: string;
  live_crowd_green: string;
  live_crowd_yellow: string;
  live_crowd_red: string;
  live_next_stop: string;
  live_speed: string;
  live_occupancy: string;
  live_camera_vision: string;
  live_boarded: string;
  live_deboarded: string;
  live_tab_arrivals: string;
  live_tab_map: string;
  live_tab_stops: string;
  live_corridor_timeline: string;
  live_sound_on: string;
  live_sound_off: string;
  live_share_link: string;
  live_copied: string;
  live_demo_badge: string;
  live_status_live: string;
  live_search_placeholder: string;

  // Landing Page (/)
  hero_headline: string;
  hero_subline: string;
  hero_cta_live: string;
  hero_cta_depot: string;
  hero_live_badge: string;
  problem_title: string;
  problem_subtitle: string;
  problem_1_title: string;
  problem_1_desc: string;
  problem_2_title: string;
  problem_2_desc: string;
  problem_3_title: string;
  problem_3_desc: string;
  how_it_works_title: string;
  how_it_works_subtitle: string;
  step_1_title: string;
  step_1_desc: string;
  step_2_title: string;
  step_2_desc: string;
  step_3_title: string;
  step_3_desc: string;
  step_4_title: string;
  step_4_desc: string;
  portal_title: string;
  portal_commuter_title: string;
  portal_commuter_desc: string;
  portal_driver_title: string;
  portal_driver_desc: string;
  portal_depot_title: string;
  portal_depot_desc: string;
  badges_title: string;
  badge_green_desc: string;
  badge_yellow_desc: string;
  badge_red_desc: string;
  impact_title: string;
  impact_subtitle: string;
  impact_card_1_val: string;
  impact_card_1_label: string;
  impact_card_2_val: string;
  impact_card_2_label: string;
  impact_card_3_val: string;
  impact_card_3_label: string;
  impact_disclaimer: string;
  qr_title: string;
  qr_desc: string;
  qr_scan_note: string;

  // Driver Page (/driver)
  driver_title: string;
  driver_bus_assigned: string;
  driver_start_trip: string;
  driver_stop_trip: string;
  driver_gps_active: string;
  driver_gps_inactive: string;
  driver_telemetry_rate: string;

  // Depot Page (/depot)
  depot_title: string;
  depot_alert_overload: string;
  depot_dispatch_feeder: string;
  depot_fleet_overview: string;
  depot_operator_badge: string;
}

export const translations: Record<Language, Translations> = {
  en: {
    nav_live: "Live Map",
    nav_driver: "Driver",
    nav_depot: "Depot",
    nav_login: "Login",
    nav_logout: "Logout",
    nav_brand_tag: "Prototype • Sangamner",

    lang_label: "मराठी",
    switch_lang_btn: "मराठी मध्ये पहा",
    loading: "Loading...",
    active: "Active",
    idle: "At Stand",
    mins: "mins",
    min: "min",
    kmh: "km/h",

    stops: {
      STOP_1: "Sangamner ST Stand",
      STOP_2: "Delhi Naka",
      STOP_3: "Akole Bypass Junction",
      STOP_4: "Ghulewadi Phata",
      STOP_5: "Amrutvahini Campus Gate",
      STOP_6: "Amrutvahini College Campus",
      "Sangamner ST Stand": "Sangamner ST Stand",
      "Delhi Naka": "Delhi Naka",
      "Akole Bypass": "Akole Bypass Junction",
      "Akole Bypass Junction": "Akole Bypass Junction",
      "Ghulewadi Phata": "Ghulewadi Phata",
      "Amrutvahini Campus": "Amrutvahini Campus Gate",
      "Amrutvahini Campus Gate": "Amrutvahini Campus Gate",
      "Amrutvahini College Campus": "Amrutvahini College Campus",
    },

    live_hero_title: "Sangamner Corridor Live Radar",
    live_corridor_label: "Sangamner ST Stand ⇄ Amrutvahini Campus (5.8 km)",
    live_select_stop_label: "Your Boarding Stop",
    live_now_arriving: "Arriving Now at Stop",
    live_arriving_in: "Arriving in",
    live_voice_alert_btn: "Voice Announcement",
    live_voice_speaking: "Speaking Announcement...",
    live_voice_announcement_template: (busId, stopName, mins, crowdStatus) =>
      `Attention commuters. LalPari bus ${busId} is arriving at ${stopName} in approximately ${mins} minute${mins === 1 ? "" : "s"}. Current crowd level: ${crowdStatus}.`,
    live_crowd_badge_title: "Crowd Level",
    live_crowd_green: "Low Crowd (<50%)",
    live_crowd_yellow: "Moderate Crowd (50-80%)",
    live_crowd_red: "High Crowd (>80%)",
    live_next_stop: "Next Stop",
    live_speed: "Speed",
    live_occupancy: "Occupancy",
    live_camera_vision: "Camera Vision Count",
    live_boarded: "Boarded",
    live_deboarded: "Deboarded",
    live_tab_arrivals: "Arrivals & ETA",
    live_tab_map: "Live Map",
    live_tab_stops: "All Stops",
    live_corridor_timeline: "Corridor Live Timeline",
    live_sound_on: "Audio alerts active",
    live_sound_off: "Audio muted",
    live_share_link: "Share Status",
    live_copied: "Link Copied!",
    live_demo_badge: "Sangamner Live Feed",
    live_status_live: "LIVE TELEMETRY",
    live_search_placeholder: "Filter stops or buses...",

    hero_headline: "Know where your bus is, and how full it is.",
    hero_subline: "Live bus tracking and crowd levels for semi-urban commuters, starting with Sangamner.",
    hero_cta_live: "Open Live Map",
    hero_cta_depot: "Depot Dashboard",
    hero_live_badge: "AI-THON 2.0 Track 17 • Sangamner Feeder Prototype",
    problem_title: "The Commuter Challenge in Semi-Urban India",
    problem_subtitle: "Rural and student transit in taluka corridors suffers from three major blindspots",
    problem_1_title: "Blind Waiting",
    problem_1_desc: "Commuters wait 30-45 minutes at rural stops without knowing if the bus has even left the depot.",
    problem_2_title: "Overcrowded Buses",
    problem_2_desc: "Buses arrive packed to capacity. Students, women, and seniors struggle to board safely.",
    problem_3_title: "No Demand Data",
    problem_3_desc: "Depot controllers dispatch buses blindly without real-time passenger crowd insights.",
    how_it_works_title: "How LalPari Live Works",
    how_it_works_subtitle: "Affordable, camera-based edge vision meets driver GPS telemetry",
    step_1_title: "1. Driver Phone GPS",
    step_1_desc: "Driver's standard mobile shares real-time location telemetry every 3 seconds.",
    step_2_title: "2. Door-Camera AI",
    step_2_desc: "Lightweight computer vision model detects passengers boarding and deboarding.",
    step_3_title: "3. Live ETA & Crowd",
    step_3_desc: "Server computes rolling speed, traffic factor, and passenger occupancy percentage.",
    step_4_title: "4. Instant Push",
    step_4_desc: "Commuters and depot controllers receive instant updates over WebSockets.",
    portal_title: "Three Dedicated Portals",
    portal_commuter_title: "Commuter Portal",
    portal_commuter_desc: "Public, mobile-first live map with arrival timers and crowd badges.",
    portal_driver_title: "Driver Cockpit",
    portal_driver_desc: "One-touch GPS broadcaster for MSRTC drivers with simple PIN login.",
    portal_depot_title: "Depot Control",
    portal_depot_desc: "Centralized monitoring dashboard with automatic crowd overload alerts.",
    badges_title: "Crowd Badges System",
    badge_green_desc: "Low crowd level (<50%); comfortable boarding for commuters.",
    badge_yellow_desc: "Moderate crowd level (50-80%); standing room available.",
    badge_red_desc: "High crowd level (>80%); bus full, depot alerted for feeder bus.",
    impact_title: "Target Impact in Sangamner Pilot",
    impact_subtitle: "Projections based on semi-urban bus fleet efficiency",
    impact_card_1_val: "35-45%",
    impact_card_1_label: "Shorter average commuter wait times",
    impact_card_2_val: "15-20%",
    impact_card_2_label: "Diesel fuel saved via optimized scheduling",
    impact_card_3_val: "100%",
    impact_card_3_label: "Safer boarding for students, women & seniors",
    impact_disclaimer: "Estimated targets, to be validated during Sangamner field pilot.",
    qr_title: "Try Live on Your Phone",
    qr_desc: "Scan this QR code with any smartphone camera to open the live commuter tracker instantly.",
    qr_scan_note: "No app download required • PWA ready",

    driver_title: "Driver Cockpit",
    driver_bus_assigned: "Assigned Bus",
    driver_start_trip: "START TRIP",
    driver_stop_trip: "END TRIP",
    driver_gps_active: "Broadcasting GPS Live (3s)",
    driver_gps_inactive: "Trip Inactive • GPS Paused",
    driver_telemetry_rate: "Every 3s via Secure WebSocket",

    depot_title: "Depot Operations Control",
    depot_alert_overload: "Overloaded - Dispatch Extra Feeder Bus Immediately",
    depot_dispatch_feeder: "⚡ Dispatch Feeder Bus",
    depot_fleet_overview: "Fleet Telemetry & Corridor Occupancy",
    depot_operator_badge: "Authorized Controller",
  },

  mr: {
    nav_live: "थेट नकाशा",
    nav_driver: "चालक कक्ष",
    nav_depot: "डेपो नियंत्रण",
    nav_login: "लॉगिन",
    nav_logout: "बाहेर पडा",
    nav_brand_tag: "प्रोटोटाइप • संगमनेर",

    lang_label: "English",
    switch_lang_btn: "View in English",
    loading: "माहिती लोड होत आहे...",
    active: "फेरी सुरू",
    idle: "स्थानकावर",
    mins: "मिनिटे",
    min: "मि.",
    kmh: "किमी/तास",

    stops: {
      STOP_1: "संगमनेर एस.टी. बस स्थानक",
      STOP_2: "दिल्ली नाका",
      STOP_3: "अकोले बायपास जंक्शन",
      STOP_4: "घुलेवाडी फाटा",
      STOP_5: "अमृतवाहिनी मुख्य प्रवेशद्वार",
      STOP_6: "अमृतवाहिनी कॉलेज कॅम्पस",
      "Sangamner ST Stand": "संगमनेर एस.टी. बस स्थानक",
      "Delhi Naka": "दिल्ली नाका",
      "Akole Bypass": "अकोले बायपास जंक्शन",
      "Akole Bypass Junction": "अकोले बायपास जंक्शन",
      "Ghulewadi Phata": "घुलेवाडी फाटा",
      "Amrutvahini Campus": "अमृतवाहिनी मुख्य प्रवेशद्वार",
      "Amrutvahini Campus Gate": "अमृतवाहिनी मुख्य प्रवेशद्वार",
      "Amrutvahini College Campus": "अमृतवाहिनी कॉलेज कॅम्पस",
    },

    live_hero_title: "संगमनेर मार्ग थेट बस रडार",
    live_corridor_label: "संगमनेर बस स्थानक ⇄ अमृतवाहिनी कॅम्पस (५.८ किमी)",
    live_select_stop_label: "तुमचा बस थांबा निवडा",
    live_now_arriving: "बस थांब्यावर येत आहे!",
    live_arriving_in: "येण्याची अपेक्षित वेळ",
    live_voice_alert_btn: "आवाज सूचना (ऐका)",
    live_voice_speaking: "सूचना बोलत आहे...",
    live_voice_announcement_template: (busId, stopName, mins, crowdStatus) =>
      `लक्ष द्या प्रवाशी बंधू-भगिनींनो! लालपरी बस ${busId}, पुढील थांबा ${stopName} वर साधारण ${mins} मिनिटांत पोहोचत आहे. बसमधील सद्यस्थिती: ${crowdStatus}.`,
    live_crowd_badge_title: "प्रवासी गर्दी प्रमाण",
    live_crowd_green: "कमी गर्दी (<५०%)",
    live_crowd_yellow: "मध्यम गर्दी (५०-८०%)",
    live_crowd_red: "अतिगर्दी / गाडी भरली (>८०%)",
    live_next_stop: "पुढील थांबा",
    live_speed: "वेग",
    live_occupancy: "प्रवासी भार",
    live_camera_vision: "कॅमेरा प्रवासी मोजणी",
    live_boarded: "चढलेले प्रवासी",
    live_deboarded: "उतरलेले प्रवासी",
    live_tab_arrivals: "बस आगमन वेळ",
    live_tab_map: "थेट नकाशा",
    live_tab_stops: "सर्व थांबे",
    live_corridor_timeline: "मार्गावरील थांब्यांची थेट स्थिती",
    live_sound_on: "ध्वनी सूचना चालू",
    live_sound_off: "ध्वनी म्यूट",
    live_share_link: "शेअर करा",
    live_copied: "लिंक कॉपी झाली!",
    live_demo_badge: "संगमनेर थेट प्रक्षेपण",
    live_status_live: "थेट माहिती (LIVE)",
    live_search_placeholder: "थांबा किंवा बस शोधा...",

    hero_headline: "आपली बस कुठे आहे आणि किती भरली आहे, आता थेट जाणून घ्या.",
    hero_subline: "संगमनेर व ग्रामीण प्रवाशांसाठी थेट बस ट्रॅकिंग आणि प्रवासी गर्दीची अचूक माहिती.",
    hero_cta_live: "थेट नकाशा पहा",
    hero_cta_depot: "डेपो डॅशबोर्ड",
    hero_live_badge: "AI-THON 2.0 ट्रॅक १७ • संगमनेर कॉरिडोअर प्रोटोटाइप",
    problem_title: "निमशहरी व ग्रामीण भागातील प्रवाशांच्या मुख्य अडचणी",
    problem_subtitle: "तालुक्यातील प्रवासी व विद्यार्थ्यांच्या दैनंदिन प्रवासातील ३ मोठे अडथळे",
    problem_1_title: "अंदाजे वाट पाहणे",
    problem_1_desc: "बस कधी येणार किंवा सुटली आहे की नाही हे माहीत नसल्याने प्रवाशांना थांब्यावर ३० ते ४५ मिनिटे थांबावे लागते.",
    problem_2_title: "खचाखच भरलेल्या बसेस",
    problem_2_desc: "बस आधीच तुडुंब भरलेली येते, ज्यामुळे शालेय विद्यार्थी, महिला आणि ज्येष्ठ नागरिकांना चढणे कठीण होते.",
    problem_3_title: "प्रवासी गर्दीचा अभाव",
    problem_3_desc: "कोणत्या थांब्यावर किती गर्दी आहे याची माहिती नसल्याने डेपो अधिकाऱ्यांना योग्य फेऱ्यांचे नियोजन करता येत नाही.",
    how_it_works_title: "लालपरी लाईव्ह कसे कार्य करते?",
    how_it_works_subtitle: "कमी खर्चातील AI कॅमेरा आणि चालकाचा मोबाईल GPS यांचे एकत्रित तंत्रज्ञान",
    step_1_title: "१. चालकाचा मोबाईल GPS",
    step_1_desc: "चालकाच्या फोनमधून दर ३ सेकंदाला बसचे थेट लोकेशन सर्व्हरला पाठवले जाते.",
    step_2_title: "२. दरवाजावरील AI कॅमेरा",
    step_2_desc: "स्वस्त व अचूक कॉम्प्युटर व्हिजन कॅमेरा चढणारे व उतरणारे प्रवासी मोजतो.",
    step_3_title: "३. थेट वेळ व गर्दी गणना",
    step_3_desc: "सर्व्हर तत्काळ अचूक आगमन वेळ (ETA) आणि बसमधील गर्दीची टक्केवारी मोजतो.",
    step_4_title: "४. तत्काळ मोबाईलवर माहिती",
    step_4_desc: "प्रवासी आणि डेपो नियंत्रकांना सेकंदात अचूक माहिती त्यांच्या मोबाईलवर मिळते.",
    portal_title: "तीन स्वतंत्र नियंत्रक पोर्टल",
    portal_commuter_title: "प्रवासी पोर्टल",
    portal_commuter_desc: "कोणत्याही लॉगिनशिवाय थेट नकाशा, बसचे आगमन आणि गर्दीचे रंगीत संकेत.",
    portal_driver_title: "चालक कॉकपिट",
    portal_driver_desc: "एस.टी. चालकांसाठी अत्यंत सोपे एका क्लिकवर फेरी सुरू/बंद करण्याचे ॲप.",
    portal_depot_title: "डेपो नियंत्रण कक्ष",
    portal_depot_desc: "सर्व बसेसवर एकाच स्क्रीनवरून नजर आणि अतिगर्दी झाल्यास स्वयंचलित अलर्ट.",
    badges_title: "रंगानुसार गर्दीचे निकष",
    badge_green_desc: "कमी गर्दी (<५०%); प्रवाशांसाठी आरामदायक जागा.",
    badge_yellow_desc: "मध्यम गर्दी (५०-८०%); उभ्याने प्रवास करणे शक्य.",
    badge_red_desc: "अतिगर्दी (>८०%); गाडी भरली, जादा बससाठी डेपोला अलर्ट.",
    impact_title: "संगमनेर पायलट प्रकल्पाचे अपेक्षित फायदे",
    impact_subtitle: "निमशहरी वाहतूक सुधारणेवर आधारित शास्त्रीय अंदाज",
    impact_card_1_val: "३५-४५%",
    impact_card_1_label: "प्रवाशांच्या थांब्यावरील वेळेत बचत",
    impact_card_2_val: "१५-२०%",
    impact_card_2_label: "योग्य वेळापत्रकामुळे डिझेल व इंधन बचत",
    impact_card_3_val: "१००%",
    impact_card_3_label: "विद्यार्थी, महिला व ज्येष्ठांसाठी सुरक्षित प्रवास",
    impact_disclaimer: "अंदाजित उद्दिष्टे, संगमनेर प्रत्यक्ष पायलट चाचणीत पडताळून पाहिली जातील.",
    qr_title: "मोबाईलवर लगेच वापरून पहा",
    qr_desc: "तुमच्या मोबाईलच्या कॅमेऱ्याने हा QR कोड स्कॅन करा आणि थेट बस ट्रॅकर अनुभवा.",
    qr_scan_note: "ॲप डाऊनलोडची गरज नाही • थेट ब्राउझरमध्ये सुरू होते",

    driver_title: "चालक कॉकपिट",
    driver_bus_assigned: "नेमून दिलेली बस",
    driver_start_trip: "फेरी सुरू करा",
    driver_stop_trip: "फेरी समाप्त करा",
    driver_gps_active: "GPS लोकेशन थेट प्रक्षेपित होत आहे (३ से.)",
    driver_gps_inactive: "फेरी बंद आहे • GPS थांबवले आहे",
    driver_telemetry_rate: "दर ३ सेकंदाला सुरक्षित WebSocket द्वारे",

    depot_title: "संगमनेर मध्यवर्ती डेपो नियंत्रण केंद्र",
    depot_alert_overload: "अमृतवाहिनी कॉलेज मार्ग अतिगर्दी - त्वरित अतिरिक्त बस रवाना करा!",
    depot_dispatch_feeder: "⚡ अतिरिक्त बस सोडा",
    depot_fleet_overview: "सर्व बसेसची स्थिती व प्रवासी गर्दी",
    depot_operator_badge: "अधिकृत डेपो नियंत्रक",
  },
};
