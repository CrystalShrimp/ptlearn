export const APP_CONFIG = {
  paths: {
    data: {
      vocab: '/assets/init/vocab_init.json',
      chat: '/assets/init/chat_init.json',
      meme: '/assets/init/meme_init.json',
    },
    audio: {
      words: '/assets/audio/words',
      sentences: '/assets/audio/sentences'
    }
  },
  srs: {
    storageKeys: {
      vocab: 'fr_app_vocab_v1',
      chat: 'fr_app_chat_v1',
      settings: 'fr_app_settings_v1',
      vocabSession: 'fr_app_vocab_session_v1',
      chatSession: 'fr_app_chat_session_v1',
    },
    intervals: { 1: 1, 2: 2, 3: 4, 4: 8, 5: 15, 6: 9999 },
    dailyGoals: {
      defaultWord: 20,
      defaultChat: 10
    }
  }
};
