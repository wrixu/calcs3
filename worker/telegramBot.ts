import type { GradeState, SubjectDef, SubjectResult } from '../src/types';
import {
  SUBJECTS,
  UES,
  TOTAL_COEFFICIENTS,
  TOTAL_CREDITS,
  TOTAL_SUBJECTS,
} from '../src/data/curriculum.ts';
import { SAMPLE_GRADES } from '../src/data/sampleData.ts';
import {
  calculateSemester,
  calculateSubjectGrade,
  calculateRequiredExam,
  isValidGrade,
  roundGrade,
} from '../src/utils/calculator.ts';

export interface TelegramChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel';
  first_name?: string;
  username?: string;
  title?: string;
}

export interface TelegramUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramMessage {
  message_id: number;
  chat: TelegramChat;
  from?: TelegramUser;
  text?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
}

export interface InlineKeyboardButton {
  text: string;
  url?: string;
  web_app?: { url: string };
}

export interface TelegramReplyPayload {
  chat_id: number;
  text: string;
  parse_mode: 'HTML';
  reply_markup?: {
    inline_keyboard: InlineKeyboardButton[][];
  };
}

interface SubjectAliasRule {
  subjectId: string;
  shortAlias: string;
  aliases: string[];
}

// Order matters: match specific / multi-word aliases before generic ones (e.g., TP and Electrotech before Elec)
const SUBJECT_ALIAS_RULES: SubjectAliasRule[] = [
  {
    subjectId: 'tp_elec_electrotech',
    shortAlias: 'tp_elec',
    aliases: [
      'tp electronique',
      'tp electrotechnique',
      'tp_elec_electrotech',
      'tp_elec',
      'tpelec',
      'tp elec',
      'tp_et',
      'tpet',
    ],
  },
  {
    subjectId: 'tp_ondes',
    shortAlias: 'tp_ondes',
    aliases: ['tp ondes et vibrations', 'tp ondes', 'tp_ondes', 'tpondes', 'tp_ov', 'tpov'],
  },
  {
    subjectId: 'electrotech_fond1',
    shortAlias: 'electrotech',
    aliases: [
      'electrotechnique fondamentale 1',
      'electrotechnique',
      'electrotech1',
      'electrotech',
      'et1',
    ],
  },
  {
    subjectId: 'elec_fond1',
    shortAlias: 'elec',
    aliases: [
      'electronique fondamentale 1',
      'electronique',
      'electronics',
      'elec1',
      'elec',
    ],
  },
  {
    subjectId: 'math3',
    shortAlias: 'analyse',
    aliases: ['analyse 3', 'analyse3', 'analyse', 'analysis', 'mathematiques 3', 'math3', 'maths', 'math'],
  },
  {
    subjectId: 'ondes_vibrations',
    shortAlias: 'ondes',
    aliases: ['ondes et vibrations', 'ondes', 'onde', 'vibrations', 'waves', 'ov'],
  },
  {
    subjectId: 'proba_stat',
    shortAlias: 'proba',
    aliases: ['probabilites et statistiques', 'probabilites', 'probabilite', 'proba', 'statistiques', 'statistique', 'stats', 'stat', 'ps'],
  },
  {
    subjectId: 'info3',
    shortAlias: 'python',
    aliases: [
      'programmation python',
      'python',
      'programmation',
      'prog',
      'informatique 3',
      'informatique3',
      'informatique',
      'info3',
      'info',
    ],
  },
  {
    subjectId: 'energies_env',
    shortAlias: 'energies',
    aliases: ['energies et environnement', 'energies', 'energie', 'environnement', 'energy', 'env'],
  },
  {
    subjectId: 'etat_art',
    shortAlias: 'etat',
    aliases: ['etat de lart', 'etat art', 'etat_art', 'etatdelart', 'etat', 'art'],
  },
];

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeDecimals(text: string): string {
  // Turn French decimal commas (e.g. 13,5) into dots (13.5) without stripping comma separators
  return text.replace(/(\d),(\d)/g, '$1.$2');
}

function extractNumbers(text: string): number[] {
  const matches = text.match(/-?\d+(?:\.\d+)?/g) ?? [];
  return matches.map((m) => Number(m));
}

function matchSubjectInLine(line: string): SubjectDef | null {
  const normalized = normalizeForMatch(line);
  if (!normalized) return null;

  // Ignore trailing numbers like "analyse 3" vs "analyse 14 12" carefully:
  // First check multi-word aliases, then token/word matches before numeric values.
  const withoutNumbers = normalized.replace(/-?\d+(?:\.\d+)?/g, ' ').replace(/\s+/g, ' ').trim();
  const candidates = [normalized, withoutNumbers];

  for (const rule of SUBJECT_ALIAS_RULES) {
    for (const alias of rule.aliases) {
      const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escapedAlias}([^a-z0-9]|$)`);
      if (candidates.some((cand) => regex.test(cand))) {
        return SUBJECTS.find((s) => s.id === rule.subjectId) ?? null;
      }
    }
  }
  return null;
}

function extractNumbersAfterSubject(line: string, subject: SubjectDef): number[] {
  // Remove known trailing "3" or "1" inside module title like "Analyse 3 14 12" -> keep "14 12"
  let cleaned = normalizeDecimals(line);
  const norm = normalizeForMatch(cleaned);

  if (subject.id === 'math3') {
    cleaned = cleaned.replace(/\b(analyse|math(?:ematiques)?)\s*3\b/gi, '$1');
  } else if (subject.id === 'elec_fond1' || subject.id === 'electrotech_fond1') {
    cleaned = cleaned.replace(/\b(elec(?:tronique|trotech(?:nique)?)?(?:\s+fondamentale)?)\s*1\b/gi, '$1');
  } else if (subject.id === 'info3' && /\b(info(?:rmatique)?)\s*3\b/.test(norm)) {
    cleaned = cleaned.replace(/\b(info(?:rmatique)?)\s*3\b/gi, '$1');
  }

  return extractNumbers(cleaned);
}

function buildActionKeyboard(
  chatType: TelegramChat['type'],
  webAppUrl: string,
  botUsername: string
): { inline_keyboard: InlineKeyboardButton[][] } {
  if (chatType === 'private') {
    return {
      inline_keyboard: [
        [{ text: '🧮 Ouvrir Calculateur L2 ATM (S3)', web_app: { url: webAppUrl } }],
      ],
    };
  }
  return {
    inline_keyboard: [
      [
        {
          text: '🧮 Ouvrir Calculateur L2 ATM (S3)',
          url: `https://t.me/${botUsername}?start=calc`,
        },
      ],
    ],
  };
}

function formatAssessmentShort(sub: SubjectDef): string {
  switch (sub.assessmentType) {
    case 'CC_AND_EXAM':
      return '40% CC + 60% Exam';
    case 'CC_ONLY':
      return '100% CC';
    case 'EXAM_ONLY':
      return '100% Exam';
  }
}

export function formatWelcomeMessage(firstName?: string): string {
  const greeting = firstName ? `Salut <b>${escapeHtml(firstName)}</b> 👋` : 'Salam 👋';
  return [
    `${greeting}`,
    '',
    '🎓 <b>L2 ATM — Calculateur S3 (Université Blida 1)</b>',
    `📊 Programme officiel : <b>${TOTAL_SUBJECTS} matières</b> • <b>${TOTAL_COEFFICIENTS} coefficients</b> • <b>${TOTAL_CREDITS} crédits</b>`,
    '',
    '📱 Appuyez sur le bouton ci-dessous pour ouvrir l’interface complète, ou calculez <b>directement ici dans le chat</b> :',
    '',
    '<b>Exemples rapides :</b>',
    '• <code>14 12</code> → Calcul rapide <i>40% CC + 60% Exam</i>',
    '• <code>13.5</code> → Note d’examen minimale pour valider à 10/20',
    '• <code>python 16 15</code> → Calculer une matière (CC + Exam)',
    '• <code>/calc 13 11 14 12 15 15.5 14 13 12 14</code> → Calcul complet du semestre (10 notes finales)',
    '• Multi-lignes par matière (<code>analyse 13.5 11.5</code>, <code>python 16 15</code>, <code>tp_ondes 14</code>…)',
    '',
    '<b>Commandes :</b>',
    '/subjects — Liste des 10 matières, coeffs et raccourcis',
    '/sample — Exemple d’un relevé S3 complet',
    '/help — Afficher cette aide',
  ].join('\n');
}

export function formatSubjectsMessage(): string {
  const lines: string[] = [
    '📚 <b>Programme Officiel L2 Automatique — S3</b>',
    `Total : <b>${TOTAL_SUBJECTS} matières</b> • <b>${TOTAL_COEFFICIENTS} coefficients</b> • <b>${TOTAL_CREDITS} crédits</b>`,
    '',
  ];

  for (const ue of UES) {
    lines.push(
      `🔹 <b>${escapeHtml(ue.code)} — ${escapeHtml(ue.name.fr)}</b> (Coeff ${ue.coefficient} | ${ue.credits} cr.)`
    );
    const ueSubjects = SUBJECTS.filter((s) => s.ueId === ue.id);
    for (const sub of ueSubjects) {
      const alias =
        SUBJECT_ALIAS_RULES.find((r) => r.subjectId === sub.id)?.shortAlias ?? sub.id;
      lines.push(
        `  • <b>${escapeHtml(sub.name.fr)}</b> — Coeff <b>${sub.coefficient}</b> | ${sub.credits} cr. | ${formatAssessmentShort(sub)} (<code>${alias}</code>)`
      );
    }
    lines.push('');
  }

  lines.push(
    '💡 <i>Exemple :</i> <code>python 15 14</code> (CC=15, Exam=14) ou <code>/calc</code> suivi de 10 notes.'
  );
  return lines.join('\n');
}

function formatSemesterReply(
  grades: GradeState,
  title: string,
  assumedFinalMode = false
): string {
  const result = calculateSemester(grades);
  const displayAvg = result.isFullyCompleted ? result.semesterAverage : result.partialAverage;
  const avgStr = displayAvg !== null ? displayAvg.toFixed(2) : '--';

  const statusLine = result.isFullyCompleted
    ? result.isPassing
      ? `✅ <b>ADMIS(E)</b>${result.mention ? ` (${escapeHtml(result.mention.fr)})` : ''}`
      : '⚠️ <b>AJOURNÉ(E) / Rattrapage</b>'
    : `⏳ <b>Partiel</b> (${result.completedSubjectsCount}/${result.totalSubjectsCount} matières)`;

  const headerLines = [
    `🎓 <b>${escapeHtml(title)}</b>`,
    assumedFinalMode
      ? '<i>(Mode 10 notes finales dans l’ordre du programme S3)</i>'
      : '',
    '',
    `📊 <b>${result.isFullyCompleted ? 'Moyenne Semestrielle' : 'Moyenne Provisoire'} : ${avgStr} / 20</b>`,
    `🎯 Décision : ${statusLine}`,
    `🏆 Crédits acquis : <b>${result.creditsAcquired} / ${result.totalCredits}</b>`,
    `⚖️ Coefficients validés : <b>${result.completedCoeffs} / ${result.totalCoeffs}</b>`,
    `✨ Points pondérés : <b>${result.pointsAccumulated.toFixed(2)} / ${result.totalPossiblePoints}</b>`,
    '',
  ].filter((l) => l !== '');

  const detailLines: string[] = [];
  for (const ue of UES) {
    const ueRes = result.ues[ue.id];
    const enteredInUe = ueRes.subjects.filter(
      (s) => s.isCompleted || s.cc !== null || s.exam !== null
    );
    if (enteredInUe.length === 0) continue;

    const ueAvgStr = ueRes.ueAverage !== null ? `${ueRes.ueAverage.toFixed(2)}/20` : '--';
    detailLines.push(
      `📌 <b>${escapeHtml(ue.code)}</b> (Moy: ${ueAvgStr} | Coeff ${ue.coefficient})`
    );
    for (const subRes of enteredInUe) {
      detailLines.push(formatSubjectLine(subRes));
    }
  }

  return [...headerLines, ...detailLines].join('\n');
}

function formatSubjectLine(subRes: SubjectResult): string {
  const { subject, cc, exam, grade, isCompleted, isPassing, requiredExamFor10 } = subRes;
  if (isCompleted && grade !== null) {
    const icon = isPassing ? '✅' : '❌';
    return `  ${icon} ${escapeHtml(subject.shortName.fr)}: <b>${grade.toFixed(2)}/20</b> (Coeff ${subject.coefficient})`;
  }
  if (subject.assessmentType === 'CC_AND_EXAM' && cc !== null && exam === null && requiredExamFor10 !== null) {
    const reqText =
      requiredExamFor10 > 20
        ? 'Impossible (>20)'
        : requiredExamFor10 <= 0
          ? 'Garanti (0/20)'
          : `Exam requis pour 10: <b>${requiredExamFor10.toFixed(2)}</b>`;
    return `  ⏳ ${escapeHtml(subject.shortName.fr)}: CC ${cc.toFixed(2)} • ${reqText}`;
  }
  return `  ⏳ ${escapeHtml(subject.shortName.fr)}: Saisie incomplète`;
}

function formatSingleSubjectReply(subject: SubjectDef, cc: number | null, exam: number | null): string {
  const { grade, isCompleted, requiredExamFor10 } = calculateSubjectGrade(subject, cc, exam);

  const lines = [
    `📘 <b>${escapeHtml(subject.name.fr)}</b>`,
    `⚖️ Coeff : <b>${subject.coefficient}</b> • 🏆 Crédits : <b>${subject.credits}</b> • 📝 ${formatAssessmentShort(subject)}`,
    '',
  ];

  if (isCompleted && grade !== null) {
    const isPassing = grade >= 10;
    const weighted = roundGrade(grade * subject.coefficient);
    if (subject.assessmentType === 'CC_AND_EXAM' && cc !== null && exam !== null) {
      lines.push(`CC : <b>${cc.toFixed(2)}</b> (40%) + Exam : <b>${exam.toFixed(2)}</b> (60%)`);
    }
    lines.push(
      `${isPassing ? '✅' : '❌'} Note finale : <b>${grade.toFixed(2)} / 20</b> (${isPassing ? 'Validé' : 'Non validé'})`,
      `✨ Points pondérés : <b>${weighted.toFixed(2)}</b> (coeff ${subject.coefficient})`
    );
    return lines.join('\n');
  }

  if (subject.assessmentType === 'CC_AND_EXAM' && cc !== null) {
    lines.push(`📝 CC saisi : <b>${cc.toFixed(2)} / 20</b>`);
    for (const target of [10, 12, 14]) {
      const req = calculateRequiredExam(cc, target);
      const label = req.isGuaranteed
        ? 'Déjà garanti (0 suffit)'
        : !req.isPossible
          ? `Impossible (${req.requiredExam.toFixed(2)} > 20)`
          : `<b>${req.requiredExam.toFixed(2)} / 20</b>`;
      lines.push(`  • Pour <b>${target}/20</b> → Exam min : ${label}`);
    }
    return lines.join('\n');
  }

  lines.push(
    requiredExamFor10 !== null
      ? `🎯 Note d’examen minimale pour valider : <b>${requiredExamFor10.toFixed(2)} / 20</b>`
      : '⚠️ Veuillez indiquer la note (entre 0 et 20).'
  );
  return lines.join('\n');
}

function formatQuickTwoNumbersReply(cc: number, exam: number): string {
  const grade = roundGrade(cc * 0.4 + exam * 0.6);
  const req10 = calculateRequiredExam(cc, 10);
  const isPassing = grade >= 10;

  return [
    '🧮 <b>Calcul Rapide (40% CC + 60% Exam)</b>',
    '',
    `CC : <b>${cc.toFixed(2)}</b> (40%) + Exam : <b>${exam.toFixed(2)}</b> (60%)`,
    `${isPassing ? '✅' : '❌'} Note finale : <b>${grade.toFixed(2)} / 20</b> (${isPassing ? 'Validé' : 'Non validé'})`,
    '',
    `ℹ️ Avec CC = ${cc.toFixed(2)}, il fallait <b>${req10.isGuaranteed ? '0.00' : req10.requiredExam.toFixed(2)}/20</b> à l’examen pour avoir 10.`,
  ].join('\n');
}

function formatQuickSingleNumberReply(cc: number): string {
  const lines = [
    `🎯 <b>Simulateur d’Examen (40% CC + 60% Exam)</b>`,
    `📝 Avec <b>CC = ${cc.toFixed(2)} / 20</b> :`,
    '',
  ];

  for (const target of [10, 12, 14, 16]) {
    const req = calculateRequiredExam(cc, target);
    const label = req.isGuaranteed
      ? 'Déjà garanti (0 suffit)'
      : !req.isPossible
        ? `Impossible (${req.requiredExam.toFixed(2)} > 20)`
        : `<b>${req.requiredExam.toFixed(2)} / 20</b>`;
    lines.push(`• Pour <b>${target}/20</b> → Exam requis : ${label}`);
  }

  lines.push('', '💡 <i>Pour calculer une note directe, envoyez deux nombres :</i> <code>14 12</code>');
  return lines.join('\n');
}

function tryParseNamedSubjects(rawText: string): {
  matched: boolean;
  grades: GradeState;
  enteredIds: string[];
  error?: string;
} {
  const segments = rawText
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const grades: GradeState = {};
  const enteredIds: string[] = [];

  for (const segment of segments) {
    const subject = matchSubjectInLine(segment);
    if (!subject) continue;

    const nums = extractNumbersAfterSubject(segment, subject);
    if (nums.length === 0) {
      return {
        matched: true,
        grades,
        enteredIds,
        error: `⚠️ Aucune note trouvée pour <b>${escapeHtml(subject.name.fr)}</b>. Exemple : <code>python 15 14</code>.`,
      };
    }

    for (const num of nums) {
      if (!isValidGrade(num)) {
        return {
          matched: true,
          grades,
          enteredIds,
          error: `⚠️ Note invalide (<b>${num}</b>) pour <b>${escapeHtml(subject.name.fr)}</b>. Toutes les notes doivent être entre <code>0</code> et <code>20</code>.`,
        };
      }
    }

    if (subject.assessmentType === 'CC_ONLY') {
      grades[subject.id] = { cc: nums[0] };
    } else if (subject.assessmentType === 'EXAM_ONLY') {
      grades[subject.id] = { exam: nums[0] };
    } else {
      // CC_AND_EXAM
      const normSeg = normalizeForMatch(segment);
      const hasExamKeyword = /\b(exam|examen|ex)\b/.test(normSeg);
      const hasCcKeyword = /\bcc\b/.test(normSeg);

      if (nums.length >= 2) {
        const examFirst =
          hasExamKeyword &&
          hasCcKeyword &&
          normSeg.indexOf('exam') < normSeg.indexOf('cc');
        grades[subject.id] = examFirst
          ? { cc: nums[1], exam: nums[0] }
          : { cc: nums[0], exam: nums[1] };
      } else if (hasExamKeyword && !hasCcKeyword) {
        grades[subject.id] = { exam: nums[0] };
      } else {
        grades[subject.id] = { cc: nums[0] };
      }
    }

    if (!enteredIds.includes(subject.id)) {
      enteredIds.push(subject.id);
    }
  }

  return { matched: enteredIds.length > 0, grades, enteredIds };
}

export function buildBotReplyText(
  rawInput: string,
  firstName?: string
): { text: string; handledCommand: boolean } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { text: formatWelcomeMessage(firstName), handledCommand: false };
  }

  const commandMatch = trimmed.match(/^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s+([\s\S]*))?$/);
  if (commandMatch) {
    const cmd = commandMatch[1].toLowerCase();
    const rest = (commandMatch[2] ?? '').trim();

    if (cmd === 'start' || cmd === 'help' || cmd === 'menu' || cmd === 'app') {
      return { text: formatWelcomeMessage(firstName), handledCommand: true };
    }
    if (cmd === 'subjects' || cmd === 'coeff' || cmd === 'modules' || cmd === 'program') {
      return { text: formatSubjectsMessage(), handledCommand: true };
    }
    if (cmd === 'sample' || cmd === 'example' || cmd === 'exemple') {
      return {
        text: formatSemesterReply(SAMPLE_GRADES, 'Exemple de Relevé S3 (L2 ATM)'),
        handledCommand: true,
      };
    }
    if (cmd === 'calc' || cmd === 'moy' || cmd === 'avg' || cmd === 'target') {
      if (!rest) {
        return { text: formatWelcomeMessage(firstName), handledCommand: true };
      }
      return { text: evaluateCalculationText(rest), handledCommand: true };
    }

    return { text: formatWelcomeMessage(firstName), handledCommand: true };
  }

  // Non-command plain text
  return { text: evaluateCalculationText(trimmed, firstName), handledCommand: false };
}

function evaluateCalculationText(text: string, firstName?: string): string {
  const normalizedInput = normalizeDecimals(text);

  // 1. Named subject(s)
  const named = tryParseNamedSubjects(normalizedInput);
  if (named.matched) {
    if (named.error) return named.error;
    if (named.enteredIds.length === 1) {
      const id = named.enteredIds[0];
      const sub = SUBJECTS.find((s) => s.id === id)!;
      const entry = named.grades[id] ?? {};
      return formatSingleSubjectReply(sub, entry.cc ?? null, entry.exam ?? null);
    }
    return formatSemesterReply(named.grades, 'Calcul L2 ATM — S3');
  }

  // 2. Pure numeric shortcut modes (only if text looks like numbers / labels, not random chat words)
  const numbers = extractNumbers(normalizedInput);
  if (numbers.length > 0) {
    const invalid = numbers.find((n) => !isValidGrade(n));
    if (invalid !== undefined) {
      return `⚠️ Note invalide (<b>${invalid}</b>). Toutes les notes doivent être comprises entre <code>0</code> et <code>20</code>.`;
    }

    if (numbers.length === TOTAL_SUBJECTS) {
      const grades: GradeState = {};
      SUBJECTS.forEach((sub, idx) => {
        const val = numbers[idx];
        if (sub.assessmentType === 'CC_AND_EXAM') {
          grades[sub.id] = { cc: val, exam: val };
        } else if (sub.assessmentType === 'CC_ONLY') {
          grades[sub.id] = { cc: val };
        } else {
          grades[sub.id] = { exam: val };
        }
      });
      return formatSemesterReply(grades, 'Relevé S3 — Calcul Complet', true);
    }

    if (numbers.length === 2) {
      return formatQuickTwoNumbersReply(numbers[0], numbers[1]);
    }

    if (numbers.length === 1) {
      return formatQuickSingleNumberReply(numbers[0]);
    }

    return [
      `ℹ️ Vous avez saisi <b>${numbers.length}</b> notes.`,
      `• Envoyez <b>10 notes</b> dans l’ordre du programme S3 pour la moyenne semestrielle (/ ${TOTAL_COEFFICIENTS}),`,
      '• Ou indiquez les noms de matières (ex: <code>python 15 14</code>),',
      '• Ou envoyez <b>2 notes</b> (<code>CC Exam</code>) pour un module 40/60.',
    ].join('\n');
  }

  return formatWelcomeMessage(firstName);
}

export function handleTelegramUpdate(
  update: TelegramUpdate,
  webAppUrl: string,
  botUsername: string
): TelegramReplyPayload | null {
  const msg = update.message ?? update.edited_message;
  if (!msg || !msg.text) {
    return null;
  }

  const isPrivate = msg.chat.type === 'private';
  const trimmed = msg.text.trim();
  const isCommand = trimmed.startsWith('/');

  // In group/supergroup chats, only respond to explicit /commands to avoid noisy replies
  if (!isPrivate && !isCommand) {
    return null;
  }

  const { text } = buildBotReplyText(trimmed, msg.from?.first_name);

  return {
    chat_id: msg.chat.id,
    text,
    parse_mode: 'HTML',
    reply_markup: buildActionKeyboard(msg.chat.type, webAppUrl, botUsername),
  };
}
