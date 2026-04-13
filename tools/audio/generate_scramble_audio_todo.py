#!/usr/bin/env python3
"""
Generate an audio todo list JSON from BOTH `chat_init.json` and `meme_init.json`.
Extracts:
1. 'scramble' words from Chat.
2. 'fr' words from Meme content objects.

Usage:
  python tools/audio/generate_scramble_audio_todo.py
"""
import argparse
import json
import os
import re
import unicodedata

# Paths relative to project root (assuming script run from root or tools/audio)
# We will resolve absolute paths based on this script's location
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, '..', '..'))

CHAT_INIT_PATH = os.path.join(PROJECT_ROOT, 'public', 'assets', 'init', 'chat_init.json')
MEME_INIT_PATH = os.path.join(PROJECT_ROOT, 'public', 'assets', 'init', 'meme_init.json')
OUTPUT_PATH = os.path.join(SCRIPT_DIR, 'audio_todo_list.json')

def slugify(word):
    # Normalize unicode, remove diacritics, lowercase, replace non-word with underscore
    if word is None:
        return ''
    s = str(word)
    s = unicodedata.normalize('NFD', s)
    s = ''.join(ch for ch in s if not unicodedata.combining(ch))
    s = s.lower()
    # replace any sequence of non-alphanumeric with underscore
    s = re.sub(r"[^a-z0-9]+", '_', s)
    s = s.strip('_')
    if s == '':
        s = 'tok'
    return s

def extract_chat_words(data):
    words = []
    if not isinstance(data, list):
        return words
    for convo in data:
        msgs = convo.get('messages') or []
        for msg in msgs:
            # 1. Scramble arrays
            scr = msg.get('scramble')
            if isinstance(scr, list):
                for token in scr:
                    if token:
                        word = str(token).strip()
                        if word: words.append(word)
            # 2. Extract words from raw text if scramble missing? 
            # (Ideally we rely on scramble field provided by data generator)
    return words

def extract_meme_words(data):
    words = []
    if not isinstance(data, list):
        return words
    for item in data:
        content = item.get('content') or []
        for segment in content:
            # Structure: { "fr": "word", "cn": "xxx" }
            if isinstance(segment, dict):
                fr = segment.get('fr')
                if fr:
                    word = str(fr).strip()
                    if word: words.append(word)
    return words

def main():
    print(f"Scanning Chat data: {CHAT_INIT_PATH}")
    chat_words = []
    if os.path.exists(CHAT_INIT_PATH):
        with open(CHAT_INIT_PATH, 'r', encoding='utf-8') as f:
            chat_data = json.load(f)
            chat_words = extract_chat_words(chat_data)
    else:
        print("Warning: chat_init.json not found")

    print(f"Scanning Meme data: {MEME_INIT_PATH}")
    meme_words = []
    if os.path.exists(MEME_INIT_PATH):
        with open(MEME_INIT_PATH, 'r', encoding='utf-8') as f:
            meme_data = json.load(f)
            meme_words = extract_meme_words(meme_data)
    else:
        print("Warning: meme_init.json not found")

    all_words = chat_words + meme_words
    print(f"Found {len(chat_words)} chat words, {len(meme_words)} meme words. Total raw: {len(all_words)}")

    # Deduplicate
    seen = set()
    unique = []
    for w in all_words:
        if w in seen: continue
        seen.add(w)
        unique.append(w)
    
    # Generate filenames
    filename_map = {}
    used_filenames = {}
    out_list = []

    for w in unique:
        base = slugify(w)
        fname = f"audio_{base}.mp3"
        if fname in used_filenames:
            used_filenames[fname] += 1
            fname = f"audio_{base}_{used_filenames[fname]}.mp3"
        else:
            used_filenames[fname] = 0
        
        filename_map[w] = fname
        out_list.append([w, fname])
    
    # Write output
    os.makedirs(os.path.dirname(OUTPUT_PATH) or '.', exist_ok=True)
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(out_list, f, ensure_ascii=False, indent=2)

    print(f"✅ Generated {len(out_list)} audio tasks in {OUTPUT_PATH}")

if __name__ == '__main__':
    main()
