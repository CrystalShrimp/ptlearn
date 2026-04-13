#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Meme 趣味文章生成器
将 input.json 中的中法混排文本转换为结构化 JSON

用法：
    python generate.py
"""
import re
import json
import sys
import unicodedata
from pathlib import Path

# 路径配置
SCRIPT_DIR = Path(__file__).resolve().parent
INPUT_PATH = SCRIPT_DIR / "input.json"
OUTPUT_PATH = SCRIPT_DIR / "output.json"
INIT_PATH = SCRIPT_DIR / ".." / ".." / "public" / "assets" / "init" / "meme_init.json"

# Pattern handles @pt@（cn） format
PATTERN = re.compile(r'@([^@]+)@（([^）]+)）')


def parse_annotated_text(text: str):
    """解析带有 @fr@（cn） 标注的文本"""
    parts = []
    last = 0
    for m in PATTERN.finditer(text):
        s, e = m.start(), m.end()
        if s > last:
            seg = text[last:s]
            if seg:
                parts.append(seg)
        fr = m.group(1).strip()
        cn = m.group(2).strip() if m.group(2) else ""
        parts.append({"fr": fr, "cn": cn})
        last = e
    if last < len(text):
        tail = text[last:]
        if tail:
            parts.append(tail)
    return parts


def slugify(s: str) -> str:
    """将字符串转换为安全的文件名"""
    s = unicodedata.normalize('NFKD', s)
    s = s.encode('ascii', 'ignore').decode('ascii')
    s = s.lower()
    s = re.sub(r'[^a-z0-9]+', '_', s)
    s = s.strip('_')
    return s or 'item'


def main():
    print(f"📂 读取输入: {INPUT_PATH}")
    
    if not INPUT_PATH.exists():
        print(f"❌ 输入文件不存在: {INPUT_PATH}", file=sys.stderr)
        sys.exit(1)

    raw = INPUT_PATH.read_text(encoding='utf-8')
    data = json.loads(raw)
    
    if not isinstance(data, dict):
        print("❌ 输入 JSON 必须是对象/字典格式", file=sys.stderr)
        sys.exit(1)

    struct_list = []
    seen = set()
    audio_items = []
    
    i = 1
    for title, txt in data.items():
        parsed = parse_annotated_text(str(txt))
        struct_list.append({
            'id': f'm{i}', 
            'title': title, 
            'content': parsed,
            'lastDate': '2000-01-01',
            'level': 0
        })
        i += 1
        
        # 收集音频待办
        for node in parsed:
            if isinstance(node, dict) and node.get('fr'):
                fr = node['fr']
                if fr in seen:
                    continue
                seen.add(fr)
                audio_items.append([fr, f'audio_{slugify(fr)}.mp3'])

    # 保存到 output.json
    OUTPUT_PATH.write_text(
        json.dumps(struct_list, ensure_ascii=False, indent=2), 
        encoding='utf-8'
    )
    print(f"✅ 输出已保存: {OUTPUT_PATH}")

    # 同步到 init 文件
    INIT_PATH.parent.mkdir(parents=True, exist_ok=True)
    INIT_PATH.write_text(
        json.dumps(struct_list, ensure_ascii=False, indent=2), 
        encoding='utf-8'
    )
    print(f"✅ 已同步到: {INIT_PATH}")

    print(f"\n📊 统计:")
    print(f"   - 文章数: {len(struct_list)}")
    print(f"   - 词汇数: {len(audio_items)}")


if __name__ == '__main__':
    main()
