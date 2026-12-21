SESSION_TEMPLATES = {
    30: [("errors", 5), ("learn", 15), ("quiz", 5), ("summary", 5)],
    45: [("errors", 5), ("learn", 15), ("exercises", 15), ("quiz", 5), ("summary", 5)],
    60: [("errors", 5), ("learn", 20), ("exercises", 20), ("proof", 10), ("quiz", 5)],
    90: [("learn", 25), ("guided", 15), ("autonomous", 15), ("proof", 15), ("quiz", 10), ("review", 10)],
    120: [("learn", 25), ("guided", 15), ("autonomous", 15), ("proof", 15), ("quiz", 10), ("review", 10), ("mini_exam", 25)],
}

def template_for(minutes: int):
    keys = sorted(SESSION_TEMPLATES)
    fits = [k for k in keys if k <= minutes]
    if fits:
        template = list(SESSION_TEMPLATES[fits[-1]])
    else:  # below 30: scale the smallest template down to the requested time
        base = SESSION_TEMPLATES[keys[0]]
        total = sum(m for _, m in base)
        template = [(t, max(1, m * minutes // total)) for t, m in base]
    base_total = sum(m for _, m in template)
    if minutes - base_total >= 20 and not any(t == "mini_exam" for t, _ in template):
        template.append(("mini_exam", minutes - base_total))
    return template