import base64
import json
import os
import re
import urllib.request
import boto3
from config.settings import get_settings
from services.s3_service import get_object_bytes


def _bedrock_client():
    settings = get_settings()
    return boto3.client("bedrock-runtime", region_name=settings.aws_region)


def _extract_json(text: str) -> dict:
    """Extract JSON object from model output, stripping markdown fences if present."""
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", cleaned)
    if fence:
        cleaned = fence.group(1).strip()
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start != -1 and end != -1:
        cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def _media_format(s3_key: str, default: str) -> str:
    ext = s3_key.rsplit(".", 1)[-1].lower() if "." in s3_key else default
    return "jpeg" if ext == "jpg" else ext


def _call_gemini(
    parts: list[dict],
    system_text: str | None = None,
    max_tokens: int = 1500,
    temperature: float = 0.5,
    json_mode: bool = False,
) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key={api_key}"
    gen_cfg: dict = {"maxOutputTokens": max_tokens, "temperature": temperature}
    if json_mode:
        gen_cfg["responseMimeType"] = "application/json"
    payload: dict = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": gen_cfg,
    }
    if system_text:
        payload["systemInstruction"] = {"parts": [{"text": system_text}]}

    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data["candidates"][0]["content"]["parts"][0]["text"]


def generate_recipe(
    ingredients_text: str = "",
    image_s3_key: str | None = None,
    video_s3_key: str | None = None,
    language: str = "en",
) -> dict:
    """Generate a structured JSON recipe using Gemini (if configured) or Amazon Bedrock."""
    settings = get_settings()
    lang_instruction = (
        "Respond strictly in Hindi (Devanagari script) for all text values, keeping JSON keys in English."
        if language == "hi"
        else "Respond in clear, warm, beginner-friendly English."
    )

    prompt = f"""You are AndaazSe, an expert, warm Indian & global culinary AI assistant.
Create one delicious, practical recipe using the user's available ingredients/request.
{lang_instruction}

User input: {ingredients_text or "Analyze the attached ingredient image/video."}

Return ONLY valid JSON matching this exact schema (no extra commentary):
{{
  "name": "Recipe Title",
  "subtitle": "Short 1-line appetizing description",
  "prepTime": "15 mins",
  "cookTime": "25 mins",
  "servings": 2,
  "ingredients": [
    {{"item": "Ingredient name", "quantity": "1 cup"}}
  ],
  "steps": [
    {{"stepNumber": 1, "instruction": "Clear step instruction", "timerMinutes": 5, "tip": "Helpful beginner tip"}}
  ],
  "imageSearchTerm": "butter chicken bowl"
}}"""

    if os.getenv("GEMINI_API_KEY"):
        parts: list[dict] = [{"text": prompt}]
        if image_s3_key:
            img_bytes = get_object_bytes(image_s3_key)
            fmt = _media_format(image_s3_key, "jpeg")
            parts.append({"inlineData": {"mimeType": f"image/{fmt}", "data": base64.b64encode(img_bytes).decode("ascii")}})
        if video_s3_key:
            vid_bytes = get_object_bytes(video_s3_key)
            fmt = _media_format(video_s3_key, "mp4")
            parts.append({"inlineData": {"mimeType": f"video/{fmt}", "data": base64.b64encode(vid_bytes).decode("ascii")}})
        raw_text = _call_gemini(parts, max_tokens=1500, temperature=0.5, json_mode=True)
        return _extract_json(raw_text)

    client = _bedrock_client()
    content = [{"text": prompt}]
    if image_s3_key:
        img_bytes = get_object_bytes(image_s3_key)
        fmt = _media_format(image_s3_key, "jpeg")
        if fmt in {"jpeg", "png", "gif", "webp"}:
            content.append({"image": {"format": fmt, "source": {"bytes": img_bytes}}})
    if video_s3_key:
        vid_bytes = get_object_bytes(video_s3_key)
        fmt = _media_format(video_s3_key, "mp4")
        if fmt in {"mp4", "mov", "mkv", "webm", "flv", "mpeg", "mpg", "wmv", "three_gp"}:
            content.append({"video": {"format": fmt, "source": {"bytes": vid_bytes}}})

    resp = client.converse(
        modelId=settings.bedrock_model_id,
        messages=[{"role": "user", "content": content}],
        inferenceConfig={"maxTokens": 1500, "temperature": 0.5},
    )
    raw_text = resp["output"]["message"]["content"][0]["text"]
    return _extract_json(raw_text)


def cookgpt_chat(
    message: str,
    recipe_context: dict | None = None,
    current_step: int | None = None,
    history: list[dict] | None = None,
    language: str = "en",
) -> dict:
    """Interactive CookGPT assistant powered by Gemini (if configured) or Amazon Bedrock."""
    settings = get_settings()
    lang_instruction = (
        "Reply in friendly Hindi (Devanagari script)."
        if language == "hi"
        else "Reply in friendly, concise, beginner-friendly English."
    )

    system_text = (
        f"You are CookGPT, AndaazSe's personal AI cooking companion. {lang_instruction} "
        "Give practical, real-time cooking guidance, ingredient substitutions, and safety/technique tips."
    )
    if recipe_context:
        system_text += f"\nCurrent recipe: {json.dumps(recipe_context, ensure_ascii=False)[:2500]}"
    if current_step is not None:
        system_text += f"\nThe user is currently on Step {current_step}."

    if os.getenv("GEMINI_API_KEY"):
        convo_lines = [f"{h.get('role', 'user')}: {h.get('text', '')}" for h in (history or [])[-8:]]
        convo_lines.append(f"user: {message}")
        reply = _call_gemini([{"text": "\n".join(convo_lines)}], system_text=system_text, max_tokens=700, temperature=0.6)
        return {"reply": reply}

    client = _bedrock_client()
    messages = []
    for h in (history or [])[-8:]:
        role = "assistant" if h.get("role") == "assistant" else "user"
        messages.append({"role": role, "content": [{"text": str(h.get("text", ""))}]})
    messages.append({"role": "user", "content": [{"text": message}]})

    resp = client.converse(
        modelId=settings.bedrock_model_id,
        system=[{"text": system_text}],
        messages=messages,
        inferenceConfig={"maxTokens": 700, "temperature": 0.6},
    )
    reply = resp["output"]["message"]["content"][0]["text"]
    return {"reply": reply}
