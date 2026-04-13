# -*- coding: utf-8 -*-
"""
从 chat_init.json 提取音频待办列表
"""
import json
from pathlib import Path

parent_dir = Path(__file__).resolve().parent
# project_root = tools/chat -> tools -> root
project_root = parent_dir.parent.parent
chat_init_path = project_root / "public" / "assets" / "init" / "chat_init.json"
output_path = project_root / "tools" / "audio" / "audio_chat_list.json"

def extract_chat_audio():
    try:
        with open(chat_init_path, 'r', encoding='utf-8') as f:
            scenes = json.load(f)
    except FileNotFoundError:
        print(f"❌ 找不到文件: {chat_init_path}")
        return

    audio_list = []
    
    for scene in scenes:
        for msg in scene.get("messages", []):
            text = msg.get("text", "")
            audio = msg.get("audio", "")
            
            if text and audio:
                # 检查是否已有相同文件名
                if not any(item[1] == audio for item in audio_list):
                    audio_list.append([text, audio])

    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(audio_list, f, ensure_ascii=False, indent=2)
    
    print(f"✅ 已提取 {len(audio_list)} 条对话音频记录")
    print(f"📄 保存至: {output_path}")

if __name__ == "__main__":
    extract_chat_audio()
