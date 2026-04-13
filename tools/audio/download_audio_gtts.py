import os
import json
import time
from pathlib import Path
from gtts import gTTS

# Use existing lists
parent_dir = Path(__file__).resolve().parent
VOCAB_LIST_PATH = parent_dir / "audio_todo_list.json"
CHAT_LIST_PATH = parent_dir / "audio_chat_list.json"

DIR_WORDS = parent_dir / ".." / ".." / "public" / "assets" / "audio" / "words"
DIR_SENTENCES = parent_dir / ".." / ".." / "public" / "assets" / "audio" / "sentences"

os.makedirs(DIR_WORDS, exist_ok=True)
os.makedirs(DIR_SENTENCES, exist_ok=True)

def download_list(items, out_dir, label):
    print(f"\n🚀 Checking {label} using gTTS...")
    count = 0
    success = 0
    skipped = 0
    fail = 0
    
    # items format: [[text, filename], ...]
    if not items:
        print("Empty list.")
        return

    for item in items:
        text = item[0]
        # Filename might be full path or just name. Clean it.
        fname = os.path.basename(item[1]) 
        fpath = out_dir / fname
        
        count += 1
        
        if fpath.exists() and fpath.stat().st_size > 500:
            skipped += 1
            continue

        print(f"[{count}/{len(items)}] 🔊 {text} -> {fname}")
        
        try:
            # gTTS default lang is 'en', we need 'fr'
            tts = gTTS(text, lang='fr')
            tts.save(str(fpath))
            success += 1
            # Sleep slightly to avoid rate limiting
            time.sleep(0.5)
        except Exception as e:
            print(f"❌ Failed: {e}")
            fail += 1
            # Wait longer on potential rate limit
            time.sleep(2)

    print(f"🏁 {label}: Success {success}, Skipped {skipped}, Failed {fail}")

def main():
    # 1. Vocab
    vocab = []
    if VOCAB_LIST_PATH.exists():
        with open(VOCAB_LIST_PATH, 'r', encoding='utf-8') as f:
            vocab = json.load(f)
            
    # 2. Chat
    chat = []
    if CHAT_LIST_PATH.exists():
        with open(CHAT_LIST_PATH, 'r', encoding='utf-8') as f:
            chat = json.load(f)

    download_list(vocab, DIR_WORDS, "Vocab")
    download_list(chat, DIR_SENTENCES, "Chat Sentences")

if __name__ == '__main__':
    main()
