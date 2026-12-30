import { describe, it, expect } from 'vitest';
import {
  buildBotReplyText,
  handleTelegramUpdate,
  type TelegramUpdate,
} from './telegramBot';

const WEB_APP_URL = 'https://calcs3.onejijo09.workers.dev';
const BOT_USERNAME = 'L2ATMCalcBot';

describe('Telegram Bot (@L2ATMCalcBot) Reply & Calculation Engine', () => {
  it('Handles /start and attaches Mini App web_app button in private chat', () => {
    const update: TelegramUpdate = {
      update_id: 1,
      message: {
        message_id: 10,
        chat: { id: 12345, type: 'private', first_name: 'Rewx' },
        from: { id: 12345, first_name: 'Rewx' },
        text: '/start',
      },
    };

    const reply = handleTelegramUpdate(update, WEB_APP_URL, BOT_USERNAME);
    expect(reply).not.toBeNull();
    expect(reply?.chat_id).toBe(12345);
    expect(reply?.text).toContain('Rewx');
    expect(reply?.text).toContain('17 coefficients');
    expect(reply?.text).toContain('30 crédits');
    expect(reply?.reply_markup?.inline_keyboard[0][0].web_app?.url).toBe(WEB_APP_URL);
  });

  it('Uses deep-link URL instead of web_app button in group chats and ignores non-command text', () => {
    const nonCommandGroup: TelegramUpdate = {
      update_id: 2,
      message: {
        message_id: 11,
        chat: { id: -999, type: 'supergroup', title: 'L2 ATM' },
        text: 'hello everyone',
      },
    };
    expect(handleTelegramUpdate(nonCommandGroup, WEB_APP_URL, BOT_USERNAME)).toBeNull();

    const commandGroup: TelegramUpdate = {
      update_id: 3,
      message: {
        message_id: 12,
        chat: { id: -999, type: 'supergroup', title: 'L2 ATM' },
        text: '/subjects@L2ATMCalcBot',
      },
    };
    const reply = handleTelegramUpdate(commandGroup, WEB_APP_URL, BOT_USERNAME);
    expect(reply).not.toBeNull();
    expect(reply?.reply_markup?.inline_keyboard[0][0].web_app).toBeUndefined();
    expect(reply?.reply_markup?.inline_keyboard[0][0].url).toBe(
      `https://t.me/${BOT_USERNAME}?start=calc`
    );
    expect(reply?.text).toContain('Programmation Python');
    expect(reply?.text).toContain('40% CC + 60% Exam');
  });

  it('Calculates Programmation Python (info3) with 40% CC + 60% Exam and coeff 2', () => {
    const { text } = buildBotReplyText('python 16 15');
    expect(text).toContain('Programmation Python');
    expect(text).toContain('Coeff : <b>2</b>');
    expect(text).toContain('Crédits : <b>2</b>');
    expect(text).toContain('15.40 / 20');
    expect(text).toContain('30.80');
  });

  it('Supports quick 2-number calculation and 1-number required exam target', () => {
    const twoNums = buildBotReplyText('14 12');
    expect(twoNums.text).toContain('12.80 / 20');

    const oneNum = buildBotReplyText('10');
    expect(oneNum.text).toContain('CC = 10.00 / 20');
    expect(oneNum.text).toContain('<b>10.00 / 20</b>');
  });

  it('Calculates full 10-subject semester average divided by 17 and 30 credits', () => {
    // math3(3)=15, ondes(2)=10, others(12)=10 -> 185 / 17 = 10.88, 30/30 credits
    const { text } = buildBotReplyText('/calc 15 10 10 10 10 10 10 10 10 10');
    expect(text).toContain('10.88 / 20');
    expect(text).toContain('30 / 30');
    expect(text).toContain('17 / 17');
    expect(text).toContain('185.00 / 340');
    expect(text).toContain('ADMIS(E)');
  });

  it('Supports multi-line named subjects without treating missing Exam as 0', () => {
    const { text } = buildBotReplyText(
      ['analyse 14 12', 'tp_ondes 15', 'python 16'].join('\n')
    );
    expect(text).toContain('Analyse 3');
    expect(text).toContain('TP Ondes');
    expect(text).toContain('Exam requis pour 10: <b>6.00</b>');
  });

  it('Rejects out-of-range grades (> 20 or < 0)', () => {
    expect(buildBotReplyText('python 22 10').text).toContain('Note invalide');
    expect(buildBotReplyText('14 -2').text).toContain('Note invalide');
  });

  it('Handles /sample using updated S3 curriculum (30 credits, 17 coeffs)', () => {
    const { text } = buildBotReplyText('/sample');
    expect(text).toContain('30 / 30');
    expect(text).toContain('17 / 17');
    expect(text).toContain('ADMIS(E)');
  });
});
