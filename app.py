import os
import json
import time
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
import io

# Load environment variables
load_dotenv()

app = Flask(__name__)

# Configure Gemini Client using google-genai SDK
api_key = os.getenv("GEMINI_API_KEY")
if not api_key:
    print("[WARNING] GEMINI_API_KEY is not set in .env file.")

client = genai.Client(api_key=api_key) if api_key else None

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/analyze-timetable", methods=["POST"])
def analyze_timetable():
    if "timetable_image" not in request.files:
        return jsonify({"success": False, "error": "업로드된 이미지가 없습니다."}), 400

    file = request.files["timetable_image"]
    if file.filename == "":
        return jsonify({"success": False, "error": "선택된 파일이 없습니다."}), 400

    try:
        image_bytes = file.read()
        
        # Validate image using PIL
        try:
            image = Image.open(io.BytesIO(image_bytes))
            image.verify()
            image = Image.open(io.BytesIO(image_bytes))
            print(f"[INFO] Uploaded image verified: {image.format}, size: {image.size}")
        except Exception as img_err:
            return jsonify({"success": False, "error": f"유효하지 않은 이미지 파일입니다: {str(img_err)}"}), 400

        # Construct prompt for Gemini Vision
        prompt = """
        You are an expert AI music festival timetable analyzer.
        Analyze the provided music festival timetable image and extract all performance information accurately.
        
        Extract:
        1. Artist / Band / DJ Name (artist)
        2. Stage Name (stage)
        3. Performance Start Time in 24-hour format HH:MM (start_time)
        4. Performance End Time in 24-hour format HH:MM (end_time)
        5. Main color or background color of that stage/card if visible (stage_color), in Hex format (e.g. #FFE600, #00FF87, #00F0FF, #FF2E93, #FFA500).

        Return ONLY a JSON array without markdown code blocks, using this structure:
        [
          {
            "artist": "아티스트명",
            "stage": "스테이지명",
            "start_time": "14:00",
            "end_time": "14:50",
            "stage_color": "#FFE600"
          }
        ]

        If end_time is not explicitly shown, estimate it based on the schedule.
        Do NOT include any explanations outside the JSON array.
        """

        # Priority model candidates list for fallback in case of rate limit (429) or unavailability (404)
        candidate_models = [
            "gemini-2.5-flash",
            "gemini-2.0-flash",
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-2.0-flash-lite",
            "gemini-1.5-flash"
        ]

        last_error = None
        response_text = None

        for model_name in candidate_models:
            try:
                print(f"[INFO] Gemini API 호출 시도중... (모델: {model_name})")
                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        types.Part.from_bytes(
                            data=image_bytes,
                            mime_type=file.mimetype or "image/png"
                        ),
                        prompt
                    ]
                )
                response_text = response.text.strip()
                print(f"[SUCCESS] {model_name} 모델에서 응답 수신 완료!")
                break
            except Exception as model_err:
                print(f"[WARNING] {model_name} 모델 호출 실패: {model_err}")
                last_error = model_err
                time.sleep(0.5) # 짧은 대기 후 다음 모델 시도

        if not response_text:
            raise last_error or Exception("모든 Gemini 모델 호출에 실패했습니다.")

        raw_text = response_text
        if raw_text.startswith("```"):
            raw_text = raw_text.split("```")[1]
            if raw_text.startswith("json"):
                raw_text = raw_text[4:]
        raw_text = raw_text.strip()

        lineup = json.loads(raw_text)
        return jsonify({"success": True, "lineup": lineup})

    except Exception as e:
        print(f"[ERROR] Gemini API Error: {str(e)}")
        err_msg = str(e)
        if "429" in err_msg or "RESOURCE_EXHAUSTED" in err_msg:
            return jsonify({
                "success": False, 
                "error": "Google Gemini API 무료 할당량(Quota) 초과 오류가 발생했습니다. 잠시 후(약 1~2분 뒤) 다시 [Gemini AI 타임테이블 자동 추출하기] 버튼을 눌러주세요."
            }), 429
        return jsonify({"success": False, "error": f"AI 분석 중 오류가 발생했습니다: {str(e)}"}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
