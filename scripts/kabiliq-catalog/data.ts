// Kabiliq Test ka catalog (programs + technologies / trades) — do boards ki websites se (2026-12-20 ko li gayi):
//   • Balochistan Board of Technical Education (BBTE) — https://bbte.edu.pk/courses   (11 categories)
//   • Balochistan Medical Faculty Quetta (BMFQ)       — https://bmfq.edu.pk/programs  (2 saal / 1 saal)
// Naam board ke likhe hue hain; sirf saaf ghaltiyan theek ki gayin (faaltu space, poore bare huroof,
// "X 6 Month Duration" → "X (6 Months)", dohraya hua naam ek dafa). Tabdeeliyon ki fehrist: README.md.
// Urdu = Pakistan mein raaij naam (English lafz Urdu rasm-ul-khat mein); Arabic = tarjuma.
// Database mein dalna: `seed.ts` (README.md). Ye file sirf data hai — is mein database nahi.

export type SeedField = "technical" | "medical";
export type SeedText = { en: string; ur: string; ar: string };
export type SeedTrade = SeedText & {
  // GROUPS ki key (board ki zeli taqseem, misal DAE → "Civil and Construction").
  group?: string;
  // AI ke liye nisab ka ishara (BMFQ ke "Skills Taught").
  topics?: string;
  // Database mein pehle se maujood purana tarjuma jo naye se badal diya jaye (sirf agar ab bhi wahi ho).
  replace?: Partial<Record<"ur" | "ar", string>>;
};
export type SeedProgram = SeedText & {
  key: string;
  source: "bbte" | "bmfq";
  field: SeedField;
  // Database mein pehle se maujood naam jin se milaya jaye (naya banane ki jagah).
  match?: string[];
  trades: SeedTrade[];
};

const t = (en: string, ur: string, ar: string, extra: Partial<SeedTrade> = {}): SeedTrade => ({ en, ur, ar, ...extra });
const inGroup = (group: string, trades: SeedTrade[]): SeedTrade[] => trades.map((trade) => ({ ...trade, group }));

export const GROUPS: Record<string, SeedText> = {
  // Diploma of Associate Engineer (DAE)
  "dae-civil": { en: "Civil and Construction", ur: "سول اینڈ کنسٹرکشن", ar: "المدني والإنشاءات" },
  "dae-mechanical": { en: "Mechanical and Production", ur: "مکینیکل اینڈ پروڈکشن", ar: "الميكانيكا والإنتاج" },
  "dae-mining": { en: "Mining", ur: "مائننگ", ar: "التعدين" },
  "dae-electrical": { en: "Electrical and Power", ur: "الیکٹریکل اینڈ پاور", ar: "الكهرباء والقوى" },
  "dae-electronics": { en: "Electronics and Telecommunications", ur: "الیکٹرانکس اینڈ ٹیلی کمیونیکیشنز", ar: "الإلكترونيات والاتصالات" },
  "dae-computer": { en: "Computer and Information", ur: "کمپیوٹر اینڈ انفارمیشن", ar: "الحاسوب والمعلومات" },
  "dae-chemical": { en: "Chemical and Petrochemical", ur: "کیمیکل اینڈ پیٹروکیمیکل", ar: "الكيمياء والبتروكيماويات" },
  "dae-biomedical": { en: "Biomedical and Healthcare", ur: "بائیو میڈیکل اینڈ ہیلتھ کیئر", ar: "الطب الحيوي والرعاية الصحية" },
  "dae-environment": { en: "Environmental and Sustainability", ur: "انوائرمنٹل اینڈ سسٹین ایبلٹی", ar: "البيئة والاستدامة" },
  "dae-textile": { en: "Textile and Fashion", ur: "ٹیکسٹائل اینڈ فیشن", ar: "النسيج والأزياء" },
  "dae-other": { en: "Other Specialized Programs", ur: "دیگر خصوصی پروگرام", ar: "برامج متخصصة أخرى" },
  // Advance Diploma
  "adv-culinary": { en: "Culinary Arts and Hospitality Management", ur: "کلنری آرٹس اینڈ ہاسپٹیلٹی مینجمنٹ", ar: "فنون الطهي وإدارة الضيافة" },
  "adv-it": { en: "Information Technology and Computer Science", ur: "انفارمیشن ٹیکنالوجی اینڈ کمپیوٹر سائنس", ar: "تقنية المعلومات وعلوم الحاسوب" },
  "adv-engineering": { en: "Engineering and Technology", ur: "انجینئرنگ اینڈ ٹیکنالوجی", ar: "الهندسة والتقنية" },
  "adv-design": { en: "Design and Creative Arts", ur: "ڈیزائن اینڈ کری ایٹو آرٹس", ar: "التصميم والفنون الإبداعية" },
  "adv-health": { en: "Health and Physical Education", ur: "ہیلتھ اینڈ فزیکل ایجوکیشن", ar: "الصحة والتربية البدنية" },
  "adv-aviation": { en: "Aviation Management", ur: "ایوی ایشن مینجمنٹ", ar: "إدارة الطيران" },
  "adv-social": { en: "Social Sciences and Humanities", ur: "سوشل سائنسز اینڈ ہیومینیٹیز", ar: "العلوم الاجتماعية والإنسانية" },
  "adv-other": { en: "Other Specialized Areas", ur: "دیگر خصوصی شعبے", ar: "مجالات متخصصة أخرى" },
  // Professional Diploma
  "pro-technical": { en: "Technical", ur: "ٹیکنیکل", ar: "التقني" },
  "pro-textile": { en: "Textiles and Fashion", ur: "ٹیکسٹائلز اینڈ فیشن", ar: "المنسوجات والأزياء" },
  "pro-teacher": { en: "Vocational Teacher Training and Development", ur: "ووکیشنل ٹیچر ٹریننگ اینڈ ڈویلپمنٹ", ar: "تدريب وتطوير المعلمين المهنيين" },
  "pro-beauty": { en: "Beauty", ur: "بیوٹی", ar: "التجميل" },
  "pro-business": { en: "Business and Management", ur: "بزنس اینڈ مینجمنٹ", ar: "الأعمال والإدارة" },
};

// BMFQ ke har course ke "Skills Taught" (un ki website se; "Continuing education" jaisi aam cheezein chhor di gayin) —
// AI isi nisab par sawal banata hai (AiTestTechnology.aiTopics).
const SKILLS: Record<string, string> = {
  "Cardiac Technician":
    "Electrocardiography (ECG); Stress Testing Techniques; Holter Monitoring; Cardiovascular Anatomy and Physiology; Pharmacology; Patient Care and Communication; Equipment Operation and Maintenance; Emergency Cardiac Procedures; Professional Ethics and Standards",
  Dispenser:
    "Pharmaceutical Sciences; Pharmacology; Drug Dispensing; Patient Counseling; Pharmacy Law and Ethics; Pharmaceutical Calculations; Medication Management; Pharmaceutical Compounding; Pharmacy Practice Management",
  "Bio-Medical Technician":
    "Medical Equipment Maintenance; Biomedical Instrumentation; Equipment Calibration and Testing; Safety and Compliance; Technical Documentation; Troubleshooting and Repair; Healthcare Technology Management; Ethics and Professionalism; Communication Skills",
  "Public Health Technician":
    "Epidemiology and Disease Control; Community Health Assessment; Health Education and Promotion; Environmental Health; Health Policy and Management; Nutrition and Wellness; Infectious Disease Prevention; Chronic Disease Management; Maternal and Child Health; Emergency Preparedness and Response; Professional Ethics and Standards",
  "Medical Laboratory Technician":
    "Hematology; Clinical Biochemistry; Microbiology; Immunology and Serology; Urinalysis; Histopathology; Phlebotomy; Quality Control; Laboratory Safety and Infection Control; Data Management and Reporting; Professional Ethics and Standards",
  "Medical Assistant":
    "Clinical Procedures; Medical Terminology; Anatomy and Physiology; Pharmacology; Patient Care and Communication; Medical Office Procedures; Laboratory Techniques; Diagnostic Procedures; Emergency Procedures; Professional Ethics and Standards",
  "Ultrasound Technician":
    "Ultrasound Physics and Instrumentation; Abdominal Ultrasound; Obstetrics and Gynecology Ultrasound; Vascular Ultrasound; Echocardiography; Musculoskeletal Ultrasound; Pediatric Ultrasound; Patient Care and Communication; Image Analysis and Interpretation; Safety and Quality Control; Professional Ethics and Standards",
  "Orthopedic Technician":
    "Orthopedic Anatomy and Physiology; Casting and Splinting Techniques; Orthopedic Device Management; Diagnostic Imaging Assistance; Traction and Immobilization Techniques; Surgical Assistance; Rehabilitation Support; Patient Care and Communication; Emergency Orthopedic Procedures; Professional Ethics and Standards; Equipment Operation and Maintenance",
  "Medical Record Technician":
    "Medical Terminology; Health Information Systems; Medical Coding and Classification; Legal and Ethical Aspects; Health Records Management; Data Analysis and Reporting; Patient Care and Communication; Quality Control; Professional Ethics and Standards; Documentation Standards",
  "Health Technician":
    "Phlebotomy; Basic Radiography; Clinical Laboratory Techniques; Human Anatomy and Physiology; Medical Terminology; Patient Care and Communication; Equipment Operation and Maintenance; Emergency Procedures; Infection Control; Professional Ethics and Standards; Health Information Management",
  "Radiography & Imaging Technician":
    "Radiographic Techniques; Computed Tomography (CT) Scanning; Magnetic Resonance Imaging (MRI); Ultrasound Imaging; Radiation Physics and Safety; Anatomy and Physiology; Patient Care and Communication; Equipment Operation and Maintenance; Image Analysis and Interpretation; Professional Ethics and Standards; Emergency Procedures",
  "Operation Theater Technician":
    "Preparation of Operating Room; Sterile Techniques; Surgical Instrumentation; Patient Positioning and Draping; Anesthesia Assistance; Surgical Procedures; Equipment Operation and Maintenance; Emergency Procedures; Patient Care and Communication; Infection Control and Sterilization; Professional Ethics and Standards",
  "Radiotherapy Technician":
    "Radiation Physics and Safety; Cancer Biology and Oncology; Radiotherapy Techniques; Treatment Planning and Dosimetry; Operation of Radiotherapy Equipment; Patient Positioning and Immobilization; Patient Care and Communication; Emergency Procedures; Professional Ethics and Standards; Quality Assurance and Control",
  "Physiotherapy Technician":
    "Anatomy and Physiology; Manual Therapy Techniques; Electrotherapy Techniques; Therapeutic Exercises; Functional Training and Mobility; Patient Care and Communication; Rehabilitation Equipment Operation and Maintenance; Exercise Physiology and Fitness Assessment; Emergency Procedures; Professional Ethics and Standards",
  "Ophthalmic Technician":
    "Ophthalmic Instrumentation; Visual Acuity Testing; Tonometry; Fundus Photography and Imaging; Refraction Techniques; Ophthalmic Anatomy and Physiology; Patient Care and Communication; Contact Lens Fitting and Care; Ocular Pharmacology; Emergency Eye Care Procedures; Professional Ethics and Standards",
  "Dental Technician":
    "Dental Prosthetics Fabrication; Orthodontic Appliance Construction; Model and Mold Making; Crown and Bridge Construction; Dental Materials Science; Digital Dentistry; Dentures and Removable Prosthetics; Implant-Supported Prosthetics; Patient Care and Communication; Equipment Operation and Maintenance; Professional Ethics and Standards",
  "Health Care Administration":
    "Healthcare Management; Health Policy and Law; Financial Management; Human Resource Management; Healthcare Information Systems; Quality Improvement; Health Economics; Communication and Leadership; Project Management; Ethical and Professional Standards",
  "Health Care Assistant":
    "Basic Patient Care; Vital Signs Monitoring; Clinical Procedures; Healthcare Fundamentals; Infection Control; Patient Communication and Support; Health Documentation; Emergency Response; Healthcare Equipment Operation; Professional Ethics and Standards",
  "Nutrition & Dietetic Technician":
    "Nutritional Assessment; Dietary Planning and Counseling; Clinical Nutrition; Food Science and Safety; Community Nutrition; Patient Care and Communication; Nutritional Counseling Techniques; Food Service Management; Professional Ethics and Standards; Research and Evidence-Based Practice",
  "Podiatric Medicine Technician":
    "Foot Care Techniques; Orthotic Devices; Wound Management; Podiatric Instrumentation; Patient Assessment; Professional Ethics and Standards; Communication Skills; Emergency Procedures; Healthcare Documentation",
  "Psychology and Counseling Therapist":
    "Therapeutic Interventions; Assessment and Diagnosis; Client-Centered Care; Mental Health Education; Case Management; Ethical Guidelines; Communication and Interpersonal Skills; Self-Care and Professional Development",
  "Hospital Management":
    "Leadership and Team Management; Healthcare Information Systems; Patient-Centered Care; Resource Allocation; Healthcare Marketing and Community Relations; Emergency Preparedness; Professional Development",
  "Aesthetics and Skin Care Technician": "Facial Treatments; Advanced Skin Care; Equipment Operation; Client Education; Professional Development",
  "Dermatology Assistant": "Skin Examination; Procedure Assistance; Dermatological Tools; Patient Communication; Hygiene and Safety Practices",
  "Emergency Medical Response and Safety Management":
    "Emergency Assessment; Emergency Response Coordination; Patient Communication; Team Collaboration; Risk Management",
  "Pain Management and Rehabilitation Assistant":
    "Pain Assessment Techniques; Multimodal Pain Management; Patient Care and Communication; Assistive Devices and Modalities; Documentation and Record Keeping",
  "Surgical Assistant": "Surgical Assistance; Team Collaboration; Emergency Response; Communication Skills; Professional Development",
  "Audiology and Speech Technician":
    "Audiometric Testing; Speech Therapy Support; Patient Communication; Equipment Proficiency; Collaboration with Healthcare Teams",
  "Blood Banking Technician":
    "Blood Typing and Crossmatching; Laboratory Techniques; Documentation and Record-Keeping; Emergency Response; Equipment Operation and Maintenance; Team Collaboration",
  "Respiratory Therapy": "Respiratory Assessment; Airway Management; Patient Monitoring; Emergency Response; Ethical and Professional Standards",
  "Sports Therapy":
    "Injury Assessment; Rehabilitation Programming; Therapeutic Modalities; Exercise Prescription; Athlete Education; Interdisciplinary Collaboration",
  "Massage & Relaxation Therapy": "Massage Techniques; Client Interaction; Anatomy and Physiology; Ethics and Professionalism; Health Promotion",
  "Renal Dialysis Technician": "Dialysis Techniques; Patient Interaction; Team Collaboration; Quality Assurance",
  "Anesthesia Technician": "Anesthesia Delivery; Patient Safety and Advocacy; Critical Thinking and Problem Solving; Team Collaboration",
  "Endoscopy Technician": "Endoscopic Technique; Patient Interaction; Quality Assurance; Team Collaboration",
  "Centralized Sterilization System Department (CSSD) Technician":
    "Sterilization Techniques; CSSD Workflow Management; Instrument Inspection and Maintenance; Documentation and Record Keeping; Team Collaboration",
  "Mortuary Assistant":
    "Embalming Techniques; Mortuary Operations; Documentation and Record Keeping; Client Interaction; Team Collaboration; Crisis Management",
  "Cupping Therapy": "Cupping Techniques; Patient Care; Equipment Handling; Therapeutic Assessment",
  "Medical Laboratory Assistant":
    "Specimen Collection and Handling; Laboratory Analysis; Communication Skills; Critical Thinking and Problem Solving; Team Collaboration",
  "Dental Hygienist":
    "Oral Health Assessment; Dental Cleaning and Polishing; Patient Education; Periodontal Care; Radiography Skills; Infection Control; Emergency Procedures",
  "Domestic Healthcare Assistant":
    "Personal Care Assistance; Health Promotion; Safety and Emergency Response; Care Coordination; Cultural Sensitivity",
};

const med = (en: string, ur: string, ar: string): SeedTrade => t(en, ur, ar, SKILLS[en] ? { topics: SKILLS[en] } : {});

export const CATALOG: SeedProgram[] = [
  // ── BBTE ────────────────────────────────────────────────────────────────────
  {
    key: "matric-tech",
    source: "bbte",
    field: "technical",
    en: "Matric Tech",
    ur: "میٹرک ٹیک",
    ar: "الثانوية التقنية (Matric Tech)",
    trades: [
      t("Mechanical", "مکینیکل", "الميكانيكا"),
      t("Electrical", "الیکٹریکل", "الكهرباء"),
      t("Civil", "سول", "الهندسة المدنية"),
      t("Electronics", "الیکٹرانکس", "الإلكترونيات"),
      t("Automotive", "آٹوموٹو", "السيارات"),
      t("Computer Information", "کمپیوٹر انفارمیشن", "معلومات الحاسوب"),
      t("Refrigeration and Air Conditioning", "ریفریجریشن اینڈ ایئر کنڈیشننگ", "التبريد وتكييف الهواء"),
      t("Textile", "ٹیکسٹائل", "النسيج"),
      t("Chemical", "کیمیکل", "الكيمياء"),
      t("Telecommunication", "ٹیلی کمیونیکیشن", "الاتصالات"),
      t("Information Technology", "انفارمیشن ٹیکنالوجی", "تقنية المعلومات"),
      t("Health Care", "ہیلتھ کیئر", "الرعاية الصحية"),
    ],
  },
  {
    key: "matric-vocational",
    source: "bbte",
    field: "technical",
    en: "Matric Vocational",
    ur: "میٹرک ووکیشنل",
    ar: "الثانوية المهنية (Matric Vocational)",
    match: ["Matric Vocation"],
    trades: [
      t("Hotel Management", "ہوٹل مینجمنٹ", "إدارة الفنادق"),
      t("Tourism Management", "ٹورازم مینجمنٹ", "إدارة السياحة"),
      t("Plumbing", "پلمبنگ", "السباكة"),
      t("Welding", "ویلڈنگ", "اللحام"),
      t("Carpentry", "کارپینٹری", "النجارة"),
      t("Office Assistance", "آفس اسسٹنس", "المساعدة المكتبية"),
      t("Steno Typist", "اسٹینو ٹائپسٹ", "كاتب اختزال وطباعة"),
      t("Beauty and Cosmetology", "بیوٹی اینڈ کاسمیٹولوجی", "التجميل وعلم التجميل"),
      t("Sports and Fitness", "اسپورٹس اینڈ فٹنس", "الرياضة واللياقة البدنية"),
      t("Photography", "فوٹوگرافی", "التصوير الفوتوغرافي"),
      t("Domestic Helper", "ڈومیسٹک ہیلپر", "المساعدة المنزلية"),
      t("Tailoring and Dressmaking", "ٹیلرنگ اینڈ ڈریس میکنگ", "الخياطة وتفصيل الملابس"),
      t("Masonry", "میسنری", "أعمال البناء"),
      t("Fine Arts", "فائن آرٹس", "الفنون الجميلة"),
    ],
  },
  {
    key: "dae",
    source: "bbte",
    field: "technical",
    en: "Diploma of Associate Engineer (DAE)",
    ur: "ڈپلومہ آف ایسوسی ایٹ انجینئر (DAE)",
    ar: "دبلوم مهندس مشارك (DAE)",
    match: ["Diploma of Associate Engineer"],
    trades: [
      ...inGroup("dae-civil", [
        t("Civil Technology", "سول ٹیکنالوجی", "التقنية المدنية", { replace: { ar: "تكنولوجيا الهندسة المدنية" } }),
        t(
          "Civil Technology (with specialization in Quality Control and HSE)",
          "سول ٹیکنالوجی (تخصص: کوالٹی کنٹرول اور HSE)",
          "التقنية المدنية (تخصص ضبط الجودة والصحة والسلامة والبيئة)"
        ),
        t("Civil Technology (with specialization in Quantity Survey)", "سول ٹیکنالوجی (تخصص: کوانٹیٹی سروے)", "التقنية المدنية (تخصص حصر الكميات)"),
        t("Land & Mine Surveying Technology", "لینڈ اینڈ مائن سروئینگ ٹیکنالوجی", "تقنية مساحة الأراضي والمناجم"),
        t("Architecture Technology", "آرکیٹیکچر ٹیکنالوجی", "تقنية العمارة"),
      ]),
      ...inGroup("dae-mechanical", [
        t("Mechanical Technology", "مکینیکل ٹیکنالوجی", "التقنية الميكانيكية"),
        t(
          "Mechanical Technology (Power) with specialization in Auto & Farm Machinery Technology",
          "مکینیکل ٹیکنالوجی (پاور) — تخصص: آٹو اینڈ فارم مشینری ٹیکنالوجی",
          "التقنية الميكانيكية (القوى) — تخصص تقنية السيارات والآلات الزراعية"
        ),
        t(
          "Mechanical Technology (Power) with specialization in Automobile & Diesel Technology",
          "مکینیکل ٹیکنالوجی (پاور) — تخصص: آٹوموبائل اینڈ ڈیزل ٹیکنالوجی",
          "التقنية الميكانيكية (القوى) — تخصص تقنية السيارات والديزل"
        ),
        t(
          "Mechanical Technology (Production) with specialization in Foundry and Pattern Making Technology",
          "مکینیکل ٹیکنالوجی (پروڈکشن) — تخصص: فاؤنڈری اینڈ پیٹرن میکنگ ٹیکنالوجی",
          "التقنية الميكانيكية (الإنتاج) — تخصص تقنية سباكة المعادن وصناعة النماذج"
        ),
        t(
          "Mechanical Technology (Production) with specialization in Metallurgy and Welding Technology",
          "مکینیکل ٹیکنالوجی (پروڈکشن) — تخصص: میٹالرجی اینڈ ویلڈنگ ٹیکنالوجی",
          "التقنية الميكانيكية (الإنتاج) — تخصص تقنية علم المعادن واللحام"
        ),
        t(
          "Mechanical Technology with specialization in Cast Metals and Foundry Technology",
          "مکینیکل ٹیکنالوجی — تخصص: کاسٹ میٹلز اینڈ فاؤنڈری ٹیکنالوجی",
          "التقنية الميكانيكية — تخصص تقنية المعادن المصبوبة والمسابك"
        ),
        t(
          "Mechanical Technology with specialization in Heat Ventilation, Air Conditioning & Refrigeration Technology",
          "مکینیکل ٹیکنالوجی — تخصص: ہیٹ وینٹیلیشن، ایئر کنڈیشننگ اینڈ ریفریجریشن ٹیکنالوجی",
          "التقنية الميكانيكية — تخصص تقنية التدفئة والتهوية وتكييف الهواء والتبريد"
        ),
        t("Mechanical Technology with specialization in Mining", "مکینیکل ٹیکنالوجی — تخصص: مائننگ", "التقنية الميكانيكية — تخصص التعدين"),
        t(
          "Mechanical Technology with specialization in Precision Mechanical and Instrument Technology",
          "مکینیکل ٹیکنالوجی — تخصص: پریسیژن مکینیکل اینڈ انسٹرومنٹ ٹیکنالوجی",
          "التقنية الميكانيكية — تخصص تقنية الميكانيكا الدقيقة والأجهزة"
        ),
        t(
          "Mechanical Technology (with specialization in Construction Machinery Technology)",
          "مکینیکل ٹیکنالوجی (تخصص: کنسٹرکشن مشینری ٹیکنالوجی)",
          "التقنية الميكانيكية (تخصص تقنية آليات الإنشاءات)"
        ),
      ]),
      ...inGroup("dae-mining", [
        t("Mine Supervisors & Mine Technicians Technology", "مائن سپروائزرز اینڈ مائن ٹیکنیشنز ٹیکنالوجی", "تقنية مشرفي وفنيي المناجم"),
        t("Mining Technology", "مائننگ ٹیکنالوجی", "تقنية التعدين"),
      ]),
      ...inGroup("dae-electrical", [
        t("Electrical Technology", "الیکٹریکل ٹیکنالوجی", "التقنية الكهربائية"),
        t("Electrical Technology with specialization in Mining", "الیکٹریکل ٹیکنالوجی — تخصص: مائننگ", "التقنية الكهربائية — تخصص التعدين"),
        t("Power Technology", "پاور ٹیکنالوجی", "تقنية القوى الكهربائية"),
      ]),
      ...inGroup("dae-electronics", [
        t("Electronics Technology", "الیکٹرانکس ٹیکنالوجی", "تقنية الإلكترونيات"),
        t("Telecommunication Technology", "ٹیلی کمیونیکیشن ٹیکنالوجی", "تقنية الاتصالات"),
        t("Avionics Technology", "ایویانکس ٹیکنالوجی", "تقنية إلكترونيات الطيران"),
        t("Instrumentation Technology", "انسٹرومنٹیشن ٹیکنالوجی", "تقنية الأجهزة والقياس"),
      ]),
      ...inGroup("dae-computer", [
        t("Computer Information Technology", "کمپیوٹر انفارمیشن ٹیکنالوجی", "تقنية معلومات الحاسوب"),
        t("Computer Engineering Technology", "کمپیوٹر انجینئرنگ ٹیکنالوجی", "تقنية هندسة الحاسوب"),
        t("Information and Communication Technology", "انفارمیشن اینڈ کمیونیکیشن ٹیکنالوجی", "تقنية المعلومات والاتصالات"),
      ]),
      ...inGroup("dae-chemical", [
        t("Chemical Technology", "کیمیکل ٹیکنالوجی", "التقنية الكيميائية"),
        t("Chemical Technology with specialization in Sugar Technology", "کیمیکل ٹیکنالوجی — تخصص: شوگر ٹیکنالوجی", "التقنية الكيميائية — تخصص تقنية السكر"),
        t("Chemical Technology with specialization in Pharmaceutical", "کیمیکل ٹیکنالوجی — تخصص: فارماسیوٹیکل", "التقنية الكيميائية — تخصص الصناعات الدوائية"),
        t("Petrochemical Technology", "پیٹروکیمیکل ٹیکنالوجی", "تقنية البتروكيماويات"),
        t("Petroleum Technology", "پیٹرولیم ٹیکنالوجی", "تقنية البترول"),
      ]),
      ...inGroup("dae-biomedical", [
        t("Bio-Medical Technology", "بائیو میڈیکل ٹیکنالوجی", "تقنية الأجهزة الطبية الحيوية"),
        t("Critical Health Care Technology", "کریٹیکل ہیلتھ کیئر ٹیکنالوجی", "تقنية الرعاية الصحية الحرجة"),
      ]),
      ...inGroup("dae-environment", [t("Environmental Technology", "انوائرمنٹل ٹیکنالوجی", "تقنية البيئة")]),
      ...inGroup("dae-textile", [
        t("Footwear Technology", "فٹ ویئر ٹیکنالوجی", "تقنية صناعة الأحذية"),
        t("Leather Technology", "لیدر ٹیکنالوجی", "تقنية الجلود"),
        t("Garment Technology", "گارمنٹ ٹیکنالوجی", "تقنية الملابس الجاهزة"),
        t("Textile Dyeing and Printing Technology", "ٹیکسٹائل ڈائنگ اینڈ پرنٹنگ ٹیکنالوجی", "تقنية صباغة وطباعة المنسوجات"),
        t("Textile Spinning Technology", "ٹیکسٹائل اسپننگ ٹیکنالوجی", "تقنية غزل المنسوجات"),
        t("Textile Weaving Technology", "ٹیکسٹائل ویونگ ٹیکنالوجی", "تقنية نسج المنسوجات"),
      ]),
      ...inGroup("dae-other", [
        t("Automation Technology", "آٹومیشن ٹیکنالوجی", "تقنية الأتمتة"),
        t(
          "Industrial Production (with specialization in Quality Control and HSE)",
          "انڈسٹریل پروڈکشن (تخصص: کوالٹی کنٹرول اور HSE)",
          "الإنتاج الصناعي (تخصص ضبط الجودة والصحة والسلامة والبيئة)"
        ),
        t("Dies & Mould Technology", "ڈائیز اینڈ مولڈ ٹیکنالوجی", "تقنية القوالب والإسطمبات"),
        t("Drilling and Drilling Fluids Technology", "ڈرلنگ اینڈ ڈرلنگ فلوئڈز ٹیکنالوجی", "تقنية الحفر وسوائل الحفر"),
        t("Food Processing and Preservation Technology", "فوڈ پروسیسنگ اینڈ پریزرویشن ٹیکنالوجی", "تقنية تصنيع وحفظ الأغذية"),
        t("Food Technology", "فوڈ ٹیکنالوجی", "تقنية الأغذية"),
        t("Glass Ceramics and Pottery Development Technology", "گلاس، سرامکس اینڈ پاٹری ڈویلپمنٹ ٹیکنالوجی", "تقنية تطوير الزجاج والخزف والفخار"),
        t("Printing and Graphic Arts Technology", "پرنٹنگ اینڈ گرافک آرٹس ٹیکنالوجی", "تقنية الطباعة والفنون الجرافيكية"),
        t("Geographic Information System (GIS) Technology", "جیوگرافک انفارمیشن سسٹم (GIS) ٹیکنالوجی", "تقنية نظم المعلومات الجغرافية (GIS)"),
        t("Woodworking and Carpentry", "ووڈ ورکنگ اینڈ کارپینٹری", "أعمال الخشب والنجارة"),
        t("Fiber Technology", "فائبر ٹیکنالوجی", "تقنية الألياف"),
        t("Furniture Design & Technology", "فرنیچر ڈیزائن اینڈ ٹیکنالوجی", "تصميم وتقنية الأثاث"),
        t("Agriculture Technology", "ایگریکلچر ٹیکنالوجی", "التقنية الزراعية"),
      ]),
    ],
  },
  {
    key: "dba",
    source: "bbte",
    field: "technical",
    en: "Diploma in Business Administration",
    ur: "ڈپلومہ اِن بزنس ایڈمنسٹریشن",
    ar: "دبلوم إدارة الأعمال",
    trades: [
      t("Business Administration", "بزنس ایڈمنسٹریشن", "إدارة الأعمال"),
      t("Business Development", "بزنس ڈویلپمنٹ", "تطوير الأعمال"),
      t("Sales and Marketing", "سیلز اینڈ مارکیٹنگ", "المبيعات والتسويق"),
      t("Accounting and Finance", "اکاؤنٹنگ اینڈ فنانس", "المحاسبة والمالية"),
      t("Banking and Finance", "بینکنگ اینڈ فنانس", "المصارف والمالية"),
      t("Project Management", "پراجیکٹ مینجمنٹ", "إدارة المشاريع"),
      t("Operations Management", "آپریشنز مینجمنٹ", "إدارة العمليات"),
      t("Hospitality and Tourism Management", "ہاسپٹیلٹی اینڈ ٹورازم مینجمنٹ", "إدارة الضيافة والسياحة"),
      t("International Business Management", "انٹرنیشنل بزنس مینجمنٹ", "إدارة الأعمال الدولية"),
      t("Human Resource Management", "ہیومن ریسورس مینجمنٹ", "إدارة الموارد البشرية"),
    ],
  },
  {
    key: "dcom",
    source: "bbte",
    field: "technical",
    en: "Diploma in Commerce",
    ur: "ڈپلومہ اِن کامرس",
    ar: "دبلوم التجارة",
    trades: [
      t("Accounting", "اکاؤنٹنگ", "المحاسبة"),
      t("Small Business Management", "اسمال بزنس مینجمنٹ", "إدارة المشاريع الصغيرة"),
      // Board ki website par "Business Developmal Marketing" (likhai ki ghalti).
      t("Business Development and Marketing", "بزنس ڈویلپمنٹ اینڈ مارکیٹنگ", "تطوير الأعمال والتسويق"),
      t("Event Management", "ایونٹ مینجمنٹ", "إدارة الفعاليات"),
      t("Supply Chain Management", "سپلائی چین مینجمنٹ", "إدارة سلسلة الإمداد"),
      t("Retail Management", "ریٹیل مینجمنٹ", "إدارة تجارة التجزئة"),
      t("Hotel Management", "ہوٹل مینجمنٹ", "إدارة الفنادق"),
      t("Tourism Management", "ٹورازم مینجمنٹ", "إدارة السياحة"),
      t("International Trade", "انٹرنیشنل ٹریڈ", "التجارة الدولية"),
    ],
  },
  {
    key: "advance-diploma",
    source: "bbte",
    field: "technical",
    en: "Advance Diploma",
    ur: "ایڈوانس ڈپلومہ",
    ar: "الدبلوم المتقدم",
    match: ["Advanced Diploma"],
    trades: [
      ...inGroup("adv-culinary", [
        t("Culinary Arts", "کلنری آرٹس", "فنون الطهي"),
        t("Baking & Patisserie", "بیکنگ اینڈ پیٹسری", "الخبز والحلويات"),
        t("Food and Beverage Management", "فوڈ اینڈ بیوریج مینجمنٹ", "إدارة الأغذية والمشروبات"),
        t("Resort Management", "ریزورٹ مینجمنٹ", "إدارة المنتجعات"),
        t("Front Office Management", "فرنٹ آفس مینجمنٹ", "إدارة المكاتب الأمامية"),
        t("Restaurant Management", "ریسٹورنٹ مینجمنٹ", "إدارة المطاعم"),
      ]),
      ...inGroup("adv-it", [
        t("Computer Information Technology", "کمپیوٹر انفارمیشن ٹیکنالوجی", "تقنية معلومات الحاسوب"),
        t("Management Information System (MIS)", "مینجمنٹ انفارمیشن سسٹم (MIS)", "نظم المعلومات الإدارية (MIS)"),
        t("Office Automation", "آفس آٹومیشن", "أتمتة المكاتب"),
        t("Web Development", "ویب ڈویلپمنٹ", "تطوير الويب"),
        t("Application Development", "ایپلیکیشن ڈویلپمنٹ", "تطوير التطبيقات"),
        t("Database Management", "ڈیٹا بیس مینجمنٹ", "إدارة قواعد البيانات"),
        t("Multimedia and Animation", "ملٹی میڈیا اینڈ اینیمیشن", "الوسائط المتعددة والرسوم المتحركة"),
        t("Cloud Computing", "کلاؤڈ کمپیوٹنگ", "الحوسبة السحابية"),
        t("Cyber Security", "سائبر سیکیورٹی", "الأمن السيبراني"),
        t("Information Security", "انفارمیشن سیکیورٹی", "أمن المعلومات"),
      ]),
      ...inGroup("adv-engineering", [
        t("Civil Technology", "سول ٹیکنالوجی", "التقنية المدنية"),
        t("Mechanical Technology", "مکینیکل ٹیکنالوجی", "التقنية الميكانيكية"),
        t("Electrical Technology", "الیکٹریکل ٹیکنالوجی", "التقنية الكهربائية"),
        t("Electronics Technology", "الیکٹرانکس ٹیکنالوجی", "تقنية الإلكترونيات"),
        t("Chemical Technology", "کیمیکل ٹیکنالوجی", "التقنية الكيميائية"),
        t("Architecture Technology", "آرکیٹیکچر ٹیکنالوجی", "تقنية العمارة"),
        t("Mechatronics", "میکاٹرونکس", "الميكاترونكس"),
        t("Industrial Automation", "انڈسٹریل آٹومیشن", "الأتمتة الصناعية"),
        t("Instrumentation and Control Technology", "انسٹرومنٹیشن اینڈ کنٹرول ٹیکنالوجی", "تقنية الأجهزة والتحكم"),
        t("Welding Technology", "ویلڈنگ ٹیکنالوجی", "تقنية اللحام"),
        t("Carpentry", "کارپینٹری", "النجارة"),
        t("Plumbing and Pipefitting", "پلمبنگ اینڈ پائپ فٹنگ", "السباكة وتركيب الأنابيب"),
        t("Refrigeration and Air Conditioning", "ریفریجریشن اینڈ ایئر کنڈیشننگ", "التبريد وتكييف الهواء"),
        t("Fiber Technology", "فائبر ٹیکنالوجی", "تقنية الألياف"),
      ]),
      ...inGroup("adv-design", [
        t("Textile Designing", "ٹیکسٹائل ڈیزائننگ", "تصميم المنسوجات"),
        t("Graphic Design", "گرافک ڈیزائن", "التصميم الجرافيكي"),
        t("Fashion Designing", "فیشن ڈیزائننگ", "تصميم الأزياء"),
        t("Interior Design", "انٹیریئر ڈیزائن", "التصميم الداخلي"),
        t("Jewelry Design", "جیولری ڈیزائن", "تصميم المجوهرات"),
        t("Photography", "فوٹوگرافی", "التصوير الفوتوغرافي"),
        t("Fine Arts", "فائن آرٹس", "الفنون الجميلة"),
        t("Landscape Design", "لینڈ اسکیپ ڈیزائن", "تصميم الحدائق والمناظر الطبيعية"),
        t("Civil Draftsman", "سول ڈرافٹس مین", "رسّام هندسي مدني"),
      ]),
      ...inGroup("adv-health", [
        t("Health and Physical Education", "ہیلتھ اینڈ فزیکل ایجوکیشن", "الصحة والتربية البدنية"),
        t("Sports and Fitness Training", "اسپورٹس اینڈ فٹنس ٹریننگ", "التدريب الرياضي واللياقة البدنية"),
        t("Dietetics and Nutrition", "ڈائیٹیٹکس اینڈ نیوٹریشن", "علم الحميات والتغذية"),
        t("Beautician and Cosmetology", "بیوٹیشن اینڈ کاسمیٹولوجی", "التجميل وعلم التجميل"),
        t("Personal Grooming", "پرسنل گرومنگ", "العناية بالمظهر الشخصي"),
      ]),
      ...inGroup("adv-aviation", [
        t("Airport Operations", "ایئرپورٹ آپریشنز", "عمليات المطارات"),
        t("Airline Ticketing and Reservation", "ایئرلائن ٹکٹنگ اینڈ ریزرویشن", "حجز وتذاكر الطيران"),
        t("Air Hospitality", "ایئر ہاسپٹیلٹی", "الضيافة الجوية"),
      ]),
      ...inGroup("adv-social", [
        t("Special Education", "اسپیشل ایجوکیشن", "التربية الخاصة"),
        t("Early Childhood Education", "ارلی چائلڈ ہُڈ ایجوکیشن", "تعليم الطفولة المبكرة"),
        t("Mass Communication", "ماس کمیونیکیشن", "الإعلام والاتصال الجماهيري"),
        t("Development and Social Work", "ڈویلپمنٹ اینڈ سوشل ورک", "التنمية والعمل الاجتماعي"),
        t("Criminology", "کرمنالوجی", "علم الجريمة"),
      ]),
      ...inGroup("adv-other", [
        t("Call Center Management", "کال سینٹر مینجمنٹ", "إدارة مراكز الاتصال"),
        t("Customer Service Management", "کسٹمر سروس مینجمنٹ", "إدارة خدمة العملاء"),
        t("Multimedia Production", "ملٹی میڈیا پروڈکشن", "إنتاج الوسائط المتعددة"),
      ]),
    ],
  },
  {
    key: "professional-diploma",
    source: "bbte",
    field: "technical",
    en: "Professional Diploma",
    ur: "پروفیشنل ڈپلومہ",
    ar: "الدبلوم المهني",
    trades: [
      ...inGroup("pro-technical", [
        t("Computer Hardware", "کمپیوٹر ہارڈویئر", "عتاد الحاسوب"),
        t("Land Surveying", "لینڈ سروئینگ", "مساحة الأراضي"),
        t("Quantity Surveyor", "کوانٹیٹی سرویئر", "حاصر كميات"),
        t("Electrician", "الیکٹریشن", "كهربائي"),
        t("Pipe Fitter", "پائپ فٹر", "فني تركيب الأنابيب"),
        t("RAC Technician", "RAC ٹیکنیشن", "فني تبريد وتكييف (RAC)"),
        t("Woodworking", "ووڈ ورکنگ", "أعمال الخشب"),
        t("Solar Power Technician", "سولر پاور ٹیکنیشن", "فني الطاقة الشمسية"),
        t("CAD (Electrical)", "CAD (الیکٹریکل)", "CAD (كهربائي)"),
        t("AutoCAD Drafting", "آٹو کیڈ ڈرافٹنگ", "الرسم الهندسي بأوتوكاد"),
        t("CAD and CAM", "CAD اینڈ CAM", "CAD و CAM"),
        t("CAD (Mechanical)", "CAD (مکینیکل)", "CAD (ميكانيكي)"),
        t("CAD (Architectural)", "CAD (آرکیٹیکچرل)", "CAD (معماري)"),
        t("CAD (Civil)", "CAD (سول)", "CAD (مدني)"),
      ]),
      ...inGroup("pro-textile", [
        t("Dress Making", "ڈریس میکنگ", "تفصيل الملابس"),
        t("Textile Printing", "ٹیکسٹائل پرنٹنگ", "طباعة المنسوجات"),
        t("Textile Finishing", "ٹیکسٹائل فنشنگ", "تجهيز المنسوجات"),
        t("Textile Spinning", "ٹیکسٹائل اسپننگ", "غزل المنسوجات"),
        t("Textile Weaving", "ٹیکسٹائل ویونگ", "نسج المنسوجات"),
        t("Shoe Making", "شو میکنگ", "صناعة الأحذية"),
        t("Handicrafts and Stitching", "ہینڈی کرافٹس اینڈ اسٹچنگ", "الحرف اليدوية والخياطة"),
        t("Embroidery", "ایمبرائیڈری", "التطريز"),
        t("Tailoring (Western)", "ٹیلرنگ (ویسٹرن)", "الخياطة (غربي)"),
        t("Tailoring (Ladies)", "ٹیلرنگ (لیڈیز)", "الخياطة (نسائي)"),
        t("Tailoring (Gents)", "ٹیلرنگ (جینٹس)", "الخياطة (رجالي)"),
      ]),
      ...inGroup("pro-teacher", [
        t("Vocational Teacher Training", "ووکیشنل ٹیچر ٹریننگ", "تدريب المعلمين المهنيين"),
        t("Vocational Teacher Development (Beautician)", "ووکیشنل ٹیچر ڈویلپمنٹ (بیوٹیشن)", "تطوير المعلمين المهنيين (التجميل)"),
        t(
          "Vocational Teacher Development (Clothing & Fashion Design)",
          "ووکیشنل ٹیچر ڈویلپمنٹ (کلودنگ اینڈ فیشن ڈیزائن)",
          "تطوير المعلمين المهنيين (الملابس وتصميم الأزياء)"
        ),
      ]),
      ...inGroup("pro-beauty", [
        t("Skin & Beauty Therapy", "اسکن اینڈ بیوٹی تھراپی", "العناية بالبشرة والعلاج التجميلي"),
        t("Cosmetology", "کاسمیٹولوجی", "علم التجميل"),
        t("Makeup Artistry", "میک اپ آرٹسٹری", "فن المكياج"),
        t("Hair Dressing", "ہیئر ڈریسنگ", "تصفيف الشعر"),
        t("Advanced Skincare", "ایڈوانسڈ اسکن کیئر", "العناية المتقدمة بالبشرة"),
      ]),
      ...inGroup("pro-business", [
        t("Guest Relations", "گیسٹ ریلیشنز", "علاقات الضيوف"),
        t("Front Desk", "فرنٹ ڈیسک", "مكتب الاستقبال"),
        t("Customer Sales Representative", "کسٹمر سیلز ریپریزنٹیٹو", "مندوب مبيعات العملاء"),
        t("Social Media Marketing", "سوشل میڈیا مارکیٹنگ", "التسويق عبر وسائل التواصل الاجتماعي"),
        t("Computer Operator", "کمپیوٹر آپریٹر", "مشغّل حاسوب"),
        t("Office Record Keeping", "آفس ریکارڈ کیپنگ", "حفظ السجلات المكتبية"),
      ]),
    ],
  },
  {
    key: "dit",
    source: "bbte",
    field: "technical",
    en: "Diploma in Information Technology (DIT)",
    ur: "ڈپلومہ اِن انفارمیشن ٹیکنالوجی (DIT)",
    ar: "دبلوم تقنية المعلومات (DIT)",
    // Board ne is category ke neeche alag disciplines nahi likhe — ek hi program.
    trades: [t("Information Technology", "انفارمیشن ٹیکنالوجی", "تقنية المعلومات")],
  },
  {
    key: "hnd",
    source: "bbte",
    field: "technical",
    en: "Higher National Diploma (HND)",
    ur: "ہائر نیشنل ڈپلومہ (HND)",
    ar: "الدبلوم الوطني العالي (HND)",
    trades: [
      t("Civil Engineering", "سول انجینئرنگ", "الهندسة المدنية"),
      t("Construction Management", "کنسٹرکشن مینجمنٹ", "إدارة الإنشاءات"),
      t("Land & Mine Surveying", "لینڈ اینڈ مائن سروئینگ", "مساحة الأراضي والمناجم"),
      t("Mechanical Engineering", "مکینیکل انجینئرنگ", "الهندسة الميكانيكية"),
      t("Electrical Engineering", "الیکٹریکل انجینئرنگ", "الهندسة الكهربائية"),
      t("Electronics Engineering", "الیکٹرانکس انجینئرنگ", "هندسة الإلكترونيات"),
      t("Mining Engineering", "مائننگ انجینئرنگ", "هندسة التعدين"),
      t("Telecommunication Engineering", "ٹیلی کمیونیکیشن انجینئرنگ", "هندسة الاتصالات"),
      t("Avionics Engineering", "ایویانکس انجینئرنگ", "هندسة إلكترونيات الطيران"),
      t("Instrumentation Engineering", "انسٹرومنٹیشن انجینئرنگ", "هندسة الأجهزة والقياس"),
      t("Software Engineering", "سافٹ ویئر انجینئرنگ", "هندسة البرمجيات"),
      t("Computer Engineering", "کمپیوٹر انجینئرنگ", "هندسة الحاسوب"),
      t("Computing and Programming", "کمپیوٹنگ اینڈ پروگرامنگ", "الحوسبة والبرمجة"),
      t("Chemical Engineering", "کیمیکل انجینئرنگ", "الهندسة الكيميائية"),
      t("Agriculture Engineering", "ایگریکلچر انجینئرنگ", "الهندسة الزراعية"),
      t("Architecture & Design", "آرکیٹیکچر اینڈ ڈیزائن", "العمارة والتصميم"),
      t("Petroleum Engineering", "پیٹرولیم انجینئرنگ", "هندسة البترول"),
      t("Bio-Medical Engineering", "بائیو میڈیکل انجینئرنگ", "الهندسة الطبية الحيوية"),
      t("Environmental Engineering", "انوائرمنٹل انجینئرنگ", "الهندسة البيئية"),
      t("Food Technology", "فوڈ ٹیکنالوجی", "تقنية الأغذية"),
      t("Furniture Design & Technology", "فرنیچر ڈیزائن اینڈ ٹیکنالوجی", "تصميم وتقنية الأثاث"),
      t("Automation Engineering", "آٹومیشن انجینئرنگ", "هندسة الأتمتة"),
      t("Machine Learning", "مشین لرننگ", "تعلّم الآلة"),
      t("Artificial Intelligence", "آرٹیفیشل انٹیلیجنس", "الذكاء الاصطناعي"),
      t("Business Administration", "بزنس ایڈمنسٹریشن", "إدارة الأعمال"),
      t("Business Leadership", "بزنس لیڈرشپ", "قيادة الأعمال"),
      t("Business Development", "بزنس ڈویلپمنٹ", "تطوير الأعمال"),
      t("Sales and Marketing Management", "سیلز اینڈ مارکیٹنگ مینجمنٹ", "إدارة المبيعات والتسويق"),
      t("E-Commerce and Digital Marketing", "ای کامرس اینڈ ڈیجیٹل مارکیٹنگ", "التجارة الإلكترونية والتسويق الرقمي"),
      t("Advertising and Public Relations", "ایڈورٹائزنگ اینڈ پبلک ریلیشنز", "الإعلان والعلاقات العامة"),
      t("Media Production", "میڈیا پروڈکشن", "الإنتاج الإعلامي"),
      t("Human Resource Management", "ہیومن ریسورس مینجمنٹ", "إدارة الموارد البشرية"),
      t("Project Management", "پراجیکٹ مینجمنٹ", "إدارة المشاريع"),
      t("Financial Management", "فنانشل مینجمنٹ", "الإدارة المالية"),
      t("Accounting and Finance", "اکاؤنٹنگ اینڈ فنانس", "المحاسبة والمالية"),
      t("Banking and Finance", "بینکنگ اینڈ فنانس", "المصارف والمالية"),
      t("Taxation and Accounting", "ٹیکسیشن اینڈ اکاؤنٹنگ", "الضرائب والمحاسبة"),
      t("Insurance and Risk Management", "انشورنس اینڈ رسک مینجمنٹ", "التأمين وإدارة المخاطر"),
      t("Entrepreneurship", "انٹرپرینیورشپ", "ريادة الأعمال"),
      t("International Business Management", "انٹرنیشنل بزنس مینجمنٹ", "إدارة الأعمال الدولية"),
      t("Supply Chain Management", "سپلائی چین مینجمنٹ", "إدارة سلسلة الإمداد"),
      t("Operations Management", "آپریشنز مینجمنٹ", "إدارة العمليات"),
      t("Retail Management", "ریٹیل مینجمنٹ", "إدارة تجارة التجزئة"),
      t("Tourism and Hospitality Management", "ٹورازم اینڈ ہاسپٹیلٹی مینجمنٹ", "إدارة السياحة والضيافة"),
      t("Fashion Design", "فیشن ڈیزائن", "تصميم الأزياء"),
      t("Architecture and Interior Design", "آرکیٹیکچر اینڈ انٹیریئر ڈیزائن", "العمارة والتصميم الداخلي"),
      t("HealthCare Management", "ہیلتھ کیئر مینجمنٹ", "إدارة الرعاية الصحية"),
      t("Renewable Energy Engineering", "رینیوایبل انرجی انجینئرنگ", "هندسة الطاقة المتجددة"),
      t("Journalism", "جرنلزم", "الصحافة"),
      t("Physical Education and Sports", "فزیکل ایجوکیشن اینڈ اسپورٹس", "التربية البدنية والرياضة"),
    ],
  },
  {
    key: "hse",
    source: "bbte",
    field: "technical",
    en: "Health, Safety and Environment",
    ur: "ہیلتھ، سیفٹی اینڈ انوائرمنٹ",
    ar: "الصحة والسلامة والبيئة",
    trades: [
      t("Certificate in Occupational Health and Safety (6 Months)", "سرٹیفکیٹ اِن آکوپیشنل ہیلتھ اینڈ سیفٹی (6 ماہ)", "شهادة في الصحة والسلامة المهنية (6 أشهر)"),
      t(
        "Certificate in Health and Safety Management for Construction (6 Months)",
        "سرٹیفکیٹ اِن ہیلتھ اینڈ سیفٹی مینجمنٹ فار کنسٹرکشن (6 ماہ)",
        "شهادة في إدارة الصحة والسلامة في الإنشاءات (6 أشهر)"
      ),
      t(
        "Certificate in Fire Safety and Risk Management (6 Months)",
        "سرٹیفکیٹ اِن فائر سیفٹی اینڈ رسک مینجمنٹ (6 ماہ)",
        "شهادة في السلامة من الحرائق وإدارة المخاطر (6 أشهر)"
      ),
      t("HSE Certificate in Process Safety Management (6 Months)", "HSE سرٹیفکیٹ اِن پروسیس سیفٹی مینجمنٹ (6 ماہ)", "شهادة HSE في إدارة سلامة العمليات (6 أشهر)"),
      t(
        "HSE Certificate in Hazardous Materials Management (6 Months)",
        "HSE سرٹیفکیٹ اِن ہیزرڈس میٹیریلز مینجمنٹ (6 ماہ)",
        "شهادة HSE في إدارة المواد الخطرة (6 أشهر)"
      ),
      t("HSE Certificate in Mining Management (6 Months)", "HSE سرٹیفکیٹ اِن مائننگ مینجمنٹ (6 ماہ)", "شهادة HSE في إدارة التعدين (6 أشهر)"),
      t(
        "HSE Certificate in Emergency Response and Crisis Management (6 Months)",
        "HSE سرٹیفکیٹ اِن ایمرجنسی رسپانس اینڈ کرائسس مینجمنٹ (6 ماہ)",
        "شهادة HSE في الاستجابة للطوارئ وإدارة الأزمات (6 أشهر)"
      ),
      t(
        "HSE Certificate in Manual Handling Risk Assessment (6 Months)",
        "HSE سرٹیفکیٹ اِن مینوئل ہینڈلنگ رسک اسیسمنٹ (6 ماہ)",
        "شهادة HSE في تقييم مخاطر المناولة اليدوية (6 أشهر)"
      ),
      t("HSE Certificate in Managing Stress at Work (6 Months)", "HSE سرٹیفکیٹ اِن مینیجنگ اسٹریس ایٹ ورک (6 ماہ)", "شهادة HSE في إدارة ضغوط العمل (6 أشهر)"),
      t(
        "Technical Certificate in Oil and Gas Operational Safety (6 Months)",
        "ٹیکنیکل سرٹیفکیٹ اِن آئل اینڈ گیس آپریشنل سیفٹی (6 ماہ)",
        "الشهادة التقنية في السلامة التشغيلية للنفط والغاز (6 أشهر)"
      ),
      t("Environmental Management Certificate (6 Months)", "انوائرمنٹل مینجمنٹ سرٹیفکیٹ (6 ماہ)", "شهادة الإدارة البيئية (6 أشهر)"),
      t("Certificate in Fire Safety (6 Months)", "سرٹیفکیٹ اِن فائر سیفٹی (6 ماہ)", "شهادة في السلامة من الحرائق (6 أشهر)"),
      t(
        "Certificate in Transportation Safety and Logistics (6 Months)",
        "سرٹیفکیٹ اِن ٹرانسپورٹیشن سیفٹی اینڈ لاجسٹکس (6 ماہ)",
        "شهادة في سلامة النقل والخدمات اللوجستية (6 أشهر)"
      ),
      t(
        "Diploma for Occupational Health and Safety Management Professionals (1 Year)",
        "ڈپلومہ فار آکوپیشنل ہیلتھ اینڈ سیفٹی مینجمنٹ پروفیشنلز (1 سال)",
        "دبلوم محترفي إدارة الصحة والسلامة المهنية (سنة واحدة)"
      ),
      t("Diploma in Environmental Management (1 Year)", "ڈپلومہ اِن انوائرمنٹل مینجمنٹ (1 سال)", "دبلوم الإدارة البيئية (سنة واحدة)"),
      t(
        "Diploma in Health, Safety, and Environmental Management (2 Years)",
        "ڈپلومہ اِن ہیلتھ، سیفٹی اینڈ انوائرمنٹل مینجمنٹ (2 سال)",
        "دبلوم إدارة الصحة والسلامة والبيئة (سنتان)"
      ),
      t("Diploma in Safety and Risk Management (1 Year)", "ڈپلومہ اِن سیفٹی اینڈ رسک مینجمنٹ (1 سال)", "دبلوم السلامة وإدارة المخاطر (سنة واحدة)"),
      t("HSE Diploma for Construction Management (1 Year)", "HSE ڈپلومہ فار کنسٹرکشن مینجمنٹ (1 سال)", "دبلوم HSE لإدارة الإنشاءات (سنة واحدة)"),
      t("Diploma in Food Safety and Hygiene (1 Year)", "ڈپلومہ اِن فوڈ سیفٹی اینڈ ہائیجین (1 سال)", "دبلوم سلامة الأغذية والنظافة الصحية (سنة واحدة)"),
    ],
  },
  {
    key: "post-dae",
    source: "bbte",
    field: "technical",
    en: "Post DAE Diploma",
    ur: "پوسٹ DAE ڈپلومہ",
    ar: "دبلوم ما بعد DAE",
    trades: [
      t("Heat Ventilation, Air Conditioning & Refrigeration", "ہیٹ وینٹیلیشن، ایئر کنڈیشننگ اینڈ ریفریجریشن", "التدفئة والتهوية وتكييف الهواء والتبريد"),
      t("Welding (TIG/MIG)", "ویلڈنگ (TIG/MIG)", "اللحام (TIG/MIG)"),
      t("Architecture & Design", "آرکیٹیکچر اینڈ ڈیزائن", "العمارة والتصميم"),
      t("Structural Design", "اسٹرکچرل ڈیزائن", "التصميم الإنشائي"),
      t("Auto & Farm Machinery", "آٹو اینڈ فارم مشینری", "السيارات والآلات الزراعية"),
      t("Automobile & Diesel", "آٹوموبائل اینڈ ڈیزل", "السيارات والديزل"),
      t("Foundry and Pattern Making", "فاؤنڈری اینڈ پیٹرن میکنگ", "سباكة المعادن وصناعة النماذج"),
      t("Metallurgy and Welding", "میٹالرجی اینڈ ویلڈنگ", "علم المعادن واللحام"),
      t("Cast Metals and Foundry", "کاسٹ میٹلز اینڈ فاؤنڈری", "المعادن المصبوبة والمسابك"),
      t("Precision Mechanical and Instrumentation", "پریسیژن مکینیکل اینڈ انسٹرومنٹیشن", "الميكانيكا الدقيقة والأجهزة"),
      t("Dies & Mould", "ڈائیز اینڈ مولڈ", "القوالب والإسطمبات"),
      t("Drilling and Extractions", "ڈرلنگ اینڈ ایکسٹریکشنز", "الحفر والاستخراج"),
      t("Mining Technicians", "مائننگ ٹیکنیشنز", "فنيو التعدين"),
      t("Mining Management", "مائننگ مینجمنٹ", "إدارة التعدين"),
      t("Woodworking and Carpentry", "ووڈ ورکنگ اینڈ کارپینٹری", "أعمال الخشب والنجارة"),
      t("High Power Technicians", "ہائی پاور ٹیکنیشنز", "فنيو القدرة العالية"),
      t("Telecom Routing and Switching", "ٹیلی کام روٹنگ اینڈ سوئچنگ", "التوجيه والتحويل في الاتصالات"),
      t("Bio-Medical Technicians", "بائیو میڈیکل ٹیکنیشنز", "فنيو الأجهزة الطبية الحيوية"),
      t("Critical Health Care", "کریٹیکل ہیلتھ کیئر", "الرعاية الصحية الحرجة"),
      t("Innovative Furniture Designing", "انوویٹو فرنیچر ڈیزائننگ", "التصميم المبتكر للأثاث"),
    ],
  },
  // ── BMFQ (medical) ──────────────────────────────────────────────────────────
  {
    key: "medical-2y",
    source: "bmfq",
    field: "medical",
    en: "Medical Diploma (Two Years)",
    ur: "میڈیکل ڈپلومہ (دو سالہ)",
    ar: "الدبلوم الطبي (سنتان)",
    trades: [
      med("Cardiac Technician", "کارڈیک ٹیکنیشن", "فني القلب"),
      med("Dispenser", "ڈسپنسر", "مساعد صيدلي (Dispenser)"),
      med("Bio-Medical Technician", "بائیو میڈیکل ٹیکنیشن", "فني الأجهزة الطبية الحيوية"),
      med("Public Health Technician", "پبلک ہیلتھ ٹیکنیشن", "فني الصحة العامة"),
      med("Medical Laboratory Technician", "میڈیکل لیبارٹری ٹیکنیشن", "فني المختبرات الطبية"),
      med("Medical Assistant", "میڈیکل اسسٹنٹ", "مساعد طبي"),
      med("Ultrasound Technician", "الٹراساؤنڈ ٹیکنیشن", "فني الموجات فوق الصوتية"),
      med("Orthopedic Technician", "آرتھوپیڈک ٹیکنیشن", "فني العظام"),
      med("Medical Record Technician", "میڈیکل ریکارڈ ٹیکنیشن", "فني السجلات الطبية"),
      med("Health Technician", "ہیلتھ ٹیکنیشن", "فني صحي"),
      med("Radiography & Imaging Technician", "ریڈیوگرافی اینڈ امیجنگ ٹیکنیشن", "فني الأشعة والتصوير الطبي"),
      med("Operation Theater Technician", "آپریشن تھیٹر ٹیکنیشن", "فني غرفة العمليات"),
      med("Radiotherapy Technician", "ریڈیوتھراپی ٹیکنیشن", "فني العلاج الإشعاعي"),
      med("Physiotherapy Technician", "فزیوتھراپی ٹیکنیشن", "فني العلاج الطبيعي"),
      med("Ophthalmic Technician", "آفتھلمک ٹیکنیشن", "فني العيون"),
      med("Dental Technician", "ڈینٹل ٹیکنیشن", "فني الأسنان"),
      med("Health Care Administration", "ہیلتھ کیئر ایڈمنسٹریشن", "إدارة الرعاية الصحية"),
      med("Health Care Assistant", "ہیلتھ کیئر اسسٹنٹ", "مساعد رعاية صحية"),
      med("Nutrition & Dietetic Technician", "نیوٹریشن اینڈ ڈائیٹیٹک ٹیکنیشن", "فني التغذية والحميات"),
      med("Podiatric Medicine Technician", "پوڈیاٹرک میڈیسن ٹیکنیشن", "فني طب القدم"),
      med("Psychology and Counseling Therapist", "سائیکالوجی اینڈ کاؤنسلنگ تھراپسٹ", "معالج نفسي ومرشد"),
      med("Hospital Management", "ہاسپٹل مینجمنٹ", "إدارة المستشفيات"),
      med("Aesthetics and Skin Care Technician", "ایستھیٹکس اینڈ اسکن کیئر ٹیکنیشن", "فني التجميل والعناية بالبشرة"),
      med("Dermatology Assistant", "ڈرماٹولوجی اسسٹنٹ", "مساعد أمراض جلدية"),
      med("Emergency Medical Response and Safety Management", "ایمرجنسی میڈیکل رسپانس اینڈ سیفٹی مینجمنٹ", "الاستجابة الطبية الطارئة وإدارة السلامة"),
      med("Pain Management and Rehabilitation Assistant", "پین مینجمنٹ اینڈ ری ہیبلیٹیشن اسسٹنٹ", "مساعد علاج الألم وإعادة التأهيل"),
      med("Surgical Assistant", "سرجیکل اسسٹنٹ", "مساعد جراحي"),
    ],
  },
  {
    key: "medical-1y",
    source: "bmfq",
    field: "medical",
    en: "Medical Diploma (One Year)",
    ur: "میڈیکل ڈپلومہ (ایک سالہ)",
    ar: "الدبلوم الطبي (سنة واحدة)",
    trades: [
      med("Audiology and Speech Technician", "آڈیولوجی اینڈ اسپیچ ٹیکنیشن", "فني السمعيات والتخاطب"),
      med("Blood Banking Technician", "بلڈ بینکنگ ٹیکنیشن", "فني بنك الدم"),
      med("Respiratory Therapy", "ریسپائریٹری تھراپی", "العلاج التنفسي"),
      med("Sports Therapy", "اسپورٹس تھراپی", "العلاج الرياضي"),
      med("Massage & Relaxation Therapy", "مساج اینڈ ریلیکسیشن تھراپی", "العلاج بالتدليك والاسترخاء"),
      med("Renal Dialysis Technician", "رینل ڈائیلیسس ٹیکنیشن", "فني غسيل الكلى"),
      med("Anesthesia Technician", "اینستھیزیا ٹیکنیشن", "فني التخدير"),
      med("Endoscopy Technician", "اینڈوسکوپی ٹیکنیشن", "فني المناظير"),
      med(
        "Centralized Sterilization System Department (CSSD) Technician",
        "سینٹرلائزڈ اسٹرلائزیشن سسٹم ڈیپارٹمنٹ (CSSD) ٹیکنیشن",
        "فني قسم التعقيم المركزي (CSSD)"
      ),
      med("Mortuary Assistant", "مارچری اسسٹنٹ", "مساعد مشرحة"),
      med("Cupping Therapy", "کپنگ تھراپی (حجامہ)", "العلاج بالحجامة"),
      med("Medical Laboratory Assistant", "میڈیکل لیبارٹری اسسٹنٹ", "مساعد مختبر طبي"),
      med("Dental Hygienist", "ڈینٹل ہائیجینسٹ", "أخصائي صحة الأسنان"),
      med("Domestic Healthcare Assistant", "ڈومیسٹک ہیلتھ کیئر اسسٹنٹ", "مساعد رعاية صحية منزلية"),
    ],
  },
];

// Milane ke liye: chhote huroof, sirf huroof / hindse ("Bio-Medical Technician" = "BIO MEDICAL TECHNICIAN").
export function normalizeName(value: string): string {
  return (value || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
}

export function catalogTotals() {
  const trades = CATALOG.reduce((sum, program) => sum + program.trades.length, 0);
  return {
    programs: CATALOG.length,
    trades,
    bbte: CATALOG.filter((program) => program.source === "bbte").reduce((sum, program) => sum + program.trades.length, 0),
    bmfq: CATALOG.filter((program) => program.source === "bmfq").reduce((sum, program) => sum + program.trades.length, 0),
  };
}
