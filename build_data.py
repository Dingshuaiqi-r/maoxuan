# -*- coding: utf-8 -*-
"""
毛选研读·网页版 数据固化生成器
从 App 原始 assets 抽取 1-4 卷，逐字派生三幕学习内容（不编造史实），
输出 GitHub Pages 可直接托管的静态 JSON。

输入：
  <src>/assets/articles.json, mindmaps.json, history_blocks.json
输出：
  data/index.json      轻量索引（首屏加载）
  data/v1.json ~ v4.json  各卷全文 + 学习数据（按需加载）

纪律（对齐原 Prompts.kt）：
  1. 三幕内容只能来自原文与原文结构导图，不新增原文之外的具体史实。
  2. 政治/经济/文化三维若导图无对应要点，明确说明"本篇未专门论述"，不留空、不编造。
  3. 掩卷试讲 rubric / 活学活用参考答案：逐字引用导图节点与原文引句。
"""
import json, os, re, sys

SRC = sys.argv[1] if len(sys.argv) > 1 else r"C:/Users/lenovo/WorkBuddy/2026-11-16-10-03-56/maoxuan-study/app/src/main/assets"
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data")
VOL_NAMES = {1: "第一卷", 2: "第二卷", 3: "第三卷", 4: "第四卷"}

ECON_KW = ("经济", "土地", "阶级", "生产", "资本", "剥削", "农民", "工人", "财政", "分配", "所有权")
CULT_KW = ("思想", "文化", "教育", "舆论", "观念", "学术", "知识", "宣传", "文艺", "学风", "理论")
POLI_KW = ("政治", "革命", "政权", "党", "战争", "权力", "路线", "统一", "政府", "政策", "群众")


def load(name):
    with open(os.path.join(SRC, name), encoding="utf-8") as f:
        return json.load(f)


def clean_content(raw):
    """把原文清洗成段落数组：去行首空白、合并换行、过滤空段。"""
    parts = re.split(r"\r?\n", raw)
    paras = []
    for p in parts:
        p = p.strip()
        if p:
            paras.append(p)
    return paras


def branches_of(map_item):
    return [c for c in map_item.get("children", []) if c.get("n", "").strip()]


def leaves_of(branch):
    return [c for c in branch.get("c", []) if c.get("n", "").strip()]


def all_leaves(map_item):
    out = []
    for b in branches_of(map_item):
        for leaf in leaves_of(b):
            out.append((leaf, b["n"]))
    return out


def pick_quotes(map_item, keywords, limit=2):
    """从导图引句中挑含关键词的条目（逐字原文）。"""
    hits = []
    for leaf, owner in all_leaves(map_item):
        q = (leaf.get("q") or "").strip()
        if not q:
            continue
        if any(k in q or k in leaf["n"] for k in keywords):
            hits.append({"n": leaf["n"], "q": q, "owner": owner})
    # 去重后取前 limit
    seen, out = set(), []
    for h in hits:
        key = h["q"][:30]
        if key in seen:
            continue
        seen.add(key)
        out.append(h)
        if len(out) >= limit:
            break
    return out


def build_scene(article, map_item):
    """开场导语 + 政治/经济/文化三维背景，全部逐字派生自原文与导图。"""
    branches = branches_of(map_item)
    root = map_item.get("root") or article["title"]
    date = (map_item.get("date") or "").strip()
    section = (map_item.get("section") or "").strip()
    head = branches[0]["n"] if branches else root
    intro_bits = [f"你正读到《{article['title']}》这篇文字。"]
    if date:
        intro_bits.append(f"它写于{date}。")
    if section:
        intro_bits.append(f"所处时期：{section}。")
    intro_bits.append(f"这一篇要回答的核心问题是：{root}。")
    intro = "".join(intro_bits)

    def dim_block(label, keywords):
        qs = pick_quotes(map_item, keywords, limit=2)
        bnames = [b["n"] for b in branches if any(k in b["n"] for k in keywords)]
        bits = []
        if bnames:
            bits.append(f"文中把「{'、'.join(bnames[:3])}」作为论述的一环。")
        for q in qs:
            bits.append(f"原文写道：「{q['q']}」")
        if not bits:
            return f"本篇未专门从{label}维度展开，重点在「{head}」等论断。"
        return "".join(bits)

    return {
        "intro": intro,
        "politics": dim_block("政治", POLI_KW),
        "economy": dim_block("经济", ECON_KW),
        "culture": dim_block("文化", CULT_KW),
    }


def build_choices(map_item):
    """临危抉择：用导图分支构造归位题（问某要点属于哪一支），答案来自原文引句。"""
    branches = branches_of(map_item)
    if len(branches) < 3:
        return []
    pairs = all_leaves(map_item)
    # 稳定排序：按分支顺序、要点顺序，取分布均匀的前 4 条
    chosen = []
    seen_owners = {}
    for leaf, owner in pairs:
        seen_owners[owner] = seen_owners.get(owner, 0) + 1
        if seen_owners[owner] > 1:
            continue
        chosen.append((leaf, owner))
        if len(chosen) >= 4:
            break
    if len(chosen) < 2:
        chosen = pairs[:4]
    out = []
    for leaf, owner in chosen:
        distract = [b["n"] for b in branches if b["n"] != owner][:3]
        if len(distract) < 1:
            continue
        opts = distract + [owner]
        # 用确定性方式打散选项（不用随机，保证每次打开一致）
        opts = sorted(opts, key=lambda s: (len(s), s))
        answer = opts.index(owner)
        qtext = (leaf.get("q") or "").strip()
        explain = f"「{leaf['n']}」出自「{owner}」这一支。"
        if qtext:
            explain += f"原文依据：「{qtext}」"
        out.append({
            "question": f"文中「{leaf['n']}」这一条，属于哪一支论述？",
            "options": opts,
            "answer": answer,
            "explain": explain,
        })
    return out


def build_reveal(article, map_item):
    """历史回响：用导图一级分支 + 代表引句串成作者判断脉络，逐字来自原文。"""
    branches = branches_of(map_item)
    root = map_item.get("root") or article["title"]
    bits = [f"把《{article['title']}》收拢起来，作者的判断脉络是这样的："]
    for i, b in enumerate(branches[:6], 1):
        seg = f"{i}、{b['n']}"
        leaves = leaves_of(b)
        if leaves:
            q = (leaves[0].get("q") or "").strip()
            if q:
                seg += f"——原文说「{q}」"
        bits.append(seg)
    bits.append(f"归结到一句话，就是：{root}。")
    return "".join(bits)


def build_rubric(map_item):
    """掩卷试讲 rubric：一级分支名 + 二级要点名作为要点锚点（本地关键词覆盖自评用）。"""
    out = []
    for b in branches_of(map_item):
        leaves = [x["n"] for x in leaves_of(b)]
        keys = [b["n"]] + leaves
        # 覆盖判定关键词：分支名 + 要点名（去掉标点，保留汉字片段）
        kws = []
        for k in keys:
            for token in re.split(r"[，。、；：？！「」（）()\s]+", k):
                token = token.strip()
                if len(token) >= 2 and token not in kws:
                    kws.append(token)
        out.append({"branch": b["n"], "points": leaves, "keywords": kws[:12]})
    return out


def build_practice(article, map_item):
    """活学活用：固定场景题 + 参考答案（逐字引用导图与原文引句）+ 三档自评 rubric。"""
    branches = branches_of(map_item)
    root = map_item.get("root") or article["title"]
    if not branches:
        return None
    # 场景题：围绕本文核心论断设置"用本文方法论看当下问题"的应用题
    main = [b["n"] for b in branches[:3]]
    core_qs = []
    for b in branches[:3]:
        for leaf in leaves_of(b)[:1]:
            q = (leaf.get("q") or "").strip()
            if q:
                core_qs.append(q)
    scenario = (
        f"读完《{article['title']}》，我们用它的方法来看一个现实问题："
        f"当面对复杂局面时，有人习惯只看眼前利弊、就事论事；"
        f"而这篇文字给出的思路是先分清「{'、'.join(main)}」这样的基本结构，再据此判断和行动。"
    )
    if core_qs:
        scenario += f"文中留下的判断依据是：「{core_qs[0]}」"
    scenario += "请你运用本文的方法论，说说面对一个你熟悉的现实场景应当怎样分析、怎样取舍。"
    question = "请用本文的方法论分析一个你熟悉的现实问题，说明先看什么、如何取舍、结论是什么。"
    # 参考答案：逐条对应一级分支，引用原文
    ref_bits = [f"参考思路（紧扣原文，逐条对应本文分支）："]
    for i, b in enumerate(branches[:4], 1):
        seg = f"{i}、{b['n']}"
        leaf = leaves_of(b)[0] if leaves_of(b) else None
        if leaf:
            q = (leaf.get("q") or "").strip()
            if q:
                seg += f"：{q}"
        ref_bits.append(seg)
    ref_bits.append(f"把这几条合起来，正是本文的核心论断——{root}。")
    return {
        "scenario": scenario,
        "question": question,
        "referenceAnswer": "".join(ref_bits),
        "rubric": [b["n"] for b in branches],
        "levels": [
            "到位：能用到本文 2 条以上分支，判断有原文依据，结论落在核心论断上。",
            "基本：提到 1 条分支，分析方向对，但缺少原文支撑或结论偏泛。",
            "待补：没有对应到本文分支，属于就事论事，建议回看精要导图。",
        ],
    }


def main():
    articles = load("articles.json")
    maps = load("mindmaps.json")["items"]
    map_by_key = {}
    for m in maps:
        map_by_key[(m.get("volume"), m.get("title"))] = m
    # 兜底：按标题匹配
    map_by_title = {}
    for m in maps:
        map_by_title.setdefault(m.get("title"), m)

    os.makedirs(OUT, exist_ok=True)
    index_articles = []
    v_docs = {v: [] for v in VOL_NAMES}

    for a in articles:
        v = a["volume"]
        if v not in VOL_NAMES:
            continue
        m = map_by_key.get((v, a["title"])) or map_by_title.get(a["title"])
        if not m:
            print("WARN no map:", v, a["title"])
            continue
        paras = clean_content(a["content"])
        aid = f"v{v}_{len(v_docs[v]) + 1:03d}"
        date = (m.get("date") or "").strip()
        section = (m.get("section") or "").strip()
        index_articles.append({
            "id": aid, "v": v, "t": a["title"],
            "d": date, "s": section, "c": len(a["content"]),
            "paras": len(paras),
            "branches": [b["n"] for b in branches_of(m)],
        })
        v_docs[v].append({
            "id": aid, "t": a["title"], "v": v,
            "d": date, "s": section,
            "content": paras,
            "map": {"root": m.get("root") or a["title"], "children": branches_of(m)},
            "study": {
                "scene": build_scene(a, m),
                "choices": build_choices(m),
                "reveal": build_reveal(a, m),
            },
            "rubric": build_rubric(m),
            "practice": build_practice(a, m),
        })

    index = {
        "meta": {
            "name": "毛选研读·网页版",
            "version": "web-1.0",
            "source": "依据 maoxuan-study v3.3 原始 assets 固化",
            "articleCount": len(index_articles),
            "volumes": [{"n": v, "name": VOL_NAMES[v], "count": len(v_docs[v])} for v in VOL_NAMES],
            "note": "三幕学习内容逐字派生自原文与原文结构导图，未引入原文之外的具体史实；AI 辅助生成内容仅供参考。",
        },
        "articles": index_articles,
    }
    with open(os.path.join(OUT, "index.json"), "w", encoding="utf-8") as f:
        json.dump(index, f, ensure_ascii=False, separators=(",", ":"))

    for v, docs in v_docs.items():
        with open(os.path.join(OUT, f"v{v}.json"), "w", encoding="utf-8") as f:
            json.dump({"volume": v, "articles": docs}, f, ensure_ascii=False, separators=(",", ":"))

    print("OK articles:", len(index_articles))
    for v in VOL_NAMES:
        path = os.path.join(OUT, f"v{v}.json")
        print(f"  v{v}: {len(v_docs[v])} 篇, {os.path.getsize(path)/1024:.0f} KB")
    print("  index.json:", os.path.getsize(os.path.join(OUT, "index.json")) // 1024, "KB")


if __name__ == "__main__":
    main()
