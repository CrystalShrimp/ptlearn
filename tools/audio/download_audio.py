import asyncio
import os
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

parent_dir = Path(__file__).resolve().parent

# 配置路径
VOCAB_LIST_PATH = parent_dir / "audio_todo_list.json"
CHAT_LIST_PATH = parent_dir / "audio_chat_list.json"

DIR_WORDS = parent_dir / ".." / "public" / "assets" / "audio" / "words"
DIR_SENTENCES = parent_dir / ".." / "public" / "assets" / "audio" / "sentences"

BING_URL = "https://www.bing.com/translator?ref=TThis&from=fr&to=zh-Hans&isTTRefreshQuery=1"
SELECTOR_INPUT = 'div#tta_input_ta[contenteditable="true"]'
SELECTOR_PLAY_BTN = 'div#tta_playiconsrc[role="button"]' 

# 确保目录存在
os.makedirs(DIR_WORDS, exist_ok=True)
os.makedirs(DIR_SENTENCES, exist_ok=True)

async def run_batch_download(items, output_dir, label="Task"):
    """
    通用下载函数
    items: [[text, filename], ...]
    output_dir: 目标文件夹路径
    """
    print(f"\n🚀 开始任务: {label} (共 {len(items)} 项)")
    
    if not items:
        print("   ⚠️ 列表为空，跳过")
        return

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
        
        for item in items:
            count += 1
            text = item[0]
            filename = item[1]
            filepath = os.path.join(output_dir, filename)

            if os.path.exists(filepath):
                # print(f"[{count}/{len(items)}] ⏭️ 跳过: {filename}")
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
        print(f"🏁 {label} 完成! 成功下载: {success_count}")

async def main():
    # 1. 读取 Vocab 列表
    vocab_items = []
    if os.path.exists(VOCAB_LIST_PATH):
        with open(VOCAB_LIST_PATH, "r", encoding="utf-8") as f:
            vocab_items = json.load(f)
    
    # 2. 读取 Chat 列表
    chat_items = []
    if os.path.exists(CHAT_LIST_PATH):
        with open(CHAT_LIST_PATH, "r", encoding="utf-8") as f:
            chat_items = json.load(f)

    # 3. 依次执行
    # (也可以改用 asyncio.gather 并行，但为了稳定性建议串行)
    await run_batch_download(vocab_items, DIR_WORDS, "Vocab Audio")
    await run_batch_download(chat_items, DIR_SENTENCES, "Chat Audio")

if __name__ == "__main__":
    asyncio.run(main())