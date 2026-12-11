export function aiErrorMessage(err) {
    const d = err?.response?.data?.detail;
    if (d && typeof d === "object" && d.code) return d.hint ? `${d.message} ${d.hint}` : d.message;
    if (err?.code === "ECONNABORTED") return "Délai dépassé : le modèle met trop de temps à répondre.";
    return "Service IA indisponible.";
}