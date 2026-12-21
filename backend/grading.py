def grade_qcm(exam, answers):
    earned = total = 0.0
    detail = []
    for q in exam["questions"]:
        if q.get("type") != "qcm":
            continue
        pts = float(q.get("points", 0))
        ok = answers.get(q["id"]) == str(q.get("correct"))
        total += pts
        earned += pts if ok else 0.0
        detail.append({"question_id": q["id"], "domain": q["domain"], "points": pts,
                       "points_awarded": pts if ok else 0.0, "correct": ok})
    return earned, total, detail

def final_score(exam, qcm_earned, awarded):
    total = sum(float(q.get("points", 0)) for q in exam["questions"])
    if total <= 0:
        return 0.0
    written = sum(min(max(float(awarded.get(q["id"], 0.0)), 0.0), float(q.get("points", 0)))
                  for q in exam["questions"] if q.get("type") != "qcm")
    return round(20 * (qcm_earned + written) / total, 1)