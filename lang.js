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
    '发送爱心': { my: 'အသည်းပို့ရန်', en: 'Send Heart' }, // 缅语待 AB 校对
    '已发送爱心': { my: 'အသည်းပို့ပြီး', en: 'Heart Sent' }, // 缅语待 AB 校对
    '同意爱心': { my: 'အသည်းလက်ခံရန်', en: 'Accept Heart' }, // 缅语待 AB 校对
    '已交换': { my: 'လဲလှယ်ပြီး', en: 'Exchanged' }, // 缅语待 AB 校对
    '收到爱心': { my: 'ရရှိသောအသည်း', en: 'Hearts' }, // 缅语待 AB 校对
    '收到的爱心': { my: 'ရရှိသော အသည်းများ', en: 'Received Hearts' }, // 缅语待 AB 校对
    '我发出的': { my: 'ကျွန်ုပ်ပို့ထားသော', en: 'Sent Hearts' }, // 缅语待 AB 校对
    '已交换账号': { my: 'လဲလှယ်ပြီး အကောင့်များ', en: 'Exchanged Accounts' }, // 缅语待 AB 校对
    '同意': { my: 'လက်ခံမည်', en: 'Accept' }, // 缅语待 AB 校对
    '拒绝': { my: 'ငြင်းပယ်မည်', en: 'Decline' }, // 缅语待 AB 校对
    '等待回应': { my: 'တုံ့ပြန်မှုစောင့်နေသည်', en: 'Pending' }, // 缅语待 AB 校对
    '暂未同意': { my: 'လက်မခံသေးပါ', en: 'Declined' }, // 缅语待 AB 校对
    '去 Telegram 聊': { my: 'Telegram တွင် စကားပြောရန်', en: 'Chat on Telegram' }, // 缅语待 AB 校对
    '暂无用户名': { my: 'အသုံးပြုသူအမည်မရှိပါ', en: 'No username' }, // 缅语待 AB 校对
    '向你发送了一颗爱心': { my: 'သင့်ထံ အသည်းတစ်ခု ပို့လိုက်သည်', en: 'sent you a heart' }, // 缅语待 AB 校对
    '暂无收到的爱心': { my: 'ရရှိထားသော အသည်းမရှိသေးပါ', en: 'No hearts received yet' }, // 缅语待 AB 校对
    '还没有发出爱心，去星球听听声音吧': { my: 'အသည်းမပို့ရသေးပါ၊ ဂြိုဟ်တွင် အသံများနားထောင်ကြည့်ပါ', en: 'No hearts sent yet. Explore voices on Planet!' }, // 缅语待 AB 校对
    '双方同意爱心后，这里会显示对方的 Telegram 账号': { my: 'နှစ်ဦးစလုံး သဘောတူပြီးနောက် Telegram အကောင့်ကို ဤနေရာတွင် ပြသမည်', en: 'Telegram usernames appear here once both accept.' }, // 缅语待 AB 校对
    '对方暂未设置 Telegram 用户名': { my: 'တစ်ဖက်လူသည် Telegram အသုံးပြုသူအမည် မသတ်မှတ်ရသေးပါ', en: 'This user has not set a Telegram username yet' }, // 缅语待 AB 校对
    '你尚未设置 Telegram 用户名，请前往 Telegram「设置 → 用户名」设置，方便交换后联系': { my: 'သင်သည် Telegram အသုံးပြုသူအမည် မသတ်မှတ်ရသေးပါ။ Telegram ဆက်တင် → အသုံးပြုသူအမည် တွင် သတ်မှတ်ပေးပါ', en: 'You have no Telegram username yet. Go to Telegram Settings → Username so matches can reach you.' }, // 缅语待 AB 校对
    '先给机器人 @love_match_2026_bot 发个 /start，才能收到爱心提醒': { my: 'အသည်းသတိပေးချက်များ ရရှိရန် @love_match_2026_bot သို့ /start ကို ဦးစွာပို့ပေးပါ', en: 'Send /start to @love_match_2026_bot first to receive heart alerts' }, // 缅语待 AB 校对
    '提醒：不要转账，不要轻信陌生人资金往来': { my: 'သတိပေးချက် - ငွေမလွှဲပါနှင့်၊ သူစိမ်းများနှင့် ငွေကြေးကိစ္စ မယုံပါနှင့်', en: 'Safety tip: Never send money or trust financial requests from strangers.' }, // 缅语待 AB 校对
    '已发送爱心，等待对方同意': { my: 'အသည်းပို့ပြီးပါပြီ၊ တစ်ဖက်လူ၏ သဘောတူညီမှုကို စောင့်နေသည်', en: 'Heart sent! Waiting for response' }, // 缅语待 AB 校对
    '今日爱心次数已达上限（10次），明天再来吧': { my: 'ယနေ့ အသည်းပို့ခွင့် (၁၀ ကြိမ်) ပြည့်သွားပါပြီ၊ မနက်ဖြန်မှ ပြန်လာပါ', en: 'Daily heart limit reached (10/day). Come back tomorrow!' }, // 缅语待 AB 校对
    '你已经向对方发送过爱心啦': { my: 'သင်သည် ဤသူထံ အသည်းပို့ပြီးသားဖြစ်သည်', en: 'You already sent a heart to this person' }, // 缅语待 AB 校对
    '收到一颗新的爱心 ❤️': { my: 'အသည်းအသစ်တစ်ခု ရရှိပါသည် ❤️', en: 'You received a new heart ❤️' }, // 缅语待 AB 校对
    '对方同意了你的爱心，已交换账号 🎉': { my: 'တစ်ဖက်လူက သင့်အသည်းကို လက်ခံပြီး အကောင့်လဲလှယ်ပြီးပါပြီ 🎉', en: 'Your heart was accepted! Accounts exchanged 🎉' }, // 缅语待 AB 校对
    '已同意并交换账号': { my: 'လက်ခံပြီး အကောင့်လဲလှယ်ပြီးပါပြီ', en: 'Accepted! Accounts exchanged' }, // 缅语待 AB 校对
    '已同意爱心，对方暂未设置 Telegram 用户名': { my: 'လက်ခံပြီးပါပြီ၊ တစ်ဖက်လူတွင် Telegram အသုံးပြုသူအမည် မရှိသေးပါ', en: 'Accepted, but this user has no Telegram username set' }, // 缅语待 AB 校对
    '已拒绝该爱心': { my: 'အသည်းကို ငြင်းပယ်ပြီးပါပြီ', en: 'Heart declined' }, // 缅语待 AB 校对
    '网络连接不稳定，爱心刷新暂时中断': { my: 'အင်တာနက်မတည်ငြိမ်သောကြောင့် အသည်းစာရင်း ပြန်လည်ရယူမှု ခေတ္တရပ်နေသည်', en: 'Network unstable, heart refresh paused' }, // 缅语待 AB 校对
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
    '请允许麦克风权限后再录制': { my: 'မိုက်ခရိုဖုန်းခွင့်ပြုချက်ပေးပါ', en: 'Please allow microphone access' },
    // 自定义照片头像（缅语待 AB 校对）
    '照片头像': { my: 'ဓာတ်ပုံ ပရိုဖိုင်ပုံ', en: 'Photo Avatar' }, // 缅语待 AB 校对
    '虚拟头像': { my: 'အီမိုဂျီ ပရိုဖိုင်ပုံ', en: 'Emoji Avatar' }, // 缅语待 AB 校对
    '上传照片': { my: 'ဓာတ်ပုံတင်ရန်', en: 'Upload Photo' }, // 缅语待 AB 校对
    '使用虚拟头像': { my: 'အီမိုဂျီသုံးမည်', en: 'Use Emoji' }, // 缅语待 AB 校对
    '支持 JPG/PNG/WebP，原图不超过 2MB': { my: 'JPG/PNG/WebP ပံ့ပိုးသည်၊ 2MB အောက်ဖြစ်ရမည်', en: 'JPG/PNG/WebP supported, max 2MB' }, // 缅语待 AB 校对
    '正在上传头像...': { my: 'ပရိုဖိုင်ပုံ တင်နေပါသည်...', en: 'Uploading avatar...' }, // 缅语待 AB 校对
    '头像已上传，审核通过后他人可见': { my: 'ပရိုဖိုင်ပုံ တင်ပြီးပါပြီ၊ စစ်ဆေးအတည်ပြုပြီးနောက် အခြားသူများမြင်နိုင်မည်', en: 'Avatar uploaded! Visible to others after review' }, // 缅语待 AB 校对
    '头像审核中，通过后他人可见': { my: 'ပရိုဖိုင်ပုံ စစ်ဆေးနေသည်၊ အတည်ပြုပြီးမှ အခြားသူများမြင်နိုင်မည်', en: 'Avatar under review, visible once approved' }, // 缅语待 AB 校对
    '头像未通过审核，请重新上传': { my: 'ပရိုဖိုင်ပုံ အတည်မပြုပါ၊ ပြန်လည်တင်ပေးပါ', en: 'Avatar not approved, please upload another' }, // 缅语待 AB 校对
    '自定义头像已通过审核': { my: 'ပရိုဖိုင်ပုံ အတည်ပြုပြီးပါပြီ', en: 'Custom avatar approved' }, // 缅语待 AB 校对
    '已移除照片，将使用虚拟头像': { my: 'ဓာတ်ပုံဖယ်ရှားပြီးပါပြီ၊ အီမိုဂျီကို အသုံးပြုပါမည်', en: 'Photo removed, using emoji avatar' }, // 缅语待 AB 校对
    '图片不能超过 2MB，请重新选择': { my: 'ပုံဖိုင်သည် 2MB ထက်မကျော်ရပါ၊ ပြန်ရွေးပေးပါ', en: 'Image must be under 2MB' }, // 缅语待 AB 校对
    '请选择图片文件': { my: 'ဓာတ်ပုံဖိုင်ကို ရွေးချယ်ပေးပါ', en: 'Please select an image file' }, // 缅语待 AB 校对
    '图片处理失败，请换一张重试': { my: 'ပုံပြုပြင်မှု မအောင်မြင်ပါ၊ အခြားပုံဖြင့် စမ်းကြည့်ပါ', en: 'Failed to process image, please try another' }, // 缅语待 AB 校对
    '头像上传失败，请稍后重试': { my: 'ပရိုဖိုင်ပုံတင်မှု မအောင်မြင်ပါ၊ ထပ်စမ်းကြည့်ပါ', en: 'Avatar upload failed, please try again' }, // 缅语待 AB 校对
    '不支持的图片格式，请重新选择': { my: 'မပံ့ပိုးသော ပုံဖိုင်အမျိုးအစားဖြစ်သည်', en: 'Unsupported image format' }, // 缅语待 AB 校对
    '头像路径无效，请重新上传': { my: 'ပရိုဖိုင်ပုံလမ်းကြောင်း မမှန်ကန်ပါ၊ ပြန်တင်ပေးပါ', en: 'Invalid avatar path, please re-upload' } // 缅语待 AB 校对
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

  window.ssT = function(str) {
    return translateStr(String(str == null ? '' : str), curLang);
  };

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
    if (typeof window.ssSyncLanguage === 'function') window.ssSyncLanguage(curLang);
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
