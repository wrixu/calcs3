import type { SubjectDef, UEDef } from '../types';

export const TOTAL_COEFFICIENTS = 17;
export const TOTAL_CREDITS = 30;
export const TOTAL_SUBJECTS = 10;

export const UES: UEDef[] = [
  {
    id: 'uef1',
    code: 'UEF 2.1.1',
    name: {
      fr: 'UE Fondamentale 1',
      ar: 'الوحدة الأساسية 1',
      en: 'Fundamental UE 1',
    },
    coefficient: 5,
    credits: 10,
  },
  {
    id: 'uef2',
    code: 'UEF 2.1.2',
    name: {
      fr: 'UE Fondamentale 2',
      ar: 'الوحدة الأساسية 2',
      en: 'Fundamental UE 2',
    },
    coefficient: 4,
    credits: 8,
  },
  {
    id: 'uem',
    code: 'UEM 2.1',
    name: {
      fr: 'UE Méthodologique',
      ar: 'الوحدة المنهجية',
      en: 'Methodological UE',
    },
    coefficient: 6,
    credits: 10,
  },
  {
    id: 'ued',
    code: 'UED 2.1',
    name: {
      fr: 'UE Découverte',
      ar: 'الوحدة الاستكشافية',
      en: 'Discovery UE',
    },
    coefficient: 2,
    credits: 2,
  },
];

export const SUBJECTS: SubjectDef[] = [
  // UE Fondamentale 1
  {
    id: 'math3',
    ueId: 'uef1',
    name: {
      fr: 'Analyse 3',
      ar: 'التحليل 3',
      en: 'Analysis 3',
    },
    shortName: {
      fr: 'Analyse 3',
      ar: 'تحليل 3',
      en: 'Analysis 3',
    },
    coefficient: 3,
    credits: 6,
    assessmentType: 'CC_AND_EXAM',
  },
  {
    id: 'ondes_vibrations',
    ueId: 'uef1',
    name: {
      fr: 'Ondes et vibrations',
      ar: 'الموجات والاهتزازات',
      en: 'Waves and Vibrations',
    },
    shortName: {
      fr: 'Ondes & Vib',
      ar: 'موجات واهتزازات',
      en: 'Waves & Vib',
    },
    coefficient: 2,
    credits: 4,
    assessmentType: 'CC_AND_EXAM',
  },

  // UE Fondamentale 2
  {
    id: 'elec_fond1',
    ueId: 'uef2',
    name: {
      fr: 'Électronique fondamentale 1',
      ar: 'الإلكترونيات الأساسية 1',
      en: 'Fundamental Electronics 1',
    },
    shortName: {
      fr: 'Électronique 1',
      ar: 'إلكترونيك 1',
      en: 'Electronics 1',
    },
    coefficient: 2,
    credits: 4,
    assessmentType: 'CC_AND_EXAM',
  },
  {
    id: 'electrotech_fond1',
    ueId: 'uef2',
    name: {
      fr: 'Électrotechnique fondamentale 1',
      ar: 'الهندسة الكهربائية الأساسية 1',
      en: 'Fundamental Electrotechnics 1',
    },
    shortName: {
      fr: 'Électrotechnique 1',
      ar: 'كهروتقني 1',
      en: 'Electrotechnics 1',
    },
    coefficient: 2,
    credits: 4,
    assessmentType: 'CC_AND_EXAM',
  },

  // UE Méthodologique
  {
    id: 'proba_stat',
    ueId: 'uem',
    name: {
      fr: 'Probabilités et statistiques',
      ar: 'الاحتمالات والإحصاء',
      en: 'Probability and Statistics',
    },
    shortName: {
      fr: 'Proba & Stat',
      ar: 'احتمالات وإحصاء',
      en: 'Prob & Stat',
    },
    coefficient: 2,
    credits: 4,
    assessmentType: 'CC_AND_EXAM',
  },
  {
    id: 'info3',
    ueId: 'uem',
    name: {
      fr: 'Programmation Python',
      ar: 'برمجة بايثون',
      en: 'Python Programming',
    },
    shortName: {
      fr: 'Python',
      ar: 'بايثون',
      en: 'Python',
    },
    coefficient: 2,
    credits: 2,
    assessmentType: 'CC_AND_EXAM',
  },
  {
    id: 'tp_elec_electrotech',
    ueId: 'uem',
    name: {
      fr: "TP d'Électronique et d'électrotechnique",
      ar: 'أعمال تطبيقية إلكترونيك وكهروتقني',
      en: 'Lab: Electronics & Electrotechnics',
    },
    shortName: {
      fr: 'TP Élec & Électrotech',
      ar: 'أ.ت إلكترونيك وكهروتقني',
      en: 'TP Elec & Electrotech',
    },
    coefficient: 1,
    credits: 2,
    assessmentType: 'CC_ONLY',
  },
  {
    id: 'tp_ondes',
    ueId: 'uem',
    name: {
      fr: 'TP Ondes et vibrations',
      ar: 'أعمال تطبيقية موجات واهتزازات',
      en: 'Lab: Waves and Vibrations',
    },
    shortName: {
      fr: 'TP Ondes & Vib',
      ar: 'أ.ت موجات واهتزازات',
      en: 'TP Waves & Vib',
    },
    coefficient: 1,
    credits: 2,
    assessmentType: 'CC_ONLY',
  },

  // UE Découverte
  {
    id: 'energies_env',
    ueId: 'ued',
    name: {
      fr: 'Énergies et environnement',
      ar: 'الطاقات والبيئة',
      en: 'Energies and Environment',
    },
    shortName: {
      fr: 'Énergies & Env',
      ar: 'طاقات وبيئة',
      en: 'Energies & Env',
    },
    coefficient: 1,
    credits: 1,
    assessmentType: 'EXAM_ONLY',
  },
  {
    id: 'etat_art',
    ueId: 'ued',
    name: {
      fr: "État de l'art du génie électrique",
      ar: 'أحدث تطورات الهندسة الكهربائية',
      en: 'State of the Art in Electrical Engineering',
    },
    shortName: {
      fr: 'État de l’art GE',
      ar: 'حالة الفن هـ.ك',
      en: 'State of Art EE',
    },
    coefficient: 1,
    credits: 1,
    assessmentType: 'EXAM_ONLY',
  },
];
