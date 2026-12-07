"""Programme structuré de Prépa Maths L1 (Sorbonne) — 4 semaines intensives.
Contenu réel rédigé pour les notions phares ; les autres sont générées par l'IA à la demande."""

# ---------------------------------------------------------------------------
# Chaque notion possède : id, title, domain, week, et éventuellement `content`.
# `content` = dict avec les sections pédagogiques obligatoires.
# ---------------------------------------------------------------------------

def _quiz(q, options, correct, explanation):
    return {"question": q, "options": options, "correct": correct, "explanation": explanation}


CONTENT = {
    # ========================= SEMAINE 1 =========================
    "logique-propositions": {
        "intro": "Avant de démontrer quoi que ce soit, il faut savoir ce que signifie « vrai ». La logique propositionnelle est la grammaire des mathématiques : elle fixe les règles qui relient des affirmations pour en fabriquer de nouvelles, sans jamais tricher.",
        "definition": "Une proposition est un énoncé auquel on peut attribuer une unique valeur de vérité : Vrai (V) ou Faux (F). À partir de propositions P et Q on construit : la négation ¬P, la conjonction P ∧ Q, la disjonction P ∨ Q, l'implication P ⟹ Q (fausse uniquement quand P est vraie et Q fausse) et l'équivalence P ⟺ Q.",
        "examples": [
            "« 2 + 2 = 4 » est une proposition vraie.",
            "« Tout entier pair supérieur à 2 est somme de deux nombres premiers » est une proposition (conjecture de Goldbach) dont on ignore la valeur, mais qui EST vraie ou fausse.",
            "P ⟹ Q avec P = « il pleut », Q = « le sol est mouillé » : si il ne pleut pas, l'implication reste vraie quoi qu'il arrive au sol."
        ],
        "counterexamples": [
            "« x + 1 = 3 » n'est PAS une proposition tant que x n'est pas fixé : c'est un prédicat.",
            "« Cette phrase est fausse » n'est pas une proposition (paradoxe, pas de valeur de vérité cohérente).",
            "Confondre P ⟹ Q avec Q ⟹ P : « pleuvoir ⟹ sol mouillé » ne dit rien sur « sol mouillé ⟹ pleut »."
        ],
        "visualization": {"type": "truth-table", "title": "Table de vérité de l'implication P ⟹ Q"},
        "pitfalls": [
            "L'implication P ⟹ Q est VRAIE quand P est fausse (implication « à vide »). C'est le piège numéro un.",
            "La négation de P ⟹ Q n'est pas P ⟹ ¬Q, mais bien P ∧ ¬Q.",
            "¬(P ∧ Q) = ¬P ∨ ¬Q (lois de De Morgan) : la négation échange ∧ et ∨."
        ],
        "guided_exercises": [
            {"question": "Écrire la négation de « P ⟹ Q ».",
             "steps": ["Rappeler que P ⟹ Q équivaut à ¬P ∨ Q.", "Nier : ¬(¬P ∨ Q).", "Appliquer De Morgan : P ∧ ¬Q."],
             "solution": "¬(P ⟹ Q) = P ∧ ¬Q."}
        ],
        "autonomous_exercises": [
            {"question": "La contraposée de P ⟹ Q est-elle logiquement équivalente à P ⟹ Q ?", "answer": "Oui : ¬Q ⟹ ¬P est équivalente à P ⟹ Q."},
            {"question": "Donner la négation de « ∀x, P(x) ⟹ Q(x) ».", "answer": "∃x, P(x) ∧ ¬Q(x)."}
        ],
        "proof": {"statement": "Montrer que P ⟹ Q et sa contraposée ¬Q ⟹ ¬P ont la même table de vérité.",
                  "hint": "Il suffit de comparer les deux colonnes ligne par ligne pour les 4 combinaisons de (P, Q)."},
        "quiz": [
            _quiz("Quand l'implication P ⟹ Q est-elle FAUSSE ?", ["P vraie et Q fausse", "P fausse et Q vraie", "P et Q fausses", "Jamais"], 0, "Une implication n'est fausse que lorsque la prémisse est vraie et la conclusion fausse."),
            _quiz("¬(P ∧ Q) est égal à :", ["¬P ∧ ¬Q", "¬P ∨ ¬Q", "P ∨ Q", "¬P ⟹ Q"], 1, "Loi de De Morgan : la négation d'une conjonction est la disjonction des négations."),
            _quiz("La contraposée de « P ⟹ Q » est :", ["Q ⟹ P", "¬P ⟹ ¬Q", "¬Q ⟹ ¬P", "P ∧ ¬Q"], 2, "La contraposée échange et nie les deux membres."),
        ],
        "summary": "Une proposition est vraie ou fausse. Les connecteurs ¬, ∧, ∨, ⟹, ⟺ se manipulent via les tables de vérité. Retenez : P ⟹ Q ≡ ¬P ∨ Q, sa négation est P ∧ ¬Q, sa contraposée ¬Q ⟹ ¬P lui est équivalente, et De Morgan échange ∧ et ∨."
    },
    "ensembles": {
        "intro": "Les ensembles sont le vocabulaire universel des mathématiques : nombres, points, fonctions, tout est ensemble. Savoir manipuler ∈, ⊂, ∪, ∩ proprement évite 80 % des erreurs de raisonnement en L1.",
        "definition": "Un ensemble est une collection d'objets appelés éléments. On note x ∈ A si x appartient à A. A ⊂ B signifie : ∀x, x ∈ A ⟹ x ∈ B. Opérations : A ∪ B (réunion), A ∩ B (intersection), A \\ B (différence), complémentaire, produit cartésien A × B, ensemble des parties P(A).",
        "examples": [
            "ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ.",
            "{1,2} ∪ {2,3} = {1,2,3}, {1,2} ∩ {2,3} = {2}.",
            "P({a,b}) = { ∅, {a}, {b}, {a,b} } possède 2² = 4 éléments."
        ],
        "counterexamples": [
            "Ne pas confondre ∈ et ⊂ : 1 ∈ {1,2} mais {1} ⊂ {1,2} (et {1} ∉ {1,2}).",
            "∅ ⊂ A pour tout A, mais ∅ ∈ A est en général faux.",
            "A × B ≠ B × A en général : (1,2) ≠ (2,1)."
        ],
        "visualization": {"type": "sets", "title": "Diagramme de Venn : réunion, intersection, différence"},
        "pitfalls": [
            "Confondre l'appartenance (∈, entre un élément et un ensemble) et l'inclusion (⊂, entre deux ensembles).",
            "Oublier que ∅ est inclus dans tout ensemble.",
            "Croire que |P(A)| = 2·|A| au lieu de 2^{|A|}."
        ],
        "guided_exercises": [
            {"question": "Montrer que A ⊂ B et B ⊂ A implique A = B.",
             "steps": ["Prendre x ∈ A quelconque. Comme A ⊂ B, x ∈ B.", "Réciproquement x ∈ B ⟹ x ∈ A car B ⊂ A.", "Les deux ensembles ont exactement les mêmes éléments, donc A = B."],
             "solution": "Double inclusion ⟹ égalité : c'est la méthode standard pour prouver A = B."}
        ],
        "autonomous_exercises": [
            {"question": "Combien d'éléments possède P(A) si |A| = 5 ?", "answer": "2⁵ = 32."},
            {"question": "Simplifier A ∩ (A ∪ B).", "answer": "A (loi d'absorption)."}
        ],
        "proof": {"statement": "Démontrer la loi de distributivité : A ∩ (B ∪ C) = (A ∩ B) ∪ (A ∩ C).",
                  "hint": "Procédez par double inclusion. Prenez x dans le membre de gauche et traduisez l'appartenance en propositions logiques (∧, ∨), puis appliquez la distributivité logique."},
        "quiz": [
            _quiz("Quelle affirmation est correcte ?", ["1 ⊂ {1,2}", "{1} ∈ {1,2}", "{1} ⊂ {1,2}", "1 = {1}"], 2, "{1} est un sous-ensemble de {1,2}, donc {1} ⊂ {1,2}."),
            _quiz("Si |A| = 3, alors |P(A)| = :", ["3", "6", "8", "9"], 2, "|P(A)| = 2^|A| = 2³ = 8."),
            _quiz("A \\ B est égal à :", ["A ∩ B", "A ∩ B^c", "A ∪ B^c", "B \\ A"], 1, "La différence A \\ B est l'ensemble des éléments de A qui ne sont pas dans B, soit A ∩ B^c."),
        ],
        "summary": "Distinguez ∈ (élément↔ensemble) et ⊂ (ensemble↔ensemble). Prouvez une égalité d'ensembles par double inclusion. Retenez |P(A)| = 2^{|A|}, les lois de De Morgan ensemblistes et la distributivité ∩/∪."
    },
    "fonctions": {
        "intro": "Une fonction est une machine qui transforme une entrée en une unique sortie. Toute l'analyse et l'algèbre reposent sur trois questions : est-elle injective, surjective, bijective ?",
        "definition": "Une fonction f : E → F associe à chaque x ∈ E un unique élément f(x) ∈ F. f est injective si f(a) = f(b) ⟹ a = b ; surjective si ∀y ∈ F, ∃x ∈ E, f(x) = y ; bijective si injective et surjective (elle admet alors une réciproque f⁻¹).",
        "examples": [
            "f(x) = 2x + 1 de ℝ dans ℝ est bijective, de réciproque f⁻¹(y) = (y−1)/2.",
            "f(x) = x² de ℝ dans ℝ n'est ni injective (f(−1)=f(1)) ni surjective (−1 sans antécédent).",
            "f(x) = x² de ℝ₊ dans ℝ₊ est bijective."
        ],
        "counterexamples": [
            "x ↦ x² sur ℝ : deux entrées différentes (−2 et 2) donnent la même sortie ⟹ non injective.",
            "x ↦ eˣ de ℝ dans ℝ : jamais négative ⟹ non surjective sur ℝ, mais surjective sur ℝ₊*.",
            "Une relation qui associe deux images à un même x n'est PAS une fonction."
        ],
        "visualization": {"type": "function", "title": "Tracé interactif de f(x) — variez le paramètre", "default": "x^2"},
        "pitfalls": [
            "L'injectivité/surjectivité dépend des ensembles de départ ET d'arrivée : changer F change tout.",
            "f⁻¹ (réciproque) n'existe que si f est bijective ; à ne pas confondre avec 1/f.",
            "Confondre image directe f(A) et image réciproque f⁻¹(B)."
        ],
        "guided_exercises": [
            {"question": "Montrer que f : ℝ → ℝ, f(x) = 3x − 2 est bijective.",
             "steps": ["Injectivité : f(a)=f(b) ⟹ 3a−2=3b−2 ⟹ a=b.", "Surjectivité : pour y ∈ ℝ, poser x=(y+2)/3, alors f(x)=y.", "Injective + surjective ⟹ bijective, f⁻¹(y)=(y+2)/3."],
             "solution": "f est bijective de réciproque f⁻¹(y) = (y+2)/3."}
        ],
        "autonomous_exercises": [
            {"question": "La fonction x ↦ x³ de ℝ dans ℝ est-elle bijective ?", "answer": "Oui, strictement croissante et surjective sur ℝ."},
            {"question": "Donner un ensemble d'arrivée rendant x ↦ eˣ surjective.", "answer": "ℝ₊* = ]0, +∞[."}
        ],
        "proof": {"statement": "Soient f : E → F et g : F → G. Montrer que si g∘f est injective, alors f est injective.",
                  "hint": "Partez de f(a) = f(b) et appliquez g des deux côtés. Utilisez ensuite l'injectivité de g∘f. Attention : on ne peut rien conclure sur g de cette manière."},
        "quiz": [
            _quiz("f injective signifie :", ["Tout y a un antécédent", "f(a)=f(b) ⟹ a=b", "f est croissante", "f a une réciproque partout"], 1, "L'injectivité : des images égales forcent des antécédents égaux."),
            _quiz("x ↦ x² de ℝ dans ℝ est :", ["Bijective", "Injective seulement", "Surjective seulement", "Ni injective ni surjective"], 3, "Elle n'est ni injective (±x) ni surjective (négatifs non atteints)."),
            _quiz("Une fonction bijective admet :", ["Une réciproque", "Deux images", "Aucun antécédent", "Toujours une dérivée"], 0, "Bijective ⟺ existence d'une réciproque f⁻¹."),
        ],
        "summary": "f : E→F associe une unique image à chaque entrée. Injective = pas deux entrées pour une image ; surjective = toute cible atteinte ; bijective = les deux, d'où une réciproque. Ces propriétés dépendent des ensembles de départ et d'arrivée."
    },
    # ========================= SEMAINE 2 =========================
    "suites": {
        "intro": "Une suite est une liste infinie et ordonnée de nombres. C'est l'objet de base de l'analyse : comprendre comment un procédé répété se comporte « à l'infini » est le cœur de la Licence.",
        "definition": "Une suite réelle est une fonction u : ℕ → ℝ, notée (uₙ). Elle est croissante si uₙ₊₁ ≥ uₙ ∀n, majorée si ∃M, uₙ ≤ M ∀n. On dit que (uₙ) converge vers ℓ si : ∀ε>0, ∃N, ∀n≥N, |uₙ − ℓ| < ε.",
        "examples": [
            "uₙ = 1/n converge vers 0.",
            "uₙ = (1 + 1/n)ⁿ converge vers e ≈ 2,718.",
            "Suite arithmétique uₙ = u₀ + nr ; géométrique uₙ = u₀·qⁿ (converge ssi |q| < 1)."
        ],
        "counterexamples": [
            "uₙ = (−1)ⁿ ne converge pas : elle oscille entre −1 et 1.",
            "uₙ = n diverge vers +∞ : croissante mais non majorée.",
            "Une suite bornée n'est pas forcément convergente (ex : (−1)ⁿ)."
        ],
        "visualization": {"type": "sequence", "title": "Nuage de points (n, uₙ) — observez la convergence", "default": "1/n"},
        "pitfalls": [
            "La définition de la limite : l'ordre des quantificateurs (∀ε, ∃N, ∀n≥N) est crucial et non commutatif.",
            "Croire que uₙ → ℓ implique la suite monotone : faux (ex (−1)ⁿ/n).",
            "Théorème : toute suite croissante ET majorée converge (mais pas nécessairement vers son majorant)."
        ],
        "guided_exercises": [
            {"question": "Montrer avec la définition que uₙ = 1/n tend vers 0.",
             "steps": ["Soit ε > 0. On cherche N tel que n ≥ N ⟹ |1/n − 0| < ε.", "|1/n| < ε ⟺ n > 1/ε.", "Poser N = ⌊1/ε⌋ + 1. Alors n ≥ N ⟹ 1/n < ε."],
             "solution": "Pour tout ε>0, N = ⌊1/ε⌋+1 convient : donc uₙ → 0."}
        ],
        "autonomous_exercises": [
            {"question": "La suite géométrique qⁿ converge pour quelles valeurs de q ?", "answer": "Pour −1 < q ≤ 1 (limite 0 si |q|<1, limite 1 si q=1)."},
            {"question": "Une suite croissante et non majorée : que peut-on dire de sa limite ?", "answer": "Elle tend vers +∞."}
        ],
        "proof": {"statement": "Montrer que toute suite convergente est bornée.",
                  "hint": "Utilisez la définition avec ε = 1 : au-delà d'un rang N, les termes sont dans [ℓ−1, ℓ+1]. Il ne reste qu'un nombre FINI de termes avant N ; prenez le max des valeurs absolues."},
        "quiz": [
            _quiz("(uₙ) converge vers ℓ signifie :", ["∃ε>0, ∀N, |uₙ−ℓ|<ε", "∀ε>0, ∃N, ∀n≥N, |uₙ−ℓ|<ε", "uₙ = ℓ pour n grand", "uₙ est croissante"], 1, "C'est la définition formelle avec le bon ordre des quantificateurs."),
            _quiz("La suite (−1)ⁿ :", ["Converge vers 0", "Converge vers 1", "Diverge (oscille)", "Tend vers +∞"], 2, "Elle oscille entre −1 et 1, donc diverge."),
            _quiz("Une suite croissante et majorée :", ["Diverge", "Converge", "Tend vers +∞", "Est constante"], 1, "Théorème de la limite monotone : elle converge."),
        ],
        "summary": "Une suite (uₙ) est une fonction de ℕ dans ℝ. La convergence se définit par ∀ε>0, ∃N, ∀n≥N, |uₙ−ℓ|<ε. Retenez : convergente ⟹ bornée, croissante+majorée ⟹ convergente, et la géométrique converge ssi |q|<1."
    },
    "derivation": {
        "intro": "La dérivée mesure la vitesse instantanée de variation d'une fonction : la pente de sa tangente. C'est l'outil qui permet d'étudier croissance, extrema et de linéariser localement n'importe quelle fonction.",
        "definition": "f est dérivable en a si le taux d'accroissement (f(a+h) − f(a))/h admet une limite finie quand h → 0. Cette limite est f'(a). Géométriquement, c'est la pente de la tangente en a. f'(x) > 0 sur un intervalle ⟹ f croissante.",
        "examples": [
            "(xⁿ)' = n·xⁿ⁻¹, (eˣ)' = eˣ, (ln x)' = 1/x, (sin x)' = cos x.",
            "Règle du produit : (uv)' = u'v + uv'. Composée : (g∘f)' = (g'∘f)·f'.",
            "f(x) = x² : f'(x) = 2x, la tangente en 1 a pour pente 2."
        ],
        "counterexamples": [
            "f(x) = |x| n'est pas dérivable en 0 (pente −1 à gauche, +1 à droite).",
            "f(x) = ∛x n'est pas dérivable en 0 (tangente verticale).",
            "Continue n'implique pas dérivable (|x|), mais dérivable ⟹ continue."
        ],
        "visualization": {"type": "function", "title": "f(x) et sa tangente — déplacez le point", "default": "x^2", "tangent": True},
        "pitfalls": [
            "Dérivable ⟹ continue, mais la réciproque est FAUSSE.",
            "Oublier la règle de la chaîne sur les composées (facteur f').",
            "f'(a) = 0 ne garantit pas un extremum (ex : x³ en 0, point d'inflexion)."
        ],
        "guided_exercises": [
            {"question": "Calculer la dérivée de f(x) = (2x+1)³.",
             "steps": ["Poser u = 2x+1, f = u³.", "f' = 3u²·u' avec u' = 2.", "f'(x) = 3(2x+1)²·2 = 6(2x+1)²."],
             "solution": "f'(x) = 6(2x+1)²."}
        ],
        "autonomous_exercises": [
            {"question": "Dériver f(x) = x·eˣ.", "answer": "f'(x) = eˣ + x·eˣ = (1+x)eˣ."},
            {"question": "En quels points la tangente à f(x)=x³−3x est-elle horizontale ?", "answer": "f'(x)=3x²−3=0 ⟹ x = ±1."}
        ],
        "proof": {"statement": "Montrer que si f est dérivable en a, alors f est continue en a.",
                  "hint": "Écrivez f(a+h) − f(a) = [(f(a+h)−f(a))/h] · h. Faites tendre h vers 0 : le premier facteur tend vers f'(a) (fini), le second vers 0."},
        "quiz": [
            _quiz("f'(a) représente géométriquement :", ["L'aire sous la courbe", "La pente de la tangente en a", "La valeur f(a)", "Le maximum de f"], 1, "La dérivée est la pente de la tangente au point d'abscisse a."),
            _quiz("(g∘f)'(x) = :", ["g'(x)·f'(x)", "g'(f(x))·f'(x)", "g'(f(x))", "f'(g(x))"], 1, "Règle de la chaîne : dérivée de l'extérieur évaluée en f, fois dérivée de l'intérieur."),
            _quiz("Quelle implication est vraie ?", ["Continue ⟹ dérivable", "Dérivable ⟹ continue", "Les deux", "Aucune"], 1, "La dérivabilité entraîne la continuité, pas l'inverse (|x|)."),
        ],
        "summary": "f'(a) est la limite du taux d'accroissement, i.e. la pente de la tangente. Maîtrisez les dérivées usuelles, le produit et la chaîne. Retenez : dérivable ⟹ continue (pas la réciproque), et f'>0 ⟹ f croissante."
    },
    # ========================= SEMAINE 3 =========================
    "espaces-vectoriels": {
        "intro": "Un espace vectoriel est un cadre abstrait où l'on peut additionner des objets et les multiplier par des scalaires — que ces objets soient des flèches, des polynômes ou des fonctions. Cette abstraction unifie une immense partie des maths.",
        "definition": "Un ℝ-espace vectoriel est un ensemble E muni d'une addition + et d'une multiplication par un scalaire · vérifiant 8 axiomes (associativité, commutativité de +, élément neutre 0, opposé, distributivités, 1·x = x). Les éléments sont des vecteurs. Un sous-espace vectoriel est une partie non vide stable par + et ·.",
        "examples": [
            "ℝⁿ avec l'addition coordonnée par coordonnée.",
            "L'ensemble des polynômes ℝ[X], ou ℝₙ[X] (degré ≤ n).",
            "L'ensemble des fonctions continues de ℝ dans ℝ."
        ],
        "counterexamples": [
            "ℝ₊ (réels positifs) n'est pas un e.v. : pas d'opposé pour l'addition.",
            "Une droite ne passant pas par l'origine n'est PAS un sous-espace (0 doit y être).",
            "{(x,y) : x² + y² ≤ 1} n'est pas stable par multiplication scalaire."
        ],
        "visualization": {"type": "linear-transform", "title": "Sous-espaces de ℝ² : droites vectorielles et plan"},
        "pitfalls": [
            "Un sous-espace vectoriel doit TOUJOURS contenir le vecteur nul.",
            "Vérifier la stabilité pour + ET pour · : les deux sont nécessaires.",
            "Ne pas confondre partie génératrice (engendre E) et famille libre (indépendance)."
        ],
        "guided_exercises": [
            {"question": "Montrer que F = {(x,y,z) ∈ ℝ³ : x + y + z = 0} est un sous-espace vectoriel.",
             "steps": ["0 = (0,0,0) vérifie 0+0+0=0, donc 0 ∈ F : F non vide.", "Stabilité + : si u,v ∈ F alors (u+v) a pour somme des coord. 0+0=0.", "Stabilité · : λu a pour somme des coord. λ·0 = 0. Donc F est un s.e.v."],
             "solution": "F contient 0 et est stable par + et ·, c'est un sous-espace vectoriel (un plan de ℝ³)."}
        ],
        "autonomous_exercises": [
            {"question": "L'ensemble {(x,y) : xy = 0} est-il un sous-espace de ℝ² ?", "answer": "Non : (1,0)+(0,1)=(1,1) n'y appartient pas (stabilité + violée)."},
            {"question": "ℝₙ[X] est-il un espace vectoriel ?", "answer": "Oui, de dimension n+1."}
        ],
        "proof": {"statement": "Montrer que l'intersection F ∩ G de deux sous-espaces vectoriels de E est un sous-espace vectoriel.",
                  "hint": "0 appartient à F et à G donc à F∩G. Pour la stabilité, prenez u, v dans F∩G : ils sont dans F (stable) et dans G (stable), donc u+v et λu sont dans les deux."},
        "quiz": [
            _quiz("Tout sous-espace vectoriel contient :", ["Une base", "Le vecteur nul", "Un vecteur unitaire", "L'origine décalée"], 1, "Un s.e.v. contient obligatoirement le vecteur nul 0."),
            _quiz("Lequel N'EST PAS un espace vectoriel ?", ["ℝ³", "ℝ[X]", "ℝ₊", "Les fonctions continues"], 2, "ℝ₊ n'a pas d'opposé : ce n'est pas un e.v."),
            _quiz("Pour qu'une partie F soit un s.e.v., il faut la stabilité par :", ["+ seulement", "· seulement", "+ et ·", "composition"], 2, "Stabilité par addition ET par multiplication scalaire."),
        ],
        "summary": "Un espace vectoriel généralise le calcul avec des vecteurs. Un sous-espace vectoriel est non vide, contient 0 et est stable par + et ·. Exemples clés : ℝⁿ, ℝ[X], fonctions continues. Une intersection de s.e.v. est un s.e.v."
    },
    "applications-lineaires": {
        "intro": "Une application linéaire est une transformation qui respecte la structure d'espace vectoriel : elle envoie droites sur droites et préserve l'origine. Rotations, projections, dérivation sont toutes linéaires — d'où leur représentation par des matrices.",
        "definition": "f : E → F est linéaire si ∀u,v ∈ E, ∀λ ∈ ℝ : f(u+v) = f(u)+f(v) et f(λu) = λf(u). Son noyau Ker f = {u : f(u)=0} est un s.e.v. de E, son image Im f un s.e.v. de F. Théorème du rang : dim E = dim Ker f + dim Im f.",
        "examples": [
            "La rotation d'angle θ dans ℝ² est linéaire.",
            "La dérivation D : P ↦ P' sur ℝ[X] est linéaire.",
            "f(x,y) = (2x, x+y) est linéaire, de matrice [[2,0],[1,1]]."
        ],
        "counterexamples": [
            "f(x) = x + 1 n'est PAS linéaire : f(0) = 1 ≠ 0.",
            "f(x,y) = (x², y) n'est pas linéaire (le carré casse f(λu)=λf(u)).",
            "Une translation n'est jamais linéaire (elle déplace l'origine)."
        ],
        "visualization": {"type": "linear-transform", "title": "Transformation de la grille de ℝ² par une matrice 2×2 — ajustez les coefficients"},
        "pitfalls": [
            "Toute application linéaire vérifie f(0) = 0 : si f(0) ≠ 0, elle n'est pas linéaire.",
            "f injective ⟺ Ker f = {0} : critère fondamental.",
            "Théorème du rang : dim Ker + dim Im = dim de l'espace de DÉPART."
        ],
        "guided_exercises": [
            {"question": "Soit f(x,y) = (x+y, x−y). Déterminer Ker f.",
             "steps": ["Résoudre f(x,y) = (0,0) : x+y=0 et x−y=0.", "Additionner : 2x=0 ⟹ x=0, puis y=0.", "Ker f = {(0,0)} : f est injective."],
             "solution": "Ker f = {0}, donc f est injective (et bijective car dim égale)."}
        ],
        "autonomous_exercises": [
            {"question": "Si f : ℝ⁴ → ℝ³ est linéaire avec dim Im f = 3, quelle est dim Ker f ?", "answer": "Par le théorème du rang : 4 − 3 = 1."},
            {"question": "La matrice de la projection sur l'axe des x dans ℝ² ?", "answer": "[[1,0],[0,0]]."}
        ],
        "proof": {"statement": "Montrer que le noyau Ker f d'une application linéaire f : E → F est un sous-espace vectoriel de E.",
                  "hint": "f(0)=0 donc 0 ∈ Ker f. Prenez u, v ∈ Ker f : par linéarité f(u+v)=f(u)+f(v)=0 et f(λu)=λf(u)=0. Concluez la stabilité."},
        "quiz": [
            _quiz("f linéaire vérifie toujours :", ["f(0) = 1", "f(0) = 0", "f croissante", "f(x)=ax+b"], 1, "Une application linéaire envoie 0 sur 0."),
            _quiz("f est injective si et seulement si :", ["Im f = F", "Ker f = {0}", "Ker f = E", "dim E = dim F"], 1, "Critère : injectivité ⟺ noyau réduit à {0}."),
            _quiz("Théorème du rang :", ["dim E = dim Ker f × dim Im f", "dim F = dim Ker f + dim Im f", "dim E = dim Ker f + dim Im f", "dim Im f = dim E"], 2, "dim(espace de départ) = dim Ker f + dim Im f."),
        ],
        "summary": "Une application linéaire préserve + et ·, donc envoie 0 sur 0. Ker f et Im f sont des sous-espaces. Retenez : injective ⟺ Ker f={0}, et le théorème du rang dim E = dim Ker f + dim Im f. Toute application linéaire en dimension finie se représente par une matrice."
    },
}


CURRICULUM = [
    {
        "id": "semaine-1", "week": 1, "title": "Semaine 1 — Fondations",
        "subtitle": "Logique, ensembles, raisonnements, fonctions, calcul algébrique",
        "goal": "Poser le langage rigoureux des mathématiques et les réflexes de démonstration.",
        "notions": [
            {"id": "logique-propositions", "title": "Logique propositionnelle", "domain": "Logique", "duration": 45},
            {"id": "ensembles", "title": "Ensembles et opérations", "domain": "Ensembles", "duration": 50},
            {"id": "raisonnements", "title": "Types de raisonnements", "domain": "Raisonnement", "duration": 55},
            {"id": "fonctions", "title": "Fonctions : injection, surjection, bijection", "domain": "Fonctions", "duration": 50},
            {"id": "calcul-algebrique", "title": "Calcul algébrique et sommes", "domain": "Algèbre", "duration": 45},
        ],
    },
    {
        "id": "semaine-2", "week": 2, "title": "Semaine 2 — Analyse",
        "subtitle": "Suites, limites, continuité, dérivation",
        "goal": "Comprendre le comportement asymptotique et local des fonctions.",
        "notions": [
            {"id": "suites", "title": "Suites numériques et convergence", "domain": "Analyse", "duration": 55},
            {"id": "limites", "title": "Limites de fonctions", "domain": "Analyse", "duration": 50},
            {"id": "continuite", "title": "Continuité et TVI", "domain": "Analyse", "duration": 50},
            {"id": "derivation", "title": "Dérivation et applications", "domain": "Analyse", "duration": 55},
        ],
    },
    {
        "id": "semaine-3", "week": 3, "title": "Semaine 3 — Algèbre linéaire",
        "subtitle": "Vecteurs, espaces vectoriels, bases, matrices, déterminants, applications linéaires",
        "goal": "Maîtriser la structure d'espace vectoriel et le calcul matriciel.",
        "notions": [
            {"id": "vecteurs", "title": "Vecteurs et combinaisons linéaires", "domain": "Algèbre linéaire", "duration": 45},
            {"id": "espaces-vectoriels", "title": "Espaces et sous-espaces vectoriels", "domain": "Algèbre linéaire", "duration": 55},
            {"id": "bases-dimension", "title": "Familles libres, bases, dimension", "domain": "Algèbre linéaire", "duration": 55},
            {"id": "matrices", "title": "Matrices et opérations", "domain": "Algèbre linéaire", "duration": 50},
            {"id": "determinants", "title": "Déterminants", "domain": "Algèbre linéaire", "duration": 50},
            {"id": "applications-lineaires", "title": "Applications linéaires et théorème du rang", "domain": "Algèbre linéaire", "duration": 60},
        ],
    },
    {
        "id": "semaine-4", "week": 4, "title": "Semaine 4 — Consolidation adaptative",
        "subtitle": "Des séances d'étude sur mesure, générées selon le temps dont tu disposes",
        "goal": "Consolider tout le programme à ton rythme, sans jamais avoir à choisir manuellement quoi réviser.",
        "adaptive": True,
        "notions": [],
    },
]


def all_notions():
    out = []
    for w in CURRICULUM:
        for n in w["notions"]:
            out.append({**n, "week": w["week"], "week_title": w["title"]})
    return out


def find_notion(notion_id):
    for w in CURRICULUM:
        for n in w["notions"]:
            if n["id"] == notion_id:
                return {**n, "week": w["week"], "week_title": w["title"]}
    return None
