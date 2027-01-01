(function(){
  // 1. 注入缅文标准字体与防切顶样式
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Myanmar:wght@400;600;700&display=swap';
  document.head.appendChild(link);

  const style = document.createElement('style');
  style.textContent = `
    body.lang-my, body.lang-my button, body.lang-my input, body.lang-my textarea {
      font-family: 'Noto Sans Myanmar', system-ui, sans-serif !important;
      line-height: 1.65 !important;
    }
    #ssLangBtn {
      background: rgba(20, 22, 38, 0.78); color: #fff;
      border: 1px solid rgba(255,255,255,0.22); border-radius: 999px;
      padding: 4px 10px; font-size: 11px; font-weight: 600;
      backdrop-filter: blur(8px); cursor: pointer;
      white-space: nowrap; flex-shrink: 0;
    }
    @media (max-width: 390px) {
      #ssLangBtn { padding: 3px 8px; font-size: 11px; }
    }
  `;
  document.head.appendChild(style);

  // 2. 缅文 / 英文词典（以现有中文为基准）
  const DICT = {
    // 底部导航与核心按钮
    '星球': { my: 'ဂြိုဟ်', en: 'Planet' },
    '广场': { my: 'ရင်ပြင်', en: 'Square' },
    '信号': { my: 'အချက်ပြ', en: 'Signals' },
    '我的': { my: 'ကျွန်ုပ်', en: 'Me' },
    '+ 发瞬间': { my: '+ ပို့စ်တင်', en: '+ Post' },
    '编辑档案': { my: 'ပရိုဖိုင်ပြင်ရန်', en: 'Edit Profile' },
    '未录制': { my: 'အသံမသွင်းရသေး', en: 'Not recorded' },
    '录制声音': { my: 'အသံသွင်းရန်', en: 'Record Voice' },
    '重新录制': { my: 'ပြန်လည်အသံသွင်း', en: 'Re-record' },
    '停止录制': { my: 'အသံသွင်းရပ်ရန်', en: 'Stop' },
    '声音名片': { my: 'အသံကတ်', en: 'Voice Card' },
    '谁听过我': { my: 'ဘယ်သူနားထောင်လဲ', en: 'Who Heard Me' },
    '打招呼': { my: 'နှုတ်ဆက်ရန်', en: 'Say Hi' },
    '发送': { my: 'ပို့ရန်', en: 'Send' },
    '保存': { my: 'သိမ်းဆည်းရန်', en: 'Save' },
    '取消': { my: 'ပယ်ဖျက်', en: 'Cancel' },
    '确定': { my: 'အတည်ပြု', en: 'Confirm' },
    '举报': { my: 'တိုင်ကြားရန်', en: 'Report' },
    '拉黑': { my: 'ပိတ်ဆို့ရန်', en: 'Block' }, // 缅语待 AB 校对
    '直接拉黑': { my: 'တိုက်ရိုက်ပိတ်ဆို့ရန်', en: 'Block Directly' }, // 缅语待 AB 校对
    '确认拉黑': { my: 'ပိတ်ဆို့ရန် အတည်ပြု', en: 'Confirm Block' }, // 缅语待 AB 校对
    '我已满 18 岁': { my: 'ကျွန်ုပ် အသက် ၁၈ နှစ်ပြည့်ပြီးပါပြီ', en: 'I am 18+' }, // 缅语待 AB 校对
    '提醒：不要转账，不要转去其他平台聊天': { my: 'သတိပေးချက် - ငွေမလွှဲပါနှင့်၊ အခြားပလက်ဖောင်းသို့ မပြောင်းပါနှင့်', en: 'Tip: Never transfer money or move chats to other platforms.' }, // 缅语待 AB 校对
    '换一批': { my: 'နောက်တစ်သုတ်', en: 'Refresh' },

    // 性别与匹配引导
    '男生': { my: 'အမျိုးသား', en: 'Male' },
    '女生': { my: 'အမျိုးသမီး', en: 'Female' },
    '男': { my: 'ကျား', en: 'Male' },
    '女': { my: 'မ', en: 'Female' },
    '不限': { my: 'အားလုံး', en: 'Any' },
    '开始探索': { my: 'စတင်ရှာဖွေရန်', en: 'Start Exploring' },

    // 缅甸本地城市与地区
    '仰光': { my: 'ရန်ကုန်', en: 'Yangon' },
    '曼德勒': { my: 'မန္တလေး', en: 'Mandalay' },
    '内比都': { my: 'နေပြည်တော်', en: 'Naypyidaw' },
    '东枝': { my: 'တောင်ကြီး', en: 'Taunggyi' },
    '毛淡棉': { my: 'မော်လမြိုင်', en: 'Mawlamyine' },
    '全部地区': { my: 'ဒေသအားလုံး', en: 'All Regions' },

    // 常见心情与标签
    '深夜失眠中': { my: 'ညဉ့်နက်အိပ်မပျော်', en: 'Late Night Insomnia' },
    '深夜聊天': { my: 'ညဉ့်နက်စကားပြော', en: 'Late Night Chat' },
    '寻找同频': { my: 'စိတ်တူကိုယ်တူရှာ', en: 'Find Soulmate' },
    '听歌放松': { my: 'သီချင်းနားထောင်', en: 'Listening to Music' },
    '游戏开黑': { my: 'ဂိမ်းဆော့မယ်', en: 'Gaming' },
    '日常分享': { my: 'နေ့စဉ်မျှဝေ', en: 'Daily Life' },
    '灵魂旅人': { my: 'ဝိညာဉ်ခရီးသည်', en: 'Soul Traveler' },

    // 提示语
    '正在上传声音到云端...': { my: 'အသံဖိုင်တင်နေပါသည်...', en: 'Uploading voice...' },
    '声音名片已同步云端': { my: 'အသံကတ်သိမ်းဆည်းပြီးပါပြီ', en: 'Voice synced to cloud' },
    '有人刚刚听了你的声音名片': { my: 'တစ်ယောက်ယောက် သင့်အသံကို နားထောင်သွားသည်', en: 'Someone just heard your voice' },
    '收到一条新的同频信号': { my: 'အချက်ပြမက်ဆေ့ချ်အသစ် ရောက်ရှိသည်', en: 'New signal received' },
    '请允许麦克风权限后再录制': { my: 'မိုက်ခရိုဖုန်းခွင့်ပြုချက်ပေးပါ', en: 'Please allow microphone access' }
  };

  const LANGS = ['my', 'zh', 'en'];
  const LABELS = { my: '🌐 မြန်မာ', zh: '🌐 中文', en: '🌐 EN' };
  let curLang = localStorage.getItem('ss_lang') || 'my';
  if (!LANGS.includes(curLang)) curLang = 'my';

  const origText = new WeakMap();
  const origPh = new WeakMap();

  function translateStr(str, lang) {
    if (!str || lang === 'zh') return str;
    const trimmed = str.trim();
    if (DICT[trimmed] && DICT[trimmed][lang]) {
      return str.replace(trimmed, DICT[trimmed][lang]);
    }
    return str;
  }

  function applyLang(root) {
    document.body.classList.toggle('lang-my', curLang === 'my');
    const walker = document.createTreeWalker(root || document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.parentElement || node.parentElement.id === 'ssLangBtn') continue;
      if (['SCRIPT', 'STYLE'].includes(node.parentElement.tagName)) continue;
      if (!origText.has(node)) origText.set(node, node.nodeValue);
      const base = origText.get(node);
      const next = translateStr(base, curLang);
      if (node.nodeValue !== next) node.nodeValue = next;
    }
    (root || document).querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      if (!origPh.has(el)) origPh.set(el, el.placeholder);
      const base = origPh.get(el);
      const next = translateStr(base, curLang);
      if (el.placeholder !== next) el.placeholder = next;
    });
  }

  // 3. 插入 header 心情按钮旁
  const btn = document.createElement('button');
  btn.id = 'ssLangBtn';
  btn.textContent = LABELS[curLang];
  btn.onclick = () => {
    curLang = LANGS[(LANGS.indexOf(curLang) + 1) % LANGS.length];
    localStorage.setItem('ss_lang', curLang);
    btn.textContent = LABELS[curLang];
    applyLang(document.body);
    if (typeof window.renderDailyPrompt === 'function') window.renderDailyPrompt();
  };
  const hdrSlot = document.querySelector('header .header-actions') || document.querySelector('header');
  (hdrSlot || document.body).appendChild(btn);

  // 4. 自动监听弹窗与动态内容刷新
  let timer = null;
  const obs = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => applyLang(document.body), 40);
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true });

  applyLang(document.body);
})();
