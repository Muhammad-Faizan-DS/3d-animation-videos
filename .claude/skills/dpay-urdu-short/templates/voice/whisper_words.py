import whisper, json, sys
m = whisper.load_model("medium")
r = m.transcribe(sys.argv[1], language="ur", word_timestamps=True)
ws = [{"w": w["word"], "s": round(w["start"],3), "e": round(w["end"],3)} for seg in r["segments"] for w in seg["words"]]
json.dump(ws, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(ws)); print(" ".join(f'{w["w"]}[{w["s"]:.1f}]' for w in ws))
