(function () {
  // 全角转半角，防止用全角符号/数字绕过规则
  function toHalfWidth(str) {
    return String(str).replace(/[\uFF01-\uFF5E]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
    }).replace(/\u3000/g, ' ');
  }

  // 提示文案：中文为主、英文附后；缅语单句（待 AB 校对）
  const TIPS = {
    link: {
      zhEn: '暂不支持发送链接 / Links are not allowed',
      // 缅语提示（待 AB 校对）
      my: 'လင့်ခ်များ ပို့၍မရပါ'
    },
    contact: {
      zhEn: '请勿发送外部联系方式 / External contacts are not allowed',
      // 缅语提示（待 AB 校对）
      my: 'ပြင်ပဆက်သွယ်ရန်အချက်အလက် မပို့ပါနှင့်'
    },
    phone: {
      zhEn: '请勿发送手机号或长数字 / Phone numbers are not allowed',
      // 缅语提示（待 AB 校对）
      my: 'ဖုန်းနံပါတ်များ ပို့၍မရပါ'
    },
    banned: {
      zhEn: '消息包含违规词，无法发送 / Restricted content detected',
      // 缅语提示（待 AB 校对）
      my: 'ခွင့်မပြုသော စကားလုံးများ ပါဝင်နေပါသည်'
    }
  };

  function pickTip(reason) {
    const item = TIPS[reason] || TIPS.banned;
    let lang = '';
    try { lang = localStorage.getItem('ss_lang') || ''; } catch (e) {}
    return lang === 'my' ? item.my : item.zhEn;
  }

  // 1. 链接规则：协议头、www、常见短链、Telegram/社交短域、裸域名
  const RE_PROTO_OR_SOCIAL = /(?:https?:\/\/|www\.|(?:^|[^a-z0-9])(?:t\.me|telegram\.me|telegram\.dog|wa\.me|line\.me)\/)/i;
  const RE_SHORT_LINK = /(?:^|[^a-z0-9.])(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|dwz\.cn|suo\.im|shorturl\.at|reurl\.cc|rb\.gy|is\.gd|ow\.ly|cutt\.ly|v\.gd|youtu\.be)(?=$|[^a-z0-9])/i;
  const RE_BARE_DOMAIN = /(?:^|[^a-z0-9.@])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|io|me|cc|top|xyz|cn|co|app|vip|bet|win|club|site|online|shop|info|biz|tv|gg|mm|sg|th|my)(?=$|[^a-z0-9])/i;

  // 2. 联系方式规则：邮箱、@用户名（4位以上）、平台关键词+账号/号码、中文引流话术
  const RE_EMAIL = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
  const RE_AT_HANDLE = /(?:^|[^a-z0-9._%+-])@[a-z0-9_]{4,32}(?=$|[^a-z0-9_])/i;
  // 强特征中文/本地平台词后跟账号或号码
  const RE_CONTACT_STRONG = /(?:微信|微信号|v信|威信|wechat|电报|纸飞机)\s*[:：=\-_号是加我找]{0,4}\s*[a-z0-9_+\-]{4,}/i;
  // 英文/缩写平台词：后跟冒号/ID/号+账号，或后跟含数字的4位以上号码/账号（防误伤如 "draw a line here"）
  const RE_CONTACT_PLATFORM = /(?:^|[^a-z0-9])(?:vx|wx|qq|whatsapp|what's\s*app|viber|line|kbz\s*pay|kpay|wave\s*pay|wave\s*money|aya\s*pay|cb\s*pay|telegram|tg|instagram|ins|tiktok|facebook|fb)(?:\s*(?:id|号|账号)?\s*[:：=]\s*[a-z0-9_+\-]{3,}|\s+(?=[a-z0-9_+\-]{4,})[a-z0-9_+\-]*\d[a-z0-9_+\-]*|\s*\d[\d\s\-]{4,})/i;
  // 中文引流话术
  const RE_CN_SOLICIT = /(?:加\s*(?:我|个|下)?\s*(?:微信|vx|wx|v信|威信|qq|扣扣|tg|电报|whatsapp|viber|line)|(?:留|发|给|转去|去)\s*(?:个|我)?\s*(?:微信|vx|wx|qq|扣扣|电报))/i;

  // 3. 手机号 / 7位以上长数字（含空格/横线分隔的缅甸09、中国1开头11位、国际+号格式）
  const RE_PHONE_CANDIDATE = /\+?\d[\d\s\-]{5,}\d/g;
  const RE_DATE_LIKE = /^(?:19|20)\d{2}[-\s]\d{1,2}[-\s]\d{1,2}$/;

  function hasPhoneNumber(half) {
    RE_PHONE_CANDIDATE.lastIndex = 0;
    let m;
    while ((m = RE_PHONE_CANDIDATE.exec(half)) !== null) {
      const seg = m[0].trim();
      if (RE_DATE_LIKE.test(seg)) continue;
      const digits = seg.replace(/\D/g, '');
      if (digits.length >= 7) return true;
    }
    return false;
  }

  // 4. 高置信违禁词表（后续可按需扩展）
  const BANNED_ZH = [
    '赌博', '博彩', '网赌', '六合彩', '时时彩',
    '色情', '色情引流', '约炮', '裸聊', '招嫖', '援交',
    '刷单', '兼职赚钱', '日结兼职', '高薪兼职',
    '贷款', '套现', '洗钱', '杀猪盘', '代开发票'
  ];
  // 英文高置信违禁词（按词边界匹配，后续可按需扩展）
  const BANNED_EN = [
    'gambling', 'casino', 'online bet', 'porn', 'nude chat',
    'sex chat', 'escort', 'loan shark', 'quick loan',
    'crypto scam', 'make money fast', 'click farming'
  ];
  const RE_BANNED_EN = new RegExp(
    '\\b(?:' + BANNED_EN.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b',
    'i'
  );

  function hasBannedWord(raw, half) {
    for (let i = 0; i < BANNED_ZH.length; i++) {
      if (raw.indexOf(BANNED_ZH[i]) !== -1 || half.indexOf(BANNED_ZH[i]) !== -1) {
        return true;
      }
    }
    return RE_BANNED_EN.test(half);
  }

  window.ssGuardMessage = function (text) {
    if (typeof text !== 'string') return { ok: true };
    const raw = text.trim();
    if (!raw) return { ok: true };
    const half = toHalfWidth(raw);

    if (RE_EMAIL.test(half)) {
      return { ok: false, reason: 'contact', tip: pickTip('contact') };
    }
    if (RE_PROTO_OR_SOCIAL.test(half) || RE_SHORT_LINK.test(half) || RE_BARE_DOMAIN.test(half)) {
      return { ok: false, reason: 'link', tip: pickTip('link') };
    }
    if (RE_AT_HANDLE.test(half) || RE_CONTACT_STRONG.test(half) || RE_CONTACT_PLATFORM.test(half) || RE_CN_SOLICIT.test(half)) {
      return { ok: false, reason: 'contact', tip: pickTip('contact') };
    }
    if (hasPhoneNumber(half)) {
      return { ok: false, reason: 'phone', tip: pickTip('phone') };
    }
    if (hasBannedWord(raw, half)) {
      return { ok: false, reason: 'banned', tip: pickTip('banned') };
    }
    return { ok: true };
  };
})();
