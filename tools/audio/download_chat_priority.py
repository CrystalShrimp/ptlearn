import asyncio
import os
import json
import sys
from pathlib import Path
from playwright.async_api import async_playwright

# Import core logic from existing script (assuming it's importable or we copy it)
# To be safe and fast, I will just copy the run_batch_download function structure 
# but simplified for just Chat.

parent_dir = Path(__file__).resolve().parent
CHAT_LIST_PATH = parent_dir / "audio_chat_list.json"
DIR_SENTENCES = parent_dir / ".." / ".." / "public" / "assets" / "audio" / "sentences"
BING_URL = "https://www.bing.com/translator?ref=TThis&from=fr&to=zh-Hans&isTTRefreshQuery=1"
SELECTOR_INPUT = 'div#tta_input_ta[contenteditable="true"]'
SELECTOR_PLAY_BTN = 'div#tta_playiconsrc[role="button"]' 

os.makedirs(DIR_SENTENCES, exist_ok=True)

async def run_chat_download():
    chat_items = []
    if os.path.exists(CHAT_LIST_PATH):
        with open(CHAT_LIST_PATH, "r", encoding="utf-8") as f:
            chat_items = json.load(f)
    else:
        print("Chat list not found!")
        return

    print(f"🚀 Priority Download: Chat Sentences (Count: {len(chat_items)})")

    async with async_playwright() as p:
        browser = await p.chromium.launch(
            headless=True,
            args=["--autoplay-policy=no-user-gesture-required", "--disable-gpu"]
        )
        context = await browser.new_context(locale="fr-FR")
        page = await context.new_page()

        try:
            await page.goto(BING_URL, timeout=60000)
            await page.wait_for_selector(SELECTOR_INPUT, timeout=15000)
        except Exception as e:
            print(f"Init failed: {e}")
            await browser.close()
            return

        count = 0
        for item in chat_items:
            # item format: [text, filename] (from extract_chat_audio.py)
            text = item[0]
            # filename in audio_chat_list might be full path or just name? 
            # extract_chat_audio.py logic: [text, audio_path]
            # check chat_init.json format. usually "audio": "audio_chat_1_1.mp3"
            # let's verify format.
            audio_ref = item[1]
            if "/" in audio_ref:
                filename = os.path.basename(audio_ref)
            else:
                filename = audio_ref

            filepath = os.path.join(DIR_SENTENCES, filename)
            count += 1

            if os.path.exists(filepath) and os.path.getsize(filepath) > 1000:
                print(f"[{count}] Skip {filename}")
                continue

            print(f"[{count}] 🔊 Downloading: {filename}")
            
            try:
                await page.click(SELECTOR_INPUT)
                await page.press(SELECTOR_INPUT, "Control+A")
                await page.press(SELECTOR_INPUT, "Backspace")
                await page.fill(SELECTOR_INPUT, text)
                await page.keyboard.press("Enter")

                # Try/Catch for play button
                try:
                    await page.wait_for_selector(SELECTOR_PLAY_BTN, state="visible", timeout=3000)
                except:
                    # Retry entering text
                    await page.fill(SELECTOR_INPUT, text + " ")
                    await page.wait_for_selector(SELECTOR_PLAY_BTN, state="visible", timeout=5000)

                async with page.expect_response(lambda r: "tfettts" in r.url and r.status == 200, timeout=10000) as response_info:
                    await page.click(SELECTOR_PLAY_BTN, force=True)
                
                response = await response_info.value
                audio_data = await response.body()

                if len(audio_data) > 0:
                    with open(filepath, "wb") as f:
                        f.write(audio_data)
            except Exception as e:
                print(f"Error {filename}: {e}")
                try:
                    await page.reload()
                    await page.wait_for_selector(SELECTOR_INPUT)
                except: pass

        await browser.close()
        print("Done!")

if __name__ == "__main__":
    asyncio.run(run_chat_download())
