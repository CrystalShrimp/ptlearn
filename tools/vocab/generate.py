# -*- coding: utf-8 -*-
"""
法语 A2 词汇批量生成器
使用 DeepSeek API 自动生成所有主题的词汇语料

用法：
    python generate_vocab_with_deepseek.py
"""
import json
import time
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

# 每个批次生成的词汇数量
ITEMS_PER_BATCH = 20

# =================Prompt模板=================
SYSTEM_PROMPT = """你是一位专业的法语教学专家，精通法语 A2 级别的词汇和语法。
你的任务是生成符合特定格式的法语学习词汇数据。

输出格式要求（JSON数组）：
每个词条是一个数组，格式为：
[法语词组, 法语短语, 词性数组, 英文翻译数组]

示例：
["le père", "aimer le père", ["v", "NaN", "n"], ["love", "NaN", "father"]]

规则：
1. 法语词组必须包含定冠词（le/la/l'/les）
2. 法语短语应该是一个简单的动词+名词结构
3. 词性数组中：v=动词, n=名词, adj=形容词, NaN=冠词/介词等
4. 英文翻译数组与法语短语一一对应
5. 注意法语名词的阴阳性（阳性用 le，阴性用 la）"""

def get_batch_prompt(theme_id: str, batch_type: str, gender: str) -> str:
    """生成特定主题和批次的提示词"""
    theme = THEME_CONFIG[theme_id]
    gender_word = "阳性 (le)" if gender == "m" else "阴性 (la)"
    article = "le" if gender == "m" else "la"
    
    batch_descriptions = {
        "A": f"名词（Objects）- 与该主题相关的具体事物、人物、地点。使用 {article} 开头。",
        "B": f"动词主导短语（Actions）- 该主题常用的动作和行为。名词使用 {article}。",
        "C": f"描述性词汇（Attributes）- 该主题相关的形容词和描述。名词使用 {article}。"
    }
    
    return f"""请为法语 A2 学习生成 {ITEMS_PER_BATCH} 个{gender_word}词汇。

主题：{theme['name']} ({theme['name_cn']})
范围：{', '.join(theme['scope'])}
语法重点：{', '.join(theme['grammar'])}

批次类型：{batch_descriptions[batch_type]}

要求：
1. 生成 {ITEMS_PER_BATCH} 个词条
2. 所有名词必须是{gender_word}
3. 词汇难度适合 A2 级别
4. 短语结构简单实用
5. 确保覆盖该主题的不同方面

请直接输出JSON数组，不要包含其他文字说明。"""


def call_deepseek_api(prompt: str) -> list:
    """调用 DeepSeek API 生成词汇"""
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
            max_tokens=4000
        )
        
        content = response.choices[0].message.content.strip()
        
        # 清理可能的 markdown 代码块
        if content.startswith("```"):
            lines = content.split("\n")
            content = "\n".join(lines[1:-1])
        
        # 解析 JSON
        data = json.loads(content)
        return data
        
    except json.JSONDecodeError as e:
        print(f"❌ JSON 解析失败: {e}")
        print(f"原始内容: {content[:500]}")
        return []
    except Exception as e:
        print(f"❌ API 调用失败: {e}")
        return []


def generate_all_vocab():
    """生成所有主题的词汇"""
    all_vocab = {}
    
    for theme_id in THEME_IDS:
        theme = THEME_CONFIG[theme_id]
        print(f"\n{'='*50}")
        print(f"📚 处理主题: {theme_id} - {theme['name']}")
        print(f"{'='*50}")
        
        for batch in ["A", "B", "C"]:
            for gender in ["m", "f"]:
                key = f"{theme_id}_{gender}"
                if key not in all_vocab:
                    all_vocab[key] = []
                
                print(f"\n🔄 生成 {key} Batch {batch}...")
                
                prompt = get_batch_prompt(theme_id, batch, gender)
                vocab_items = call_deepseek_api(prompt)
                
                if vocab_items:
                    all_vocab[key].extend(vocab_items)
                    print(f"✅ 成功生成 {len(vocab_items)} 个词条")
                else:
                    print(f"⚠️ 生成失败，跳过")
                
                # 避免 API 限速
                time.sleep(1)
    
    return all_vocab


def save_vocab(vocab_data: dict):
    """保存词汇数据到文件"""
    with open(OUTPUT_PATH, 'w', encoding='utf-8') as f:
        json.dump(vocab_data, f, ensure_ascii=False, indent=2)
    print(f"\n✅ 词汇数据已保存到: {OUTPUT_PATH}")


def main():
    print("🚀 开始使用 DeepSeek API 生成法语 A2 词汇...")
    print(f"目标：8 主题 × 3 批次 × 2 性别 × {ITEMS_PER_BATCH} 词/批 = {8*3*2*ITEMS_PER_BATCH} 词条")
    
    vocab_data = generate_all_vocab()
    
    # 统计
    total = sum(len(v) for v in vocab_data.values())
    print(f"\n📊 总计生成 {total} 个词条")
    
    save_vocab(vocab_data)
    
    print("\n🎉 生成完成！运行以下命令处理数据：")
    print("   python vocab_generator_fr.py")


if __name__ == "__main__":
    main()
