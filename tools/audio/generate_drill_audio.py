"""
generate_drill_audio.py - 生成法语数字音频 (0-100)
用于 Number Drill 模块
"""

import asyncio
import os
import json
from pathlib import Path
from playwright.async_api import async_playwright

parent_dir = Path(__file__).resolve().parent

DIR_WORDS = parent_dir / ".." / ".." / "public" / "assets" / "audio" / "words"

BING_URL = "https://www.bing.com/translator?ref=TThis&from=fr&to=zh-Hans&isTTRefreshQuery=1"
SELECTOR_INPUT = 'div#tta_input_ta[contenteditable="true"]'
SELECTOR_PLAY_BTN = 'div#tta_playiconsrc[role="button"]' 

# 确保目录存在
os.makedirs(DIR_WORDS, exist_ok=True)

# 法语数字 0-100
FRENCH_NUMBERS = {
    0: "zéro",
    1: "un",
    2: "deux",
    3: "trois",
    4: "quatre",
    5: "cinq",
    6: "six",
    7: "sept",
    8: "huit",
    9: "neuf",
    10: "dix",
    11: "onze",
    12: "douze",
    13: "treize",
    14: "quatorze",
    15: "quinze",
    16: "seize",
    17: "dix-sept",
    18: "dix-huit",
    19: "dix-neuf",
    20: "vingt",
    21: "vingt et un",
    22: "vingt-deux",
    23: "vingt-trois",
    24: "vingt-quatre",
    25: "vingt-cinq",
    26: "vingt-six",
    27: "vingt-sept",
    28: "vingt-huit",
    29: "vingt-neuf",
    30: "trente",
    31: "trente et un",
    32: "trente-deux",
    33: "trente-trois",
    34: "trente-quatre",
    35: "trente-cinq",
    36: "trente-six",
    37: "trente-sept",
    38: "trente-huit",
    39: "trente-neuf",
    40: "quarante",
    41: "quarante et un",
    42: "quarante-deux",
    43: "quarante-trois",
    44: "quarante-quatre",
    45: "quarante-cinq",
    46: "quarante-six",
    47: "quarante-sept",
    48: "quarante-huit",
    49: "quarante-neuf",
    50: "cinquante",
    51: "cinquante et un",
    52: "cinquante-deux",
    53: "cinquante-trois",
    54: "cinquante-quatre",
    55: "cinquante-cinq",
    56: "cinquante-six",
    57: "cinquante-sept",
    58: "cinquante-huit",
    59: "cinquante-neuf",
    60: "soixante",
    61: "soixante et un",
    62: "soixante-deux",
    63: "soixante-trois",
    64: "soixante-quatre",
    65: "soixante-cinq",
    66: "soixante-six",
    67: "soixante-sept",
    68: "soixante-huit",
    69: "soixante-neuf",
    70: "soixante-dix",
    71: "soixante et onze",
    72: "soixante-douze",
    73: "soixante-treize",
    74: "soixante-quatorze",
    75: "soixante-quinze",
    76: "soixante-seize",
    77: "soixante-dix-sept",
    78: "soixante-dix-huit",
    79: "soixante-dix-neuf",
    80: "quatre-vingts",
    81: "quatre-vingt-un",
    82: "quatre-vingt-deux",
    83: "quatre-vingt-trois",
    84: "quatre-vingt-quatre",
    85: "quatre-vingt-cinq",
    86: "quatre-vingt-six",
    87: "quatre-vingt-sept",
    88: "quatre-vingt-huit",
    89: "quatre-vingt-neuf",
    90: "quatre-vingt-dix",
    91: "quatre-vingt-onze",
    92: "quatre-vingt-douze",
    93: "quatre-vingt-treize",
    94: "quatre-vingt-quatorze",
    95: "quatre-vingt-quinze",
    96: "quatre-vingt-seize",
    97: "quatre-vingt-dix-sept",
    98: "quatre-vingt-dix-huit",
    99: "quatre-vingt-dix-neuf",
    100: "cent",
}

async def run_download():
    """
    下载法语数字音频 0-100
    """
    # 构建下载列表
    items = []
    for num, french_text in FRENCH_NUMBERS.items():
        filename = f"audio_{num}.mp3"
        items.append([french_text, filename])
    
    print(f"\n🚀 开始下载法语数字音频 (共 {len(items)} 项)")
    
    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--autoplay-policy=no-user-gesture-required", "--disable-gpu"]
        )
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            locale="fr-FR",
            viewport={"width":1280, "height":800}
        )
        page = await context.new_page()

        try:
            print(f"🔗 打开 Bing 翻译...")
            await page.goto(BING_URL, timeout=60000, wait_until="domcontentloaded")
            await page.wait_for_timeout(3000)
            
            # 等待输入框
            await page.wait_for_selector(SELECTOR_INPUT, timeout=15000)
        except Exception as e:
            print(f"❌ 初始化失败: {e}")
            await browser.close()
            return

        count = 0
        success_count = 0
        skip_count = 0
        
        for item in items:
            count += 1
            text = item[0]
            filename = item[1]
            filepath = os.path.join(DIR_WORDS, filename)

            if os.path.exists(filepath):
                skip_count += 1
                continue

            print(f"[{count}/{len(items)}] 🔊 下载: {text} -> {filename}")

            try:
                # 清空并输入
                await page.click(SELECTOR_INPUT)
                await page.press(SELECTOR_INPUT, "Control+A")
                await page.press(SELECTOR_INPUT, "Backspace")
                await page.fill(SELECTOR_INPUT, text)
                await page.keyboard.press("Enter")

                # 等待播放按钮
                try:
                    await page.wait_for_selector(SELECTOR_PLAY_BTN, state="visible", timeout=5000)
                except:
                    await page.keyboard.press("Tab")
                    await page.wait_for_selector(SELECTOR_PLAY_BTN, state="visible", timeout=3000)

                # 点击播放并拦截音频
                async with page.expect_response(lambda r: "tfettts" in r.url and r.status == 200, timeout=10000) as response_info:
                    await page.click(SELECTOR_PLAY_BTN, force=True)
                
                response = await response_info.value
                audio_data = await response.body()

                if len(audio_data) > 0:
                    with open(filepath, "wb") as f:
                        f.write(audio_data)
                    success_count += 1
                else:
                    print(f"   ⚠️ 数据为空")

                await page.wait_for_timeout(1000)

            except Exception as e:
                print(f"   ❌ 失败: {e}")
                # 刷新重试
                try:
                    await page.reload(wait_until="domcontentloaded")
                    await page.wait_for_timeout(2000)
                except:
                    pass
        
        await browser.close()
        print(f"\n🏁 完成!")
        print(f"   ✅ 成功下载: {success_count}")
        print(f"   ⏭️ 已跳过(已存在): {skip_count}")

async def main():
    await run_download()

if __name__ == "__main__":
    asyncio.run(main())
