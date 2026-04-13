# -*- coding: utf-8 -*-
"""
法语 A2 对话语料批量生成器
使用 DeepSeek API 自动生成所有主题的对话场景

每个主题生成:
- Batch A: 顺利流程 (Standard Path) - 3个场景
- Batch B: 冲突场景 (Conflict/Problem Solving) - 3个场景

用法：
    python generate_chat_with_deepseek.py
"""
import json
import time
import re
from pathlib import Path
from openai import OpenAI
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'config'))
from config_fr import THEME_CONFIG, THEME_IDS

parent_dir = Path(__file__).resolve().parent

# =================配置区=================
DEEPSEEK_API_KEY = "sk-3ed8585d113c4e14a5ab350ea2c7a232"
DEEPSEEK_BASE_URL = "https://api.deepseek.com"

OUTPUT_PATH = parent_dir / "output.json"
INIT_PATH = parent_dir / ".." / ".." / "public" / "assets" / "init" / "chat_init.json"

# 每个批次的场景数
SCENES_PER_BATCH = 3

# =================Prompt模板=================
SYSTEM_PROMPT = """你是一位专业的法语教学专家，精通法语 A2 级别的语法和日常对话。
你的任务是生成法语学习对话场景数据。

每个对话场景必须包含：
1. id: 场景唯一ID (格式: s1, s2, s3...)
2. title: 英文标题描述场景
3. messages: 包含2条消息 (ask和reply)

每条消息格式：
{
  "role": "ask" 或 "reply",
  "text": "完整法语句子",
  "gap_text": "带填空的句子 (用 ___ 替换要填的动词)",
  "correct_verb": "正确的动词形式",
  "scramble": ["句子", "拆分", "成", "单词", "数组", "标点也是独立元素"],
  "tense": "present/past/future",
  "audio": "audio_chat_X_Y.mp3",
  "en": "英文翻译"
}

规则：
1. 每个场景必须严格包含一问一答。
2. 极简原则：每句话只能包含一个核心意思，严禁出现多重提问或带有多个子句的长句。
3. 长度控制：每句话控制在 5-10 个单词以内。
4. gap_text 中只挖空一个关键动词。
5. scramble 数组包含句子的所有单词及末尾标点（打乱顺序）。
6. 使用法语日常用语，难度适合 A2 级别。
7. 音频命名格式: audio_chat_场景号_消息号.mp3"""

def get_chat_prompt(theme_id: str, batch_type: str, start_id: int) -> str:
    """生成特定主题和批次的提示词"""
    theme = THEME_CONFIG[theme_id]
    
    batch_desc = {
        "A": "顺利流程 (Standard Path) - 正常的日常交流场景，极为简练的一问一答",
        "B": "冲突/问题场景 (Conflict/Problem Solving) - 简单明了的问题解决场景"
    }
    
    return f"""请为法语 A2 学习生成 {SCENES_PER_BATCH} 个对话场景。

主题：{theme['name']} ({theme['name_cn']})
范围：{', '.join(theme['scope'])}
语法重点：{', '.join(theme['grammar'])}

批次类型：{batch_desc[batch_type]}

ID起始：s{start_id}
音频命名起始：audio_chat_{start_id}_1.mp3

要求：
1. 生成 {SCENES_PER_BATCH} 个极简对话场景。
2. 核心要求：每条消息仅含一个简单句，不要有 'et', 'mais', 'parce que' 连接的复杂句。
3. 问句纯粹提问，答句纯粹回答。
4. 确保 gap_text 挖空处为变位后的形式。

请直接输出一个JSON数组，不要输出其他文字说明。"""


def call_deepseek_api(prompt: str) -> list:
    """调用 DeepSeek API 生成对话"""
    client = OpenAI(
        api_key=DEEPSEEK_API_KEY,
        base_url=DEEPSEEK_BASE_URL
    )
    
    try:
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=8000
        )
        
        content = response.choices[0].message.content.strip()
        
        # 清理可能的 markdown 代码块
        if content.startswith("```"):
            lines = content.split("\n")
            # 找到第一个 [ 或 { 开始的行
            start_idx = 0
            for i, line in enumerate(lines):
                if line.strip().startswith('[') or line.strip().startswith('{'):
                    start_idx = i
                    break
                if i == 0 and '```' in line:
                    continue
            # 找到最后一个 ] 或 } 结束的行
            end_idx = len(lines)
            for i in range(len(lines) - 1, -1, -1):
                if lines[i].strip().endswith(']') or lines[i].strip().endswith('}'):
                    end_idx = i + 1
                    break
                if '```' in lines[i]:
                    continue
            content = "\n".join(lines[start_idx:end_idx])
        
        # 解析 JSON
        data = json.loads(content)
        return data
        
    except json.JSONDecodeError as e:
        print(f"❌ JSON 解析失败: {e}")
        print(f"原始内容前500字符: {content[:500]}")
        return []
    except Exception as e:
        print(f"❌ API 调用失败: {e}")
        return []


def validate_scene(scene: dict) -> bool:
    """验证场景数据格式"""
    required_keys = ["id", "title", "messages"]
    if not all(k in scene for k in required_keys):
        return False
    if not isinstance(scene["messages"], list) or len(scene["messages"]) < 2:
        return False
    return True


def add_default_fields(scene: dict) -> dict:
    """添加默认字段"""
    scene["lastDate"] = "2000-01-01"
    scene["level"] = 0
    
    # 为每条消息添加默认 feedback
    for msg in scene.get("messages", []):
        if "feedback" not in msg:
            msg["feedback"] = {
                "error_tag": "",
                "hint_text": "",
                "explanation": ""
            }
    
    return scene


def generate_all_chat():
    """生成所有主题的对话"""
    all_scenes = []
    scene_counter = 1
    
    for theme_id in THEME_IDS:
        theme = THEME_CONFIG[theme_id]
        print(f"\n{'='*50}")
        print(f"💬 处理主题: {theme_id} - {theme['name']}")
        print(f"{'='*50}")
        
        for batch in ["A", "B"]:
            print(f"\n🔄 生成 Batch {batch}...")
            
            prompt = get_chat_prompt(theme_id, batch, scene_counter)
            scenes = call_deepseek_api(prompt)
            
            if scenes:
                valid_scenes = []
                for scene in scenes:
                    if validate_scene(scene):
                        scene = add_default_fields(scene)
                        # 添加主题标识
                        scene["theme"] = theme_id
                        valid_scenes.append(scene)
                    else:
                        print(f"⚠️ 跳过无效场景: {scene.get('id', 'unknown')}")
                
                all_scenes.extend(valid_scenes)
                scene_counter += len(valid_scenes)
                print(f"✅ 成功生成 {len(valid_scenes)} 个场景")
            else:
                print(f"⚠️ 生成失败，跳过")
            
            # 避免 API 限速
            time.sleep(2)
    
    return all_scenes


def save_chat(chat_data: list):
    """保存对话数据到文件"""
    # 保存到输出文件
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(chat_data, f, ensure_ascii=False, indent=2)
    print(f"\n✅ 对话数据已保存到: {OUTPUT_PATH}")
    
    # 同时导出到 init 文件
    with open(INIT_PATH, 'w', encoding='utf-8') as f:
        json.dump(chat_data, f, ensure_ascii=False, indent=2)
    print(f"✅ 已导出到: {INIT_PATH}")


def main():
    print("🚀 开始使用 DeepSeek API 生成法语 A2 对话语料...")
    print(f"目标：8 主题 × 2 批次 × {SCENES_PER_BATCH} 场景 = {8*2*SCENES_PER_BATCH} 个对话场景")
    
    chat_data = generate_all_chat()
    
    # 统计
    print(f"\n📊 总计生成 {len(chat_data)} 个对话场景")
    
    if chat_data:
        save_chat(chat_data)
        print("\n🎉 生成完成！")
    else:
        print("\n⚠️ 没有生成任何有效数据")


if __name__ == "__main__":
    main()
