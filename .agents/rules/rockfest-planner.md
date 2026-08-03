# Rock Festival Timetable & Archiving Project Rules for Antigravity IDE

## Project Overview
- **Path**: `C:/AI-study/rockfest-planner`
- **Stack**: Python 3.14 + Flask + Vanilla JS + `google-genai` SDK
- **GitHub**: `https://github.com/ainahwang/rockfest-planner.git`

## Key Specifications & Constraints
1. **Lockscreen Canvas Aspect Ratio**: 19.5:9 (360px x 780px).
   - Do NOT display exact ratio numbers ("19.5:9", "9:16") in UI text labels or titles.
2. **Safe Zones**:
   - **Upper 1/4 (25% = 195px)**: Must remain completely clean for smartphone clocks and notifications.
   - **Lower 1/9 (86.6px)**: Reserved for navigation bars/widgets.
3. **Lineup Selection Limit**: Maximum 10 artists can be selected for the lockscreen canvas.
4. **Stage Colors**:
   - Extracted dynamically via Gemini Vision API (`stage_color`).
   - Applied to artist cards, lockscreen timeline badges/labels, and archiving album headers.
5. **Lockscreen Themes**:
   - 7 themes: Pink, Gray (`#2B303C`), Green, Blue, Yellow, White, Rainbow.
   - White & Yellow themes: Text colors automatically shift to dark (`#111827`).
   - Gray/Black/Dark themes: Text colors automatically shift to crisp white (`#FFFFFF`).
6. **Photo/Video Archiving**:
   - Matches media `file.lastModified` time with artist set times.
   - Overlapping times are grouped as `아티스트 A 또는 아티스트 B`.
7. **Gemini API Error Handling**:
   - Uses multi-model fallback loop: `gemini-2.5-flash` -> `gemini-2.0-flash` -> `gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-1.5-flash` to handle 429 Rate Limits.
