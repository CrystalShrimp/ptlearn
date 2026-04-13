import { Preferences } from '@capacitor/preferences';

const KEYS = {
  VOCAB: 'pt_app_vocab_log',
  CHAT: 'pt_app_chat_log'
};

export const DataManager = {
  // 初始化数据（核心逻辑）
  init: async () => {
    try {
      // 1. 尝试从手机“硬盘”里读
      const { value: localVocab } = await Preferences.get({ key: KEYS.VOCAB });
      
      if (localVocab) {
        console.log("📦 发现旧存档，直接加载");
        return JSON.parse(localVocab);
      } else {
        // 2. 手机里没存档（第一次打开），去读“出厂设置”（Assets）
        console.log("✨ 首次启动，读取内置词库...");
        // 这里的 fetch 会由 Capacitor 拦截，自动去读 APK 里的 assets 文件夹
        const res = await fetch('/assets/vocab/vocab_log.json');
        const seedData = await res.json();
        
        // 3. 把“出厂设置”抄一份到手机“硬盘”，以后就读这一份
        await Preferences.set({ key: KEYS.VOCAB, value: JSON.stringify(seedData) });
        
        return seedData;
      }
    } catch (e) {
      console.error("初始化失败", e);
      return [];
    }
  },

  // 保存进度
  save: async (newData) => {
    await Preferences.set({ key: KEYS.VOCAB, value: JSON.stringify(newData) });
    console.log("💾 进度已保存");
  }
};