# -*- coding: utf-8 -*-
"""
法语 A2 学习软件配置文件
French A2 Learning App Configuration

8大主题矩阵 (The 8-Theme Matrix)
每个主题包含核心语法挂载点
"""

# =================主题配置=================
THEME_CONFIG = {
    "th01_social": {
        "name": "Social & People",
        "name_cn": "社交与人物",
        "scope": ["自我介绍", "家庭", "性格", "外貌"],
        "grammar": ["Être/Avoir", "Adjectives (BANGS)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)", 
            "C": "描述/属性 (Attributes)"
        }
    },
    "th02_food": {
        "name": "Food & Dining",
        "name_cn": "饮食与餐饮",
        "scope": ["食材", "超市", "餐厅", "烘焙"],
        "grammar": ["Partitive (du/de la)", "En (quantity)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th03_routine": {
        "name": "Daily Routine",
        "name_cn": "日常生活",
        "scope": ["起居", "时间", "频率", "周末"],
        "grammar": ["Reflexive Verbs (se laver)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th04_transport": {
        "name": "Transport & City",
        "name_cn": "交通与城市",
        "scope": ["问路", "地铁/公交", "打车"],
        "grammar": ["Prepositions (au/en)", "Y (J'y vais)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th05_home": {
        "name": "Home & Living",
        "name_cn": "居家生活",
        "scope": ["家具", "家务", "找房/租房"],
        "grammar": ["Imparfait (Description)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th06_health": {
        "name": "Health & Body",
        "name_cn": "健康与身体",
        "scope": ["身体部位", "生病", "药房"],
        "grammar": ["Avoir mal à", "Il faut"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th07_work": {
        "name": "Work & Edu",
        "name_cn": "工作与教育",
        "scope": ["职业", "面试", "学校生活"],
        "grammar": ["Passé Composé (Avoir vs Être)"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    },
    "th08_leisure": {
        "name": "Leisure & Nature",
        "name_cn": "休闲与自然",
        "scope": ["天气", "旅行计划", "运动"],
        "grammar": ["Futur Proche vs Futur Simple"],
        "batches": {
            "A": "名词 (Objects)",
            "B": "动词/动作 (Actions)",
            "C": "描述/属性 (Attributes)"
        }
    }
}

# =================生产规模配置=================
SCALE_CONFIG = {
    "vocab": {
        "themes": 8,
        "batches_per_theme": 3,  # A, B, C
        "items_per_batch": 20,
        "total": 480  # 8 * 3 * 20
    },
    "chat": {
        "themes": 8,
        "batches_per_theme": 2,  # A (顺利), B (冲突)
        "scenes_per_batch": 3,
        "total": 48  # 8 * 2 * 3
    },
    "meme": {
        "status": "pending",  # 第二阶段处理
        "total": 0
    }
}

# =================语言配置=================
LANG_CONFIG = {
    "source_lang": "fr",        # 法语
    "source_name": "French",
    "target_lang": "en",        # 英语翻译
    "target_name": "English",
    "audio_lang": "fr",         # Bing TTS 语言代码
    "gender_markers": {
        "m": "le",              # 阳性定冠词
        "f": "la",              # 阴性定冠词
        "m_indef": "un",        # 阳性不定冠词
        "f_indef": "une"        # 阴性不定冠词
    }
}

# =================路径配置=================
AUDIO_OUTPUT_PATH = r'D:\ForRunning\ForDev\ptlearn\public\assets\audio\words'
AUDIO_SENTENCES_PATH = r'D:\ForRunning\ForDev\ptlearn\public\assets\audio\sentences'

# =================主题ID列表（用于遍历）=================
THEME_IDS = [
    "th01_social",
    "th02_food", 
    "th03_routine",
    "th04_transport",
    "th05_home",
    "th06_health",
    "th07_work",
    "th08_leisure"
]

# =================辅助函数=================
def get_theme_info(theme_id):
    """获取主题详细信息"""
    return THEME_CONFIG.get(theme_id, None)

def get_all_themes():
    """获取所有主题配置"""
    return THEME_CONFIG

def get_batch_label(batch_code):
    """获取批次标签 A/B/C"""
    labels = {
        "A": "Objects (名词)",
        "B": "Actions (动词)",
        "C": "Attributes (描述)"
    }
    return labels.get(batch_code, batch_code)
