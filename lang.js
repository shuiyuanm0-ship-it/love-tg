(function () {
  const LANGS = ['my', 'zh', 'en'];
  const LABELS = { my: '🌐 မြန်မာ', zh: '🌐 中文', en: '🌐 EN' };

  // 完整三语字典：所有静态与动态文案均走此字典；新译缅语均标注 // AB校对
  const DICT = {
    // 通用
    'common.default_name': { zh: '灵魂旅人', en: 'Soul Traveler', my: 'Soul Traveler' },
    'common.mystery_soul': { zh: '神秘灵魂', en: 'Mystery Soul', my: 'Mystery Soul' }, // AB校对
    'common.other_user': { zh: '对方', en: 'this user', my: 'တစ်ဖက်လူ' }, // AB校对
    'common.soul_num': { zh: '灵魂 {num}', en: 'Soul {num}', my: 'Soul {num}' }, // AB校对
    'common.save': { zh: '保存', en: 'Save', my: 'သိမ်းမယ်' },
    'common.cancel': { zh: '取消', en: 'Cancel', my: 'Cancel' },
    'common.close': { zh: '关闭', en: 'Close', my: 'ပိတ်မယ်' },
    'common.confirm': { zh: '确定', en: 'Confirm', my: 'OK' },
    'common.no_username_tip': {
      zh: '你尚未设置 Telegram 用户名，请前往 Telegram「设置 → 用户名」设置，方便交换后联系',
      en: 'You have no Telegram username yet. Go to Telegram Settings → Username so matches can reach you.',
      my: 'Telegram Username မထည့်ရသေးဘူးနော်။ Telegram Settings → Username မှာ ထည့်ထားမှ ဆက်သွယ်လို့ရမယ်'
    },

    // 底部导航
    'nav.planet': { zh: '星球', en: 'Planet', my: 'Planet' },
    'nav.signals': { zh: '信号', en: 'Signals', my: 'Signals' },
    'nav.me': { zh: '我的', en: 'Me', my: 'Me' },

    // 枚举显示层（存储值不变）
    'enum.unset': { zh: '未设置', en: 'Not set', my: 'မရွေးရသေး' }, // AB校对
    'enum.gender.male': { zh: '男生', en: 'Male', my: 'ယောက်ျားလေး' },
    'enum.gender.female': { zh: '女生', en: 'Female', my: 'မိန်းကလေး' },
    'enum.target_only.male': { zh: '只看男生', en: 'Men only', my: 'ယောက်ျားလေးပဲ' }, // AB校对
    'enum.target_only.female': { zh: '只看女生', en: 'Women only', my: 'မိန်းကလေးပဲ' }, // AB校对
    'enum.city.yangon': { zh: '仰光', en: 'Yangon', my: 'ရန်ကုန်' },
    'enum.city.mandalay': { zh: '曼德勒', en: 'Mandalay', my: 'မန္တလေး' },
    'enum.city.naypyidaw': { zh: '内比都', en: 'Naypyidaw', my: 'နေပြည်တော်' },
    'enum.city.taunggyi': { zh: '东枝', en: 'Taunggyi', my: 'တောင်ကြီး' },
    'enum.city.lashio': { zh: '腊戌', en: 'Lashio', my: 'လားရှိုး' }, // AB校对
    'enum.city.mawlamyine': { zh: '毛淡棉', en: 'Mawlamyine', my: 'မော်လမြိုင်' },
    'enum.city.bangkok': { zh: '曼谷', en: 'Bangkok', my: 'ဘန်ကောက်' }, // AB校对
    'enum.city.singapore': { zh: '新加坡', en: 'Singapore', my: 'စင်ကာပူ' }, // AB校对
    'enum.city.kualalumpur': { zh: '吉隆坡', en: 'Kuala Lumpur', my: 'ကွာလာလမ်ပူ' }, // AB校对
    'enum.city.all': { zh: '全部地区', en: 'All Regions', my: 'နေရာအားလုံး' },
    'enum.mood.insomnia': { zh: '还没睡', en: 'Still Awake', my: 'မအိပ်သေးဘူး' },
    'enum.mood.coffee': { zh: '喝咖啡中', en: 'Having Coffee', my: 'ကော်ဖီသောက်နေ' },
    'enum.mood.headphones': { zh: '听歌放空', en: 'Listening to Music', my: 'သီချင်းနားထောင်' },
    'enum.mood.gaming': { zh: '找人打游戏', en: 'Up for Gaming', my: 'ဂိမ်းဆော့မယ်' },
    'enum.mood.chat': { zh: '想聊聊天', en: 'Want to Chat', my: 'စကားပြောချင်' },
    'enum.mood.emo': { zh: '有点低落', en: 'Feeling Down', my: 'စိတ်ညစ်နေ' },
    'enum.mood.soulmate': { zh: '寻找同频', en: 'Kindred Soul', my: 'စိတ်တူကိုယ်တူ' },

    // 星球页
    'planet.tab_all': { zh: '全部', en: 'All', my: 'အားလုံး' },
    'planet.loading_orbit': { zh: '正在加载灵魂轨道...', en: 'Loading soul orbit...', my: 'ပတ်လမ်းဖွင့်နေတယ်...' },
    'planet.core_title': { zh: '灵魂匹配', en: 'Soul Match', my: 'Soul Match' },
    'planet.core_sub': { zh: '寻找同频的人', en: 'Find your vibe', my: 'အဖော်ရှာမယ်' },
    'planet.blind_title': { zh: '声音盲盒', en: 'Voice Blind Box', my: 'Voice Blind Box' },
    'planet.blind_desc': { zh: '先听声线，心动再揭晓', en: 'Hear the voice first, reveal if it clicks', my: 'အသံအရင်နားထောင်၊ ကြိုက်မှဖွင့်ကြည့်' },
    'planet.blind_go': { zh: '抽一个', en: 'Try One', my: 'Try One' },

    // 星球刷卡流
    'swipe.next_btn': { zh: '下一个', en: 'Next', my: 'Next' },
    'swipe.like_btn': { zh: '喜欢', en: 'Like', my: 'ကြိုက်တယ်' },
    'swipe.mute_label': { zh: '静音', en: 'Mute', my: 'အသံပိတ်' },
    'swipe.unmute_label': { zh: '取消静音', en: 'Unmute', my: 'အသံဖွင့်' },
    'swipe.done_title': { zh: '这一轮都刷完啦', en: 'You have seen everyone for now', my: 'ဒီတစ်ပတ်လုံး ကြည့်ပြီးသွားပြီ' },
    'swipe.done_desc': { zh: '可以再刷一遍，也可以录好声音名片或叫朋友一起来玩', en: 'Browse again, record your voice card, or invite a friend to join', my: 'ပြန်ကြည့်လို့ရသလို ကိုယ့် Voice Card သွင်းထားပြီး သူငယ်ချင်းလည်း Invite လုပ်လို့ရတယ်' },
    'swipe.replay_btn': { zh: '再刷一遍', en: 'Browse Again', my: 'ပြန်ကြည့်မယ်' },
    'swipe.badge_like': { zh: '喜欢', en: 'LIKE', my: 'ကြိုက်တယ်' },
    'swipe.badge_next': { zh: '跳过', en: 'SKIP', my: 'ကျော်မယ်' },
    'swipe.muted_toast': { zh: '已静音', en: 'Muted', my: 'အသံပိတ်လိုက်ပြီ' },
    'swipe.unmuted_toast': { zh: '已开启声音', en: 'Sound on', my: 'အသံဖွင့်လိုက်ပြီ' },
    'swipe.loading_label': { zh: '正在寻找同频声音...', en: 'Finding voices nearby...', my: 'အသံတွေ ရှာနေတယ်...' },
    'swipe.load_fail_title': { zh: '暂时加载失败', en: 'Could not load voices', my: 'အသံတွေ ဖွင့်မရသေးဘူး' },
    'swipe.load_fail_desc': { zh: '网络有点慢，点下面重试一下吧', en: 'Connection took too long. Tap below to try again.', my: 'အင်တာနက်နည်းနည်းနှေးနေတယ်၊ အောက်ကခလုတ်နှိပ်ပြီး ပြန်စမ်းကြည့်နော်' },
    'swipe.load_fail_code': { zh: '原因码：{code}', en: 'Code: {code}', my: 'ကုဒ် - {code}' },
    'swipe.retry_btn': { zh: '重新加载', en: 'Retry', my: 'ပြန်စမ်းမယ်' },

    // 轨道状态动态模板
    'orbit.setup_first': { zh: '请先完成匹配偏好设置', en: 'Please set your match preferences first', my: 'တွေ့ချင်တဲ့သူ အရင်ရွေးထားနော်' },
    'orbit.empty_online': { zh: '暂时还没有其他声音，先录好你的声音名片吧', en: 'No other voices yet. Record your voice card first!', my: 'တခြားအသံ မရှိသေးဘူး၊ ကိုယ့် Voice Card အရင်သွင်းထားလေ' },
    'orbit.empty_box': { zh: '暂无在线声音 · 去“我的”录好声音名片吧', en: 'No voices online · Record yours in Me', my: 'Online အသံ မရှိသေးဘူး · Me မှာ Voice Card သွင်းထားလေ' },
    'orbit.empty_title': { zh: '新声音正在路上', en: 'New voices are on the way', my: 'အသံအသစ်တွေ ရောက်လာနေပြီ' },
    'orbit.empty_desc': { zh: '先录好你的声音名片，让下一位路过的人第一个听到你；也可以叫朋友一起来玩', en: 'Record your Voice Card so the next listener hears you first, or invite a friend to join', my: 'ကိုယ့် Voice Card အရင်သွင်းထားလိုက်၊ နောက်ဝင်လာသူတွေ အရင်နားထောင်ရအောင် — သူငယ်ချင်းလည်း Invite လုပ်လို့ရတယ်' },
    'orbit.empty_record_btn': { zh: '录我的声音', en: 'Record Voice', my: 'Voice Card သွင်းမယ်' },
    'orbit.empty_invite_btn': { zh: '邀请朋友', en: 'Invite Friends', my: 'Invite Friends' },
    'orbit.empty_later': { zh: '也可以稍后再来听听看', en: 'Or come back a little later', my: 'ခဏနေမှ ပြန်လာနားထောင်လည်း ရတယ်နော်' },
    'orbit.invite_share_text': { zh: '来 YinThan 听声音认识新朋友 ❤️ 先听声线，心动再发爱心', en: 'Come meet new people by voice on YinThan ❤️ Hear first, heart if it clicks', my: 'YinThan မှာ အသံနဲ့ မိတ်ဆွေအသစ်ရှာမယ် ❤️ အသံအရင်နားထောင်၊ ကြိုက်မှ အသည်းပို့လိုက်' },
    'orbit.count_voice_only': { zh: '可听 {voice} 人', en: '{voice} playable', my: 'နားထောင်လို့ရ {voice} ယောက်' },
    'orbit.count_online_voice': { zh: '在线 {total} 人 · 可听 {voice} 人', en: '{total} online · {voice} playable', my: 'အွန်လိုင်း {total} ယောက် · နားထောင်လို့ရ {voice} ယောက်' },
    'orbit.relaxed_status': { zh: '同城暂无，已放宽到全部地区 · {count}', en: 'None nearby, showing all regions · {count}', my: 'အနီးနားမရှိသေးလို့ အားလုံးပြထားတယ် · {count}' },
    'orbit.city_locked_status': { zh: '已锁定「{city}」· 同城 {count}', en: 'Locked to {city} · Nearby {count}', my: '{city} · အနီးနား {count}' },
    'orbit.filter_status': { zh: '{target} · {count}', en: '{target} · {count}', my: '{target} · {count}' },

    // 匹配与盲盒
    'match.empty_pool': { zh: '暂时还没有其他声音，先去录好你的声音名片吧', en: 'No other voices yet. Record your voice card first!', my: 'တခြားအသံ မရှိသေးဘူး၊ ကိုယ့် Voice Card အရင်သွင်းထားလေ' },
    'match.scanning_title': { zh: '搜寻中', en: 'Searching', my: 'ရှာနေတယ်' },
    'match.scanning_sub': { zh: '正在找{gender}', en: 'Finding {gender}', my: '{gender} ရှာနေတယ်' },

    // 卡片弹窗
    'card.blind_name': { zh: '声音盲盒 · 神秘{gender}', en: 'Voice Blind Box · Mystery {gender}', my: 'Voice Blind Box · {gender}' },
    'card.blind_hint': { zh: '先点上方语音条听听 Ta 的声音，心动再揭晓', en: 'Tap the voice bar above to listen first, then reveal if it clicks', my: 'အပေါ်ကအသံ အရင်နားထောင်၊ ကြိုက်မှဖွင့်ကြည့်' },
    'card.default_quote': { zh: '“随缘找个同频的人聊聊天。”', en: '“Just looking for a kindred soul to chat with.”', my: '“စိတ်တူသူနဲ့ အေးဆေးစကားပြောချင်လို့ပါ။”' },
    'card.quote_wrap': { zh: '“{text}”', en: '“{text}”', my: '“{text}”' },
    'card.change_voice': { zh: '换个声音', en: 'Next Voice', my: 'Next Voice' }, // AB校对
    'card.reveal_soul': { zh: '揭晓灵魂', en: 'Reveal Soul', my: 'ဖွင့်ကြည့်မယ်' }, // AB校对
    'card.next_one': { zh: '换一个', en: 'Next', my: 'Next' }, // AB校对
    'card.draw_again': { zh: '再抽一个', en: 'Try Another', my: 'Try Again' }, // AB校对
    'card.no_voice': { zh: '暂无声音', en: 'No voice', my: 'No Voice' }, // AB校对

    // 18+ 年龄确认页
    'age.title': { zh: '18+ 年龄确认', en: '18+ Age Confirmation', my: '၁၈+ အသက်အတည်ပြု' },
    'age.desc': { zh: '本应用仅限 18 岁以上使用', en: 'This app is for users aged 18+ only.', my: 'အသက် ၁၈ နှစ်ပြည့်ပြီးမှ သုံးလို့ရမယ်နော်' },
    'age.confirm': { zh: '我已满 18 岁', en: 'I am 18+', my: '၁၈ နှစ်ပြည့်ပြီးပြီ' },

    // 性别设置页
    'onboard.title': { zh: '进入前先设置匹配偏好', en: 'Set Your Match Preferences', my: 'တွေ့ချင်တဲ့သူ အရင်ရွေးမယ်' },
    'onboard.sub': { zh: '选好你的性别与想认识的对象，进入后将严格只为你推荐符合条件的人', en: 'Choose your gender and who you want to meet. We will strictly match your preference.', my: 'ကိုယ့်ကျား/မ နဲ့ တွေ့ချင်တဲ့သူ ရွေးထားနော်၊ ရွေးထားတဲ့အတိုင်းပဲ ပြပေးမယ်' },
    'onboard.step1': { zh: '1. 我是', en: '1. I am', my: '၁။ ကိုယ်က' },
    'onboard.step2': { zh: '2. 我想匹配', en: '2. Match me with', my: '၂။ တွေ့ချင်တာ' },
    'onboard.confirm': { zh: '确认并进入 YinThan', en: 'Confirm & Enter YinThan', my: 'YinThan ထဲ ဝင်မယ်' },
    'onboard.pick_both': { zh: '请先选择你的性别和想匹配的对象', en: 'Please select both your gender and match preference', my: 'နှစ်ခုလုံး အရင်ရွေးပေးနော်' },
    'onboard.saved_toast': { zh: '已设置：{gender} · {target}', en: 'Saved: {gender} · {target}', my: 'ရွေးပြီးပြီ - {gender} · {target}' },

    // 地区选择弹窗
    'region.title': { zh: '选择锁定地区', en: 'Choose Region', my: 'မြို့ရွေးမယ်' },
    'region.gps_btn': { zh: '📍 使用当前 GPS 精准定位', en: '📍 Use Current GPS Location', my: '📍 GPS နဲ့ တည်နေရာရှာမယ်' },
    'region.hot_label': { zh: '热门地区', en: 'Popular Regions', my: 'လူများတဲ့ မြို့တွေ' },
    'region.custom_label': { zh: '自定义城市或区域（如：仰光·莱区）', en: 'Custom city or area (e.g. Yangon · Hlaing)', my: 'ကိုယ့်မြို့နာမည် ရိုက်ထည့်နိုင်တယ် (ဥပမာ - ရန်ကုန်)' },
    'region.custom_placeholder': { zh: '输入地区名称...', en: 'Enter region name...', my: 'မြို့နာမည် ရိုက်ထည့်...' },
    'region.lock_btn': { zh: '锁定', en: 'Lock', my: 'ရွေးမယ်' },
    'region.gps_unsupported': { zh: '当前环境不支持 GPS，请手动选择', en: 'GPS is not supported here. Please choose manually.', my: 'ဒီမှာ GPS သုံးမရဘူး၊ ကိုယ်တိုင်ရွေးလိုက်နော်' },
    'region.gps_locating': { zh: '正在获取 GPS 位置...', en: 'Getting GPS location...', my: 'GPS ရှာနေတယ်...' },
    'region.gps_manual_hint': { zh: '定位成功，请直接输入你所在地区名', en: 'Located! Please enter your region name.', my: 'တည်နေရာတွေ့ပြီ၊ မြို့နာမည် ရိုက်ထည့်လိုက်နော်' },
    'region.gps_denied': { zh: '未获定位权限，可直接点选或输入地区', en: 'Location permission denied. Pick or type a region.', my: 'တည်နေရာမရဘူး၊ ကိုယ်တိုင်ရွေး ဒါမှမဟုတ် ရိုက်ထည့်နော်' },
    'region.input_required': { zh: '请输入地区名', en: 'Please enter a region name', my: 'မြို့နာမည် ရိုက်ထည့်ဦးနော်' },
    'region.locked_toast': { zh: '已精准锁定：{city}', en: 'Region locked: {city}', my: '{city} ကို ရွေးလိုက်ပြီ' },

    // 信号页
    'signals.tab_received': { zh: '收到的', en: 'Received', my: 'ရထားတာ' },
    'signals.tab_sent': { zh: '我发出的', en: 'Sent', my: 'ပို့ထားတာ' },
    'signals.tab_exchanged': { zh: '已交换', en: 'Exchanged', my: 'လဲပြီးသား' },
    'signals.online_label': { zh: '此刻在线 · 点头像听听谁还没睡', en: 'Online now · Tap an avatar to hear who is awake', my: 'အခုအွန်လိုင်းရှိသူတွေ · ပုံနှိပ်ပြီး နားထောင်ကြည့်' },
    'signals.heard_title': { zh: '谁听过我的声音', en: 'Who Heard My Voice', my: 'ငါ့အသံ ဘယ်သူနားထောင်လဲ' },
    'signals.heard_desc': { zh: '实时去重统计 · 点此查看记录', en: 'Unique listeners · Tap to view history', my: 'နားထောင်သွားသူစာရင်း · နှိပ်ကြည့်လိုက်' },
    'signals.strip_empty': { zh: '暂时还没有在线的人，晚点再来看看', en: 'No one is online right now. Check back later!', my: 'အခုအွန်လိုင်းမရှိသေးဘူး၊ ခဏနေပြန်လာကြည့်နော်' },
    'signals.received_title': { zh: '收到的爱心', en: 'Received Hearts', my: 'ရထားတဲ့ အသည်းတွေ' },
    'signals.sent_title': { zh: '我发出的', en: 'Sent Hearts', my: 'ပို့ထားတဲ့ အသည်းတွေ' },
    'signals.exchanged_title': { zh: '已交换账号', en: 'Exchanged Accounts', my: 'လဲပြီးသား အကောင့်တွေ' },
    'signals.sent_you_heart': { zh: '向你发送了一颗爱心', en: 'sent you a heart', my: 'မင်းကို အသည်းပို့လိုက်တယ်' },
    'signals.received_empty': { zh: '暂无收到的爱心', en: 'No hearts received yet', my: 'အသည်းရထားတာ မရှိသေးဘူးနော်' },
    'signals.sent_empty': { zh: '还没有发出爱心，去星球听听声音吧', en: 'No hearts sent yet. Explore voices on Planet!', my: 'အသည်းမပို့ရသေးဘူး၊ Planet မှာ အသံနားထောင်ကြည့်လေ' },
    'signals.exchanged_empty': { zh: '双方同意爱心后，这里会显示对方的 Telegram 账号', en: 'Telegram usernames appear here once both accept.', my: 'နှစ်ဖက်လက်ခံပြီးရင် Telegram Username ဒီမှာပေါ်မယ်' },
    'signals.scam_tip': { zh: '提醒：不要转账，不要轻信陌生人资金往来', en: 'Safety tip: Never send money or trust financial requests from strangers.', my: 'သတိ - သူစိမ်းကို ငွေမလွှဲနဲ့၊ ငွေကိစ္စမယုံနဲ့နော်' },

    // 爱心与交换动作
    'greet.send_heart': { zh: '发送爱心', en: 'Send Heart', my: 'အသည်းပို့မယ်' },
    'greet.sent': { zh: '已发送爱心', en: 'Heart Sent', my: 'ပို့ပြီးပြီ' },
    'greet.accept_heart': { zh: '同意爱心', en: 'Accept Heart', my: 'လက်ခံမယ်' },
    'greet.exchanged': { zh: '已交换', en: 'Exchanged', my: 'လဲပြီးပြီ' },
    'greet.accept': { zh: '同意', en: 'Accept', my: 'လက်ခံမယ်' },
    'greet.reject': { zh: '拒绝', en: 'Decline', my: 'ငြင်းမယ်' },
    'greet.pending': { zh: '等待回应', en: 'Pending', my: 'စောင့်နေတယ်' },
    'greet.declined': { zh: '暂未同意', en: 'Declined', my: 'လက်မခံသေး' },
    'greet.chat_tg': { zh: '去 Telegram 聊', en: 'Chat on Telegram', my: 'Telegram မှာ Chat မယ်' },
    'greet.no_username': { zh: '暂无用户名', en: 'No username', my: 'Username မရှိသေး' },
    'greet.peer_no_username': { zh: '对方暂未设置 Telegram 用户名', en: 'This user has not set a Telegram username yet', my: 'တစ်ဖက်လူက Telegram Username မထည့်ရသေးဘူး' },
    'greet.sent_toast': { zh: '已发送爱心，等待对方同意', en: 'Heart sent! Waiting for response', my: 'အသည်းပို့လိုက်ပြီ၊ လက်ခံတာစောင့်လိုက်နော်' },
    'greet.new_received_toast': { zh: '收到一颗新的爱心 ❤️', en: 'You received a new heart ❤️', my: 'အသည်းအသစ်တစ်ခု ရထားတယ် ❤️' },
    'greet.new_exchanged_toast': { zh: '对方同意了你的爱心，已交换账号 🎉', en: 'Your heart was accepted! Accounts exchanged 🎉', my: 'တစ်ဖက်က လက်ခံလိုက်ပြီ၊ အကောင့်လဲပြီးပြီ 🎉' },
    'greet.accepted_toast': { zh: '已同意并交换账号', en: 'Accepted! Accounts exchanged', my: 'လက်ခံပြီး အကောင့်လဲလိုက်ပြီ' },
    'greet.accepted_no_username_toast': { zh: '已同意爱心，对方暂未设置 Telegram 用户名', en: 'Accepted, but this user has no Telegram username set', my: 'လက်ခံလိုက်ပြီ၊ တစ်ဖက်မှာ Username မရှိသေးဘူး' },
    'greet.declined_toast': { zh: '已拒绝该爱心', en: 'Heart declined', my: 'အသည်းကို ငြင်းလိုက်ပြီ' },
    'greet.paused_self_tip': { zh: '你已暂停匹配，请先到「我的」恢复匹配再发爱心', en: 'Matching is paused. Resume matching in Me before sending hearts', my: 'Matching ပိတ်ထားလို့ အသည်းပို့မရသေးဘူး၊ Me မှာ ပြန်ဖွင့်ပြီးမှ ပို့နော်' },
    'greet.quota_remaining': { zh: '今日爱心剩余 {left}/{limit}', en: 'Hearts left today: {left}/{limit}', my: 'ဒီနေ့ အသည်းလက်ကျန် {left}/{limit}' },

    // 听众记录弹窗
    'heard.title': { zh: '被听声音（{count} 人）', en: 'Heard By ({count})', my: 'နားထောင်သွားသူ ({count} ယောက်)' },
    'heard.row_desc': { zh: '听过你的声音名片（已去重）', en: 'Listened to your voice card', my: 'မင်း Voice Card ကို နားထောင်သွားတယ်' },
    'heard.empty': { zh: '还没有人听过你的声音，录好声音名片后会有人来听', en: 'No one has heard your voice yet. Record a voice card to get started!', my: 'ဘယ်သူမှ မနားထောင်သေးဘူး၊ Voice Card သွင်းထားလေ' },

    // 我的页
    'me.stat_heard': { zh: '被听声音', en: 'Heard', my: 'နားထောင်သူ' },
    'me.stat_hearts': { zh: '收到爱心', en: 'Hearts', my: 'ရတဲ့အသည်း' },
    'me.stat_exchanged': { zh: '已交换', en: 'Exchanged', my: 'လဲပြီးသား' },
    'me.bot_start_tip': { zh: '先给机器人 @YinThanBot 发个 /start，才能收到爱心提醒', en: 'Send /start to @YinThanBot first to receive heart alerts', my: 'အသည်းဝင်ရင် သိရအောင် Telegram Bot ထဲ /start အရင်နှိပ်ထားနော်' },
    'me.voice_card_title': { zh: '我的声音名片', en: 'My Voice Card', my: 'My Voice Card' }, // AB校对
    'me.recording': { zh: '正在录音', en: 'Recording', my: 'Recording' }, // AB校对
    'me.rec_start': { zh: '录制一段', en: 'Record', my: 'အသံသွင်းမယ်' },
    'me.rec_rerecord': { zh: '重新录制', en: 'Re-record', my: 'ပြန်သွင်းမယ်' },
    'me.rec_stop': { zh: '停止录制', en: 'Stop', my: 'ရပ်မယ်' },
    'me.not_recorded': { zh: '未录制', en: 'Not recorded', my: 'မသွင်းရသေး' },
    'voice.status_pending': { zh: '声音审核中，通过后他人可见', en: 'Voice under review, visible once approved', my: 'အသံစစ်နေတုန်း၊ အောင်မှ တခြားသူကြားရမယ်' },
    'voice.status_rejected': { zh: '声音未通过审核，请重新录制', en: 'Voice not approved, please re-record', my: 'အသံမအောင်ဘူး၊ ပြန်သွင်းပေးနော်' },
    'me.pause_matching': { zh: '暂停匹配', en: 'Pause Matching', my: 'Pause Matching' },
    'me.pause_matching_desc': { zh: '关掉后别人匹配不到你，已交换的不受影响', en: 'Turn off to hide from matching; exchanged accounts are unaffected', my: 'ပိတ်ထားရင် တခြားသူတွေ မင်းကို Match မရတော့ဘူး၊ လဲပြီးသားအကောင့်တွေတော့ မထိခိုက်ဘူးနော်' },
    'me.matching_paused_toast': { zh: '已暂停匹配，别人暂时匹配不到你', en: 'Matching paused. Others cannot find you for now', my: 'Matching ခဏပိတ်ထားလိုက်ပြီ၊ တခြားသူတွေ မင်းကို မတွေ့တော့ဘူးနော်' },
    'me.matching_resumed_toast': { zh: '已恢复匹配，欢迎回到星球', en: 'Matching resumed! Welcome back to the planet', my: 'Matching ပြန်ဖွင့်လိုက်ပြီ၊ Planet ထဲ ပြန်ကြိုဆိုပါတယ်' },
    'me.edit_profile': { zh: '编辑档案', en: 'Edit Profile', my: 'Edit Profile' },

    // 每日录音小题目
    'daily.prefix': { zh: '今日录音小题目：{prompt}', en: "Today's prompt: {prompt}", my: 'ဒီနေ့ အသံသွင်းခေါင်းစဉ် - {prompt}' }, // AB校对
    'daily.q0': { zh: '用一句话介绍你的城市', en: 'Describe your city in one sentence', my: 'ကိုယ့်မြို့အကြောင်း တစ်ကြောင်းတည်းနဲ့ ပြောပြပါဦး' }, // AB校对
    'daily.q1': { zh: '今天最开心的一件小事', en: 'One small happy moment from today', my: 'ဒီနေ့ အပျော်ဆုံးကိစ္စလေးတစ်ခု' }, // AB校对
    'daily.q2': { zh: '你家乡最好吃的是什么', en: 'What is the best food in your hometown?', my: 'ကိုယ့်ဇာတိမှာ ဘာအစားအစာ အကောင်းဆုံးလဲ' }, // AB校对
    'daily.q3': { zh: '最近单曲循环的一首歌', en: 'A song you have on repeat lately', my: 'အခုတလော ထပ်ခါထပ်ခါ နားထောင်နေတဲ့ သီချင်း' }, // AB校对
    'daily.q4': { zh: '深夜睡不着时你都在干嘛', en: 'What do you do when you cannot sleep?', my: 'ညဘက် အိပ်မပျော်ရင် ဘာလုပ်လေ့ရှိလဲ' }, // AB校对
    'daily.q5': { zh: '如果明天放假，你最想去哪', en: 'If tomorrow were a holiday, where would you go?', my: 'မနက်ဖြန် အားလပ်ရက်ဆို ဘယ်သွားချင်လဲ' }, // AB校对
    'daily.q6': { zh: '说一句你现在最想听的话', en: 'Say something you want to hear right now', my: 'အခု အကြားချင်ဆုံး စကားတစ်ခွန်း ပြောကြည့်လေ' }, // AB校对

    // 状态弹窗
    'mood.title': { zh: '此刻状态', en: 'Current Mood', my: 'Mood' },
    'mood.changed_toast': { zh: '状态已切换', en: 'Mood updated', my: 'Mood ပြောင်းပြီးပြီ' },

    // 编辑档案与头像
    'avatar.photo_label': { zh: '照片头像', en: 'Photo Avatar', my: 'Profile Photo' },
    'avatar.emoji_label': { zh: '虚拟头像', en: 'Emoji Avatar', my: 'Emoji Avatar' },
    'avatar.upload_btn': { zh: '上传照片', en: 'Upload Photo', my: 'ပုံတင်မယ်' },
    'avatar.use_emoji_btn': { zh: '使用虚拟头像', en: 'Use Emoji', my: 'Emoji သုံးမယ်' },
    'avatar.format_hint': { zh: '支持 JPG/PNG/WebP，原图不超过 2MB', en: 'JPG/PNG/WebP supported, max 2MB', my: 'JPG/PNG/WebP ရတယ်၊ 2MB အောက် ဖြစ်ရမယ်နော်' },
    'avatar.uploading': { zh: '正在上传头像...', en: 'Uploading avatar...', my: 'Profile ပုံ တင်နေတယ်...' },
    'avatar.uploaded_toast': { zh: '头像已上传，审核通过后他人可见', en: 'Avatar uploaded! Visible to others after review', my: 'ပုံတင်ပြီးပြီ၊ စစ်ပြီးရင် မြင်ရမယ်နော်' },
    'avatar.status_pending': { zh: '头像审核中，通过后他人可见', en: 'Avatar under review, visible once approved', my: 'ပုံစစ်နေတုန်း၊ အောင်မှ တခြားသူမြင်ရမယ်' },
    'avatar.status_rejected': { zh: '头像未通过审核，请重新上传', en: 'Avatar not approved, please upload another', my: 'ပုံမအောင်ဘူး၊ တခြားပုံ ပြန်တင်နော်' },
    'avatar.status_approved': { zh: '自定义头像已通过审核', en: 'Custom avatar approved', my: 'Profile ပုံ အတည်ပြုပြီးပြီ' },
    'avatar.removed_hint': { zh: '已移除照片，将使用虚拟头像', en: 'Photo removed, using emoji avatar', my: 'ဓာတ်ပုံဖယ်လိုက်ပြီ၊ Emoji ပဲ သုံးမယ်နော်' },
    'avatar.err_too_large': { zh: '图片不能超过 2MB，请重新选择', en: 'Image must be under 2MB', my: 'ပုံက 2MB ထက် ကြီးနေတယ်၊ ပြန်ရွေးနော်' },
    'avatar.err_not_image': { zh: '请选择图片文件', en: 'Please select an image file', my: 'ဓာတ်ပုံဖိုင်ပဲ ရွေးပေးနော်' },
    'avatar.err_process': { zh: '图片处理失败，请换一张重试', en: 'Failed to process image, please try another', my: 'ပုံလုပ်မရဘူး၊ တခြားပုံနဲ့ ထပ်စမ်းနော်' },
    'avatar.upload_failed': { zh: '头像上传失败，请稍后重试', en: 'Avatar upload failed, please try again', my: 'ပုံတင်မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'avatar.preview_only': { zh: '头像已预览（请在 Telegram 中打开以上传）', en: 'Avatar previewed (open in Telegram to upload)', my: 'ပုံကြိုကြည့်ပြီးပြီ (တင်ချင်ရင် Telegram ထဲကနေ ဖွင့်နော်)' },
    'edit.gender_label': { zh: '我的性别（正式版注册后可设为锁定）', en: 'My Gender', my: 'ကိုယ့်ကျား/မ' },
    'edit.target_label': { zh: '我想匹配', en: 'Match me with', my: 'တွေ့ချင်တဲ့သူ' },
    'edit.name_label': { zh: '昵称', en: 'Nickname', my: 'နာမည်' },
    'edit.city_label': { zh: '所在地区', en: 'Region', my: 'နေတဲ့မြို့' },
    'edit.bio_label': { zh: '一句话简介', en: 'Short Bio', my: 'Bio' },
    'edit.bio_placeholder': { zh: '选填，写一句介绍自己', en: 'Optional: write a short line about yourself', my: 'ကိုယ့်အကြောင်း တစ်ကြောင်းရေးထားလေ' },
    'edit.saved_toast': { zh: '档案已更新', en: 'Profile updated', my: 'Profile ပြင်ပြီးပြီ' },

    // 举报与拉黑弹窗
    'report.btn': { zh: '举报', en: 'Report', my: 'Report' },
    'report.title': { zh: '举报或拉黑 {name}', en: 'Report or Block {name}', my: '{name} ကို Report / Block မလား' },
    'report.note': { zh: '举报后将自动拉黑对方，对方不会知道', en: 'Reporting will also block this user silently.', my: 'Report လုပ်ရင် အလိုအလျောက် Block သွားမယ်၊ သူမသိဘူးနော်' },
    'report.r0': { zh: '广告引流 / 留联系方式', en: 'Spam / External contact', my: 'Spam / ပြင်ပအကောင့်ခေါ်တာ' },
    'report.r1': { zh: '色情低俗或违规语音', en: 'Inappropriate or explicit voice', my: 'မသင့်တော်တဲ့ / ညစ်ညမ်းအသံ' },
    'report.r2': { zh: '诈骗或骚扰行为', en: 'Scam or harassment', my: 'Scam / နှောင့်ယှက်တာ' },
    'report.r3': { zh: '不感兴趣（不再推荐）', en: 'Not interested (hide)', my: 'စိတ်မဝင်စားဘူး (ထပ်မပြနဲ့)' },
    'report.muted_toast': { zh: '已屏蔽，不再向你推荐', en: 'Hidden. You will not see this user again.', my: 'ဖျောက်လိုက်ပြီ၊ ထပ်မပြတော့ဘူးနော်' },
    'report.done_toast': { zh: '已提交举报并自动屏蔽对方', en: 'Report submitted and user blocked', my: 'Report တင်ပြီး Block လိုက်ပြီ' },
    'block.btn': { zh: '拉黑', en: 'Block', my: 'Block' },
    'block.direct_btn': { zh: '直接拉黑', en: 'Block Directly', my: 'Block မယ်' },
    'block.confirm_title': { zh: '确认拉黑 {name}？', en: 'Block {name}?', my: '{name} ကို Block မှာ သေချာလား?' },
    'block.confirm_note': { zh: '拉黑后将不再向你推荐对方，互动记录也会移除，对方不会知道。', en: 'You will no longer see each other and past interactions will be removed silently.', my: 'Block လိုက်ရင် ထပ်မတွေ့တော့ဘဲ မှတ်တမ်းတွေပါ ဖျက်သွားမယ်။ သူမသိဘူးနော်။' },
    'block.confirm_btn': { zh: '确认拉黑', en: 'Confirm Block', my: 'Block' },
    'block.done_toast': { zh: '已拉黑，对方不会知道', en: 'Blocked silently', my: 'Block လိုက်ပြီ၊ သူမသိဘူး' },

    // 语音与录音提示
    'voice.no_voice': { zh: '对方还没录好声音名片', en: 'No voice card available yet', my: 'တစ်ဖက်က Voice Card မသွင်းရသေးဘူးနော်' },
    'voice.play_failed': { zh: '这段声音暂时播放不了', en: 'Unable to play this voice right now', my: 'ဒီအသံ ဖွင့်လို့မရဘူးဖြစ်နေတယ်' },
    'voice.rec_unsupported_env': { zh: '当前环境暂不支持录音，请换浏览器或在 Telegram 里打开', en: 'Recording is not supported here. Please open in Telegram.', my: 'ဒီမှာ အသံသွင်းမရဘူး၊ Telegram ထဲကနေ ဖွင့်ပေးနော်' },
    'voice.rec_unsupported': { zh: '当前环境暂不支持录音', en: 'Recording is not supported in this browser', my: 'ဒီမှာ အသံသွင်းမရဘူး' },
    'voice.rec_done': { zh: '录制完成，点击语音条试听', en: 'Recorded! Tap the bar to preview', my: 'သွင်းပြီးပြီ၊ နှိပ်ပြီး ပြန်နားထောင်ကြည့်လေ' },
    'voice.mic_denied': { zh: '请允许麦克风权限后再录制', en: 'Please allow microphone access', my: 'Mic ခွင့်ပြုချက် အရင်ပေးဦးနော်' },
    'voice.uploading': { zh: '正在上传声音到云端...', en: 'Uploading voice...', my: 'အသံတင်နေတယ်...' },
    'voice.upload_failed_local': { zh: '本地已录制，云端上传失败', en: 'Recorded locally, but cloud upload failed', my: 'ဖုန်းထဲသွင်းပြီးပြီ၊ Cloud တင်မရဘူးဖြစ်နေတယ်' },
    'voice.synced': { zh: '声音名片已同步云端', en: 'Voice synced to cloud', my: 'Voice Card သိမ်းပြီးပြီ' },
    'voice.someone_heard': { zh: '有人刚刚听了你的声音名片', en: 'Someone just heard your voice', my: 'တစ်ယောက်ယောက်က မင်းအသံ နားထောင်သွားတယ်' },

    // 内容安全拦截提示（guard.js）
    'guard.link': { zh: '暂不支持发送链接', en: 'Links are not allowed', my: 'Link တွေ ပို့လို့မရဘူးနော်' },
    'guard.contact': { zh: '请勿发送外部联系方式', en: 'External contacts are not allowed', my: 'ပြင်ပဆက်သွယ်ရန်တွေ မထည့်နဲ့နော်' },
    'guard.phone': { zh: '请勿发送手机号或长数字', en: 'Phone numbers are not allowed', my: 'ဖုန်းနံပါတ်တွေ ပို့လို့မရဘူးနော်' },
    'guard.banned': { zh: '消息包含违规词，无法发送', en: 'Restricted content detected', my: 'မသင့်တော်တဲ့ စကားလုံးပါနေလို့ ပို့မရဘူးနော်' },
    'edit.guard_name': {
      zh: '昵称不能包含链接、联系方式或违规词，请修改后再保存',
      en: 'Nickname cannot contain links, contact info, or restricted words. Please edit and try again.',
      my: 'နာမည်ထဲမှာ Link၊ ဆက်သွယ်ရန် ဒါမှမဟုတ် မသင့်တော်တဲ့စကားလုံး မထည့်နဲ့နော်၊ ပြင်ပြီးမှ သိမ်းပေးပါ'
    },
    'edit.guard_bio': {
      zh: '简介不能包含链接、联系方式或违规词，请修改后再保存',
      en: 'Bio cannot contain links, contact info, or restricted words. Please edit and try again.',
      my: 'Bio ထဲမှာ Link၊ ဆက်သွယ်ရန် ဒါမှမဟုတ် မသင့်တော်တဲ့စကားလုံး မထည့်နဲ့နော်၊ ပြင်ပြီးမှ သိမ်းပေးပါ'
    },

    // Telegram 环境与错误横幅/网关错误（db.js）
    'tg.open_in_tg': { zh: '请在 Telegram 里打开 YinThan 才能使用完整功能', en: 'Please open YinThan in Telegram for full features', my: 'အစုံသုံးချင်ရင် Telegram ထဲကနေ YinThan ဖွင့်ပေးနော်' },
    'tg.open_in_tg_banner': { zh: '请在 Telegram 里打开 YinThan 才能使用完整功能（{code}）', en: 'Please open YinThan in Telegram for full features ({code})', my: 'အစုံသုံးချင်ရင် Telegram ထဲကနေ YinThan ဖွင့်ပေးနော် ({code})' },
    'err.with_code': { zh: '{msg}（{code}）', en: '{msg} ({code})', my: '{msg} ({code})' },
    'err.auth_failed_banner': { zh: '登录验证失败，请关闭后重新打开（{code}）', en: 'Authentication failed. Please close and reopen ({code})', my: 'ဝင်မရဘူးဖြစ်နေတယ်၊ ပိတ်ပြီး ပြန်ဖွင့်ကြည့်နော် ({code})' },
    'err.guard_link': { zh: '暂不支持发送链接，消息已被拦截', en: 'Links are not allowed. Message blocked.', my: 'Link တွေ ပို့မရလို့ တားထားတယ်နော်' },
    'err.guard_contact': { zh: '请勿发送外部联系方式，消息已被拦截', en: 'External contacts are not allowed. Message blocked.', my: 'ပြင်ပဆက်သွယ်ရန်တွေ မထည့်နဲ့နော်၊ တားထားတယ်' },
    'err.guard_phone': { zh: '请勿发送手机号或长数字，消息已被拦截', en: 'Phone numbers are not allowed. Message blocked.', my: 'ဖုန်းနံပါတ်တွေ ပို့မရလို့ တားထားတယ်နော်' },
    'err.guard_banned': { zh: '消息包含违规词，无法发送', en: 'Restricted content detected', my: 'မသင့်တော်တဲ့ စကားလုံးပါနေလို့ ပို့မရဘူးနော်' },
    'err.content_blocked': { zh: '消息包含不允许发送的内容，已被拦截', en: 'Message contains restricted content and was blocked', my: 'ခွင့်မပြုတဲ့ စာသားပါနေလို့ တားထားတယ်နော်' },
    'err.action_get_me': { zh: '获取个人档案失败，请稍后重试', en: 'Failed to load profile. Please try again.', my: 'Profile ဖွင့်မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_save_profile': { zh: '档案同步失败，请稍后重试', en: 'Failed to sync profile. Please try again.', my: 'Profile သိမ်းမရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_set_language': { zh: '语言偏好同步失败', en: 'Failed to sync language preference', my: 'ဘာသာစကား သိမ်းမရဘူး' },
    'err.action_set_visibility': { zh: '切换匹配状态失败，请稍后重试', en: 'Failed to update matching status. Please try again.', my: 'Matching အခြေအနေ ပြောင်းမရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_get_pool': { zh: '加载匹配池失败，请稍后重试', en: 'Failed to load matches. Please try again.', my: 'လူစာရင်းဖွင့်မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_send_greet': { zh: '爱心发送失败，请稍后重试', en: 'Failed to send heart. Please try again.', my: 'အသည်းပို့မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_list_greets': { zh: '爱心列表加载失败', en: 'Failed to load hearts', my: 'အသည်းစာရင်း ဖွင့်မရဘူး' },
    'err.action_respond_greet': { zh: '操作失败，请稍后重试', en: 'Action failed. Please try again.', my: 'လုပ်မရဘူးဖြစ်နေတယ်၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_record_listen': { zh: '收听记录同步失败', en: 'Failed to sync listen record', my: 'နားထောင်မှတ်တမ်း သိမ်းမရဘူး' },
    'err.action_get_listens': { zh: '听众记录加载失败', en: 'Failed to load listeners', my: 'နားထောင်သူစာရင်း ဖွင့်မရဘူး' },
    'err.action_report': { zh: '举报提交失败，请稍后重试', en: 'Failed to submit report. Please try again.', my: 'Report တင်မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_block': { zh: '拉黑同步失败，请稍后重试', en: 'Failed to sync block. Please try again.', my: 'Block မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_unblock': { zh: '取消拉黑失败，请稍后重试', en: 'Failed to unblock. Please try again.', my: 'Unblock မရဘူး၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.action_get_blocks': { zh: '拉黑名单加载失败', en: 'Failed to load block list', my: 'Block စာရင်း ဖွင့်မရဘူး' },
    'err.action_create_voice_upload': { zh: '获取语音上传链接失败，请稍后重试', en: 'Failed to get voice upload link. Please try again.', my: 'အသံတင်ဖို့ လင့်ခ်မရဘူး၊ ထပ်စမ်းကြည့်နော်' },
    'err.action_create_avatar_upload': { zh: '获取头像上传链接失败，请稍后重试', en: 'Failed to get avatar upload link. Please try again.', my: 'ပုံတင်ဖို့ လင့်ခ်မရဘူး၊ ထပ်စမ်းကြည့်နော်' },
    'err.action_sign_voices': { zh: '语音播放链接获取失败', en: 'Failed to load voice audio link', my: 'အသံဖွင့်ဖို့ လင့်ခ်မရဘူး' },
    'err.request_failed': { zh: '请求失败，请稍后重试', en: 'Request failed. Please try again.', my: 'အဆင်မပြေဘူးဖြစ်နေတယ်၊ ထပ်စမ်းကြည့်နော်' },
    'err.code_unauthorized': { zh: '登录验证失败，请关闭后重新打开', en: 'Authentication failed. Please close and reopen.', my: 'ဝင်မရဘူးဖြစ်နေတယ်၊ ပိတ်ပြီး ပြန်ဖွင့်ကြည့်နော်' },
    'err.code_rate_limited': { zh: '操作太频繁，请稍后再试', en: 'Too many requests. Please slow down.', my: 'ခဏခဏနှိပ်တာ များနေတယ်၊ ခဏနေမှ ထပ်စမ်းနော်' },
    'err.code_account_banned': { zh: '账号已被限制使用', en: 'This account has been restricted', my: 'ဒီအကောင့်ကို ကန့်သတ်ထားတယ်' },
    'err.code_profile_required': { zh: '请先完成个人资料设置', en: 'Please complete your profile first', my: 'Profile အရင်ဖြည့်ပေးဦးနော်' },
    'err.code_blocked': { zh: '无法与对方互动', en: 'Unable to interact with this user', my: 'ဒီသူနဲ့ ဆက်သွယ်လို့မရဘူး' },
    'err.code_target_unavailable': { zh: '对方当前不可用或已离开', en: 'This user is currently unavailable', my: 'ဒီသူ အခုမရှိတော့ဘူး' },
    'err.code_invalid_audio_type': { zh: '不支持的音频格式，请重新录制', en: 'Unsupported audio format. Please re-record.', my: 'ဒီအသံဖိုင်ပုံစံ မရဘူး၊ ပြန်သွင်းပေးနော်' },
    'err.code_invalid_voice_path': { zh: '语音文件路径无效，请重新录制', en: 'Invalid voice path. Please re-record.', my: 'အသံဖိုင်လမ်းကြောင်း မမှန်ဘူး၊ ပြန်သွင်းပေးနော်' },
    'err.code_invalid_image_type': { zh: '不支持的图片格式，请重新选择', en: 'Unsupported image format', my: 'ဒီပုံဖိုင်ပုံစံ မရဘူး၊ တခြားပုံရွေးနော်' },
    'err.code_invalid_avatar_path': { zh: '头像路径无效，请重新上传', en: 'Invalid avatar path, please re-upload', my: 'ပုံလမ်းကြောင်း မမှန်ဘူး၊ ပြန်တင်ပေးနော်' },
    'err.code_invalid_content': { zh: '消息内容长度不合法', en: 'Invalid message length', my: 'စာအရှည် မမှန်ဘူးနော်' },
    'err.code_invalid_name': { zh: '昵称长度不合法（1~32字）', en: 'Nickname must be 1–32 characters', my: 'နာမည်က ၁ မှ ၃၂ လုံးအတွင်း ဖြစ်ရမယ်နော်' },
    'err.code_invalid_city': { zh: '地区名称不合法', en: 'Invalid region name', my: 'မြို့နာမည် မမှန်ဘူးနော်' },
    'err.code_invalid_bio': { zh: '简介过长（最多200字）', en: 'Bio is too long (max 200 chars)', my: 'Bio ရှည်လွန်းနေတယ် (အများဆုံး 200 လုံးပဲနော်)' },
    'err.code_invalid_tags': { zh: '兴趣标签格式有误（最多4个）', en: 'Invalid tags format (max 4)', my: 'Tag ပုံစံ မမှန်ဘူး (အများဆုံး 4 ခုပဲနော်)' },
    'err.code_invalid_language': { zh: '不支持的语言设置', en: 'Unsupported language', my: 'ဒီဘာသာစကား မရဘူးနော်' },
    'err.code_invalid_visibility': { zh: '匹配状态参数无效', en: 'Invalid visibility value', my: 'Matching အခြေအနေ မမှန်ဘူးနော်' },
    'err.code_matching_paused': { zh: '你已暂停匹配，请先恢复匹配再发爱心', en: 'Matching is paused. Please resume matching before sending hearts.', my: 'Matching ပိတ်ထားလို့ အသည်းပို့မရသေးဘူး၊ ပြန်ဖွင့်ပြီးမှ ပို့နော်' },
    'err.code_target_paused': { zh: '对方已暂停匹配，暂时无法发送爱心', en: 'This user has paused matching and cannot receive hearts right now.', my: 'တစ်ဖက်လူက Matching ခဏပိတ်ထားလို့ အသည်းပို့မရသေးဘူးနော်' },
    'err.code_invalid_reason': { zh: '举报原因无效', en: 'Invalid report reason', my: 'တိုင်တဲ့အကြောင်းရင်း မမှန်ဘူး' },
    'err.code_daily_greet_limit': { zh: '今日爱心次数已达上限（{limit}次），明天再来吧', en: 'Daily heart limit reached ({limit}/day). Come back tomorrow!', my: 'ဒီနေ့ အသည်း {limit} ကြိမ် ပြည့်သွားပြီ၊ မနက်ဖြန်မှ ထပ်ပို့နော်' },
    'err.code_already_greeted': { zh: '你已经向对方发送过爱心啦', en: 'You already sent a heart to this person', my: 'ဒီသူကို အသည်းပို့ပြီးသားလေ' }, // AB校对
    'err.code_greet_not_found': { zh: '该爱心记录不存在', en: 'Heart record not found', my: 'အသည်းမှတ်တမ်း မတွေ့ဘူး' }, // AB校对
    'err.code_greet_already_responded': { zh: '这条爱心已经处理过了', en: 'This heart was already handled', my: 'ဒီအသည်းကို လုပ်ပြီးသားလေ' }, // AB校对
    'err.code_forbidden': { zh: '无权执行该操作', en: 'Permission denied', my: 'ဒီလိုလုပ်ခွင့် မရှိဘူးနော်' }, // AB校对
    'err.listen_poll_paused': { zh: '网络连接不稳定，听众刷新暂时中断', en: 'Network unstable, listener refresh paused', my: 'လိုင်းမကောင်းလို့ နားထောင်သူစာရင်း ခဏရပ်နေတယ်' }, // AB校对
    'err.greet_poll_paused': { zh: '网络连接不稳定，爱心刷新暂时中断', en: 'Network unstable, heart refresh paused', my: 'လိုင်းမကောင်းလို့ အသည်းစာရင်း ခဏရပ်နေတယ်' } // AB校对
  };

  // 枚举值映射（存储值 -> 字典 key）
  const ENUM_MAPS = {
    gender: {
      '男生': 'enum.gender.male',
      '女生': 'enum.gender.female'
    },
    target_only: {
      '男生': 'enum.target_only.male',
      '女生': 'enum.target_only.female'
    },
    city: {
      '仰光': 'enum.city.yangon',
      '曼德勒': 'enum.city.mandalay',
      '内比都': 'enum.city.naypyidaw',
      '东枝': 'enum.city.taunggyi',
      '腊戌': 'enum.city.lashio',
      '毛淡棉': 'enum.city.mawlamyine',
      '曼谷': 'enum.city.bangkok',
      '新加坡': 'enum.city.singapore',
      '吉隆坡': 'enum.city.kualalumpur',
      '全部地区': 'enum.city.all'
    },
    mood: {
      '深夜失眠中': 'enum.mood.insomnia',
      '咖啡续命中': 'enum.mood.coffee',
      '戴耳机放空': 'enum.mood.headphones',
      '找人开黑': 'enum.mood.gaming',
      '随便聊聊': 'enum.mood.chat',
      '有点emo': 'enum.mood.emo',
      '同频灵魂': 'enum.mood.soulmate'
    }
  };

  // 反向城市名表（显示名 -> 规范存储值，用于编辑档案/自定义地区输入回存）
  const CITY_REVERSE = Object.create(null);
  Object.keys(ENUM_MAPS.city).forEach(canonical => {
    const key = ENUM_MAPS.city[canonical];
    const entry = DICT[key];
    CITY_REVERSE[canonical.toLowerCase()] = canonical;
    if (entry) {
      LANGS.forEach(l => {
        if (entry[l]) CITY_REVERSE[String(entry[l]).trim().toLowerCase()] = canonical;
      });
    }
  });

  function interpolate(str, params) {
    if (!params) return str;
    return String(str).replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? String(params[k]) : m));
  }

  function detectInitialLang() {
    try {
      const saved = String(localStorage.getItem('ss_lang') || '').trim().toLowerCase();
      if (LANGS.includes(saved)) return saved;
    } catch (e) {}
    try {
      const tg = typeof window !== 'undefined' && window.Telegram && window.Telegram.WebApp;
      const lc = tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.language_code;
      if (typeof lc === 'string' && lc.trim()) {
        const norm = lc.trim().toLowerCase();
        if (norm === 'my' || norm.startsWith('my-') || norm.startsWith('my_')) return 'my';
        if (norm === 'zh' || norm.startsWith('zh-') || norm.startsWith('zh_')) return 'zh';
        return 'en';
      }
    } catch (e) {}
    return 'my';
  }

  let curLang = detectInitialLang();

  function translateKey(key, params, langOverride) {
    const lang = langOverride || curLang;
    const entry = DICT[key];
    if (!entry) return key;
    const raw = entry[lang] != null ? entry[lang] : (entry.en != null ? entry.en : entry.zh);
    return interpolate(raw, params);
  }

  function translateEnum(type, value, langOverride) {
    const lang = langOverride || curLang;
    const val = value == null ? '' : String(value).trim();
    if (type === 'name') {
      if (!val || val === '灵魂旅人') return translateKey('common.default_name', null, lang);
      if (val === '神秘灵魂') return translateKey('common.mystery_soul', null, lang);
      if (val === '对方') return translateKey('common.other_user', null, lang);
      const m = val.match(/^灵魂\s*(\d+)$/);
      if (m) return translateKey('common.soul_num', { num: m[1] }, lang);
      return val;
    }
    const map = ENUM_MAPS[type];
    if (map && map[val]) {
      return translateKey(map[val], null, lang);
    }
    if (type === 'target_only' && !val) {
      return translateKey('enum.unset', null, lang);
    }
    return val;
  }

  function normalizeCity(input) {
    const s = String(input || '').trim();
    if (!s) return '';
    return CITY_REVERSE[s.toLowerCase()] || s;
  }

  // 缅语允许年轻人常用的英文潮词/产品术语白名单（仍拦截误粘贴的未译英文句）
  const MY_EN_WHITELIST = new Set([
    'YinThan', 'Telegram', 'Bot', 'start',
    'Planet', 'Signals', 'Me', 'Mood', 'Soul', 'Match', 'Traveler', 'Mystery',
    'Pause', 'Matching',
    'Voice', 'Blind', 'Box', 'Card', 'My', 'Try', 'One', 'Again', 'Next', 'No',
    'Online', 'Chat', 'Profile', 'Edit', 'Photo', 'Emoji', 'Avatar', 'Bio', 'Tag',
    'Invite', 'Friends',
    'Report', 'Block', 'Unblock', 'Spam', 'Scam', 'Cancel', 'OK',
    'Username', 'Settings', 'GPS', 'Mic', 'Cloud', 'Link', 'Recording',
    'JPG', 'PNG', 'WebP', 'MB'
  ]);

  function auditDict() {
    const issues = [];
    const phRe = /\{(\w+)\}/g;
    const enWordRe = /[A-Za-z]+/g;
    const cjkRe = /[\u4e00-\u9fff]/;
    const getPhs = s => {
      const set = new Set();
      let m;
      phRe.lastIndex = 0;
      while ((m = phRe.exec(String(s || ''))) !== null) set.add(m[1]);
      return [...set].sort().join(',');
    };
    Object.keys(DICT).forEach(key => {
      const e = DICT[key];
      if (!e || typeof e !== 'object') {
        issues.push({ key, issue: 'invalid_entry' });
        return;
      }
      LANGS.forEach(l => {
        if (typeof e[l] !== 'string' || !e[l].trim()) {
          issues.push({ key, lang: l, issue: 'missing_translation' });
        }
      });
      const basePh = getPhs(e.zh);
      ['en', 'my'].forEach(l => {
        if (getPhs(e[l]) !== basePh) {
          issues.push({ key, lang: l, issue: 'placeholder_mismatch', expected: basePh, actual: getPhs(e[l]) });
        }
        if (typeof e[l] === 'string' && cjkRe.test(e[l])) {
          issues.push({ key, lang: l, issue: 'cjk_residual' });
        }
      });
      // 扫描 my 文案英文单词残留（白名单允许年轻人常用英文潮词/产品术语）
      if (typeof e.my === 'string') {
        const cleaned = e.my.replace(/\{\w+\}/g, ' ');
        let wm;
        enWordRe.lastIndex = 0;
        while ((wm = enWordRe.exec(cleaned)) !== null) {
          if (!MY_EN_WHITELIST.has(wm[0])) {
            issues.push({ key, lang: 'my', issue: 'my_english_residual', word: wm[0] });
          }
        }
      }
    });
    return issues;
  }

  // Node CLI 完整性审计模式：node lang.js --audit
  if (typeof window === 'undefined') {
    if (typeof module !== 'undefined' && module.exports) {
      module.exports = { DICT, ENUM_MAPS, LANGS, translateKey, translateEnum, normalizeCity, auditDict };
    }
    if (typeof require === 'function' && require.main === module) {
      const fs = require('fs');
      const path = require('path');
      const dir = __dirname;
      const dictIssues = auditDict();
      const missingKeys = [];
      const residuals = [];

      const htmlFiles = ['index.html', 'start.html'];
      const jsFiles = ['guard.js', 'app1.js', 'app2.js', 'app3.js', 'db.js'];

      htmlFiles.forEach(f => {
        const p = path.join(dir, f);
        if (!fs.existsSync(p)) return;
        const src = fs.readFileSync(p, 'utf8');
        let m;
        const keyRe = /data-i18n(?:-placeholder)?="([^"]+)"/g;
        while ((m = keyRe.exec(src)) !== null) {
          if (!DICT[m[1]]) missingKeys.push({ file: f, key: m[1] });
        }
        // 检查无 data-i18n 的文本节点中是否残留中文
        const noScript = src.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
        const tagTextRe = /<([a-z0-9]+)([^>]*)>([^<]*[\u4e00-\u9fff][^<]*)<\/\1>/gi;
        while ((m = tagTextRe.exec(noScript)) !== null) {
          const attrs = m[2] || '';
          const txt = m[3].trim();
          if (!txt) continue;
          if (!/data-i18n=/.test(attrs) && !/id="(?:headerMood|regionLabel|meName)"/.test(attrs)) {
            residuals.push({ file: f, text: txt });
          }
        }
      });

      const CANONICAL_STORED = new Set([
        ...Object.keys(ENUM_MAPS.gender),
        ...Object.keys(ENUM_MAPS.city),
        ...Object.keys(ENUM_MAPS.mood),
        '灵魂旅人', '神秘灵魂', '对方',
        '广告引流', '色情低俗', '诈骗骚扰', '不感兴趣', '其他'
      ]);

      jsFiles.forEach(f => {
        const p = path.join(dir, f);
        if (!fs.existsSync(p)) return;
        const src = fs.readFileSync(p, 'utf8');
        let m;
        const tRe = /\bt\(\s*'([a-z0-9_.]+)'\s*[,)]/g;
        while ((m = tRe.exec(src)) !== null) {
          if (!DICT[m[1]]) missingKeys.push({ file: f, key: m[1] });
        }
        // 去除注释与 guard.js 违禁词表/正则后，按 JS token 扫描字符串中的残留中文
        let stripped = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
        if (f === 'guard.js') {
          stripped = stripped.replace(/const BANNED_ZH\s*=\s*\[[\s\S]*?\];/, '')
            .replace(/const RE_CONTACT_STRONG\s*=.*?;/, '')
            .replace(/const RE_CONTACT_PLATFORM\s*=.*?;/, '')
            .replace(/const RE_CN_SOLICIT\s*=.*?;/, '');
        }
        const cjkSeqRe = /[\u4e00-\u9fff]+[a-zA-Z0-9]*/g;
        const lines = stripped.split('\n');
        lines.forEach((line, idx) => {
          let cm;
          cjkSeqRe.lastIndex = 0;
          while ((cm = cjkSeqRe.exec(line)) !== null) {
            const word = cm[0];
            if (CANONICAL_STORED.has(word)) continue;
            residuals.push({ file: f, line: idx + 1, text: word });
          }
        });
      });

      const ok = !dictIssues.length && !missingKeys.length && !residuals.length;
      console.log(JSON.stringify({ ok, totalKeys: Object.keys(DICT).length, dictIssues, missingKeys, residuals }, null, 2));
      process.exit(ok ? 0 : 1);
    }
    return;
  }

  // 浏览器环境初始化：兜底注入缅文字体与语言切换按钮样式
  if (!document.querySelector('link[href*="Noto+Sans+Myanmar"]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Myanmar:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  const style = document.createElement('style');
  style.textContent = `
    #ssLangBtn {
      background: rgba(20, 34, 96, 0.62); color: #f5f9ff;
      border: 1px solid rgba(148, 197, 255, 0.28); border-radius: 999px;
      padding: 4px 10px; font-size: 11px; font-weight: 600;
      backdrop-filter: blur(10px); cursor: pointer;
      box-shadow: 0 0 12px rgba(94, 234, 212, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.16);
      white-space: nowrap; flex-shrink: 0;
    }
    @media (max-width: 390px) {
      #ssLangBtn { padding: 3px 8px; font-size: 11px; }
    }
  `;
  document.head.appendChild(style);

  function syncLangClasses() {
    document.documentElement.lang = curLang === 'zh' ? 'zh-CN' : curLang;
    LANGS.forEach(l => {
      const cls = 'lang-' + l;
      const on = curLang === l;
      document.documentElement.classList.toggle(cls, on);
      if (document.body) document.body.classList.toggle(cls, on);
    });
  }
  syncLangClasses();

  function applyStaticI18n(root) {
    const scope = root || document;
    syncLangClasses();
    scope.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (key && DICT[key]) {
        const next = translateKey(key);
        if (el.textContent !== next) el.textContent = next;
      }
    });
    scope.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key && DICT[key]) {
        const next = translateKey(key);
        if (el.placeholder !== next) el.placeholder = next;
      }
    });
  }

  function refreshAllUI() {
    applyStaticI18n(document);
    if (typeof window.renderHeader === 'function') window.renderHeader();
    if (typeof window.renderRegion === 'function') window.renderRegion();
    if (typeof window.renderOrbit === 'function') window.renderOrbit(true);
    if (typeof window.renderSignals === 'function') window.renderSignals();
    if (typeof window.renderMe === 'function') window.renderMe();
    if (typeof window.renderDailyPrompt === 'function') window.renderDailyPrompt();
    if (typeof window.ssRerenderActiveModal === 'function') window.ssRerenderActiveModal();
    if (typeof window.ssRerenderBanner === 'function') window.ssRerenderBanner();
    if (typeof window.ssRerenderToast === 'function') window.ssRerenderToast();
  }

  function setLang(nextLang, opts) {
    if (!LANGS.includes(nextLang)) return curLang;
    curLang = nextLang;
    try { localStorage.setItem('ss_lang', curLang); } catch (e) {}
    const btn = document.getElementById('ssLangBtn');
    if (btn) btn.textContent = LABELS[curLang];
    refreshAllUI();
    if ((!opts || !opts.skipSync) && typeof window.ssSyncLanguage === 'function') {
      window.ssSyncLanguage(curLang);
    }
    return curLang;
  }

  // 浏览器运行时翻译完整性检查函数
  function auditDomResiduals() {
    const dictIssues = auditDict();
    const domResiduals = [];
    const cjkRe = /[\u4e00-\u9fff]/;
    const myRe = /[\u1000-\u109f]/;
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.id === 'ssLangBtn') continue;
      if (['SCRIPT', 'STYLE'].includes(parent.tagName)) continue;
      if (parent.closest('[data-i18n-user="1"]')) continue;
      const text = (node.nodeValue || '').trim();
      if (!text) continue;
      if (curLang !== 'zh' && cjkRe.test(text)) {
        domResiduals.push({ type: 'text', selector: parent.id ? '#' + parent.id : parent.className || parent.tagName, text });
      } else if (curLang !== 'my' && myRe.test(text)) {
        domResiduals.push({ type: 'text', selector: parent.id ? '#' + parent.id : parent.className || parent.tagName, text });
      }
    }
    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(el => {
      const ph = (el.placeholder || '').trim();
      if (!ph) return;
      if ((curLang !== 'zh' && cjkRe.test(ph)) || (curLang !== 'my' && myRe.test(ph))) {
        domResiduals.push({ type: 'placeholder', selector: el.id ? '#' + el.id : el.tagName, text: ph });
      }
    });
    return { ok: dictIssues.length === 0 && domResiduals.length === 0, lang: curLang, dictIssues, domResiduals };
  }

  // 暴露全局 i18n API
  window.t = function (key, params) { return translateKey(key, params); };
  window.ssT = window.t;
  window.te = function (type, value) { return translateEnum(type, value); };
  window.ssTEnum = window.te;
  window.ssGetLang = function () { return curLang; };
  window.ssSetLang = setLang;
  window.ssNormalizeCity = normalizeCity;
  window.ssApplyStaticI18n = applyStaticI18n;
  window.ssAuditI18n = auditDomResiduals;
  window.ssI18n = { DICT, ENUM_MAPS, LANGS, t: window.t, te: window.te, getLang: window.ssGetLang, setLang, normalizeCity, audit: auditDomResiduals };

  function mountLangButton() {
    if (document.getElementById('ssLangBtn')) return;
    const btn = document.createElement('button');
    btn.id = 'ssLangBtn';
    btn.textContent = LABELS[curLang];
    btn.onclick = () => {
      const next = LANGS[(LANGS.indexOf(curLang) + 1) % LANGS.length];
      setLang(next);
    };
    const hdrSlot = document.querySelector('header .header-actions') || document.querySelector('header');
    (hdrSlot || document.body).appendChild(btn);
    applyStaticI18n(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountLangButton);
  } else {
    mountLangButton();
  }
})();
